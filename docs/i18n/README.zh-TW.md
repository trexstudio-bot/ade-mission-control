<a id="top"></a>
<div align="center">

<a href="#showcase">
  <img src="https://github.com/user-attachments/assets/21fc3fbd-015b-4cdd-820e-a95a9d1c8a3f" alt="ADE Mission Control v3.2.0 — Antigravity 專用 Linear 風格控制面板與手機 App" width="100%" />
</a>

<br /><br />

<p>
  🌐 <a href="../../README.md">English</a> &nbsp;·&nbsp;
  <a href="./README.zh-HK.md">繁體中文（香港）</a> &nbsp;·&nbsp;
  <strong>繁體中文（台灣）</strong> &nbsp;·&nbsp;
  <a href="./README.zh-CN.md">简体中文</a> &nbsp;·&nbsp;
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
**[畫面展示](#showcase)** &nbsp;·&nbsp;
**[為何選擇 ADE](#why-ade)** &nbsp;·&nbsp;
**[架構與記憶](#architecture)** &nbsp;·&nbsp;
**[自訂 Bot](#custom-bots)** &nbsp;·&nbsp;
**[模型分工](#routing)** &nbsp;·&nbsp;
**[手機 App](#phone-app)** &nbsp;·&nbsp;
**[安裝](#install)** &nbsp;·&nbsp;
**[FAQ](#faq)**

</div>

---

> **`/swarm` 夠快；ADE 幫你治理、隔離、訓練，再安全交付。**

**ADE Mission Control** 是專為 **Antigravity v2.43.1 + CLI v1.6.4 + Gemini Helium & Neon** 打造的本機優先、零膨脹治理層。它將混亂的多 Agent 開發化為俐落的 **Linear 風格 SaaS 工作台**，配備 **Grokbot 動態 SVG 頭像**、**自選任務小隊**、**自訂 Bot**、**人類確認 Cache-First 長期記憶**、**隔離 Git Worktree 泳道**，以及 **5 關 Draft-Only PR**。

> [!TIP]
> **新手一句話就能開始：** 鎖定你的 `Main Goal`，先使用 **簡易模式**（`1. 規劃` → `2. 實作` → `3. 出貨`），需要手動挑選 Bot、`ownedFiles` 白名單或檢視交接記錄時，再展開 **`專業／進階`**。

---

<a id="quickstart"></a>
## 60 秒快速上手

不需要繁複設定，只要 3 步就能從想法走到 Draft PR：

| 步驟 | 你要做的事 | ADE 自動幫你處理 |
| :---: | :--- | :--- |
| **1. 開啟** | 輸入 `開啟 ADE Mission Control 並鎖定我的 Main Goal` | 註冊本機 Git 專案，並在頂部固定單行 **Focus Lock** |
| **2. 派單** | 輸入一句話，選擇 `自動分配`、`修 Bug` 或 `加功能 / 改介面` | 自動分配給合適的 **Neon / Helium** Bot，在獨立 Git Worktree 泳道作業 |
| **3. 出貨** | 打開 **拍板** → 確認 **Visual Proof** 與 5 盞綠燈 → 點擊 **建立 Draft PR** | 自動掃描機密、核對 `ownedFiles` 與小任務清單，建立 **Draft-Only PR** |

### 4 個分頁怎麼選？

| 分頁 | 適用時機 | 日常操作 |
| :--- | :--- | :--- |
| **指揮室**（`老細指揮室`） | 派發任務／解除暫停 | 一句話派單、處理置頂「需要你」項目、切換全域暫停 |
| **拍板**（`待你拍板`） | 審核已完成變更 | 檢視 Visual Proof 截圖、閱讀 Unified Diff、點擊 **退回重做** 或 **建立 Draft PR** |
| **Bot 隊**（`Bot 團隊總覽`） | 編組與訓練 Bot | 切換小隊開關、建立 **自訂 Bot**、編輯 **`Memory (N)`** 規則 |
| **工具**（`進階工具`） | 診斷與清理 | 檢視 Worktree 泳道、執行 harness 檢查、清除孤兒泳道 |

### 一鍵複製常用指令

直接貼進 Antigravity 即可執行：

```text
開啟 ADE Mission Control 並鎖定我的 Main Goal
```

```text
修復重新整理後計分歸零的 Bug，補上回歸測試並執行 verify
```

```text
優化手機結帳頁間距，擷取桌面與手機截圖驗證，並準備 Draft PR
```

```text
使用 /ade-phone-boss 將我的語音筆記整理成 Main Goal 與小任務清單
```

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

<a id="showcase"></a>
## 畫面展示

### 指揮室 — 深色與淺色主題
異常優先收件匣：頂部精簡單行 **Focus Lock**、單行 **語音優先** 指令列、置頂 **Needs You**（內建 **防空轉** 解鎖與可選規則記憶），支援完整深色／淺色配色一致。

<p align="center">
  <img src="https://github.com/user-attachments/assets/2fbde7f6-b6b4-406e-93e3-6ab2f3cf4ef0" alt="ADE Mission Control 深色主題全寬畫面" width="100%" />
</p>

<details>
<summary><strong>預覽淺色主題</strong></summary>
<p align="center">
  <img src="https://github.com/user-attachments/assets/874cab2f-79fc-42bf-8aff-e6cc73cb79b5" alt="ADE Mission Control 淺色主題全寬畫面" width="100%" />
</p>
</details>

### 自選小隊、自訂 Bot 與動態 Grokbot 頭像
依專案獨立開關參與任務的內建或自訂 Bot（`12` 位：`9` 內建 + `3` 自訂）。建立專屬 **Neon / Helium / Carbon / Hydrogen** 專家，支援即時 **6 態 SVG 動畫預覽**（`idle`、`thinking`、`working`、`spin`、`paused`、`done`）與可管理 **`Memory (N)`** 抽屜。

<p align="center">
  <img src="https://github.com/user-attachments/assets/f1092675-299d-49d4-ac33-618caf40dfa5" alt="Bot 團隊 12 格全寬畫面" width="100%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/8f2a2886-8da5-4cae-b750-d18c64918f31" alt="建立自訂 Bot 視窗全寬畫面" width="100%" />
</p>

### 3 秒完成 5 關 Draft PR（Visual Proof + 展開 Diff）
**出貨佇列** 會將通過的關卡收合為精簡狀態列，附上沙盒隔離的 **Visual Proof** 截圖、可展開 **Unified Diff**，以及固定於底部的 **退回重做 / 建立 Draft PR** 操作列。

<p align="center">
  <img src="https://github.com/user-attachments/assets/3e4e179f-0ef0-470d-9dc1-5a75f386f312" alt="5 關出貨佇列與 Visual Proof 及 Unified Diff" width="100%" />
</p>

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

<a id="why-ade"></a>
## 為何 ADE 優於裸用 `/swarm`？

| 能力 | 裸用 `/swarm`／一般 Agent | **ADE Mission Control v3.2.0** |
| :--- | :--- | :--- |
| **待機 Context 成本** | 每輪注入數十個 schema | **僅暴露 1 個 model 工具**（`open_ade_control`）· 32 個 `APP_ONLY` |
| **AGY 2.43 自動模式** | 反覆跳出授權確認視窗 | **33/33 MCP `annotations`**（`9` 唯讀 · `6` 破壞 · `18` 寫入）；唯讀工具 **絕不寫入磁碟** |
| **失控迴圈消耗** | 失敗步驟無限重試 | **防空轉熔斷器** hash 實際 diff 內容，連續 2 次無進展即暫停 |
| **過早結案** | 做一半就標示「完成」 | **小任務完成鎖** 全部 `[x]` 前禁止標記 `verified` 或開 PR |
| **跨 Bot Token 浪費** | 重複讀檔或傾倒整段對話 | **共享 Repo Digest** ＋ **CJK 加權 `≤350` token 增量交接** |
| **Prompt Cache 穩定度** | 動態記憶破壞 prefix cache | **Cache-First 排序**：Top-3 BM25 規則（`≤250t`）置於 **尾端** |
| **記憶防毒化** | 未驗證輸出自動存檔 | **必須人類明確確認**（`humanConfirmed: true`，預設不勾選） |
| **機密與分支防護** | 易外洩 `.env` 或誤改 `main` | **5 道硬關卡**（缺少 `origin/` fail-closed、掃描 rename 歷史、**Draft-Only PR**） |

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

<a id="architecture"></a>
## 架構與 Cache-First 記憶

<p align="center">
  <img src="https://github.com/user-attachments/assets/68160562-bdc6-42fb-ac83-16c94e9ace27" alt="ADE 端到端架構與 Cache-First 記憶堆疊" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. PLAN (Neon)<br/>單句語音 / Focus Lock"] --> B["2. BUILD (Helium)<br/>Worktree + 雙重鎖"]
    B --> C["3. TRAIN (人類確認)<br/>BM25 Top-3 尾端記憶"]
    C --> D["4. SHIP (5 關)<br/>Draft-Only PR"]
    D --> E["人類審閱並合併"]
```

### Cache-First Prompt 編譯器（`compileBotPromptBundle`）
將動態內容放在尾端，讓跨次派單維持高 Implicit Prompt Cache 命中率：

```text
[GUARDRAILS]     靜態角色安全與防空轉前綴
[BOT-PLAYBOOK]   靜態 <=20 行守則（<=300 加權 token；阻斷偽造標頭）
[SHARED-DIGEST]  共享工作區摘要（含標頭 <=150 加權 token）
[BOT-LESSONS]    動態 Top-3 BM25 人類確認規則（<=250 加權 token，已消毒）
[BOSS-DIRECTIVE] 當前任務、ownedFiles、增量交接、小任務（尾端）
```

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

<a id="custom-bots"></a>
## 自選小隊、自訂 Bot 與記憶

- **Active Mission Squad**：依專案儲存於 `<dataDir>/bots/squad.json`（搭配 `readJsonStrict` 防損毀）。新增的自訂 Bot 會自動加入小隊；`role="auto"` 嚴格把關權限，禁止唯讀自訂審查者建立寫入泳道。
- **自訂 Bot CRUD**：可選名稱、專長、**Neon / Helium / Carbon / Hydrogen** 路由、**Worktree 寫入者 / 唯讀審查者**、外觀（`visor` / `round` / `box` / `antenna` / `crown` / `shield`）、9 色主題，以及靜態 `playbook.md`（**≤20 行 / `≤300` 加權 token**）。
- **人類確認記憶（`lib/bot_memory.mjs`）**：未經驗證的輸出 **絕不會** 自動存檔。只有在 **防空轉解鎖** 或 **退回重做** 時主動勾選 **「記住這條規則」**（預設未勾選），才會寫入 `<dataDir>/bots/<bot-id>/lessons.md`。隨時在 **`Memory (N)`** 檢視、編輯、刪除或匯出 `.md`，手動編輯的頁尾備註也會完整保留。

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

<a id="routing"></a>
## Neon / Helium 路由與 9 位專才 Bot

| Bot 角色 | 路由（備援） | 權限 | 4 步工作流 |
| :--- | :---: | :---: | :--- |
| **主管總工程師** | `neon` (`pro`) | 控制 | 鎖定目標 → 切分不重疊檔案 → 派發團隊 → 核准結案 |
| **架構拆片 Bot** | `neon` (`pro`) | 唯讀 | 盤點 caller → 鎖定介面契約 → 切分 `ownedFiles` → `≤350t` 交接 |
| **實作工程師 Bot** | `helium` (`flash`) | Worktree | 開啟泳道 → 讀摘要 → 清小任務 → 通過 `verify` |
| **除錯獵人 Bot** | `helium` (`flash`) | Worktree | 重現成因 → 寫失敗測試 → 精準修復 → 通過 `verify` |
| **介面視覺 Bot** | `neon` (`pro`) | Worktree | 對齊 token → 優化層次 → 無障礙動效 → 雙視窗稽核 |
| **測試守門 Bot** | `helium` (`flash`) | Worktree | 掃描邊界路徑 → 競態/失敗測試 → 全套測試 → 不削弱斷言 |
| **紅隊盲審 Bot** | `neon` (`pro` · `carbon`) | 唯讀 | 盲讀 `git diff` → 安全稽核 → 驗證測試 → `APPROVE`/`REJECT` |
| **效能省流 Bot** | `hydrogen` (`flash_lite`) | Worktree | 量測基線 → 精簡冗餘與摘要 → 加速 → 基準對比 |
| **發佈文件 Bot** | `hydrogen` (`flash_lite`) | 控制 | 機密掃描 → 更新紀錄與文件 → 通過 5 關 → **Draft-Only PR** |

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

<a id="phone-app"></a>
## Antigravity 手機 App 與多語言語音

<p align="center">
  <img src="https://github.com/user-attachments/assets/522210db-f603-4d46-9bb6-8f6fd1416995" alt="Antigravity 手機 App 畫面、3 種連線模式與 9 語言支援" width="100%" />
</p>

- **行動優先 `≤780px` 介面**：左側欄收合為底部 4 分頁導覽（**指揮室** / **拍板** / **工具** / **Bot 隊**），具備 `16px` 防縮放輸入框、`≥44px` 觸控區、`env(safe-area-inset-*)` 安全邊距，切入背景（`document.hidden`）自動暫停輪詢。
- **單一來源語音 Skill**：[`skills/ade-phone-boss/SKILL.md`](../../skills/ade-phone-boss/SKILL.md)（build 時自動鏡像至 `.agents/skills/ade-phone-boss/SKILL.md`）支援繁體中文、粵語、英文及全部 9 種語言的 AGY 2.43 即時語音聽寫，自動校正同音字並拆出 1 個 `Main Goal` + `Little Jobs`。
- **可選 HTTP 伴侶（`npm run start:mobile`）**：預設 loopback 監聽、fail-closed `≥24` 字元 bearer token（`timingSafeEqual`）、Host/Origin 防 DNS-rebinding 與 CSRF、每次回應獨立 CSP nonce，以及無狀態 `/mcp`。

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

<a id="languages"></a>
## 9 語言 README 與即時切換 UI

預設語言為英文（`en`）。你可以直接在下方選擇說明書語言，或於 App 左下角（手機版頂部）即時切換介面語言——**不會把翻譯字串塞進 LLM tool schema 浪費 token**：

| 代碼 | 語言 | 說明書（README） | App 介面 |
| :---: | :--- | :--- | :---: |
| `en` | English *（預設）* | [閱讀 English →](../../README.md) | 內建 |
| `zh-HK` | 繁體中文（香港） | [閱讀 繁體中文（香港） →](./README.zh-HK.md) | 內建 |
| `zh-TW` | **繁體中文（台灣）** | **目前頁面** | 內建 |
| `zh-CN` | 简体中文 | [閱讀 简体中文 →](./README.zh-CN.md) | 內建 |
| `ja` | 日本語 | [閱讀 日本語 →](./README.ja.md) | 內建 |
| `ko` | 한국어 | [閱讀 한국어 →](./README.ko.md) | 內建 |
| `es` | Español | [閱讀 Español →](./README.es.md) | 內建 |
| `de` | Deutsch | [閱讀 Deutsch →](./README.de.md) | 內建 |
| `fr` | Français | [閱讀 Français →](./README.fr.md) | 內建 |

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

<a id="ship-gates"></a>
## 5 關審查與 Draft-Only PR

每條泳道必須通過 **全部 5 關**，才會執行 `gh pr create --draft`（絕不自動合併 `main`；`scripts/issue_dispatch.py` 強制帶 `--draft`）：

1. **零機密（Zero Secrets）** — 掃描工作目錄、rename 來源/目標與分支相對於 `baseRef` 的歷史（本機或 `origin/`，缺失即 **fail-closed**）；攔截 `.env`、`*.env`、`*.pem`、`*.key`、`credentials.(json|ya?ml|toml)`、`*.tfstate`、`.dev.vars`。
2. **無重疊改檔（Disjoint Ownership）** — 阻擋超出 `ownedFiles` 範圍的變更。
3. **小任務全部完成（Little Jobs Complete）** — 清單每一項皆已勾選 `[x]`。
4. **當前 `HEAD` 驗證通過（Fresh `HEAD` Verify）** — 確定性 `verify` 於目前 commit 通過（`exit 0`）。
5. **獨立紅隊盲審（Independent Blind Review）** — 由唯讀 Red-Team 盲審 diff 並發出 `APPROVE` / `REJECT`。

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

<a id="install"></a>
## 逐步安裝教學（macOS / Linux / Windows）

### 前置需求
- **Antigravity** 桌面版 v2.43+（或 CLI `agy` v1.6+）
- **Node.js `>= 20`** 與 **npm**（`node -v`）——用於執行本機 MCP server 與相依套件
- **Git**（`git --version`）
- *選用：* 已登入的 **GitHub CLI（`gh`）**（`gh auth login`）用來建立 Draft-Only PR，以及 **Python 3**（`scripts/issue_dispatch.py`）

### 1. 下載專案、安裝相依套件並驗證
> 必須先執行 `npm install`，確保連同 `node_modules/` 一起複製進 Antigravity 外掛目錄。

```bash
git clone https://github.com/trexstudio-bot/ade-mission-control.git
cd ade-mission-control
npm install
npm run verify   # 建置 dist/app.html + 同步 skill 鏡像 + 執行全部 19 組測試
```

### 2. 複製至 Antigravity Plugins 目錄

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

### 3. 驗證並在 Antigravity 啟用
```bash
agy plugin validate ~/.gemini/config/plugins/ade-mission-control --strict
agy plugin list | grep ade-mission-control
```
1. 打開 **Antigravity → Settings → Plugins → MCP Servers**。
2. 確認 **`ade-mission-control`** 已設為 **enabled**（若停用請手動開啟）。
3. 對 **`ade-mission-control_control`** 點擊 **Reload**（或重新啟動 Antigravity）。

### 4. 註冊第一個專案並開始
在任何 Antigravity 對話輸入：

> `開啟 ADE Mission Control 並鎖定我的 Main Goal`

1. 點擊專案切換器旁的 **`+`**，選擇任意 **本機 Git 專案**。
2. 在頂部單行 **Focus Lock** 設定 **`Main Goal`**。
3. 輸入一句話指令（`自動分配` / `修 Bug` / `加功能 / 改介面`），點擊 **派工**。

### 更新與解除安裝
- **更新：** 在 clone 目錄執行 `git pull && npm install && npm run verify`，重做步驟 2 覆蓋至 `~/.gemini/config/plugins/ade-mission-control/`，再 reload `ade-mission-control_control`。
- **解除安裝：** 刪除 `~/.gemini/config/plugins/ade-mission-control/`（Windows：`$env:USERPROFILE\.gemini\config\plugins\ade-mission-control`）。若要一併清除任務紀錄與自訂 Bot，請刪除 `~/.gemini/antigravity/plugin_data/ade-mission-control/`。

<details>
<summary><strong>安裝排障</strong></summary>

- **Server 無法啟動（`Cannot find module '@modelcontextprotocol/sdk'`）：** 未執行 `npm install` 或未複製 `node_modules/`。請在 `~/.gemini/config/plugins/ade-mission-control/` 執行 `npm install` 後重新載入 MCP。
- **GUI 啟動的 Antigravity 找不到 `node`：** 請全域安裝 Node `>= 20`（macOS Homebrew 或 Windows 官方安裝程式）並重啟 Antigravity 以讀取 `PATH`。
- **安裝後看不到 `open_ade_control`：** 用 `agy plugin list` 確認顯示 `ade-mission-control (enabled, 3.2.0)`，並完整重啟一次 Antigravity。
- **Draft PR 授權失敗：** 執行 `gh auth login` 並確認 `gh auth status` 通過。
- **`Harness Doctor` 顯示 `OPTIONAL_NOT_INSTALLED`：** 屬正常狀態——`agy-harness` 為選用外掛，未安裝時 ADE 仍完全獨立運作。

</details>

<details>
<summary><strong>選用設定、Webhook 通知與安全規格</strong></summary>

- **只在需要介入時推送（`lib/notify.mjs`）**：設定 `ADE_WEBHOOK_URL`（Discord / Telegram / `ntfy.sh` / JSON），僅於防空轉暫停、達到循環上限或 Ready-to-Ship 時發送通知。強制 HTTPS、DNS-pinned 防 SSRF、`≤4s` 逾時、遮蔽 Slack/DB URI，payload 不含程式碼與機密。
- **手機 HTTP 伴侶**：`ADE_HTTP_TOKEN="$(openssl rand -hex 24)" npm run start:mobile`（預設監聽 loopback `:3847`）。
- **MCP Tool Annotations（共 33 個）**：`1` 個 model 可見（`open_ade_control`）＋ `32` 個 `APP_ONLY`——**`9` 唯讀**（零磁碟寫入）、**`6` 破壞性**、**`18` 非破壞性寫入**。
- **執行期體積**：以 `esbuild` 打包的零依賴單檔 UI（`dist/app.html`，約 781 KB，`<1 MiB`）。
- **紅隊測試集**：`19/19` 自動測試，涵蓋路徑／symlink 邊界、macOS symlink `dataDir` worktree、`role="auto"` 唯讀自訂 Bot 保護、非遮蔽交接、內容 hash 防空轉、加權 CJK token 上限、SSRF 防護、AGY LS 模型別名映射（`neon/carbon → pro`、`helium → flash`、`hydrogen → flash_lite`）與防 XSS Grokbot SVG 渲染。

</details>

---

<a id="faq"></a>
## 常見問題（FAQ）與快速排障

<details>
<summary><strong>安裝或更新後需要重啟 Antigravity 嗎？</strong></summary>

在 **Plugins → MCP Servers** 重新載入 **`ade-mission-control_control`**（或重啟 Antigravity）即可套用最新 `33/33` MCP annotations 與 `dist/app.html`。
</details>

<details>
<summary><strong>ADE 會不會不小心直接 push 或 merge 到 <code>main</code>？</strong></summary>

不會。所有 Bot 都在獨立 Git Worktree 泳道作業，通過 5 關後也只會建立 **Draft-Only PR**（`gh pr create --draft`），必須由人工在 GitHub 確認合併。
</details>

<details>
<summary><strong>如何在 App 內切換介面語言？</strong></summary>

點擊桌面版左側欄底部（或手機版頂部）的語言選單。首次開啟會自動偵測瀏覽器語言，缺鍵退回英文（`en`），並保存至 `localStorage`。
</details>

<details>
<summary><strong>Bot 顯示「Spin blocked」自動暫停了怎麼辦？</strong></summary>

系統偵測到連續 2 次無實質進展，協助避免浪費 token。在置頂 **Needs You** 卡片輸入提示（例如「檢查 `src/auth/session.js` 第 42 行」）並按 **Enter** 即可解鎖。若希望日後沿用，再手動勾選 **「記住這條規則」**。
</details>

<details>
<summary><strong>Bot 會自動把未驗證的猜測寫入長期記憶嗎？</strong></summary>

不會。寫入記憶一律需要人類明確確認（`humanConfirmed: true`，**預設未勾選**）。你可隨時於 **Bot 隊 → Memory (N)** 檢視、編輯、刪除或匯出規則。
</details>

<details>
<summary><strong>資料儲存在哪裡？如何乾淨解除安裝？</strong></summary>

所有執行資料僅存於本機 `~/.gemini/antigravity/plugin_data/ade-mission-control/`（`0700` 目錄／`0600` 檔案），無雲端同步、無遙測。刪除 `~/.gemini/config/plugins/ade-mission-control/`（必要時一併移除該 `plugin_data` 目錄）即可完成解除安裝。
</details>

<p align="right"><a href="#top">↑ 回到頂部</a></p>

---

## 隱私與本機優先儲存

- 所有執行狀態（`workspaces.json`、`ledger.json`、`context_bus.json`、`bots/`）均嚴格保存於本機 `~/.gemini/antigravity/plugin_data/ade-mission-control/`（`0700` 目錄／`0600` 檔案）。
- 零寫死憑證、電子郵件、本機路徑或遙測回傳。

---

<p align="center">
  <sub>專為 Antigravity v2.43.1 · CLI v1.6.4 · Gemini Helium &amp; Neon 打造 · 本機優先 · 零遙測</sub>
</p>
