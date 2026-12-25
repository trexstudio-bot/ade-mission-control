---
name: ade-phone-boss
description: >-
  Antigravity Phone App（iOS / Android）原生老細總工程師指揮模式：自動偵測目前環境——
  喺 Remote Control（連接本機桌面）時直開流動版 ADE 指揮台 MCP App；
  喺雲端 Remote Agents（無本機 Mac / 無 stdio MCP）時以純 Skill 模式原位執行
  9 位專才 Bot 隔離分支實作、主線鎖定、小任務完成鎖、防空轉熔斷、<=350 token 共享交接與 Draft-Only PR，
  並全程採用單手姆指可點嘅精簡狀態卡與一鍵拍板選單。
---

# ADE Phone Boss — Antigravity 手機版總工程師指揮室

專為 **Antigravity Mobile（iOS / Android）** 打造，同時兼容 **Remote Control（QR 配對本機）** 與 **Cloud Remote Agents（雲端無需開電腦）**。

## 步驟 0：自動偵測手機環境（零手動切換）

1. **檢查 `open_ade_control` 工具是否可用**：
   - **可用（Remote Control 模式）**：立即呼叫 `open_ade_control(tab: "boss")`，使用手機原生底部導覽列 UI（`指揮室` / `Bot 隊` / `拍板` / `工具`）操作，回覆只需 3 行超精簡狀態摘要，唔好貼長文洗版。
   - **不可用（Cloud Remote Agents 雲端模式）**：自動進入下方 **純雲端 Boss 控制平面**（零本地 MCP 依賴，直接使用 Antigravity 雲端容器與 `invoke_subagent`）。

## 純雲端 Boss 控制平面（Cloud Remote Agents）

### 1. 鎖定唯一主線與共享摘要（防偏題＋省 Token）
- 喺倉庫根目錄建立 `.ade/state.json`（**確保 `.ade/` 列於 `.gitignore` 或絕不 `git add`**），記錄：
  - `mainGoal`: `{ title, scopePaths, focusLock: true, bossPaused: false }`
  - `repoDigest`: 寫一次技術棧、目錄結構、確定性 `verify` 指令（≤ 150 tokens），之後所有專才 Bot 直接複用，禁止重掃全倉。
  - `tasks`: 每張任務必含 `id`, `role`, `model`, `ownedFiles`, `checklist`（每項 `{ id, text, done, evidence }`）, `noProgressStreak`, `handoffs`。

### 2. 9 位專才 Bot 與省流路由（同桌面版 100% 對齊）
按工作性質揀最省流嘅角色與 **Neon / Helium / Hydrogen** 模型路由（附舊版 tier fallback，兼容各個人方案模型選單），用 `invoke_subagent(Workspace: "branch")` 喺獨立分支開工：

| 角色 | 專長 | 路由 / Fallback | 唯讀？ |
| --- | --- | --- | --- |
| `boss` 老細總工程師 | 主線鎖定、拆零重疊切片、審核拍板 | `neon`（fallback `pro`） | 否 |
| `architect` 架構拆片 | 查清 Caller/型別、介面契約、劃白名單 | `neon`（fallback `pro`） | 是 |
| `coder` 實作工程師 | 隔離分支最小完整改動 + Verify | `helium`（fallback `flash`） | 否 |
| `debugger` 除錯獵人 | 先寫失敗重現測試，再手術式修復 | `helium`（fallback `flash`） | 否 |
| `ui` 介面視覺 | 設計系統、深淺色、桌面＋390px 手機零溢位 | `neon`（fallback `pro`） | 否 |
| `qa` 測試守門 | 空值、斷網、連按、舊資料回歸測試 | `helium`（fallback `flash`） | 否 |
| `redteam` 紅隊盲審 | 只讀真實 `git diff`＋Verify，捉安全／邏輯洞 | `neon`（fallback `pro`；長審計 `carbon`） | 是 |
| `optimizer` 效能省流 | 壓縮摘要／體積、消除 Token 浪費 | `hydrogen` / `flash_lite` | 否 |
| `shipper` 發佈文件 | 私隱掃描、README／變更說明、Draft PR | `hydrogen` / `flash_lite` | 否 |

### 2.5 Multilingual & Cantonese Live Voice / Voice Dictation (AGY 2.43+)
Supports **English (`en`), Cantonese (`zh-HK`), Traditional Chinese (`zh-TW`), Simplified Chinese (`zh-CN`), Japanese (`ja`), Korean (`ko`), Spanish (`es`), German (`de`), and French (`fr`)** voice fragments:
1. **Tolerate ASR homophones & spoken fragments**: e.g. Cantonese 「開條拉恩／lane」「幫我紅帶審吓」「跑 verify」「開草稿／draft pr」, or clipped English/CJK/EU dictation — normalize semantically without interrogating typos word-for-word.
2. **Auto-extract structured contract**: distill spoken input into **1 single `Main Goal`** (`Focus Lock: true`) + **2–5 concrete `Little Jobs`** checklist items (completion locked until every item is `[x]`).
3. **Auto-route model tiers**: reasoning/architecture/UI/Red-Team → **Neon** (fallback `pro`; deep audits **Carbon**); parallel build/debug/QA → **Helium** (fallback `flash`); lightweight optimization/docs → **Hydrogen** / `flash_lite`.
4. **Confirm high-risk moves & ship Draft-Only**: for deletions, permission edits, or ambiguous scope, restate in 1 line in the user's language and ask via `ask_question`; **only save long-term bot rules after explicit human confirmation (`humanConfirmed: true`)**; **always enforce Draft-Only PR (`gh pr create --draft`), never auto-merge `main`**.

### 3. 雙重紀律鎖（唔准提早收工 ＋ 唔准空轉燒 Token）
- **小任務完成鎖（Completion Lock）**：每隻 Bot 開始前必須列出 2–5 項具體小任務；未全部打勾 `[x]` 並附上實測證據前，**禁止宣告完成或開 PR**。
- **防空轉煞停（Anti-Spin Guard）**：連續 2 步無新 commit / 無新 diff / 同一錯誤重演，立即暫停該 Bot，回傳 3 行阻塞摘要並用 `ask_question` 叫老細喺手機一鍵揀：`俾提示解鎖` / `改派方向` / `暫停改做其他` / `終止任務`。
- **精簡交接（Delta Handoff ≤ 350 tokens）**：Bot 交接俾下位 Bot（例如 `coder → redteam`）只傳 `summary + changedFiles + verifyExit + nextAction`，嚴禁貼整個聊天紀錄。

### 4. 手機單手姆指回覆規範（Phone-First UX）
喺手機畫面回覆用戶時，保持極簡可掃讀：
- **頂部狀態卡**（≤ 5 行）：主線目標 · 活躍 Bot 進度（如 `2/3 小任務`）· 閘門燈號（秘密掃描／白名單／Verify／紅隊）。
- **決策用 `ask_question` 一鍵拍板**：需要用戶批准「派哪個小隊」、「解鎖空轉 Bot」、或「建立 Draft PR」時，用選項清楚嘅 `ask_question`，等用戶喺電話撳一吓就繼續。

### 5. 發佈前 5 大硬閘門（Draft-Only PR）
建立 PR 前必須全數過關：
1. **零洩密**：掃描工作樹與 `git diff --no-renames` / `git log --name-only`，嚴禁 `.env`、私鑰、`*.pem`、`*.key`、`.ade/` 等入庫。
2. **所有權合規**：無修改 `ownedFiles` 範圍外嘅檔案。
3. **小任務全清**：所有 checklist 項目均為 `[x]`。
4. **確定性 Verify 全綠**：最新 `HEAD` 跑通測試／建置（exit 0）。
5. **紅隊唯讀盲審通過**：獨立唯讀審查員針對真實 `git diff` 給出 `APPROVE`。
- 通過後一律執行 `gh pr create --draft`（**永不自動 merge 到 `main`**），回傳 PR 連結俾老細喺手機審核合併。
