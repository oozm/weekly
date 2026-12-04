#!/usr/bin/env node
/**
 * Build a format-1 DSH plugin market index for this repository.
 *
 * Usage:
 *   node scripts/build-index.mjs --repo https://github.com/<you>/dsh-weekly-report
 *
 * The resulting index pins the current Git commit. Regenerate and commit it
 * after every release, then serve market/index.json over HTTPS.
 */
import { execFileSync } from 'node:child_process'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

function argument(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  if (index === -1) return fallback
  return process.argv[index + 1]
}

const repo = argument('repo')
if (!repo) {
  console.error('Missing --repo, for example: --repo https://github.com/you/dsh-weekly-report')
  process.exit(1)
}

let parsed
try {
  parsed = new URL(repo)
} catch {
  console.error(`--repo is not an absolute URL: ${repo}`)
  process.exit(1)
}
if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash) {
  console.error('--repo must be a canonical https URL without credentials, query, or fragment')
  process.exit(1)
}
const repository = repo.replace(/\/+$/, '').replace(/\.git$/, '')
if (!/^https:\/\/[^/]+\/[^/]+\/[^/]+/.test(repository)) {
  console.error('--repo must contain at least owner and repository path segments')
  process.exit(1)
}

const packageDir = process.cwd()
const manifest = JSON.parse(await readFile(path.join(packageDir, 'package.json'), 'utf8'))
const packagePath = argument('path', '')
if (packagePath && !/^[A-Za-z0-9._@+-]+(?:\/[A-Za-z0-9._@+-]+)*$/.test(packagePath)) {
  console.error('--path must be a relative POSIX package directory')
  process.exit(1)
}

const ref = argument('ref', 'HEAD')
const commit = execFileSync('git', ['rev-parse', ref], { cwd: packageDir, encoding: 'utf8' }).trim()
if (!/^[0-9a-f]{40}$/.test(commit)) {
  console.error(`Could not resolve ${ref} to a 40-hex commit: ${commit}`)
  process.exit(1)
}

async function meta(locale, fallbackTitle, fallbackDescription) {
  try {
    const document = JSON.parse(await readFile(path.join(packageDir, 'locale', `${locale}.json`), 'utf8'))
    return {
      title: document.meta && document.meta.title ? document.meta.title : fallbackTitle,
      description: document.meta && document.meta.description ? document.meta.description : fallbackDescription,
    }
  } catch {
    return { title: fallbackTitle, description: fallbackDescription }
  }
}

const zh = await meta('zh', '周报', '汇总 Git 提交并生成中文周报')
const en = await meta('en', 'Weekly report', 'Collect Git commits and save a Chinese weekly report')

const timestamp = Number(argument('timestamp', String(Math.floor(Date.now() / 1000))))
const index = {
  format: 1,
  title: { en: 'Weekly report', zh: '周报' },
  description: {
    en: 'A DSH plugin that turns Git commits into a Chinese weekly report.',
    zh: '把 Git 提交汇总成中文周报的 DSH 插件。',
  },
  metadata: {},
  plugins: [
    {
      name: manifest.name,
      title: { en: en.title, zh: zh.title },
      description: { en: en.description, zh: zh.description },
      icon: '../icon.svg',
      author: manifest.author || 'zhaojs',
      homepage: repository,
      repository: { url: repository },
      metadata: { keywords: manifest.keywords || [] },
      versions: [
        {
          version: manifest.version,
          publishTimestamp: timestamp,
          source: {
            type: 'git',
            url: repository,
            commit,
            ...(packagePath ? { path: packagePath } : {}),
          },
          engines: {
            ...(manifest.engines && manifest.engines.dsh ? { dsh: manifest.engines.dsh } : {}),
          },
        },
      ],
    },
  ],
}

const output = path.resolve(packageDir, argument('out', 'market/index.json'))
await mkdir(path.dirname(output), { recursive: true })
await writeFile(output, `${JSON.stringify(index, null, 2)}\n`, 'utf8')
console.log(`Wrote ${path.relative(packageDir, output)}`)
console.log(`Pinned ${commit} from ${repository}`)
console.log('')
console.log('Next: commit and push the repository, then add the raw HTTPS URL of market/index.json')
console.log('in DSH: Plugins → Discover → Add index source.')
