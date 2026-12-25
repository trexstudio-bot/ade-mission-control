---
name: issue-to-pr
description: >-
  ADE 任務流水線（路線 A）：從 GitHub Issues 拉單 → pro 架構拆片鎖定零重疊檔案 →
  多個 flash 喺獨立 Git Worktree（workspace="branch" 或 ADE 持久化泳道）平行實作並跑統一 verify 契約 →
  紅隊 pro 盲審對抗式終審 → 自動推送分支並建立附實測證據嘅 Draft PR 等人類審閱合併。
  當用戶要求處理 GitHub Issues、批量由 Issue 做成 PR 或啟動 ADE 派單流程時使用。
---

# GitHub Issue → 平行 Worktree → 自動 Draft PR（ADE 路線 A）

本技能獨立運作，直接配合 `gh` CLI、`/run-workflow`（`workspace="branch"`）、ADE 指揮台 v3 老細主線台帳＋持久化泳道、統一 `npm run verify` 契約同紅隊 `pro` 盲審紀律。

## Helper Script
- **macOS / Linux**：`python3 "$HOME/.gemini/config/plugins/ade-mission-control/scripts/issue_dispatch.py"`
- **Windows**：`python3 "$env:USERPROFILE\.gemini\config\plugins\ade-mission-control\scripts\issue_dispatch.py"`

## 標準 5 步流水線

### 1. 拉單（Intake）
列出未完成 GitHub Issues 或抽取指定單號做結構化任務包（亦可直接喺 **ADE 指揮台 v3 → 進階工具 → GitHub Issues** 一鍵派 Bot 處理）：
```bash
python3 "$HOME/.gemini/config/plugins/ade-mission-control/scripts/issue_dispatch.py" --cwd "<repo>" list --limit 20
python3 "$HOME/.gemini/config/plugins/ade-mission-control/scripts/issue_dispatch.py" --cwd "<repo>" plan --issues 1,2,3
```

### 2. 老細鎖定主線與架構拆片
由老細／架構 Bot 鎖定唯一主線目標與每張 Issue 嘅 `ownedFiles`（確保**零重疊**）及 **小任務驗收清單（Little Jobs）**；若有重疊，改為序列執行或合併成單一切片。

### 3. 專才 Bot 隔離 Worktree 實作與防空轉
使用 `/run-workflow` 或於 ADE 指揮台開立持久化泳道：
- 嚴禁修改無關檔案、越界檔案或削弱測試斷言。
- 必須逐項完成全部小任務（未清晒禁止收工）；連續 2 次無實質進展即自動觸發防空轉煞停並交回老細決定，杜絕燒 Token。
- 完成後執行白名單 `verify`（`npm run verify`／`pytest`／`git-check`），保留真實退出碼與輸出。

### 4. 紅隊盲審對抗式終審
只審真實 `git diff`、所有權合規與實測輸出，檢查 Top-5 邊界漏洞（空值、斷網、連按競態、舊資料兼容、安全）；只核准零 High/Critical 缺陷嘅分支。

### 5. 安全推分支並開 Draft PR（永唔自動 Merge）
推送核准分支後，一律以 **`--draft`** 開 PR，Body 必含 `Closes #<num>`、小任務清單、改動摘要同真實 `verify` 輸出，交由人類拍板合併：
```bash
python3 "$HOME/.gemini/config/plugins/ade-mission-control/scripts/issue_dispatch.py" --cwd "<repo>" open-pr \
  --title "feat: resolve #<num> <short summary>" \
  --body "Closes #<num>\n\n## 改動摘要\n- ...\n\n## 實測驗證輸出\n\`\`\`\n...\n\`\`\`"
```

## 安全紅線
- 預設只開 **Draft PR**，絕不自動 merge 到 `main`，亦禁止從受保護分支（`main`/`master`/`production`/`release`）建立 PR。
- 推送前若工作樹或分支 diff 含 `.env`／私鑰／WireGuard `.conf`／憑證檔，`issue_dispatch.py open-pr` 與 ADE 審核中心均會直接硬攔截（exit 2）。
