<a id="top"></a>
<div align="center">

<a href="#showcase">
  <img src="https://github.com/user-attachments/assets/21fc3fbd-015b-4cdd-820e-a95a9d1c8a3f" alt="ADE Mission Control v3.2.0 — Antigravity 專用 Linear 風格控制面板與手機 App" width="100%" />
</a>

<br /><br />

<p>
  🌐 <a href="../../README.md">English</a> &nbsp;·&nbsp;
  <strong>繁體中文（香港）</strong> &nbsp;·&nbsp;
  <a href="./README.zh-TW.md">繁體中文（台灣）</a> &nbsp;·&nbsp;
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
**[點解揀 ADE](#why-ade)** &nbsp;·&nbsp;
**[架構與記憶](#architecture)** &nbsp;·&nbsp;
**[自訂 Bot](#custom-bots)** &nbsp;·&nbsp;
**[模型分工](#routing)** &nbsp;·&nbsp;
**[手機 App](#phone-app)** &nbsp;·&nbsp;
**[安裝](#install)** &nbsp;·&nbsp;
**[FAQ](#faq)**

</div>

---

> **`/swarm` 夠快；ADE 幫你管住、隔離、訓練，再安全出貨。**

**ADE Mission Control** 係專為 **Antigravity v2.43.1 + CLI v1.6.4 + Gemini Helium & Neon** 打造嘅本機優先、零多餘負載治理層。佢將混亂嘅多 Agent 寫 code 變成一個清爽嘅 **Linear 風格 SaaS 工作台**，配備 **Grokbot 動態 SVG Bot 頭像**、**自選任務小隊**、**自訂 Bot**、**人類確認 Cache-First 長期記憶**、**獨立 Git Worktree 泳道**，同埋 **5 關 Draft-Only PR**。

> [!TIP]
> **新手 1 句話就開到工：** 鎖定你嘅 `Main Goal`，先留喺 **簡易模式**（`1. 規劃` → `2. 實作` → `3. 出貨`），有需要揀指定 Bot、設 `ownedFiles` 白名單或睇交接記錄時，先展開 **`專業／進階`**。

---

<a id="quickstart"></a>
## 60 秒即刻上手

唔使複雜設定，3 步就可以由一句諗法去到 Draft PR：

| 步驟 | 你要做乜 | ADE 幫你搞掂乜 |
| :---: | :--- | :--- |
| **1. 開啟** | 輸入 `打開 ADE Mission Control 並鎖定我嘅 Main Goal` | 登記本機 Git 倉庫，並喺頂部釘好單行 **Focus Lock** |
| **2. 派單** | 打一句白話，揀 `自動分配`、`修 Bug` 或 `加功能 / 改介面` | 自動派畀最啱嘅 **Neon / Helium** Bot，開獨立 Git Worktree 泳道開工 |
| **3. 出貨** | 入 **拍板** → 望一眼 **Visual Proof** 同 5 盞綠燈 → 撳 **建立 Draft PR** | 自動掃洩密、核對 `ownedFiles` 同小任務清單，再開 **Draft-Only PR** |

### 4 個分頁點揀好？

| 分頁 | 幾時入去 | 日常操作 |
| :--- | :--- | :--- |
| **指揮室**（`老細指揮室`） | 派新單／幫 Bot 解鎖 | 一句話派單、處理置頂「需要你」項目、一鍵全域暫停 |
| **拍板**（`待你拍板`） | 驗收完成改動 | 睇 Visual Proof 截圖、核對 Unified Diff、撳 **退回重做** 或 **建立 Draft PR** |
| **Bot 隊**（`Bot 團隊總覽`） | 揀小隊／教 Bot 規矩 | 開關小隊成員、建立 **自訂 Bot**、管理 **`Memory (N)`** 規則 |
| **工具**（`進階工具`） | 診斷／執手尾 | 檢視 Worktree 泳道、跑 harness 體檢、清理孤兒泳道 |

### 一鍵複製常用指令

直接貼入 Antigravity 就用得（支援廣東話語音聽寫！）：

```text
打開 ADE Mission Control 並鎖定我嘅 Main Goal
```

```text
幫我修復重新整理後計分歸零嘅 Bug，加埋回歸測試同跑 verify
```

```text
優化手機結帳頁留白，截低桌面＋手機兩張圖驗收，再準備 Draft PR
```

```text
用 /ade-phone-boss 將我段廣東話語音拆成 Main Goal 同小任務清單
```

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

<a id="showcase"></a>
## 畫面展示

### 指揮室 — 深色／淺色主題
異常優先收件箱：頂部精簡單行 **Focus Lock**、單行 **語音優先** 指令列、置頂 **Needs You**（內建 **防空轉** 解鎖＋可選規則記憶），完整深色／淺色 token 一致。

<p align="center">
  <img src="https://github.com/user-attachments/assets/2fbde7f6-b6b4-406e-93e3-6ab2f3cf4ef0" alt="ADE Mission Control 深色主題全寬畫面" width="100%" />
</p>

<details>
<summary><strong>預覽淺色主題</strong></summary>
<p align="center">
  <img src="https://github.com/user-attachments/assets/874cab2f-79fc-42bf-8aff-e6cc73cb79b5" alt="ADE Mission Control 淺色主題全寬畫面" width="100%" />
</p>
</details>

### 自選小隊、自訂 Bot 同動態 Grokbot 頭像
每個倉庫獨立開關要參與任務嘅內建或自訂 Bot（共 `12` 位：`9` 內建 + `3` 自訂）。建立專屬 **Neon / Helium / Carbon / Hydrogen** 專家 Bot，附即時 **6 態 SVG 動畫預覽**（`idle`、`thinking`、`working`、`spin`、`paused`、`done`）同可編輯 **`Memory (N)`** 抽屜。

<p align="center">
  <img src="https://github.com/user-attachments/assets/f1092675-299d-49d4-ac33-618caf40dfa5" alt="Bot 團隊 12 格全寬畫面" width="100%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/8f2a2886-8da5-4cae-b750-d18c64918f31" alt="建立自訂 Bot 彈窗全寬畫面" width="100%" />
</p>

### 3 秒過 5 關 Draft PR（Visual Proof + 展開 Diff）
**拍板佇列** 會將全綠關卡收窄成頂部狀態列，附上沙盒隔離嘅 **Visual Proof** 截圖、可展開 **Unified Diff**，底部固定 **退回重做 / 建立 Draft PR** 按鈕列，單手都拍到板。

<p align="center">
  <img src="https://github.com/user-attachments/assets/3e4e179f-0ef0-470d-9dc1-5a75f386f312" alt="5 關出貨佇列與 Visual Proof 及 Unified Diff" width="100%" />
</p>

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

<a id="why-ade"></a>
## 點解 ADE 贏過淨用 `/swarm`？

| 能力 | 淨用 `/swarm` ／散裝 Agent | **ADE Mission Control v3.2.0** |
| :--- | :--- | :--- |
| **待機 Context 消耗** | 每輪塞幾十個 tool schema | **只暴露 1 個 model 工具**（`open_ade_control`）· 32 個 `APP_ONLY` |
| **AGY 2.43 自動模式** | 成日彈授權視窗 | **33/33 MCP `annotations`**（`9` 唯讀 · `6` 破壞 · `18` 寫入）；唯讀工具 **絕不寫磁碟** |
| **空轉燒 Token** | 失敗步驟無限重試 | **防空轉熔斷器** hash 真實 diff 內容，連續 2 次無進展即暫停 |
| **未做完就收工** | 做到一半就報「已完成」 | **小任務完成鎖** 全數 `[x]` 前禁止標記 `verified` 或開 PR |
| **跨 Bot Token 浪費** | 瘋狂重讀 Repo 或貼成篇對話 | **共享 Repo Digest** ＋ **CJK 加權 `≤350` token 增量交接** |
| **Prompt Cache 穩定** | 動態記憶打爛 prefix cache | **Cache-First 排序**：Top-3 BM25 教訓（`≤250t`）擺喺 **最尾** |
| **記憶防毒化** | 未核實輸出自動寫入記憶 | **必須人類明確確認**（`humanConfirmed: true`，預設唔剔選） |
| **洩密與主線安全** | 易漏 `.env` 或改到 `main` | **5 道硬關卡**（缺 `origin/` fail-closed、掃 rename 歷史、**Draft-Only PR**） |

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

<a id="architecture"></a>
## 架構與 Cache-First 記憶

<p align="center">
  <img src="https://github.com/user-attachments/assets/68160562-bdc6-42fb-ac83-16c94e9ace27" alt="ADE 端到端架構與 Cache-First 記憶堆疊" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. PLAN (Neon)<br/>單句語音 / Focus Lock"] --> B["2. BUILD (Helium)<br/>Worktree + 雙鎖"]
    B --> C["3. TRAIN (人類確認)<br/>BM25 Top-3 尾部記憶"]
    C --> D["4. SHIP (5 關)<br/>Draft-Only PR"]
    D --> E["人類審閱並合併"]
```

### Cache-First Prompt 編譯器（`compileBotPromptBundle`）
將變動資料放喺最尾，跨次派單都保住高 Implicit Prompt Cache 命中率：

```text
[GUARDRAILS]     靜態角色安全與防空轉前綴
[BOT-PLAYBOOK]   靜態 <=20 行守則（<=300 加權 token；防偽造標頭）
[SHARED-DIGEST]  共享工作區摘要（含標頭 <=150 加權 token）
[BOT-LESSONS]    動態 Top-3 BM25 人類確認規則（<=250 加權 token，已消毒）
[BOSS-DIRECTIVE] 當前任務、ownedFiles、增量交接、小任務（放最尾）
```

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

<a id="custom-bots"></a>
## 自選小隊、自訂 Bot 與記憶

- **Active Mission Squad**：按倉庫獨立保存於 `<dataDir>/bots/squad.json`（配 `readJsonStrict` 防損壞）。新增嘅自訂 Bot 會自動入隊；`role="auto"` 嚴格執行權限，防止唯讀自訂審查 Bot 開到寫入泳道。
- **自訂 Bot CRUD**：自選名稱、專長、**Neon / Helium / Carbon / Hydrogen** 路由、**Worktree 寫入者 / 唯讀審查者**、外型（`visor` / `round` / `box` / `antenna` / `crown` / `shield`）、9 色主題，同靜態 `playbook.md`（**≤20 行 / `≤300` 加權 token**）。
- **人類確認記憶（`lib/bot_memory.mjs`）**：未經確認嘅 Agent 輸出 **永遠唔會** 自動存檔。只有喺 **防空轉解鎖** 或 **退回重做** 手動剔選 **「記住呢條規矩」**（預設唔剔），先會寫入 `<dataDir>/bots/<bot-id>/lessons.md`。隨時喺 **`Memory (N)`** 檢視、編輯、刪除或匯出 `.md`，手改嘅頁尾備註亦唔會被覆蓋。

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

<a id="routing"></a>
## Neon / Helium 模型分工與 9 位專才 Bot

| Bot 角色 | 路由（後備） | 權限 | 4 步工作流 |
| :--- | :---: | :---: | :--- |
| **老細總工程師** | `neon` (`pro`) | 控制 | 鎖定目標 → 切開無重疊檔案 → 派工 → 最後拍板 |
| **架構拆片 Bot** | `neon` (`pro`) | 唯讀 | 查清 caller → 鎖定介面契約 → 切分 `ownedFiles` → `≤350t` 交接 |
| **實作工程師 Bot** | `helium` (`flash`) | Worktree | 開泳道 → 讀摘要 → 清小任務 → 跑綠 `verify` |
| **除錯獵人 Bot** | `helium` (`flash`) | Worktree | 重現成因 → 寫失敗測試 → 精準修復 → 跑綠 `verify` |
| **介面視覺 Bot** | `neon` (`pro`) | Worktree | 對齊 token → 理清層次 → 無障礙動效 → 雙視窗截圖驗收 |
| **測試守門 Bot** | `helium` (`flash`) | Worktree | 掃邊界路徑 → 競態/失敗測試 → 全套測試 → 零削弱斷言 |
| **紅隊盲審 Bot** | `neon` (`pro` · `carbon`) | 唯讀 | 盲讀 `git diff` → 安全審計 → 核實測試 → `APPROVE`/`REJECT` |
| **效能省流 Bot** | `hydrogen` (`flash_lite`) | Worktree | 量度基線 → 刪冗餘與瘦身摘要 → 提速 → 基準對比 |
| **發佈文件 Bot** | `hydrogen` (`flash_lite`) | 控制 | 掃洩密 → 更新紀錄與文件 → 過 5 關 → **Draft-Only PR** |

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

<a id="phone-app"></a>
## Antigravity 手機 App 與多語言／廣東話語音

<p align="center">
  <img src="https://github.com/user-attachments/assets/522210db-f603-4d46-9bb6-8f6fd1416995" alt="Antigravity 手機 App 畫面、3 種連線模式與 9 語言支援" width="100%" />
</p>

- **手機優先 `≤780px` 版面**：左側欄自動收成底部 4 格分頁（**指揮室** / **拍板** / **工具** / **Bot 隊**），配 `16px` 防縮放輸入框、`≥44px` 觸控區、`env(safe-area-inset-*)` 安全邊距，切到背景（`document.hidden`）即自動暫停輪詢省電。
- **單一來源語音 Skill**：[`skills/ade-phone-boss/SKILL.md`](../../skills/ade-phone-boss/SKILL.md)（build 時自動鏡像到 `.agents/skills/ade-phone-boss/SKILL.md`）支援廣東話（`zh-HK`）、英文及全部 9 種語言嘅 AGY 2.43 即時語音聽寫——自動消化同音字／口語片段，抽出 1 個 `Main Goal` + `Little Jobs`。
- **可選 HTTP 伴侶（`npm run start:mobile`）**：預設只聽 loopback，fail-closed `≥24` 字元 bearer token（`timingSafeEqual`），Host/Origin 防 DNS-rebinding 與 CSRF，每次回應獨立 CSP nonce，配無狀態 `/mcp`。

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

<a id="languages"></a>
## 9 語言 README 與即時切換 UI

預設語言為英文（`en`），你可以直接喺下面切換本說明書嘅語言，亦可以喺 App 左下角（或手機頂部）即時切換介面語言——**唔會將翻譯塞入 LLM tool schema 浪費 token**：

| 代碼 | 語言 | 說明書（README） | App 介面 |
| :---: | :--- | :--- | :---: |
| `en` | English *（預設）* | [閱讀 English →](../../README.md) | 內建 |
| `zh-HK` | **繁體中文（香港）** | **你而家睇緊** | 內建 |
| `zh-TW` | 繁體中文（台灣） | [閱讀 繁體中文（台灣） →](./README.zh-TW.md) | 內建 |
| `zh-CN` | 简体中文 | [閱讀 简体中文 →](./README.zh-CN.md) | 內建 |
| `ja` | 日本語 | [閱讀 日本語 →](./README.ja.md) | 內建 |
| `ko` | 한국어 | [閱讀 한국어 →](./README.ko.md) | 內建 |
| `es` | Español | [閱讀 Español →](./README.es.md) | 內建 |
| `de` | Deutsch | [閱讀 Deutsch →](./README.de.md) | 內建 |
| `fr` | Français | [閱讀 Français →](./README.fr.md) | 內建 |

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

<a id="ship-gates"></a>
## 5 關審查與 Draft-Only PR

每條泳道必須通過 **全部 5 關** 先會執行 `gh pr create --draft`（絕不自動合併 `main`；`scripts/issue_dispatch.py` 強制帶 `--draft`）：

1. **零洩密（Zero Secrets）** — 掃描工作目錄、rename 前後檔案及分支對比 `baseRef`（本機或 `origin/`，缺失即 **fail-closed**）；攔截 `.env`、`*.env`、`*.pem`、`*.key`、`credentials.(json|ya?ml|toml)`、`*.tfstate`、`.dev.vars`。
2. **無重疊改檔（Disjoint Ownership）** — 攔截超出 `ownedFiles` 範圍嘅修改。
3. **小任務全數完成（Little Jobs Complete）** — 清單入面每一項都已剔好 `[x]`。
4. **當前 `HEAD` 驗證綠燈（Fresh `HEAD` Verify）** — 確定性 `verify` 於目前 commit 實測通過（`exit 0`）。
5. **獨立紅隊盲審（Independent Blind Review）** — 由唯讀 Red-Team 盲審 diff 並發出 `APPROVE` / `REJECT`。

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

<a id="install"></a>
## 逐步安裝教學（macOS / Linux / Windows）

### 前置需求
- **Antigravity** 桌面版 v2.43+（或 CLI `agy` v1.6+）
- **Node.js `>= 20`** 與 **npm**（`node -v`）——用來執行本機 MCP server 同依賴
- **Git**（`git --version`）
- *可選：* **GitHub CLI（`gh`）**（先 `gh auth login`）用來開 Draft-Only PR，以及 **Python 3**（`scripts/issue_dispatch.py`）

### 1. 下載倉庫、安裝依賴並驗證
> 必須先跑 `npm install`，確保連埋 `node_modules/` 一齊複製到 Antigravity 外掛資料夾。

```bash
git clone https://github.com/trexstudio-bot/ade-mission-control.git
cd ade-mission-control
npm install
npm run verify   # 重建 dist/app.html + 同步 skill 鏡像 + 跑晒 19 組測試
```

### 2. 複製到 Antigravity Plugins 資料夾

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

### 3. 驗證並喺 Antigravity 啟用
```bash
agy plugin validate ~/.gemini/config/plugins/ade-mission-control --strict
agy plugin list | grep ade-mission-control
```
1. 打開 **Antigravity → Settings → Plugins → MCP Servers**。
2. 確認 **`ade-mission-control`** 已經 **啟用**（若停用咗就開返）。
3. 喺 **`ade-mission-control_control`** 撳 **Reload**（或重啟一次 Antigravity）。

### 4. 登記第一個倉庫並開始派單
喺任何 Antigravity 對話執行：

> `打開 ADE Mission Control 並鎖定我嘅 Main Goal`

1. 撳倉庫切換器隔離嘅 **`+`**，揀任何一個 **本機 Git 倉庫**。
2. 喺頂部單行 **Focus Lock** 設定 **`Main Goal`**。
3. 打一句白話指令（`自動分配` / `修 Bug` / `加功能 / 改介面`），撳 **派工** 就得。

### 更新與解除安裝
- **更新：** 喺 clone 資料夾跑 `git pull && npm install && npm run verify`，再做一次步驟 2 覆蓋到 `~/.gemini/config/plugins/ade-mission-control/`，最後 reload `ade-mission-control_control`。
- **解除安裝：** 刪除 `~/.gemini/config/plugins/ade-mission-control/`（Windows：`$env:USERPROFILE\.gemini\config\plugins\ade-mission-control`）。想清埋任務紀錄同自訂 Bot，就一併刪除 `~/.gemini/antigravity/plugin_data/ade-mission-control/`。

<details>
<summary><strong>安裝排障（常見問題）</strong></summary>

- **Server 起唔到（`Cannot find module '@modelcontextprotocol/sdk'`）：** 未跑 `npm install` 或冇複製到 `node_modules/`。請入 `~/.gemini/config/plugins/ade-mission-control/` 跑一次 `npm install` 再 reload MCP。
- **GUI 開 Antigravity 話搵唔到 `node`：** 請裝全域 Node `>= 20`（例如 macOS Homebrew 或 Windows 官方安裝檔）再重啟 Antigravity 繼承 `PATH`。
- **裝完見唔到 `open_ade_control`：** 先用 `agy plugin list` 確認顯示 `ade-mission-control (enabled, 3.2.0)`，再完整重啟一次 Antigravity。
- **開 Draft PR 授權失敗：** 執行 `gh auth login`，確認 `gh auth status` 正常。
- **`Harness Doctor` 顯示 `OPTIONAL_NOT_INSTALLED`：** 正常現象——`agy-harness` 係選配外掛，冇裝佢 ADE 依然完全獨立運作正常。

</details>

<details>
<summary><strong>可選設定、Webhook 通知與安全規格</strong></summary>

- **只喺要出手時推送（`lib/notify.mjs`）**：設定 `ADE_WEBHOOK_URL`（Discord / Telegram / `ntfy.sh` / JSON），只會喺防空轉暫停、達到循環上限或 Ready-to-Ship 時通知。強制 HTTPS、DNS-pinned 防 SSRF、`≤4s` 超時、過濾 Slack/DB URI，payload 零程式碼與機密。
- **手機 HTTP 伴侶**：`ADE_HTTP_TOKEN="$(openssl rand -hex 24)" npm run start:mobile`（預設綁定 loopback `:3847`）。
- **MCP Tool Annotations（共 33 個）**：`1` 個 model 可見（`open_ade_control`）＋ `32` 個 `APP_ONLY`——**`9` 唯讀**（零磁碟寫入）、**`6` 破壞性**、**`18` 非破壞性寫入**。
- **執行期體積**：由 `esbuild` 打包嘅零依賴單檔 UI（`dist/app.html`，約 781 KB，`<1 MiB`）。
- **紅隊測試集**：`19/19` 自動檢查，涵蓋路徑／symlink 邊界、macOS symlink `dataDir` worktree、`role="auto"` 唯讀自訂 Bot 保護、非遮蔽交接、內容 hash 防空轉、加權 CJK token 上限、SSRF 防護、AGY LS 模型別名映射（`neon/carbon → pro`、`helium → flash`、`hydrogen → flash_lite`）同防 XSS Grokbot SVG 渲染。

</details>

---

<a id="faq"></a>
## 常見問題（FAQ）與快速排障

<details>
<summary><strong>裝完或者更新完，係咪要重啟 Antigravity？</strong></summary>

去 **Plugins → MCP Servers** 重新載入 **`ade-mission-control_control`**（或者直接重啟 Antigravity）就可以載入最新嘅 `33/33` MCP annotations 同 `dist/app.html`。
</details>

<details>
<summary><strong>ADE 會唔會唔小心直接 push 或 merge 上 <code>main</code>？</strong></summary>

唔會。所有 Bot 都喺獨立 Git Worktree 泳道工作，過晒 5 關後亦只會開 **Draft-Only PR**（`gh pr create --draft`），一定要由人喺 GitHub 拍板先會 merge。
</details>

<details>
<summary><strong>點樣喺 App 入面轉介面語言？</strong></summary>

喺桌面版左側欄底部（或手機版頂部）揀語言選單就得。第一次開會自動跟瀏覽器語言，缺字會退回英文（`en`），並記喺 `localStorage`。
</details>

<details>
<summary><strong>Bot 彈出「Spin blocked」自己暫停咗，點算？</strong></summary>

佢偵測到連續 2 次冇實質改動，幫你慳返 token。直接喺置頂 **Needs You** 卡片打一句提示（例如「睇吓 `src/auth/session.js` 第 42 行」）再撳 **Enter** 就可以解鎖。想佢以後記住先手動剔 **「記住呢條規矩」**。
</details>

<details>
<summary><strong>Bot 會唔會亂咁將未確認嘅嘢寫入長期記憶？</strong></summary>

唔會。寫入記憶一定要人類明確剔選確認（`humanConfirmed: true`，**預設唔剔**）。你可以隨時喺 **Bot 隊 → Memory (N)** 睇、改、刪或者匯出。
</details>

<details>
<summary><strong>我啲資料放邊？想解除安裝點清？</strong></summary>

所有資料只存喺本機 `~/.gemini/antigravity/plugin_data/ade-mission-control/`（`0700` 資料夾 / `0600` 檔案），零雲端同步、零遙測。刪除 `~/.gemini/config/plugins/ade-mission-control/`（同埋需要時刪該 `plugin_data` 資料夾）就清得乾乾淨淨。
</details>

<p align="right"><a href="#top">↑ 返頂部</a></p>

---

## 私隱與本機優先儲存

- 所有執行狀態（`workspaces.json`、`ledger.json`、`context_bus.json`、`bots/`）均嚴格保存於本機 `~/.gemini/antigravity/plugin_data/ade-mission-control/`（`0700` 目錄／`0600` 檔案）。
- 零寫死憑證、電郵、本機路徑或遙測回傳。

---

<p align="center">
  <sub>專為 Antigravity v2.43.1 · CLI v1.6.4 · Gemini Helium &amp; Neon 打造 · 本機優先 · 零遙測</sub>
</p>
