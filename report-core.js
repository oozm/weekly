/**
 * Git history collection and prompt assembly for the weekly-report plugin.
 *
 * This module deliberately depends only on Node built-ins so it can be checked
 * and exercised outside the running Harness host.
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

const execFileAsync = promisify(execFile)

/** Default workspace: the current user's Desktop. */
const DEFAULT_DESKTOP = path.join(homedir(), 'Desktop')

/** Workspace containing the Git repositories to scan. */
export const DEFAULT_ROOT = process.env.WEEKLY_REPORT_ROOT || DEFAULT_DESKTOP

/** Directory that receives `<end date>-周报.md`. */
export const DEFAULT_OUTPUT_DIR = process.env.WEEKLY_REPORT_OUTPUT || DEFAULT_DESKTOP

/** How deep below the selected directory repositories are discovered. */
const MAX_REPO_DEPTH = 3

/** Directory names that never contain the repositories this plugin reports on. */
const SKIP_DIRECTORIES = new Set([
  'node_modules', 'dist', 'build', 'out', 'target', 'vendor', 'Pods', 'DerivedData',
  '.git', '.svn', '.hg', 'Library', 'Applications',
])


/** Maximum prompt payload sent to the model. */
export const MAX_PROMPT_CHARS = 60_000

/**
 * Format a Date as a local calendar date.
 * @param {Date} date
 * @returns {string} YYYY-MM-DD
 */
export function dateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Parse a `YYYY-MM-DD` calendar date as a local day.
 * @param {string} value
 * @returns {Date | undefined}
 */
export function parseDateKey(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim())
  if (!match) return undefined
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined
  }
  return date
}

/**
 * Monday of the calendar week containing `date`.
 * @param {Date} date
 */
export function mondayOf(date) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7))
  return day
}

/**
 * Default reporting range: this Monday through today.
 * @param {Date} [now]
 */
export function defaultDateRange(now = new Date()) {
  return {
    start: dateKey(mondayOf(now)),
    end: dateKey(now),
  }
}

/**
 * Resolve an inclusive calendar range into Git's half-open `--since/--until`
 * arguments. Missing bounds default to this Monday and today.
 * @param {string} [startValue]
 * @param {string} [endValue]
 * @param {Date} [now]
 */
export function dateRange(startValue, endValue, now = new Date()) {
  const fallback = defaultDateRange(now)
  const startText = startValue || fallback.start
  const endText = endValue || fallback.end
  const start = parseDateKey(startText)
  const end = parseDateKey(endText)
  if (start === undefined) throw new Error(`开始日期无效：${startText}`)
  if (end === undefined) throw new Error(`结束日期无效：${endText}`)
  if (start.getTime() > end.getTime()) throw new Error('开始日期不能晚于结束日期')
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (end.getTime() > today.getTime()) throw new Error('结束日期不能晚于今天')
  const until = new Date(end)
  until.setDate(end.getDate() + 1)
  return {
    start: dateKey(start),
    end: dateKey(end),
    since: `${dateKey(start)} 00:00:00`,
    until: `${dateKey(until)} 00:00:00`,
  }
}

/**
 * Map a repository directory to the heading shown in the report. Aliases come
 * from the local, untracked `aliases.json`; without one the directory name is
 * used.
 * @param {string} repoName
 * @param {Record<string, string>} [aliases]
 */
function projectName(repoName, aliases = {}) {
  return aliases[repoName] || repoName
}

/**
 * Whether a directory is the root of a Git checkout or worktree.
 * @param {string} dir
 */
async function isGitRepository(dir) {
  try {
    const info = await stat(path.join(dir, '.git'))
    return info.isDirectory() || info.isFile()
  } catch {
    return false
  }
}

/**
 * Discover repositories below a selected directory. A repository itself is
 * included and not descended into; other directories are visited up to
 * `MAX_REPO_DEPTH` while hidden/build directories are skipped.
 * @param {string} root
 */
export async function listRepositories(root) {
  const repositories = []
  const visit = async (dir, depth) => {
    if (await isGitRepository(dir)) {
      repositories.push(dir)
      return
    }
    if (depth >= MAX_REPO_DEPTH) return
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch (error) {
      if (depth === 0) {
        throw new Error(`无法读取目录 ${dir}：${error instanceof Error ? error.message : String(error)}`)
      }
      return
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || SKIP_DIRECTORIES.has(entry.name)) continue
      await visit(path.join(dir, entry.name), depth + 1)
    }
  }
  await visit(root, 0)
  return repositories.sort((left, right) => left.localeCompare(right))
}

/**
 * Read one Git config value without failing the whole scan.
 * @param {string} cwd
 * @param {string[]} args
 */
async function gitConfig(cwd, args) {
  try {
    const { stdout } = await execFileAsync('git', ['-C', cwd, 'config', ...args], {
      timeout: 10_000,
      maxBuffer: 1024 * 1024,
      encoding: 'utf8',
    })
    return stdout.trim()
  } catch {
    return ''
  }
}

/**
 * Identities that count as "my commits": global Git config plus every
 * repository-local override. Emails are the primary key; a name is used only
 * when no email identity is available at all.
 * @param {string} root
 * @param {string[]} repositories
 */
async function collectIdentities(root, repositories) {
  const emails = new Set()
  const names = new Set()
  const add = (email, name) => {
    if (email) emails.add(email.toLowerCase())
    if (name) names.add(name)
  }

  add(
    await gitConfig(root, ['--global', '--get', 'user.email']),
    await gitConfig(root, ['--global', '--get', 'user.name']),
  )

  for (const repository of repositories) {
    let raw = ''
    try {
      const { stdout } = await execFileAsync(
        'git',
        ['-C', repository, 'config', '--get-regexp', '^user\\.(name|email)$'],
        { timeout: 10_000, maxBuffer: 1024 * 1024, encoding: 'utf8' },
      )
      raw = stdout
    } catch {
      raw = ''
    }
    for (const line of raw.split('\n')) {
      const match = line.match(/^user\.(name|email)\s+(.+)$/)
      if (!match) continue
      if (match[1] === 'email') add(match[2], '')
      else add('', match[2])
    }
  }

  if (!emails.size && !names.size) {
    // A machine without Git identity configured: keep all commits rather than
    // silently producing an empty report.
    add('', await gitConfig(root, ['--get', 'user.name']))
  }
  return { emails, names }
}

/**
 * Format a Git author timestamp as `MM-DD HH:mm`.
 * @param {string} iso
 */
function shortTime(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso.slice(5, 16).replace('T', ' ')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${month}-${day} ${hour}:${minute}`
}

/**
 * Parse one repository's `git log --numstat` output and filter it to the
 * configured identities.
 * @param {string} stdout
 * @param {{ emails: Set<string>, names: Set<string> }} identities
 */
function parseCommits(stdout, identities) {
  const commits = []
  for (const block of stdout.split('\u001e').slice(1)) {
    const newline = block.indexOf('\n')
    const header = (newline === -1 ? block : block.slice(0, newline)).split('\u001f')
    if (header.length < 5) continue
    const [hash, iso, author, email, subject] = header
    if (!hash || !subject) continue

    const emailKey = email.toLowerCase()
    const mine = identities.emails.size
      ? identities.emails.has(emailKey)
      : identities.names.has(author)
    if (!mine) continue

    const files = []
    let additions = 0
    let deletions = 0
    const body = newline === -1 ? '' : block.slice(newline + 1)
    for (const rawLine of body.split('\n')) {
      const line = rawLine.trimEnd()
      if (!line) continue
      const parts = line.split('\t')
      if (parts.length < 3) continue
      const added = parts[0] === '-' ? 0 : Number.parseInt(parts[0], 10) || 0
      const removed = parts[1] === '-' ? 0 : Number.parseInt(parts[1], 10) || 0
      const filePath = parts.slice(2).join('\t')
      files.push({ path: filePath, additions: added, deletions: removed })
      additions += added
      deletions += removed
    }

    commits.push({
      hash,
      shortHash: hash.slice(0, 8),
      time: shortTime(iso),
      iso,
      author,
      subject: subject.trim(),
      files,
      additions,
      deletions,
    })
  }
  return commits
}

/**
 * Collect one repository's commits for the selected range.
 * @param {string} repository
 * @param {ReturnType<typeof dateRange>} range
 * @param {{ emails: Set<string>, names: Set<string> }} identities
 */
async function collectRepository(repository, range, identities, aliases) {
  const repoName = path.basename(repository)
  let stdout = ''
  try {
    const result = await execFileAsync(
      'git',
      [
        '-C', repository, 'log', '--all', '--no-merges',
        `--since=${range.since}`, `--until=${range.until}`,
        '--date=iso-strict',
        '--pretty=format:%x1e%H%x1f%aI%x1f%an%x1f%ae%x1f%s',
        '--numstat',
      ],
      { timeout: 30_000, maxBuffer: 32 * 1024 * 1024, encoding: 'utf8' },
    )
    stdout = result.stdout
  } catch (error) {
    // An empty repository or a missing `git` binary becomes a visible project
    // warning instead of aborting the rest of the scan.
    return {
      id: repoName,
      name: projectName(repoName, aliases),
      dir: repository,
      commits: [],
      error: error instanceof Error ? error.message : String(error),
    }
  }

  const commits = parseCommits(stdout, identities)
  const uniqueFiles = new Set()
  for (const commit of commits) {
    for (const file of commit.files) uniqueFiles.add(file.path)
  }
  return {
    id: repoName,
    name: projectName(repoName, aliases),
    dir: repository,
    commits: commits.sort((left, right) => left.iso.localeCompare(right.iso)),
    files: uniqueFiles.size,
    additions: commits.reduce((sum, commit) => sum + commit.additions, 0),
    deletions: commits.reduce((sum, commit) => sum + commit.deletions, 0),
  }
}

/**
 * The output filename for one report: the selected end date.
 * @param {{ week: { end: string } }} data
 */
export function fileNameFor(data) {
  return `${data.week.end}-周报.md`
}

/**
 * Scan the selected directory and return everything the prompt and the UI need.
 * @param {{ root?: string, outputDir?: string, start?: string, end?: string, now?: Date, aliases?: Record<string, string> }} [options]
 */
export async function collectReportData(options = {}) {
  const root = options.root || DEFAULT_ROOT
  const outputDir = options.outputDir || DEFAULT_OUTPUT_DIR
  const range = dateRange(options.start, options.end, options.now || new Date())
  const repositories = await listRepositories(root)
  const identities = await collectIdentities(root, repositories)
  const projects = []

  for (const repository of repositories) {
    const project = await collectRepository(repository, range, identities, options.aliases || {})
    project.id = path.relative(root, repository) || path.basename(root)
    if (project.commits.length || project.error) projects.push(project)
  }

  const withCommits = projects.filter(project => project.commits.length > 0)
  // Known product repositories lead; demo/scratch repositories follow. Within
  // each group the busiest project comes first.
  const known = project => ((options.aliases || {})[path.basename(project.dir)] ? 0 : 1)
  withCommits.sort((left, right) =>
    known(left) - known(right)
    || right.commits.length - left.commits.length
    || left.name.localeCompare(right.name))
  const uniqueFiles = new Set()
  for (const project of withCommits) {
    for (const commit of project.commits) {
      for (const file of commit.files) uniqueFiles.add(`${project.id}/${file.path}`)
    }
  }

  return {
    root,
    outputDir,
    week: { start: range.start, end: range.end },
    fileName: fileNameFor({ week: { end: range.end } }),
    repositories: repositories.length,
    projects: withCommits,
    warnings: projects.filter(project => project.error).map(project => ({
      project: project.name,
      message: project.error,
    })),
    totals: {
      commits: withCommits.reduce((sum, project) => sum + project.commits.length, 0),
      projects: withCommits.length,
      files: uniqueFiles.size,
      additions: withCommits.reduce((sum, project) => sum + project.additions, 0),
      deletions: withCommits.reduce((sum, project) => sum + project.deletions, 0),
    },
  }
}

/**
 * Summarize where the files cut off by a per-commit limit live. Path families
 * tell the model which pages/modules a large commit touches even when the full
 * file list does not fit in the prompt budget.
 * @param {Array<{ path: string }>} files
 * @param {number} omitted
 */
function omittedDirectories(files, omitted) {
  const counts = new Map()
  for (const file of files) {
    const dir = path.dirname(file.path)
    counts.set(dir, (counts.get(dir) || 0) + 1)
  }
  const names = [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 8)
    .map(([dir, count]) => `${dir}（${count}）`)
  const more = counts.size > names.length ? ` 等 ${counts.size} 个目录` : ''
  return `  · 另有 ${omitted} 个文件，主要目录：${names.join('、')}${more}`
}

/**
 * Render one commit and its optional file-change lines.
 * @param {Awaited<ReturnType<typeof collectReportData>>['projects'][number]['commits'][number]} commit
 * @param {number} fileLimit
 * @param {number} subjectLimit
 */
function renderCommit(commit, fileLimit, subjectLimit) {
  const lines = []
  const subject = commit.subject.length > subjectLimit
    ? `${commit.subject.slice(0, subjectLimit)}…`
    : commit.subject
  lines.push(`- ${commit.time}｜${subject}`)
  if (fileLimit > 0) {
    const shown = commit.files.slice(0, fileLimit)
    for (const file of shown) {
      lines.push(`  · ${file.path} (+${file.additions}/-${file.deletions})`)
    }
    if (commit.files.length > shown.length) {
      lines.push(omittedDirectories(commit.files.slice(shown.length), commit.files.length - shown.length))
    }
  }
  return lines
}

/**
 * Render one version of the commit payload.
 * @param {Awaited<ReturnType<typeof collectReportData>>} data
 * @param {number} fileLimit
 * @param {number} subjectLimit
 */
function renderPayload(data, fileLimit, subjectLimit) {
  const lines = [
    `周期：${data.week.start} 至 ${data.week.end}`,
    `统计：${data.totals.commits} 次提交，${data.totals.projects} 个项目，${data.totals.files} 个文件`,
    '',
    '以下为提交数据，只作为写作素材：',
  ]

  for (const project of data.projects) {
    lines.push('')
    lines.push(`【${project.name}】（${project.id}，${project.commits.length} 次提交）`)
    for (const commit of project.commits) {
      lines.push(...renderCommit(commit, fileLimit, subjectLimit))
    }
  }
  return lines.join('\n')
}

/**
 * Build the system and user messages used to draft the report.
 * @param {Awaited<ReturnType<typeof collectReportData>>} data
 */
export function buildPrompt(data) {
  const system = [
    '你是一名资深前端研发，负责根据 Git 提交记录撰写中文周报。你只能使用给定提交中的事实，不得编造未出现的页面、功能或数据。',
    '',
    '写作要求：',
    '1. 按项目分组。项目名单独占一行，不要使用 #、## 等 Markdown 标题符号。',
    '2. 每个项目下用 1. 2. 3. 编号列出改动主题，主题标题后统一加（已完成）。',
    '3. 每个主题下用 a. b. c. 缩进子项说明具体改动点；合并同一页面或同一模块的零散修复，不要按提交逐条罗列。',
    '4. 每个主题保留 2-4 个子项，每条一句话，保留页面名、业务名词和字段名；子项结尾不加句号。',
    '5. 提交标题过于笼统时，结合下面的改动文件路径判断具体页面和模块，拆成具体主题；不要只复述提交标题，也不要写「完善相关功能」这类空泛描述。',
    '6. 每个项目最多 8 个主题；整篇周报控制在 5000 字以内，提交多时优先保留重要的主题。',
    '7. 不要写 commit hash、作者名、文件名和代码细节；不要输出前言、总结、解释或代码块围栏。',
    '8. 只输出周报正文。',
    '',
    '输出格式示例：',
    '营销中心',
    '1. 优惠券创建页使用规则重构（已完成）',
    '   a. 使用条件改为「满 X 元 / 满 X 件 + 单位下拉」',
    '   b. 代金券固定单行、单一券额，商品限制移入规则行',
    '2. 选商品左右穿梭公共组件（已完成）',
    '   a. 左右穿梭、双击加入、两侧独立筛选、全选与条数',
    '   b. 右侧已选按 1000/页分页，全选/移除只作用当前页，提交全量',
  ].join('\n')

  // Prefer all changed files so a large commit is represented by every page it
  // touches. Step down the detail budget only when the prompt would overflow.
  let payload = ''
  for (const [fileLimit, subjectLimit] of [
    [Number.POSITIVE_INFINITY, 160],
    [32, 160],
    [16, 140],
    [8, 140],
    [4, 120],
    [2, 120],
    [0, 100],
  ]) {
    payload = renderPayload(data, fileLimit, subjectLimit)
    if (payload.length <= MAX_PROMPT_CHARS) break
  }
  if (payload.length > MAX_PROMPT_CHARS) {
    payload = `${payload.slice(0, MAX_PROMPT_CHARS)}\n（输入过长，后续提交已截断）`
  }

  return {
    system,
    user: [
      `请根据以下 ${data.totals.commits} 次提交撰写周报。`,
      `覆盖周期：${data.week.start} 至 ${data.week.end}。`,
      '',
      payload,
    ].join('\n'),
  }
}

/**
 * Build a compact, single-project prompt used when one full-report call would
 * exceed the model's output budget.
 * @param {Awaited<ReturnType<typeof collectReportData>>} data
 * @param {Awaited<ReturnType<typeof collectReportData>>['projects'][number]} project
 * @param {1 | 2} [level] - 1 keeps a little more detail; 2 is the shortest form.
 */
export function buildProjectPrompt(data, project, level = 1) {
  const maxThemes = level === 1 ? 6 : 4
  const maxBullets = level === 1 ? 4 : 2
  const maxChars = level === 1 ? 1800 : 1000
  const system = [
    '你是一名资深前端研发，负责根据 Git 提交记录撰写中文周报。现在只写一个项目的板块，不要写其他项目。',
    '只能使用给定提交中的事实，不得编造未出现的页面、功能或数据。',
    '',
    '写作要求：',
    `1. 第一行只写项目名「${project.name}」，不要使用 #、## 等 Markdown 标题符号。`,
    '2. 用 1. 2. 3. 编号列出改动主题，主题标题后统一加（已完成）。',
    `3. 每个主题下用 a. b. c. 缩进子项，每个主题最多 ${maxBullets} 个子项，每条一句话。`,
    '4. 提交标题过于笼统时，结合下面的改动文件路径判断具体页面和模块，拆成具体主题；不要只复述提交标题，也不要写「完善相关功能」这类空泛描述。',
    `5. 最多 ${maxThemes} 个主题；全文控制在 ${maxChars} 字以内；提交多时优先保留最重要的主题。`,
    '6. 子项结尾不加句号；不写 commit hash、作者名、文件名和代码细节。',
    '7. 不要输出前言、总结、解释或代码块围栏，只输出这个项目的板块。',
  ].join('\n')

  const header = [
    `项目：${project.name}`,
    `周期：${data.week.start} 至 ${data.week.end}`,
    `提交数：${project.commits.length}`,
    '',
    '提交列表（只作为写作素材）：',
  ]
  let text = ''
  for (const [fileLimit, subjectLimit] of [
    [Number.POSITIVE_INFINITY, 200],
    [32, 180],
    [16, 160],
    [8, 150],
    [4, 130],
    [2, 120],
    [0, 100],
  ]) {
    const lines = header.slice()
    for (const commit of project.commits) {
      lines.push(...renderCommit(commit, fileLimit, subjectLimit))
    }
    text = lines.join('\n')
    if (text.length <= MAX_PROMPT_CHARS) break
  }
  if (text.length > MAX_PROMPT_CHARS) {
    text = `${text.slice(0, MAX_PROMPT_CHARS)}\n（输入过长，后续提交已截断）`
  }
  return { system, user: text }
}

/**
 * Remove a single wrapping code fence and normalize line endings.
 * @param {string} text
 */
export function cleanReport(text) {
  let value = String(text || '').replace(/\r\n/g, '\n').trim()
  const fence = value.match(/^```[a-zA-Z]*\s*\n([\s\S]*?)\n```\s*$/)
  if (fence) value = fence[1].trim()
  return `${value.replace(/\(已完成\)/g, '（已完成）')}\n`
}
