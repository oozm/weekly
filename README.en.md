# dsh-weekly-report

[中文](README.md) | [English](README.en.md)

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web GUI plugin that collects your Git commits for a selected date range, drafts a Chinese weekly report with the profile's default model, and saves it as Markdown.

## Features

- Left-sidebar **周报** entry (document icon) with a full main-panel page
- Date range selection; defaults to this Monday through today
- Code directory picker; defaults to `~/Desktop`, scans up to 3 levels for Git repositories
- Export directory picker; defaults to `~/Desktop`
- Commit, project, file, and line statistics before generating
- An optional iteration name per project in the project list; projects with the same name share one iteration heading, and blank projects keep the original format
- A pencil icon beside each project name edits it and saves to the local `aliases.json`; one iteration name can be applied to every project
- Markdown preview, copy path, copy report
- Preflight warning when the target file already exists
- Same operation exposed as the `weekly_report` agent tool
- Truncated model output is rejected instead of being written

## Requirements

- DeepSeek Harness `>= 0.2.2-rc.5`
- `git` on `PATH`
- A configured default model in the current DSH profile

## Install from a local checkout

```bash
git clone https://github.com/oozm/weekly.git
```

In DSH open **Plugins → Add plugin** and choose the cloned directory. The plugin has no third-party runtime dependencies.

## Install from the plugin market

The plugin is distributed through a **plugin market index**, not the npm registry.

1. Publish this repository to a public HTTPS Git host.
2. Generate the index pinned to the current commit:

   ```bash
   node scripts/build-index.mjs --repo https://github.com/oozm/weekly
   ```

3. Commit and push `market/index.json` plus `icon.svg`.
4. In DSH open **Plugins → Discover → Add index source** and enter the raw HTTPS URL of `market/index.json`, for example:

   ```text
   https://raw.githubusercontent.com/oozm/weekly/main/market/index.json
   ```

5. Install **Weekly report** from Discover.

The index pins an exact commit. Regenerate and commit it whenever you release a new version.

## Usage

1. Open **周报** in the left sidebar.
2. Choose the start and end dates. The end date cannot be later than today.
3. Choose the code directory and export directory, or type absolute paths.
4. Optionally enter an iteration name for each project under **项目明细**, or use **统一设置迭代名称** to apply one name to every project. Projects with the same name share one iteration heading; blank projects keep the original format.
5. Click **生成周报**.
6. Review the preview; the file is saved as `<end date>-周报.md`.

## Configuration

Most choices live in the page and are persisted in browser `localStorage`:

- `dsh-weekly-report.root`
- `dsh-weekly-report.output`

Repository display names are optional. Use the pencil icon beside a project name to rename it; saving an empty name restores the Git directory name. The edit is saved in a local, untracked `aliases.json` beside `index.js`:

```json
{
  "my-repo": "My project"
}
```

`aliases.example.json` is the committed template. Without an alias the repository directory name is used. `aliases.json` is ignored by Git so private project names do not enter the published repository.

Environment overrides for the host defaults:

- `WEEKLY_REPORT_ROOT`
- `WEEKLY_REPORT_OUTPUT`

## Privacy

The plugin runs `git log` locally against the selected directory. Commit subjects and changed file paths are sent to the model configured in your DSH profile to draft the report. Nothing is sent anywhere else. Review the selected directory before generating if it contains repositories you do not want included.

## Development

```bash
node --check index.js
node --check client.js
node --check report-core.js
```

The report collector depends only on Node built-ins.

## License

MIT
