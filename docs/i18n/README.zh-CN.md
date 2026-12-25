<a id="top"></a>
<div align="center">

<a href="#showcase">
  <img src="https://github.com/user-attachments/assets/21fc3fbd-015b-4cdd-820e-a95a9d1c8a3f" alt="ADE Mission Control v3.2.0 — Antigravity 专用 Linear 风格控制台与手机 App" width="100%" />
</a>

<br /><br />

<p>
  🌐 <a href="../../README.md">English</a> &nbsp;·&nbsp;
  <a href="./README.zh-HK.md">繁體中文（香港）</a> &nbsp;·&nbsp;
  <a href="./README.zh-TW.md">繁體中文（台灣）</a> &nbsp;·&nbsp;
  <strong>简体中文</strong> &nbsp;·&nbsp;
  <a href="./README.ja.md">日本語</a> &nbsp;·&nbsp;
  <a href="./README.ko.md">한국어</a> &nbsp;·&nbsp;
  <a href="./README.es.md">Español</a> &nbsp;·&nbsp;
  <a href="./README.de.md">Deutsch</a> &nbsp;·&nbsp;
  <a href="./README.fr.md">Français</a>
</p>

[![Version](https://img.shields.io/badge/version-3.2.0-5e6ad2?style=flat-square)](../../plugin.json)
[![Tests](https://img.shields.io/badge/red--team_suite-19%2F19_passing-22c55e?style=flat-square)](../../tests/ade_v3.test.mjs)
[![MCP Annotations](https://img.shields.io/badge/MCP_annotations-33%2F33_(9_ro_%C2%B7_6_dest_%C2%B7_18_mut)-5e6ad2?style=flat-square)](#why-ade)
[![Model Tools](https://img.shields.io/badge/model--visible_tools-1_only-22c55e?style=flat-square)](#why-ade)
[![Locales](https://img.shields.io/badge/i18n-9_locales_(en_default)-22c55e?style=flat-square)](#languages)
[![Phone App](https://img.shields.io/badge/Phone_App-iOS_%26_Android-22c55e?style=flat-square)](#phone-app)
[![PR Gate](https://img.shields.io/badge/PR_Gate-5_Gates_%C2%B7_Draft--Only-f59e0b?style=flat-square)](#ship-gates)

<br />

**[60 秒上手](#quickstart)** &nbsp;·&nbsp;
**[界面展示](#showcase)** &nbsp;·&nbsp;
**[为何选择 ADE](#why-ade)** &nbsp;·&nbsp;
**[架构与记忆](#architecture)** &nbsp;·&nbsp;
**[自定义 Bot](#custom-bots)** &nbsp;·&nbsp;
**[模型路由](#routing)** &nbsp;·&nbsp;
**[手机 App](#phone-app)** &nbsp;·&nbsp;
**[安装](#install)** &nbsp;·&nbsp;
**[FAQ](#faq)**

</div>

---

> **`/swarm` 跑得快；ADE 帮你治理、隔离、训练，再安全交付。**

**ADE Mission Control** 是专为 **Antigravity v2.43.1 + CLI v1.6.4 + Gemini Helium & Neon** 打造的本地优先、零膨胀治理层。它把混乱的多 Agent 编程变成清爽的 **Linear 风格 SaaS 工作台**，内置 **Grokbot 动态 SVG 头像**、**自选任务小队**、**自定义 Bot**、**人工确认 Cache-First 长期记忆**、**隔离 Git Worktree 泳道**，以及 **5 关 Draft-Only PR**。

> [!TIP]
> **新手一句话就能开干：** 锁定你的 `Main Goal`，先留在 **简易模式**（`1. 规划` → `2. 构建` → `3. 交付`），需要手动选 Bot、设置 `ownedFiles` 白名单或查看交接记录时，再展开 **`专业 / 高级`**。

---

<a id="quickstart"></a>
## 60 秒快速上手

无需复杂配置，3 步即可从一句话需求走到 Draft PR：

| 步骤 | 你要做什么 | ADE 自动帮你完成 |
| :---: | :--- | :--- |
| **1. 打开** | 输入 `打开 ADE Mission Control 并锁定我的 Main Goal` | 注册本地 Git 仓库，并在顶部固定单行 **Focus Lock** |
| **2. 派单** | 输入一句话，选择 `自动分配`、`修 Bug` 或 `加功能 / 改界面` | 自动分配给合适的 **Neon / Helium** Bot，在隔离 Git Worktree 泳道执行 |
| **3. 交付** | 打开 **审核** → 查看 **Visual Proof** 和 5 盏绿灯 → 点击 **创建 Draft PR** | 自动扫描密钥、核对 `ownedFiles` 与小任务清单，创建 **Draft-Only PR** |

### 4 个视图怎么选？

| 标签页 | 适用场景 | 日常操作 |
| :--- | :--- | :--- |
| **指挥室**（`主控指挥室`） | 派发任务／解除暂停 | 一句话派单、处理置顶“需要你”事项、一键全局暂停 |
| **审核**（`审核与发布`） | 审核已完成改动 | 查看 Visual Proof 截图、阅读 Unified Diff、点击 **退回重做** 或 **创建 Draft PR** |
| **Bot 队**（`Bot 团队总览`） | 编队与训练 Bot | 开关小队成员、创建 **自定义 Bot**、编辑 **`Memory (N)`** 规则 |
| **运维**（`高级工具`） | 诊断与清理 | 查看 Worktree 泳道、运行 harness 体检、清理孤儿泳道 |

### 一键复制常用指令

直接粘贴到 Antigravity 即可开始：

```text
打开 ADE Mission Control 并锁定我的 Main Goal
```

```text
修复刷新后计分归零的 Bug，补充回归测试并运行 verify
```

```text
优化手机结账页间距，截取桌面与手机双端截图验收，并准备 Draft PR
```

```text
使用 /ade-phone-boss 把我的语音笔记拆成 Main Goal 和小任务清单
```

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

<a id="showcase"></a>
## 界面展示

### 指挥室 — 深色与浅色主题
异常优先收件箱：顶部精简单行 **Focus Lock**、单行 **语音优先** 指令栏、置顶 **Needs You**（内置 **防空转** 解锁与可选规则记忆），完整深色／浅色配色一致。

<p align="center">
  <img src="https://github.com/user-attachments/assets/2fbde7f6-b6b4-406e-93e3-6ab2f3cf4ef0" alt="ADE Mission Control 深色主题全宽界面" width="100%" />
</p>

<details>
<summary><strong>预览浅色主题</strong></summary>
<p align="center">
  <img src="https://github.com/user-attachments/assets/874cab2f-79fc-42bf-8aff-e6cc73cb79b5" alt="ADE Mission Control 浅色主题全宽界面" width="100%" />
</p>
</details>

### 自选小队、自定义 Bot 与动态 Grokbot 头像
按仓库独立开关参与任务的内置或自定义 Bot（共 `12` 位：`9` 内置 + `3` 自定义）。创建专属 **Neon / Helium / Carbon / Hydrogen** 专家，附实时 **6 态 SVG 动画预览**（`idle`、`thinking`、`working`、`spin`、`paused`、`done`）与可编辑 **`Memory (N)`** 抽屉。

<p align="center">
  <img src="https://github.com/user-attachments/assets/f1092675-299d-49d4-ac33-618caf40dfa5" alt="Bot 团队 12 格全宽界面" width="100%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/8f2a2886-8da5-4cae-b750-d18c64918f31" alt="创建自定义 Bot 弹窗全宽界面" width="100%" />
</p>

### 3 秒完成 5 关 Draft PR（Visual Proof + 展开 Diff）
**发布队列** 会将全部绿灯的关卡折叠为精简状态栏，附上沙盒隔离的 **Visual Proof** 截图、可展开 **Unified Diff**，以及底部固定的 **退回重做 / 创建 Draft PR** 操作栏。

<p align="center">
  <img src="https://github.com/user-attachments/assets/3e4e179f-0ef0-470d-9dc1-5a75f386f312" alt="5 关发布队列与 Visual Proof 及 Unified Diff" width="100%" />
</p>

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

<a id="why-ade"></a>
## 为何 ADE 胜过裸用 `/swarm`？

| 能力 | 裸用 `/swarm`／临时 Agent | **ADE Mission Control v3.2.0** |
| :--- | :--- | :--- |
| **空闲 Context 开销** | 每轮注入数十个 schema | **仅暴露 1 个 model 工具**（`open_ade_control`）· 32 个 `APP_ONLY` |
| **AGY 2.43 自动模式** | 频繁弹出权限确认 | **33/33 MCP `annotations`**（`9` 只读 · `6` 破坏 · `18` 写入）；只读工具 **绝不写盘** |
| **失控循环消耗** | 失败步骤无限重试 | **防空转熔断器** 对真实 diff 内容做 hash，连续 2 次无进展即暂停 |
| **提前虚报完成** | 做一半就标记“已完成” | **小任务完成锁** 全部 `[x]` 前禁止标记 `verified` 或创建 PR |
| **跨 Bot Token 浪费** | 重复读仓或倾倒原始对话 | **共享 Repo Digest** ＋ **CJK 加权 `≤350` token 增量交接** |
| **Prompt Cache 稳定性** | 动态记忆打断 prefix cache | **Cache-First 排序**：Top-3 BM25 规则（`≤250t`）放在 **末尾** |
| **记忆防投毒** | 未核实输出自动写入 | **必须人工明确确认**（`humanConfirmed: true`，默认不勾选） |
| **密钥与分支安全** | 易泄漏 `.env` 或误触 `main` | **5 道硬关卡**（缺失 `origin/` fail-closed、扫描 rename 历史、**Draft-Only PR**） |

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

<a id="architecture"></a>
## 架构与 Cache-First 记忆

<p align="center">
  <img src="https://github.com/user-attachments/assets/68160562-bdc6-42fb-ac83-16c94e9ace27" alt="ADE 端到端架构与 Cache-First 记忆栈" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. PLAN (Neon)<br/>单句语音 / Focus Lock"] --> B["2. BUILD (Helium)<br/>Worktree + 双重锁"]
    B --> C["3. TRAIN (人工确认)<br/>BM25 Top-3 尾部记忆"]
    C --> D["4. SHIP (5 关)<br/>Draft-Only PR"]
    D --> E["人工审阅并合并"]
```

### Cache-First Prompt 编译器（`compileBotPromptBundle`）
将动态数据置于末尾，跨次派单保持高 Implicit Prompt Cache 命中率：

```text
[GUARDRAILS]     静态角色安全与防空转前缀
[BOT-PLAYBOOK]   静态 <=20 行守则（<=300 加权 token；阻断伪造标头）
[SHARED-DIGEST]  共享工作区摘要（含标头 <=150 加权 token）
[BOT-LESSONS]    动态 Top-3 BM25 人工确认规则（<=250 加权 token，已清洗）
[BOSS-DIRECTIVE] 当前任务、ownedFiles、增量交接、小任务（末尾）
```

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

<a id="custom-bots"></a>
## 自选小队、自定义 Bot 与记忆

- **Active Mission Squad**：按仓库持久化于 `<dataDir>/bots/squad.json`（配 `readJsonStrict` 防损坏）。新建自定义 Bot 自动入队；`role="auto"` 严格校验权限，阻止只读自定义审查者创建写入泳道。
- **自定义 Bot CRUD**：自选名称、专长、**Neon / Helium / Carbon / Hydrogen** 路由、**Worktree 写入者 / 只读审查者**、轮廓（`visor` / `round` / `box` / `antenna` / `crown` / `shield`）、9 色主题，以及静态 `playbook.md`（**≤20 行 / `≤300` 加权 token**）。
- **人工确认记忆（`lib/bot_memory.mjs`）**：未验证的 Agent 输出 **绝不会** 自动保存。仅在 **防空转解锁** 或 **退回重做** 时主动勾选 **“记住这条规则”**（默认不勾选），才会写入 `<dataDir>/bots/<bot-id>/lessons.md`。随时在 **`Memory (N)`** 查看、编辑、删除或导出 `.md`，手动编辑的页脚注释也会保留。

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

<a id="routing"></a>
## Neon / Helium 路由与 9 位专职 Bot

| Bot 角色 | 路由（回退） | 权限 | 4 步工作流 |
| :--- | :---: | :---: | :--- |
| **主控总工程师** | `neon` (`pro`) | 控制 | 锁定目标 → 拆分无重叠文件 → 派发团队 → 终审拍板 |
| **架构拆片 Bot** | `neon` (`pro`) | 只读 | 梳理 caller → 锁定接口契约 → 划分 `ownedFiles` → `≤350t` 交接 |
| **实现工程师 Bot** | `helium` (`flash`) | Worktree | 创建泳道 → 读摘要 → 清小任务 → 通过 `verify` |
| **除错猎人 Bot** | `helium` (`flash`) | Worktree | 复现根因 → 写失败测试 → 精准修复 → 通过 `verify` |
| **界面视觉 Bot** | `neon` (`pro`) | Worktree | 对齐 token → 优化层级 → 无障碍动效 → 双视口审查 |
| **测试守门 Bot** | `helium` (`flash`) | Worktree | 扫描边界路径 → 竞态/失败测试 → 全套测试 → 不削弱断言 |
| **红队盲审 Bot** | `neon` (`pro` · `carbon`) | 只读 | 盲读 `git diff` → 安全审计 → 核验测试 → `APPROVE`/`REJECT` |
| **效能省流 Bot** | `hydrogen` (`flash_lite`) | Worktree | 测量基线 → 精简冗余与摘要 → 提速 → 基准对比 |
| **发布文档 Bot** | `hydrogen` (`flash_lite`) | 控制 | 密钥扫描 → 更新日志与文档 → 通过 5 关 → **Draft-Only PR** |

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

<a id="phone-app"></a>
## Antigravity 手机 App 与多语言语音

<p align="center">
  <img src="https://github.com/user-attachments/assets/522210db-f603-4d46-9bb6-8f6fd1416995" alt="Antigravity 手机 App 界面、3 种连接模式与 9 语言支持" width="100%" />
</p>

- **移动优先 `≤780px` 布局**：左侧栏收起为底部 4 格导航（**指挥室** / **审核** / **运维** / **Bot 队**），配 `16px` 防缩放输入框、`≥44px` 触控区、`env(safe-area-inset-*)` 安全间距，切至后台（`document.hidden`）自动暂停轮询。
- **单一来源语音 Skill**：[`skills/ade-phone-boss/SKILL.md`](../../skills/ade-phone-boss/SKILL.md)（build 时自动镜像至 `.agents/skills/ade-phone-boss/SKILL.md`）支持中文、粤语、英文及全部 9 种语言的 AGY 2.43 实时语音听写，自动纠偏同音字并提取 1 个 `Main Goal` + `Little Jobs`。
- **可选 HTTP 伴侣（`npm run start:mobile`）**：默认监听 loopback、fail-closed `≥24` 字符 bearer token（`timingSafeEqual`）、Host/Origin 防 DNS-rebinding 与 CSRF、每次响应独立 CSP nonce，以及无状态 `/mcp`。

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

<a id="languages"></a>
## 9 语言 README 与实时切换 UI

默认语言为英文（`en`）。你可以直接在下方选择说明文档语言，或在 App 左下角（手机版顶部）实时切换界面语言——**不会向 LLM tool schema 塞入多余翻译字符串**：

| 代码 | 语言 | 说明文档（README） | App 界面 |
| :---: | :--- | :--- | :---: |
| `en` | English *（默认）* | [阅读 English →](../../README.md) | 内置 |
| `zh-HK` | 繁體中文（香港） | [阅读 繁體中文（香港） →](./README.zh-HK.md) | 内置 |
| `zh-TW` | 繁體中文（台灣） | [阅读 繁體中文（台灣） →](./README.zh-TW.md) | 内置 |
| `zh-CN` | **简体中文** | **当前页面** | 内置 |
| `ja` | 日本語 | [阅读 日本語 →](./README.ja.md) | 内置 |
| `ko` | 한국어 | [阅读 한국어 →](./README.ko.md) | 内置 |
| `es` | Español | [阅读 Español →](./README.es.md) | 内置 |
| `de` | Deutsch | [阅读 Deutsch →](./README.de.md) | 内置 |
| `fr` | Français | [阅读 Français →](./README.fr.md) | 内置 |

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

<a id="ship-gates"></a>
## 5 关审查与 Draft-Only PR

每条泳道必须通过 **全部 5 关**，才会执行 `gh pr create --draft`（绝不自动合并 `main`；`scripts/issue_dispatch.py` 强制使用 `--draft`）：

1. **零密钥泄漏（Zero Secrets）** — 扫描工作区、rename 前后文件及分支相对 `baseRef` 的历史（本地或 `origin/`，缺失即 **fail-closed**）；拦截 `.env`、`*.env`、`*.pem`、`*.key`、`credentials.(json|ya?ml|toml)`、`*.tfstate`、`.dev.vars`。
2. **文件无重叠（Disjoint Ownership）** — 拦截超出 `ownedFiles` 范围的修改。
3. **小任务全部完成（Little Jobs Complete）** — 清单每项均已勾选 `[x]`。
4. **当前 `HEAD` 验证通过（Fresh `HEAD` Verify）** — 确定性 `verify` 在当前 commit 通过（`exit 0`）。
5. **独立红队盲审（Independent Blind Review）** — 由只读 Red-Team 盲审 diff 并给出 `APPROVE` / `REJECT`。

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

<a id="install"></a>
## 分步安装教程（macOS / Linux / Windows）

### 前置条件
- **Antigravity** 桌面版 v2.43+（或 CLI `agy` v1.6+）
- **Node.js `>= 20`** 与 **npm**（`node -v`）——用于运行本地 MCP server 与依赖
- **Git**（`git --version`）
- *可选：* 已登录的 **GitHub CLI（`gh`）**（`gh auth login`）用于创建 Draft-Only PR，以及 **Python 3**（`scripts/issue_dispatch.py`）

### 1. 克隆仓库、安装依赖并验证
> 必须先执行 `npm install`，确保连同 `node_modules/` 一起复制到 Antigravity 插件目录。

```bash
git clone https://github.com/trexstudio-bot/ade-mission-control.git
cd ade-mission-control
npm install
npm run verify   # 构建 dist/app.html + 同步 skill 镜像 + 运行全部 19 组测试
```

### 2. 复制到 Antigravity Plugins 目录

**macOS / Linux：**
```bash
mkdir -p ~/.gemini/config/plugins/ade-mission-control
rsync -a --exclude .git --exclude .DS_Store --exclude __pycache__ \
  ./ ~/.gemini/config/plugins/ade-mission-control/
```

**Windows（PowerShell）：**
```powershell
$dst = "$env:USERPROFILE\.gemini\config\plugins\ade-mission-control"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
robocopy . $dst /E /XD .git __pycache__ /XF .DS_Store Thumbs.db
```

### 3. 校验并在 Antigravity 中启用
```bash
agy plugin validate ~/.gemini/config/plugins/ade-mission-control --strict
agy plugin list | grep ade-mission-control
```
1. 打开 **Antigravity → Settings → Plugins → MCP Servers**。
2. 确认 **`ade-mission-control`** 为 **enabled**（若未启用请手动开启）。
3. 在 **`ade-mission-control_control`** 上点击 **Reload**（或重启一次 Antigravity）。

### 4. 注册第一个仓库并开始派单
在任意 Antigravity 对话中执行：

> `打开 ADE Mission Control 并锁定我的 Main Goal`

1. 点击仓库切换器旁的 **`+`**，选择任意 **本地 Git 仓库**。
2. 在顶部单行 **Focus Lock** 设置 **`Main Goal`**。
3. 输入一句话指令（`自动分配` / `修 Bug` / `加功能 / 改界面`），点击 **派单**。

### 更新与卸载
- **更新：** 在克隆目录运行 `git pull && npm install && npm run verify`，重做步骤 2 覆盖至 `~/.gemini/config/plugins/ade-mission-control/`，再 reload `ade-mission-control_control`。
- **卸载：** 删除 `~/.gemini/config/plugins/ade-mission-control/`（Windows：`$env:USERPROFILE\.gemini\config\plugins\ade-mission-control`）。如需同时清除任务记录与自定义 Bot，请删除 `~/.gemini/antigravity/plugin_data/ade-mission-control/`。

<details>
<summary><strong>安装排障</strong></summary>

- **Server 启动失败（`Cannot find module '@modelcontextprotocol/sdk'`）：** 未执行 `npm install` 或漏复制 `node_modules/`。请在 `~/.gemini/config/plugins/ade-mission-control/` 运行 `npm install` 后重载 MCP。
- **GUI 启动的 Antigravity 找不到 `node`：** 请全局安装 Node `>= 20`（macOS Homebrew 或 Windows 官方安装包）并重启 Antigravity 以读取 `PATH`。
- **安装后看不到 `open_ade_control`：** 用 `agy plugin list` 确认显示 `ade-mission-control (enabled, 3.2.0)`，然后完整重启一次 Antigravity。
- **Draft PR 授权失败：** 运行 `gh auth login`，确认 `gh auth status` 正常。
- **`Harness Doctor` 显示 `OPTIONAL_NOT_INSTALLED`：** 属正常现象——`agy-harness` 为可选伴随插件，未安装时 ADE 仍完全独立运行。

</details>

<details>
<summary><strong>可选配置、Webhook 通知与安全规格</strong></summary>

- **仅在需要人工处理时推送（`lib/notify.mjs`）**：设置 `ADE_WEBHOOK_URL`（Discord / Telegram / `ntfy.sh` / JSON），只在防空转暂停、达到循环上限或 Ready-to-Ship 时通知。强制 HTTPS、DNS-pinned 防 SSRF、`≤4s` 超时、过滤 Slack/DB URI，payload 零代码与密钥。
- **手机 HTTP 伴侣**：`ADE_HTTP_TOKEN="$(openssl rand -hex 24)" npm run start:mobile`（默认绑定 loopback `:3847`）。
- **MCP Tool Annotations（共 33 个）**：`1` 个 model 可见（`open_ade_control`）＋ `32` 个 `APP_ONLY`——**`9` 只读**（零磁盘写入）、**`6` 破坏性**、**`18` 非破坏性写入**。
- **运行时体积**：由 `esbuild` 打包的零依赖单文件 UI（`dist/app.html`，约 781 KB，`<1 MiB`）。
- **红队测试集**：`19/19` 自动化检查，覆盖路径／symlink 边界、macOS symlink `dataDir` worktree、`role="auto"` 只读自定义 Bot 保护、非遮蔽交接、内容 hash 防空转、加权 CJK token 上限、SSRF 防护、AGY LS 模型别名映射（`neon/carbon → pro`、`helium → flash`、`hydrogen → flash_lite`）与防 XSS Grokbot SVG 渲染。

</details>

---

<a id="faq"></a>
## 常见问题（FAQ）与快速排障

<details>
<summary><strong>安装或更新后需要重启 Antigravity 吗？</strong></summary>

在 **Plugins → MCP Servers** 重新加载 **`ade-mission-control_control`**（或重启 Antigravity）即可加载最新的 `33/33` MCP annotations 与 `dist/app.html`。
</details>

<details>
<summary><strong>ADE 会不会误 push 或直接 merge 到 <code>main</code>？</strong></summary>

不会。所有 Bot 都在独立 Git Worktree 泳道工作，通过 5 关后也只会创建 **Draft-Only PR**（`gh pr create --draft`），必须由人工在 GitHub 审核合并。
</details>

<details>
<summary><strong>如何在 App 内切换界面语言？</strong></summary>

点击桌面版左侧栏底部（或手机版顶部）的语言选择器。首次打开自动检测浏览器语言，缺键回退至英文（`en`），并保存在 `localStorage`。
</details>

<details>
<summary><strong>Bot 提示“Spin blocked”自动暂停了怎么办？</strong></summary>

系统检测到连续 2 次无实质进展，避免白烧 token。直接在置顶 **Needs You** 卡片输入提示（例如“检查 `src/auth/session.js` 第 42 行”）并按 **Enter** 解锁。希望长期保留时再手动勾选 **“记住这条规则”**。
</details>

<details>
<summary><strong>Bot 会把未确认的猜测自动写入长期记忆吗？</strong></summary>

不会。写入记忆必须经人工明确确认（`humanConfirmed: true`，**默认不勾选**）。你可随时在 **Bot 队 → Memory (N)** 查看、编辑、删除或导出规则。
</details>

<details>
<summary><strong>数据存在哪里？如何彻底卸载？</strong></summary>

所有状态仅保存在本地 `~/.gemini/antigravity/plugin_data/ade-mission-control/`（`0700` 目录／`0600` 文件），无云端同步、无遥测。删除 `~/.gemini/config/plugins/ade-mission-control/`（如需彻底清除可一并删除该 `plugin_data` 目录）即可卸载。
</details>

<p align="right"><a href="#top">↑ 返回顶部</a></p>

---

## 隐私与本地优先存储

- 所有运行状态（`workspaces.json`、`ledger.json`、`context_bus.json`、`bots/`）均严格保存在本地 `~/.gemini/antigravity/plugin_data/ade-mission-control/`（`0700` 目录／`0600` 文件）。
- 零硬编码凭据、邮箱、主机路径或遥测上传。

---

<p align="center">
  <sub>专为 Antigravity v2.43.1 · CLI v1.6.4 · Gemini Helium &amp; Neon 打造 · 本地优先 · 零遥测</sub>
</p>
