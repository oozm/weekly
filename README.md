# dsh-weekly-report

[中文](README.md) | [English](README.en.md)

一个 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web GUI 插件：按日期范围汇总 Git 提交，使用当前 profile 的默认模型生成中文周报，并保存为 Markdown。

## 功能

- 左侧栏「周报」入口（文档图标），主面板提供完整页面
- 日期范围选择，默认本周一至今日
- 代码目录选择，默认 `~/Desktop`，向下最多扫描 3 层 Git 仓库
- 导出目录选择，默认 `~/Desktop`
- 生成前展示提交、项目、文件、代码行统计
- 可在项目明细中为每个项目填写迭代名称；名称相同的项目归到同一迭代标题下，留空的项目保持原格式
- 项目名称旁有铅笔图标，可直接修改并保存到本地 `aliases.json`；迭代名称可一次「应用到全部」
- Markdown 正文预览、复制文件路径、复制正文
- 同名文件覆盖前提示
- 同一能力通过 `weekly_report` Agent 工具提供
- 模型输出被截断时拒绝写盘，不会生成半截周报

## 环境要求

- DeepSeek Harness `>= 0.2.2-rc.5`
- `git` 在 `PATH` 中可用
- 当前 DSH profile 已配置默认模型

## 本地安装

```bash
git clone https://github.com/oozm/weekly.git
```

在 DSH 中打开 **Plugins → Add plugin**，选择克隆下来的目录。插件没有第三方运行时依赖。

## 从插件市场安装

插件通过 **plugin market index** 分发，不发布到 npm。

1. 将仓库推送到公开的 HTTPS Git 托管平台。
2. 生成固定到当前 commit 的市场索引：

   ```bash
   node scripts/build-index.mjs --repo https://github.com/oozm/weekly
   ```

3. 提交并推送 `market/index.json` 和 `icon.svg`。
4. 在 DSH 中打开 **Plugins → Discover → Add index source**，填入索引的 raw HTTPS 地址：

   ```text
   https://raw.githubusercontent.com/oozm/weekly/main/market/index.json
   ```

5. 在 Discover 中搜索「周报」并安装。

索引会固定到具体 commit。发布新版本后需要重新生成并提交索引。

## 使用

1. 在左侧栏点击「周报」。
2. 选择开始日期和结束日期；结束日期不能晚于今天。
3. 选择代码目录和导出目录，也可以直接输入绝对路径。
4. 可选：在「项目明细」里给每个项目填写迭代名称，或用「统一设置迭代名称」一次性应用到全部项目。填写相同名称的项目会归到同一个迭代标题下，留空的项目保持原格式。
5. 点击「生成周报」。
6. 检查预览；文件保存为 `<结束日期>-周报.md`。

## 配置

页面中的目录选择保存在浏览器 `localStorage`：

- `dsh-weekly-report.root`
- `dsh-weekly-report.output`

项目名称是可选的。直接点击项目卡名称旁的铅笔图标即可修改，留空保存会恢复为 Git 仓库目录名。修改会保存到 `index.js` 同级本地、不提交的 `aliases.json`：

```json
{
  "my-repo": "我的项目"
}
```

`aliases.example.json` 是提交到仓库的模板。没有配置别名时直接使用 Git 仓库目录名。`aliases.json` 已被 `.gitignore` 忽略，内部项目名不会进入公开仓库。

Host 默认目录可以用环境变量覆盖：

- `WEEKLY_REPORT_ROOT`
- `WEEKLY_REPORT_OUTPUT`

## 隐私

插件在本地对所选目录执行 `git log`。为生成周报，提交标题和改动文件路径会发送给当前 DSH profile 配置的模型，不会发送到其他位置。如果所选目录包含不希望纳入周报的仓库，请在生成前调整代码目录。

## 开发

```bash
node --check index.js
node --check client.js
node --check report-core.js
```

周报采集器只依赖 Node 内置模块。

## 许可证

MIT
