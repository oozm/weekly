/** Host half of the weekly-report bundle: Git scan, model call, file write. */
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_ROOT, DEFAULT_OUTPUT_DIR, MAX_PROMPT_CHARS, buildPrompt, buildProjectPrompt, cleanReport, collectReportData, dateRange, fileNameFor,
} from './report-core.js'

/** Raised when the model stops because it reached its output-token budget. */
class OutputTooLongError extends Error {
  constructor(message) {
    super(message)
    this.name = 'OutputTooLongError'
    this.code = 'OUTPUT_TOO_LONG'
  }
}

/** Directory of this package, used for the optional local alias map. */
const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url))

/** Frontmatter added to every report on the personal branch. */
const REPORT_FRONTMATTER = '---\n所属: "[[Weekly.base]]"\n---\n\n'

/** Exact browser routes owned by this plugin. */
const SUMMARY_PATH = '/weekly-report/summary'
const GENERATE_PATH = '/weekly-report/generate'
const ALIAS_PATH = '/weekly-report/alias'

/** Size limit for a JSON request body. */
const MAX_BODY_BYTES = 64 * 1024

/** Reuse one scan for the UI's summary and the immediately following generation. */
const CACHE_TTL_MS = 60_000

/** The Host services this bundle needs before it can activate. */
export const inject = ['webServer', 'llm', 'agentDefaultModel', 'tools']

/**
 * Send a JSON response.
 * @param {import('node:http').ServerResponse} response
 * @param {number} status
 * @param {unknown} value
 */
function sendJson(response, status, value) {
  const body = JSON.stringify(value)
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.setHeader('content-length', Buffer.byteLength(body))
  response.end(body)
}

/**
 * Read a bounded UTF-8 request body.
 * @param {import('node:http').IncomingMessage} request
 */
async function readBody(request) {
  const chunks = []
  let bytes = 0
  for await (const chunk of request) {
    bytes += chunk.length
    if (bytes > MAX_BODY_BYTES) throw new Error('请求内容过大')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/**
 * Read a JSON object body, rejecting other media types and malformed payloads.
 * @param {import('node:http').IncomingMessage} request
 */
async function readJsonBody(request) {
  const essence = String(request.headers['content-type'] || '').split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    const error = new Error('content-type 必须是 application/json')
    error.statusCode = 415
    throw error
  }
  const text = await readBody(request)
  const parsed = text ? JSON.parse(text) : {}
  return parsed && typeof parsed === 'object' ? parsed : {}
}

/**
 * Expand `~` and require an absolute directory path.
 * @param {unknown} value
 * @param {string} fallback
 * @param {string} label
 */
function normalizeDirectory(value, fallback, label) {
  let candidate = typeof value === 'string' ? value.trim() : ''
  if (!candidate) candidate = fallback
  if (candidate === '~') candidate = homedir()
  else if (candidate.startsWith('~/')) candidate = path.join(homedir(), candidate.slice(2))
  if (!path.isAbsolute(candidate)) throw new Error(`${label}必须是绝对路径`)
  return path.normalize(candidate)
}

/**
 * Normalize the page/tool inputs into one operation's options.
 * @param {Record<string, unknown>} [input]
 */
function normalizeOptions(input = {}) {
  return {
    root: normalizeDirectory(input.root, DEFAULT_ROOT, '代码目录'),
    outputDir: normalizeDirectory(input.outputDir, DEFAULT_OUTPUT_DIR, '导出目录'),
    start: typeof input.start === 'string' ? input.start.trim() : undefined,
    end: typeof input.end === 'string' ? input.end.trim() : undefined,
    iterations: normalizeIterations(input.iterations),
  }
}

/**
 * Keep a trimmed, single-line iteration name per project id. A blank name
 * means the project keeps the ungrouped report format.
 * @param {unknown} value
 * @returns {Record<string, string>}
 */
function normalizeIterations(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return Object.create(null)
  const result = Object.create(null)
  for (const [projectId, raw] of Object.entries(value)) {
    if (typeof raw !== 'string') continue
    const name = raw.replace(/\s+/g, ' ').trim().slice(0, 120)
    if (name) result[projectId] = name
  }
  return result
}

/**
 * Read the optional, untracked `aliases.json` shipped beside the package. It
 * maps a repository directory name to a display heading without baking any
 * project names into the published source.
 */
async function loadAliases() {
  try {
    const text = await readFile(path.join(PLUGIN_DIR, 'aliases.json'), 'utf8')
    const parsed = JSON.parse(text)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

/**
 * Persist the local alias map used for project headings. The file stays
 * untracked by Git and is read again on the next scan.
 * @param {Record<string, string>} aliases
 */
async function writeAliases(aliases) {
  const ordered = Object.fromEntries(
    Object.entries(aliases).sort(([left], [right]) => left.localeCompare(right)),
  )
  await writeFile(path.join(PLUGIN_DIR, 'aliases.json'), `${JSON.stringify(ordered, null, 2)}\n`, 'utf8')
}

/**
 * The UI-facing subset: no commit payload, no token-heavy fields.
 * @param {Awaited<ReturnType<typeof collectReportData>>} data
 */
function publicSummary(data) {
  return {
    week: data.week,
    fileName: data.fileName,
    root: data.root,
    outputDir: data.outputDir,
    repositories: data.repositories,
    totals: data.totals,
    projects: data.projects.map(project => ({
      id: project.id,
      repo: path.basename(project.dir),
      name: project.name,
      commits: project.commits.length,
      files: project.files,
    })),
    warnings: data.warnings,
  }
}

/**
 * Call the profile's current default model and assemble its text output.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {string} system
 * @param {string} user
 */
async function draftReport(ctx, system, user) {
  const selection = ctx.agentDefaultModel.currentSelection()
  if (!selection || !selection.provider || !selection.model) {
    throw new Error('当前 profile 没有配置默认模型，无法生成周报')
  }

  const options = {
    provider: selection.provider,
    model: selection.model,
    system,
    messages: [{ role: 'user', content: [{ type: 'text', text: user }] }],
    maxTokens: 8192,
  }
  // A report draft is a formatting task; keep model thinking off so the
  // output-token budget goes to the report itself.
  options.reasoningEffort = selection.reasoningEffort || 'off'

  const chunks = []
  let finish
  for await (const chunk of ctx.llm.stream(options)) {
    if (chunk.type === 'text-delta') chunks.push(chunk.text)
    else if (chunk.type === 'finish') finish = chunk.reason
  }

  if (!finish) {
    throw new Error('模型调用未正常结束，请重试')
  }
  if (finish.kind === 'max-tokens') {
    throw new OutputTooLongError(`模型输出达到长度上限被截断（${selection.provider}/${selection.model}）`)
  }
  if (finish.kind !== 'stop') {
    const failure = finish.failure
    throw new Error(`模型调用失败：${failure && failure.message ? failure.message : finish.kind}`)
  }
  const text = cleanReport(chunks.join(''))
  if (!/（已完成）/.test(text)) {
    throw new Error(`模型未按周报格式返回内容，请重试。模型返回：${text.slice(0, 400)}`)
  }
  const lines = text.trim().split('\n').filter(line => line.trim())
  const last = lines[lines.length - 1] || ''
  if (!/^\s*(?:[a-z]|\d+)\.\s+\S/.test(last)) {
    throw new Error('模型返回内容不完整（最后一行不是完整的条目），请重试')
  }
  return text
}

/**
 * Whether the output path already exists, for the "replaced" hint.
 * @param {string} filePath
 */
async function pathExists(filePath) {
  try {
    await stat(filePath)
    return true
  } catch {
    return false
  }
}

/**
 * Normalize one model-written project section into the report's fixed shape:
 * the project name on its own line, top-level items renumbered from 1, and
 * subitems indented to the current item number's width.
 * @param {string} text
 * @param {string} projectName
 */
function normalizeProjectSection(text, projectName) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n')
  const body = []
  let itemNumber = 0
  let first = true
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (first) {
      first = false
      if (line === projectName || line.startsWith(`${projectName}：`) || line.startsWith(`${projectName} `)) {
        continue
      }
    }
    if (line.startsWith('#')) continue
    let match = /^(\d+)[.、)]\s*(.+)$/.exec(line)
    if (match) {
      itemNumber += 1
      body.push(`${itemNumber}. ${match[2].trim()}`)
      continue
    }
    match = /^([a-zA-Z])[.、)]\s*(.+)$/.exec(line)
    if (match) {
      const indent = ' '.repeat(String(Math.max(itemNumber, 1)).length + 2)
      body.push(`${indent}${match[1].toLowerCase()}. ${match[2].trim()}`)
      continue
    }
    if (body.length) body.push(`   ${line}`)
  }
  return [projectName, ...body].join('\n')
}

/**
 * Draft one project's compact section, retrying once at the shortest level when
 * the model still hits its output budget.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {Awaited<ReturnType<typeof collectReportData>>} data
 * @param {Awaited<ReturnType<typeof collectReportData>>['projects'][number]} project
 * @param {1 | 2} [level]
 */
async function draftProjectSection(ctx, data, project, level = 1) {
  const prompt = buildProjectPrompt(data, project, level)
  const text = await draftReport(ctx, prompt.system, prompt.user)
  return `${normalizeProjectSection(text, project.name)}\n`
}

/**
 * Draft a large report one project at a time so a single call cannot exhaust the
 * model's output budget on all projects at once.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {Awaited<ReturnType<typeof collectReportData>>} data
 */
async function generateCompactReport(ctx, data) {
  const sections = []
  for (const project of data.projects) {
    let section
    try {
      section = await draftProjectSection(ctx, data, project, 1)
    } catch (error) {
      if (!(error instanceof OutputTooLongError)) throw error
      try {
        section = await draftProjectSection(ctx, data, project, 2)
      } catch (retryError) {
        if (!(retryError instanceof OutputTooLongError)) throw retryError
        throw new Error(`项目「${project.name}」内容过多，压缩后仍被截断；请缩小日期范围后重试`)
      }
    }
    sections.push(section.trim())
  }
  return `${sections.join('\n\n')}\n`
}

/**
 * Recompute the headline figures for a subset of projects.
 * @param {Awaited<ReturnType<typeof collectReportData>>['projects']} projects
 */
function totalsForProjects(projects) {
  return {
    commits: projects.reduce((sum, project) => sum + project.commits.length, 0),
    projects: projects.length,
    files: projects.reduce((sum, project) => sum + Number(project.files || 0), 0),
    additions: projects.reduce((sum, project) => sum + Number(project.additions || 0), 0),
    deletions: projects.reduce((sum, project) => sum + Number(project.deletions || 0), 0),
  }
}

/**
 * Split projects into one generation group per iteration name. Projects that
 * share a name are kept together at the first project's position; an unnamed
 * project keeps its own standalone group (and the original report format).
 * @param {Awaited<ReturnType<typeof collectReportData>>} data
 */
function iterationGroups(data) {
  const groups = []
  const named = new Map()
  for (const project of data.projects) {
    const name = (data.iterations || {})[project.id]
    if (!name) {
      groups.push({ name: '', projects: [project] })
      continue
    }
    let group = named.get(name)
    if (!group) {
      group = { name, projects: [] }
      named.set(name, group)
      groups.push(group)
    }
    group.projects.push(project)
  }
  return groups
}

/**
 * Draft one project group with the same full-report prompt used for an
 * ungrouped week. Keeping the full commit context (including changed files)
 * matters: the per-project compact prompt is only a last resort for very
 * large weeks and must not replace the normal report just because the user
 * filled an iteration name.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {Awaited<ReturnType<typeof collectReportData>>} data
 */
async function draftReportForProjects(ctx, data) {
  const prompt = buildPrompt(data)
  if (data.totals.commits > 120 || prompt.user.length > MAX_PROMPT_CHARS) {
    return generateCompactReport(ctx, data)
  }
  try {
    return await draftReport(ctx, prompt.system, prompt.user)
  } catch (error) {
    if (!(error instanceof OutputTooLongError)) throw error
    return generateCompactReport(ctx, data)
  }
}

/**
 * Apply the Host bundle.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  let cache

  const dataForRequest = async (options, refresh) => {
    const key = `${options.root}\u0000${options.start || ''}\u0000${options.end || ''}`
    const now = Date.now()
    if (!refresh && cache && now - cache.at < CACHE_TTL_MS && cache.key === key) {
      return { ...cache.data, outputDir: options.outputDir, iterations: options.iterations }
    }
    const data = await collectReportData({ ...options, aliases: await loadAliases() })
    cache = { at: now, key, data }
    return { ...data, iterations: options.iterations }
  }

  /**
   * The one operation shared by the page route and the agent tool.
   * @param {ReturnType<typeof normalizeOptions>} options
   * @param {boolean} refresh
   */
  const generateReport = async (options, refresh) => {
    const data = await dataForRequest(options, refresh)
    if (data.totals.commits === 0) {
      throw new Error('所选日期范围内没有检测到你的 Git 提交，未生成文件')
    }
    const hasIterations = data.projects.some(project => data.iterations[project.id])
    let markdown
    if (!hasIterations) {
      markdown = await draftReportForProjects(ctx, data)
    } else {
      const parts = []
      for (const group of iterationGroups(data)) {
        const groupData = {
          ...data,
          projects: group.projects,
          totals: totalsForProjects(group.projects),
          iterations: {},
        }
        let part = (await draftReportForProjects(ctx, groupData)).trim()
        if (group.name) part = `${group.name}\n\n${part}`
        parts.push(part)
      }
      markdown = `${parts.join('\n\n')}\n`
    }
    if (!markdown.startsWith(REPORT_FRONTMATTER.trimStart())) {
      markdown = `${REPORT_FRONTMATTER}${markdown.replace(/^\n+/, '')}`
    }
    const filePath = path.join(data.outputDir, fileNameFor(data))
    await mkdir(data.outputDir, { recursive: true })
    const replaced = await pathExists(filePath)
    await writeFile(filePath, markdown, 'utf8')
    return {
      ...publicSummary(data),
      filePath,
      markdown,
      replaced,
      generatedAt: new Date().toISOString(),
    }
  }

  ctx.effect(() => ctx.tools.register({
    name: 'weekly_report',
    description: 'Write a Chinese weekly report from Git commits in the selected directory and save it to disk. Returns the saved path and the full markdown. Defaults: this Monday through today, and the user’s Desktop (~/Desktop) for both the code directory and the output directory. Use only when the user asks for a weekly report.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        start: {
          type: 'string',
          description: 'Inclusive start date YYYY-MM-DD. Defaults to this Monday.',
        },
        end: {
          type: 'string',
          description: 'Inclusive end date YYYY-MM-DD, not after today. Defaults to today.',
        },
        root: {
          type: 'string',
          description: 'Absolute directory to search for Git repositories. Defaults to the user’s Desktop (~/Desktop).',
        },
        outputDir: {
          type: 'string',
          description: 'Absolute directory that receives <end date>-周报.md. Defaults to the user’s Desktop (~/Desktop).',
        },
        refresh: {
          type: 'boolean',
          description: 'Rescan instead of reusing a scan less than one minute old.',
        },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          filePath: { type: 'string' },
          markdown: { type: 'string' },
          commits: { type: 'integer' },
          projects: { type: 'array', items: { type: 'string' } },
        },
        required: ['filePath', 'markdown', 'commits', 'projects'],
      },
      render: (_args, value) => [{
        type: 'text',
        text: `${value.markdown}\n已保存到：${value.filePath}`,
      }],
    },
    timeoutMs: 600_000,
    isConcurrencySafe: () => false,
    execute: async (args) => {
      const options = normalizeOptions(args || {})
      const result = await generateReport(options, Boolean(args && args.refresh))
      return {
        filePath: result.filePath,
        markdown: result.markdown,
        commits: result.totals.commits,
        projects: result.projects.map(project => project.name),
      }
    },
  }), 'weekly-report: tool')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SUMMARY_PATH,
    auth: 'required',
    handler: async (request, response) => {
      if (request.method !== 'POST') {
        sendJson(response, 405, { error: '只支持 POST' })
        return
      }
      let body
      try {
        body = await readJsonBody(request)
      } catch (error) {
        sendJson(response, error.statusCode || 400, { error: error instanceof Error ? error.message : String(error) })
        return
      }
      let options
      try {
        options = normalizeOptions(body)
        dateRange(options.start, options.end)
      } catch (error) {
        sendJson(response, 400, { error: error instanceof Error ? error.message : String(error) })
        return
      }
      try {
        const data = await dataForRequest(options, body.refresh === true)
        const payload = publicSummary(data)
        payload.fileExists = await pathExists(path.join(data.outputDir, data.fileName))
        sendJson(response, 200, payload)
      } catch (error) {
        sendJson(response, 500, { error: error instanceof Error ? error.message : String(error) })
      }
    },
  }), 'weekly-report: summary route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: GENERATE_PATH,
    auth: 'required',
    handler: async (request, response) => {
      if (request.method !== 'POST') {
        sendJson(response, 405, { error: '只支持 POST' })
        return
      }
      let body
      try {
        body = await readJsonBody(request)
      } catch (error) {
        sendJson(response, error.statusCode || 400, { error: error instanceof Error ? error.message : String(error) })
        return
      }
      let options
      try {
        options = normalizeOptions(body)
        dateRange(options.start, options.end)
      } catch (error) {
        sendJson(response, 400, { error: error instanceof Error ? error.message : String(error) })
        return
      }
      try {
        const result = await generateReport(options, body.refresh === true)
        sendJson(response, 200, result)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        const status = message.includes('没有检测到') ? 409 : 500
        sendJson(response, status, { error: message })
      }
    },
  }), 'weekly-report: generate route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ALIAS_PATH,
    auth: 'required',
    handler: async (request, response) => {
      if (request.method !== 'POST') {
        sendJson(response, 405, { error: '只支持 POST' })
        return
      }
      let body
      try {
        body = await readJsonBody(request)
      } catch (error) {
        sendJson(response, error.statusCode || 400, { error: error instanceof Error ? error.message : String(error) })
        return
      }
      const repo = typeof body.repo === 'string' ? body.repo.trim() : ''
      if (!repo || repo !== path.basename(repo) || repo === '.' || repo === '..') {
        sendJson(response, 400, { error: '项目目录名无效' })
        return
      }
      if (typeof body.name !== 'string') {
        sendJson(response, 400, { error: '项目名称必须是文本' })
        return
      }
      const name = body.name.replace(/\s+/g, ' ').trim().slice(0, 120)
      try {
        const aliases = await loadAliases()
        if (name) aliases[repo] = name
        else delete aliases[repo]
        await writeAliases(aliases)
        cache = undefined
        sendJson(response, 200, { repo, name: name || repo })
      } catch (error) {
        sendJson(response, 500, { error: error instanceof Error ? error.message : String(error) })
      }
    },
  }), 'weekly-report: alias route')
}
