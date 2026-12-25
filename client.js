/**
 * Browser half of the weekly-report bundle: a sidebar panel entry and its page.
 * Plain React from the browser module table; no Client package imports.
 */
window.__ModuleLoader__.load({
  id: 'dsh-weekly-report',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const NS = 'weeklyReport'
    const PANEL_ID = 'weekly-report'
    const SUMMARY_URL = '/weekly-report/summary'
    const GENERATE_URL = '/weekly-report/generate'
    const ALIAS_URL = '/weekly-report/alias'

    const zh = {
      title: '周报',
      eyebrow: 'WEEKLY REPORT',
      subtitle: '选择日期与目录，汇总本人 Git 提交，生成中文周报并保存到本地。',
      refresh: '刷新统计',
      refreshing: '扫描中…',
      generate: '生成周报',
      regenerate: '重新生成',
      generating: '正在生成…',
      commits: '提交数',
      commitsHint: '本人 author 的提交',
      projects: '涉及项目',
      projectsHint: '有提交的 Git 仓库',
      files: '改动文件',
      filesHint: '按仓库内路径去重',
      lines: '代码行',
      linesHint: '新增 / 删除',
      startDate: '开始日期',
      endDate: '结束日期',
      codeDir: '代码目录',
      exportDir: '导出目录',
      choose: '选择',
      picking: '选择中…',
      dirPlaceholder: '/Users/...',
      sourceHint: '扫描该目录下最多 3 层的 Git 仓库',
      exportHint: '周报文件保存到该目录',
      pathInvalid: '目录必须是绝对路径',
      dateRequired: '请选择开始和结束日期',
      rangeInvalid: '开始日期不能晚于结束日期',
      rangeFuture: '结束日期不能晚于今天',
      pickFailed: '无法打开目录选择器',
      configHint: '修改日期或代码目录后会自动刷新统计',
      expectedFile: '预计文件',
      scannedRepos: '已扫描 {n} 个仓库',
      overwrite: '同名文件已存在，生成会覆盖',
      scanRange: '统计范围',
      copyPath: '复制路径',
      copied: '已复制',
      copyBody: '复制正文',
      copyFailed: '复制失败，请手动选择文本',
      scanning: '正在扫描 Git 提交…',
      scanHint: '正在读取所选目录内的 Git 仓库，请稍候。',
      scanFailed: '扫描失败',
      scanFailedHint: '请检查目录是否存在、是否有 Git 仓库，或稍后重试。',
      noCommits: '所选范围内没有检测到你的提交',
      noCommitsHint: '调整日期或代码目录后再试，或检查 Git author 配置。',
      projectList: '项目明细',
      projectMeta: '{commits} 次提交 · {files} 个文件',
      iterationLabel: '迭代名称',
      iterationPlaceholder: '可选，如：供应链 3.1.6 · 迭代',
      iterationHint: '填写相同迭代名称的项目会归到同一迭代下；留空的项目保持原样。',
      editName: '编辑项目名称',
      namePlaceholder: '项目名称，留空保存可恢复目录名',
      saveName: '保存',
      savingName: '保存中…',
      cancelName: '取消',
      bulkIterationLabel: '统一设置迭代名称',
      bulkIterationPlaceholder: '输入迭代名称，应用到全部项目',
      applyAll: '应用到全部',
      warnings: '部分仓库读取失败',
      idleTitle: '周报内容会在这里预览',
      idleHint: '点击「生成周报」，系统会汇总提交、调用当前默认模型撰写，并写入所选的导出目录。',
      resultTitle: '周报已生成',
      resultPath: '文件路径',
      replaced: '同名文件已覆盖',
      preview: '正文预览',
      chars: '字',
      errorTitle: '操作失败',
      retry: '重试',
      generatedAt: '生成时间',
      emptyReport: '模型没有返回内容，请重试。',
    }

    const en = {
      title: 'Weekly report',
      eyebrow: 'WEEKLY REPORT',
      subtitle: 'Choose a date range and directories, collect your Git commits, and save a Chinese weekly report locally.',
      refresh: 'Refresh',
      refreshing: 'Scanning…',
      generate: 'Generate report',
      regenerate: 'Regenerate',
      generating: 'Generating…',
      commits: 'Commits',
      commitsHint: 'Authored by you',
      projects: 'Projects',
      projectsHint: 'Repositories with commits',
      files: 'Files',
      filesHint: 'Unique repository paths',
      lines: 'Lines',
      linesHint: 'Added / removed',
      startDate: 'Start date',
      endDate: 'End date',
      codeDir: 'Code directory',
      exportDir: 'Export directory',
      choose: 'Choose',
      picking: 'Choosing…',
      dirPlaceholder: '/Users/...',
      sourceHint: 'Scans up to 3 levels of Git repositories below this directory',
      exportHint: 'The report file is written to this directory',
      pathInvalid: 'The directory must be an absolute path',
      dateRequired: 'Choose both a start date and an end date',
      rangeInvalid: 'The start date cannot be after the end date',
      rangeFuture: 'The end date cannot be after today',
      pickFailed: 'Could not open the directory picker',
      configHint: 'Changing the date or code directory refreshes the scan automatically',
      expectedFile: 'Expected file',
      scannedRepos: 'Scanned {n} repositories',
      overwrite: 'The same filename already exists and will be overwritten',
      scanRange: 'Scanned range',
      copyPath: 'Copy path',
      copied: 'Copied',
      copyBody: 'Copy report',
      copyFailed: 'Copy failed; select the text manually',
      scanning: 'Scanning Git commits…',
      scanHint: 'Reading the Git repositories below the selected directory.',
      scanFailed: 'Scan failed',
      scanFailedHint: 'Check that the directory exists and contains Git repositories, then try again.',
      noCommits: 'No commits by you in this range',
      noCommitsHint: 'Adjust the dates or code directory, or check your Git author settings.',
      projectList: 'Projects',
      projectMeta: '{commits} commits · {files} files',
      iterationLabel: 'Iteration name',
      iterationPlaceholder: 'Optional, e.g. Sprint 12',
      iterationHint: 'Projects with the same iteration name are grouped under it; blank projects stay as they are.',
      editName: 'Edit project name',
      namePlaceholder: 'Project name; leave blank to restore the directory name',
      saveName: 'Save',
      savingName: 'Saving…',
      cancelName: 'Cancel',
      bulkIterationLabel: 'Set iteration for all projects',
      bulkIterationPlaceholder: 'Enter an iteration name for every project',
      applyAll: 'Apply to all',
      warnings: 'Some repositories could not be read',
      idleTitle: 'Your report preview appears here',
      idleHint: 'Generate to collect commits, draft with the current default model, and write into the selected export directory.',
      resultTitle: 'Report generated',
      resultPath: 'File path',
      replaced: 'Existing file overwritten',
      preview: 'Preview',
      chars: 'chars',
      errorTitle: 'Something went wrong',
      retry: 'Retry',
      generatedAt: 'Generated',
      emptyReport: 'The model returned no content. Try again.',
    }

    const CSS = `
.wr-page {
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
  height: 100%;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
}
.wr-page *, .wr-page *::before, .wr-page *::after { box-sizing: border-box; }
.wr-shell {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  padding: 28px clamp(20px, 4vw, 48px) 64px;
}
.wr-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
}
.wr-head-copy { min-width: 0; }
.wr-eyebrow {
  margin-bottom: 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.12em;
}
.wr-title {
  margin: 0;
  font-size: 28px;
  line-height: 1.25;
  font-weight: 650;
  letter-spacing: -0.01em;
}
.wr-sub {
  max-width: 560px;
  margin: 8px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 1.7;
}
.wr-head-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  padding-top: 18px;
}
.wr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 34px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 8px;
  font: inherit;
  font-size: 13px;
  font-weight: 550;
  white-space: nowrap;
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease, opacity 120ms ease;
}
.wr-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.wr-btn-primary {
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary));
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base));
}
.wr-btn-primary:not(:disabled):hover {
  background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary));
}
.wr-btn-ghost {
  border-color: var(--dsw-alias-border-l2);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}
.wr-btn-ghost:not(:disabled):hover {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
}
.wr-btn-small { height: 28px; padding: 0 10px; font-size: 12px; }
.wr-config {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 20px;
  padding: 14px 16px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.wr-config-row { display: flex; align-items: flex-end; flex-wrap: wrap; gap: 10px; }
.wr-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.wr-field-grow { flex: 1; min-width: 220px; }
.wr-field-label { color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wr-input {
  height: 32px;
  min-width: 0;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 7px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
}
.wr-input:focus {
  border-color: var(--dsw-alias-brand-primary);
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 0;
}
.wr-input-date { width: 148px; }
.wr-input-path { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
.wr-date-arrow { padding-bottom: 9px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.wr-config-note { margin-left: auto; padding-bottom: 9px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wr-config-foot {
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  padding-top: 10px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.wr-config-foot span,
.wr-config-foot .wr-warning { margin-top: 0; }
.wr-config-foot code {
  min-width: 0;
  overflow-wrap: anywhere;
}
.wr-config-foot .wr-warning { margin-top: 0; }
.wr-config-foot code {
  color: var(--dsw-alias-label-primary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
}
.wr-error {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 16px;
  padding: 12px 14px;
  border: 1px solid var(--dsw-alias-state-error-primary);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 1.6;
}
.wr-error strong { flex: none; color: var(--dsw-alias-state-error-primary); }
.wr-error span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.wr-error .wr-btn { flex: none; }
.wr-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-top: 20px;
}
.wr-metric {
  min-width: 0;
  padding: 14px 16px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
}
.wr-metric-label { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.wr-metric-value {
  margin-top: 6px;
  font-size: 22px;
  line-height: 1.2;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.wr-metric-value.wr-metric-lines { font-size: 15px; line-height: 1.45; }
.wr-metric-hint { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wr-section { margin-top: 28px; }
.wr-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}
.wr-section-title { font-size: 13px; font-weight: 600; }
.wr-section-note { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.wr-projects {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.wr-project {
  min-width: 0;
  padding: 12px 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
}
.wr-project-name {
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 550;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wr-project-name-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.wr-project-name-row .wr-project-name { flex: 1; min-width: 0; }
.wr-project-name-input { flex: 1; min-width: 0; height: 28px; font-size: 12px; font-weight: 550; }
.wr-icon-btn {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.wr-icon-btn:not(:disabled):hover {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
}
.wr-icon-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.wr-project-meta { margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wr-project-iteration {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}
.wr-project-iteration-label { flex: none; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wr-project-iteration .wr-input { flex: 1; width: 100%; min-width: 0; height: 28px; font-size: 11px; }
.wr-iteration-hint { margin: 0 0 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wr-bulk-iteration { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: -4px 0 10px; }
.wr-bulk-iteration-label { flex: none; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wr-bulk-iteration .wr-input { flex: 1; min-width: 180px; height: 30px; font-size: 12px; }
.wr-card {
  margin-top: 20px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.wr-loading { display: flex; align-items: center; gap: 10px; padding: 20px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
.wr-spinner {
  width: 14px;
  height: 14px;
  flex: none;
  border: 2px solid var(--dsw-alias-border-l2);
  border-top-color: var(--dsw-alias-brand-primary);
  border-radius: 50%;
  animation: wr-spin 720ms linear infinite;
}
@keyframes wr-spin { to { transform: rotate(360deg); } }
.wr-idle {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 24px;
  text-align: center;
}
.wr-idle-icon { color: var(--dsw-alias-label-secondary); opacity: 0.7; }
.wr-idle h2 { margin: 14px 0 0; font-size: 14px; font-weight: 550; }
.wr-idle p { max-width: 460px; margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.7; }
.wr-success-dot {
  width: 8px;
  height: 8px;
  flex: none;
  border-radius: 50%;
  background: var(--dsw-alias-state-success-primary);
}
.wr-result { overflow: hidden; }
.wr-result-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.wr-result-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 13px;
  font-weight: 550;
}
.wr-result-title code {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wr-result-actions { display: flex; flex: none; gap: 6px; }
.wr-path-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.wr-path-row code {
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wr-preview-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 12px 16px 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.wr-preview {
  max-height: 520px;
  margin: 0;
  padding: 12px 16px 18px;
  overflow: auto;
  color: var(--dsw-alias-label-primary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.85;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.wr-footnote { margin-top: 12px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.6; }
.wr-scan-range { margin-top: 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wr-warning { margin-top: 12px; color: var(--dsw-alias-state-warn-primary); font-size: 11px; line-height: 1.6; }
@media (max-width: 720px) {
  .wr-shell { padding-top: 20px; }
  .wr-head { flex-direction: column; gap: 14px; }
  .wr-head-actions { width: 100%; padding-top: 0; }
  .wr-head-actions .wr-btn { flex: 1; }
  .wr-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .wr-projects { grid-template-columns: minmax(0, 1fr); }
  .wr-result-head { align-items: flex-start; flex-direction: column; }
  .wr-config-note { width: 100%; margin-left: 0; padding-bottom: 0; }
  .wr-field-grow { min-width: 100%; }
  .wr-input-date { width: 100%; }
  .wr-field { flex: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .wr-spinner { animation: none; }
}
`

    /**
     * Fetch a JSON route and surface the server's error message.
     * @param {string} url
     * @param {RequestInit} [init]
     */
    async function requestJson(url, init) {
      const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...init })
      const text = await response.text()
      let payload = {}
      if (text) {
        try {
          payload = JSON.parse(text)
        } catch {
          payload = {}
        }
      }
      if (!response.ok) {
        throw new Error(payload.error || `请求失败（HTTP ${response.status}）`)
      }
      return payload
    }

    /**
     * Resolve one dictionary key; the bound translator is stable for the plugin.
     * @param {(key: string) => string} t
     * @param {string} key
     * @param {Record<string, string | number>} [params]
     */
    function translate(t, key, params) {
      let value = t(key)
      if (!params) return value
      for (const [name, replacement] of Object.entries(params)) {
        value = value.split(`{${name}}`).join(String(replacement))
      }
      return value
    }

    /** Sidebar launcher glyph. */
    function SidebarIcon({ size = 16 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block' },
      },
      h('path', {
        d: 'M6.4 3.75h7.3l4 4v12.5H6.4z',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinejoin: 'round',
      }),
      h('path', {
        d: 'M13.4 3.9v4.2h4.1',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinejoin: 'round',
      }),
      h('path', {
        d: 'M9.2 11.4h5.6M9.2 14.4h5.6M9.2 17.4h3.3',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
      }))
    }

    /** Pencil glyph for editing a project heading. */
    function PencilIcon() {
      return h('svg', {
        width: 14,
        height: 14,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block' },
      },
      h('path', {
        d: 'M4 20h4l10.4-10.4a2.1 2.1 0 0 0-3-3L5 17v3Z',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinejoin: 'round',
      }),
      h('path', {
        d: 'm13.4 6.6 3 3',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
      }))
    }

    /** Empty-state glyph. */
    function EmptyIcon() {
      return h('svg', {
        width: 40,
        height: 40,
        viewBox: '0 0 40 40',
        fill: 'none',
        'aria-hidden': true,
      },
      h('rect', {
        x: 8.5, y: 5.5, width: 23, height: 29, rx: 4,
        stroke: 'currentColor', strokeWidth: 1.5,
      }),
      h('path', {
        d: 'M14 14h12M14 20h12M14 26h7',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
      }))
    }

    const ROOT_STORAGE_KEY = 'dsh-weekly-report.root'
    const OUTPUT_STORAGE_KEY = 'dsh-weekly-report.output'

    /**
     * Format a Date as a local YYYY-MM-DD key.
     * @param {Date} date
     */
    function dateKey(date) {
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${date.getFullYear()}-${month}-${day}`
    }

    function todayKey() {
      return dateKey(new Date())
    }

    function mondayKey() {
      const date = new Date()
      date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
      return dateKey(date)
    }

    /**
     * Read one persisted directory, falling back to the default.
     * @param {string} key
     * @param {string} fallback
     */
    function readStored(key, fallback) {
      try {
        const value = window.localStorage.getItem(key)
        return value && value.trim() ? value.trim() : fallback
      } catch {
        return fallback
      }
    }

    /**
     * The main-panel view.
     * @param {{ t: (key: string) => string, pickDirectory?: () => Promise<string | null> }} props
     */
    function WeeklyReportView({ t, pickDirectory }) {
      const today = todayKey()
      const [start, setStart] = useState(() => mondayKey())
      const [end, setEnd] = useState(() => todayKey())
      const [root, setRoot] = useState(() => readStored(ROOT_STORAGE_KEY, ''))
      const [outputDir, setOutputDir] = useState(() => readStored(OUTPUT_STORAGE_KEY, ''))
      const [rootDraft, setRootDraft] = useState(root)
      const [outputDraft, setOutputDraft] = useState(outputDir)
      const [iterations, setIterations] = useState({})
      const [bulkIteration, setBulkIteration] = useState('')
      const [editingName, setEditingName] = useState('')
      const [nameDraft, setNameDraft] = useState('')
      const [savingName, setSavingName] = useState('')
      const [picking, setPicking] = useState('')
      const [scanState, setScanState] = useState('loading')
      const [summary, setSummary] = useState(null)
      const [result, setResult] = useState(null)
      const [generating, setGenerating] = useState(false)
      const [error, setError] = useState('')
      const [pathError, setPathError] = useState('')
      const [errorRetry, setErrorRetry] = useState(null)
      const [copied, setCopied] = useState('')
      const copyTimer = useRef(null)
      const requestSeq = useRef(0)

      useEffect(() => () => {
        if (copyTimer.current) clearTimeout(copyTimer.current)
      }, [])

      useEffect(() => {
        setRootDraft(root)
        try {
          window.localStorage.setItem(ROOT_STORAGE_KEY, root)
        } catch {
          // Private-mode storage failures must not break the page.
        }
      }, [root])

      useEffect(() => {
        setOutputDraft(outputDir)
        try {
          window.localStorage.setItem(OUTPUT_STORAGE_KEY, outputDir)
        } catch {
          // Private-mode storage failures must not break the page.
        }
      }, [outputDir])

      const rangeError = !start || !end
        ? t('dateRequired')
        : start > end
          ? t('rangeInvalid')
          : end > today
            ? t('rangeFuture')
            : ''

      const load = useCallback(async (force) => {
        const seq = ++requestSeq.current
        setScanState('loading')
        setError('')
        setErrorRetry(null)
        try {
          const data = await requestJson(SUMMARY_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ root, outputDir, start, end, refresh: force === true }),
          })
          if (seq !== requestSeq.current) return
          setSummary(data)
          setResult(null)
          setScanState('ready')
          if (!root && data.root) setRoot(data.root)
          if (!outputDir && data.outputDir) setOutputDir(data.outputDir)
        } catch (reason) {
          if (seq !== requestSeq.current) return
          setSummary(null)
          setResult(null)
          setError(reason instanceof Error ? reason.message : String(reason))
          setErrorRetry('scan')
          setScanState('error')
        }
      }, [root, outputDir, start, end])

      useEffect(() => {
        if (rangeError) {
          setSummary(null)
          setResult(null)
          setScanState('idle')
          return undefined
        }
        const timer = window.setTimeout(() => { void load(false) }, 300)
        return () => window.clearTimeout(timer)
      }, [load, rangeError])

      const generate = useCallback(async () => {
        if (generating || rangeError || pathError || !summary || summary.totals.commits === 0) return
        setGenerating(true)
        setError('')
        setErrorRetry(null)
        setResult(null)
        try {
          const data = await requestJson(GENERATE_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ root, outputDir, start, end, refresh: false, iterations }),
          })
          setSummary(data)
          setResult(data)
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : String(reason))
          setErrorRetry('generate')
        } finally {
          setGenerating(false)
        }
      }, [generating, rangeError, pathError, summary, root, outputDir, start, end, iterations])

      const copy = useCallback(async (text, key) => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(key)
          if (copyTimer.current) clearTimeout(copyTimer.current)
          copyTimer.current = window.setTimeout(() => setCopied(''), 1600)
        } catch {
          setError(t('copyFailed'))
          setErrorRetry(null)
        }
      }, [t])

      const commitPath = useCallback((kind) => {
        const draft = (kind === 'root' ? rootDraft : outputDraft).trim()
        if (!draft) {
          if (kind === 'root') setRootDraft(root)
          else setOutputDraft(outputDir)
          return
        }
        const absolute = draft.startsWith('/') || draft === '~' || draft.startsWith('~/')
        if (!absolute) {
          setPathError(t('pathInvalid'))
          setErrorRetry(null)
          return
        }
        setPathError('')
        setError('')
        setErrorRetry(null)
        if (kind === 'root') {
          if (draft !== root) setScanState('loading')
          setRoot(draft)
        } else setOutputDir(draft)
      }, [rootDraft, outputDraft, root, outputDir, t])

      const chooseDirectory = useCallback(async (kind) => {
        if (!pickDirectory) {
          setError(t('pickFailed'))
          setErrorRetry(null)
          return
        }
        setPicking(kind)
        setError('')
        setPathError('')
        setErrorRetry(null)
        try {
          const picked = await pickDirectory()
          if (!picked) return
          if (kind === 'root') {
            if (picked !== root) setScanState('loading')
            setRoot(picked)
          } else setOutputDir(picked)
        } catch {
          setError(t('pickFailed'))
          setErrorRetry(null)
        } finally {
          setPicking('')
        }
      }, [pickDirectory, t])

      const totals = summary && summary.totals
      const empty = totals && totals.commits === 0
      const expectedFile = end ? `${end}-周报.md` : '—'
      const scanRange = summary ? `${summary.week.start} 至 ${summary.week.end}` : ''
      const lines = totals
        ? `+${Number(totals.additions).toLocaleString()} / -${Number(totals.deletions).toLocaleString()}`
        : ''
      const busy = generating || picking !== ''
      const shownError = rangeError || pathError || error

      const saveProjectName = async (project) => {
        if (savingName) return
        const nextName = nameDraft.replace(/\s+/g, ' ').trim()
        if (nextName === project.name) {
          setEditingName('')
          setNameDraft('')
          return
        }
        setSavingName(project.id)
        setError('')
        setErrorRetry(null)
        try {
          const data = await requestJson(ALIAS_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ repo: project.repo, name: nextName }),
          })
          setSummary(previous => previous
            ? {
                ...previous,
                projects: previous.projects.map(item => item.id === project.id
                  ? { ...item, name: data.name }
                  : item),
              }
            : previous)
          setResult(null)
          setEditingName('')
          setNameDraft('')
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : String(reason))
          setErrorRetry(null)
        } finally {
          setSavingName('')
        }
      }

      const applyBulkIteration = () => {
        if (busy || !summary) return
        const name = bulkIteration.replace(/\s+/g, ' ').trim()
        const next = {}
        if (name) {
          for (const project of summary.projects) next[project.id] = name
        }
        setIterations(next)
        setBulkIteration(name)
        setResult(null)
        setError('')
        setErrorRetry(null)
      }

      return h('div', { className: 'wr-page', 'aria-busy': busy ? 'true' : 'false' },
        h('style', null, CSS),
        h('div', { className: 'wr-shell' },
          h('header', { className: 'wr-head' },
            h('div', { className: 'wr-head-copy' },
              h('div', { className: 'wr-eyebrow' }, t('eyebrow')),
              h('h1', { className: 'wr-title' }, t('title')),
              h('p', { className: 'wr-sub' }, t('subtitle')),
            ),
            h('div', { className: 'wr-head-actions' },
              h('button', {
                type: 'button',
                className: 'wr-btn wr-btn-ghost',
                onClick: () => load(true),
                disabled: busy || rangeError || pathError || scanState === 'loading',
              }, scanState === 'loading' ? t('refreshing') : t('refresh')),
              h('button', {
                type: 'button',
                className: 'wr-btn wr-btn-primary',
                onClick: generate,
                disabled: busy || rangeError || pathError || scanState !== 'ready' || !summary || empty,
              }, generating ? t('generating') : result ? t('regenerate') : t('generate')),
            ),
          ),

          h('section', { className: 'wr-config', 'aria-label': t('title') },
            h('div', { className: 'wr-config-row' },
              h('label', { className: 'wr-field' },
                h('span', { className: 'wr-field-label' }, t('startDate')),
                h('input', {
                  type: 'date',
                  className: 'wr-input wr-input-date',
                  value: start,
                  max: end || today,
                  'aria-label': t('startDate'),
                  onChange: event => { setStart(event.target.value); setPathError(''); setScanState('loading') },
                  disabled: busy,
                }),
              ),
              h('span', { className: 'wr-date-arrow', 'aria-hidden': 'true' }, '→'),
              h('label', { className: 'wr-field' },
                h('span', { className: 'wr-field-label' }, t('endDate')),
                h('input', {
                  type: 'date',
                  className: 'wr-input wr-input-date',
                  value: end,
                  max: today,
                  min: start || undefined,
                  'aria-label': t('endDate'),
                  onChange: event => { setEnd(event.target.value); setPathError(''); setScanState('loading') },
                  disabled: busy,
                }),
              ),
              h('span', { className: 'wr-config-note' }, t('configHint')),
            ),
            h('div', { className: 'wr-config-row' },
              h('label', { className: 'wr-field wr-field-grow' },
                h('span', { className: 'wr-field-label' }, t('codeDir')),
                h('input', {
                  type: 'text',
                  className: 'wr-input wr-input-path',
                  value: rootDraft,
                  placeholder: t('dirPlaceholder'),
                  spellCheck: false,
                  'aria-label': t('codeDir'),
                  onChange: event => { setRootDraft(event.target.value); setPathError('') },
                  onBlur: () => commitPath('root'),
                  onKeyDown: event => { if (event.key === 'Enter') event.currentTarget.blur() },
                  disabled: busy,
                }),
              ),
              h('button', {
                type: 'button',
                className: 'wr-btn wr-btn-ghost wr-btn-small',
                'aria-label': `${t('choose')} ${t('codeDir')}`,
                onClick: () => chooseDirectory('root'),
                disabled: busy,
              }, picking === 'root' ? t('picking') : t('choose')),
              h('span', { className: 'wr-config-note' }, t('sourceHint')),
            ),
            h('div', { className: 'wr-config-row' },
              h('label', { className: 'wr-field wr-field-grow' },
                h('span', { className: 'wr-field-label' }, t('exportDir')),
                h('input', {
                  type: 'text',
                  className: 'wr-input wr-input-path',
                  value: outputDraft,
                  placeholder: t('dirPlaceholder'),
                  spellCheck: false,
                  'aria-label': t('exportDir'),
                  onChange: event => { setOutputDraft(event.target.value); setPathError('') },
                  onBlur: () => commitPath('output'),
                  onKeyDown: event => { if (event.key === 'Enter') event.currentTarget.blur() },
                  disabled: busy,
                }),
              ),
              h('button', {
                type: 'button',
                className: 'wr-btn wr-btn-ghost wr-btn-small',
                'aria-label': `${t('choose')} ${t('exportDir')}`,
                onClick: () => chooseDirectory('output'),
                disabled: busy,
              }, picking === 'output' ? t('picking') : t('choose')),
              h('span', { className: 'wr-config-note' }, t('exportHint')),
            ),
            h('div', { className: 'wr-config-foot' },
              h('span', null, t('expectedFile'), ' ', h('code', null, expectedFile)),
              summary && summary.fileExists && h('span', { className: 'wr-warning' }, t('overwrite')),
              h('span', null, t('exportDir'), ' ', h('code', null, outputDir)),
            ),
          ),

          shownError && h('div', { className: 'wr-error', role: 'alert' },
            h('strong', null, t('errorTitle')),
            h('span', null, shownError),
            errorRetry && !rangeError && !pathError && h('button', {
              type: 'button',
              className: 'wr-btn wr-btn-ghost wr-btn-small',
              onClick: () => { errorRetry === 'generate' ? generate() : load(true) },
              disabled: busy,
            }, t('retry')),
          ),

          scanState === 'loading' && h('div', { className: 'wr-card wr-loading', role: 'status' },
            h('span', { className: 'wr-spinner' }),
            h('span', null, t('scanning')),
          ),

          scanState === 'error' && !summary && h('div', { className: 'wr-card wr-idle' },
            h('div', { className: 'wr-idle-icon' }, h(EmptyIcon)),
            h('h2', null, t('scanFailed')),
            h('p', null, t('scanFailedHint')),
          ),

          summary && h('section', { className: 'wr-metrics' },
            h('div', { className: 'wr-metric' },
              h('div', { className: 'wr-metric-label' }, t('commits')),
              h('div', { className: 'wr-metric-value' }, Number(totals.commits).toLocaleString()),
              h('div', { className: 'wr-metric-hint' }, t('commitsHint')),
            ),
            h('div', { className: 'wr-metric' },
              h('div', { className: 'wr-metric-label' }, t('projects')),
              h('div', { className: 'wr-metric-value' }, Number(totals.projects).toLocaleString()),
              h('div', { className: 'wr-metric-hint' }, t('projectsHint')),
            ),
            h('div', { className: 'wr-metric' },
              h('div', { className: 'wr-metric-label' }, t('files')),
              h('div', { className: 'wr-metric-value' }, Number(totals.files).toLocaleString()),
              h('div', { className: 'wr-metric-hint' }, t('filesHint')),
            ),
            h('div', { className: 'wr-metric' },
              h('div', { className: 'wr-metric-label' }, t('lines')),
              h('div', { className: 'wr-metric-value wr-metric-lines' }, lines),
              h('div', { className: 'wr-metric-hint' }, t('linesHint')),
            ),
          ),

          summary && h('div', { className: 'wr-scan-range' }, `${t('scanRange')}：${scanRange} · ${translate(t, 'scannedRepos', { n: summary.repositories })}`),

          summary && !empty && summary.projects.length > 0 && h('section', { className: 'wr-section' },
            h('div', { className: 'wr-section-head' },
              h('span', { className: 'wr-section-title' }, t('projectList')),
              h('span', { className: 'wr-section-note' }, `${summary.projects.length} ${t('projects')}`),
            ),
            h('div', { className: 'wr-bulk-iteration' },
              h('label', {
                className: 'wr-bulk-iteration-label',
                htmlFor: 'wr-bulk-iteration',
              }, t('bulkIterationLabel')),
              h('input', {
                id: 'wr-bulk-iteration',
                type: 'text',
                className: 'wr-input',
                value: bulkIteration,
                placeholder: t('bulkIterationPlaceholder'),
                maxLength: 120,
                spellCheck: false,
                disabled: busy,
                onChange: event => setBulkIteration(event.target.value),
                onKeyDown: event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    applyBulkIteration()
                  }
                },
              }),
              h('button', {
                type: 'button',
                className: 'wr-btn wr-btn-ghost wr-btn-small',
                onClick: applyBulkIteration,
                disabled: busy,
              }, t('applyAll')),
            ),
            h('div', { className: 'wr-iteration-hint' }, t('iterationHint')),
            h('div', { className: 'wr-projects' },
              ...summary.projects.map(project => h('div', {
                key: project.id,
                className: 'wr-project',
              },
              editingName === project.id
                ? h('div', { className: 'wr-project-name-row' },
                    h('input', {
                      type: 'text',
                      className: 'wr-input wr-project-name-input',
                      value: nameDraft,
                      placeholder: project.repo || t('namePlaceholder'),
                      'aria-label': t('editName'),
                      title: t('namePlaceholder'),
                      maxLength: 120,
                      spellCheck: false,
                      autoFocus: true,
                      disabled: savingName === project.id,
                      onFocus: event => event.currentTarget.select(),
                      onChange: event => setNameDraft(event.target.value),
                      onKeyDown: event => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          void saveProjectName(project)
                        } else if (event.key === 'Escape') {
                          setEditingName('')
                          setNameDraft('')
                        }
                      },
                    }),
                    h('button', {
                      type: 'button',
                      className: 'wr-btn wr-btn-ghost wr-btn-small',
                      onClick: () => { void saveProjectName(project) },
                      disabled: savingName === project.id,
                    }, savingName === project.id ? t('savingName') : t('saveName')),
                    h('button', {
                      type: 'button',
                      className: 'wr-btn wr-btn-ghost wr-btn-small',
                      onClick: () => { setEditingName(''); setNameDraft('') },
                      disabled: savingName === project.id,
                    }, t('cancelName')),
                  )
                : h('div', { className: 'wr-project-name-row' },
                    h('div', { className: 'wr-project-name' }, project.name),
                    h('button', {
                      type: 'button',
                      className: 'wr-icon-btn',
                      title: t('editName'),
                      'aria-label': `${t('editName')}：${project.name}`,
                      disabled: busy,
                      onClick: () => {
                        setEditingName(project.id)
                        setNameDraft(project.name)
                        setError('')
                        setErrorRetry(null)
                      },
                    }, h(PencilIcon)),
                  ),
              h('div', { className: 'wr-project-meta' }, translate(t, 'projectMeta', {
                commits: project.commits,
                files: projectionFiles(project),
              })),
              h('label', { className: 'wr-project-iteration' },
                h('span', { className: 'wr-project-iteration-label' }, t('iterationLabel')),
                h('input', {
                  type: 'text',
                  className: 'wr-input',
                  value: iterations[project.id] || '',
                  placeholder: t('iterationPlaceholder'),
                  'aria-label': `${project.name} ${t('iterationLabel')}`,
                  maxLength: 120,
                  spellCheck: false,
                  disabled: busy,
                  onChange: event => {
                    const value = event.target.value
                    setIterations(previous => {
                      const next = { ...previous }
                      if (value) next[project.id] = value
                      else delete next[project.id]
                      return next
                    })
                    setResult(null)
                  },
                }),
              ),
              )),
            ),
          ),

          summary && empty && h('div', { className: 'wr-card wr-idle' },
            h('div', { className: 'wr-idle-icon' }, h(EmptyIcon)),
            h('h2', null, t('noCommits')),
            h('p', null, t('noCommitsHint')),
          ),

          summary && summary.warnings && summary.warnings.length > 0 && h('div', { className: 'wr-warning' },
            `${t('warnings')}：${summary.warnings.map(item => `${item.project}（${String(item.message || '').slice(0, 120)}）`).join('；')}`,
          ),

          summary && !result && !empty && h('div', { className: 'wr-card wr-idle' },
            h('div', { className: 'wr-idle-icon' }, h(EmptyIcon)),
            h('h2', null, t('idleTitle')),
            h('p', null, t('idleHint')),
            h('p', { className: 'wr-footnote' }, `${t('exportDir')} ${outputDir}`),
          ),

          result && h('section', { className: 'wr-card wr-result' },
            h('div', { className: 'wr-result-head', 'aria-live': 'polite' },
              h('div', { className: 'wr-result-title' },
                h('span', { className: 'wr-success-dot' }),
                h('span', null, t('resultTitle')),
                h('code', null, result.fileName),
              ),
              h('div', { className: 'wr-result-actions' },
                h('button', {
                  type: 'button',
                  className: 'wr-btn wr-btn-ghost wr-btn-small',
                  onClick: () => copy(result.filePath, 'path'),
                }, copied === 'path' ? t('copied') : t('copyPath')),
                h('button', {
                  type: 'button',
                  className: 'wr-btn wr-btn-ghost wr-btn-small',
                  onClick: () => copy(result.markdown, 'body'),
                }, copied === 'body' ? t('copied') : t('copyBody')),
              ),
            ),
            h('div', { className: 'wr-path-row' },
              h('span', null, t('resultPath')),
              h('code', null, result.filePath),
            ),
            result.replaced && h('div', { className: 'wr-footnote', style: { padding: '0 16px' } }, t('replaced')),
            h('div', { className: 'wr-preview-head' },
              h('span', null, t('preview')),
              h('span', null, `${result.markdown.length.toLocaleString()} ${t('chars')}`),
            ),
            h('pre', { className: 'wr-preview' }, result.markdown),
          ),
        ),
      )
    }

    /**
     * A project's file count; falls back to zero for older responses.
     * @param {{ files?: number }} project
     */
    function projectionFiles(project) {
      return Number(project.files || 0).toLocaleString()
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'weekly-report: dictionaries')
        const t = ctx.locale.bind(NS)
        const pickDirectory = () => ctx.uiWorkspace.pickDirectory()

        ctx.slots.inject('sidebar', function* () {
          yield ctx.slots.register({
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 20,
            label: () => t('title'),
          }, SidebarIcon)
        })

        ctx.slots.inject('main', function* () {
          yield ctx.slots.register({
            name: 'main',
            key: PANEL_ID,
          }, () => h(WeeklyReportView, { t, pickDirectory }))
        })
      },
    }
  },
})
