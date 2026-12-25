<a id="top"></a>
<div align="center">

<a href="#showcase">
  <img src="https://github.com/user-attachments/assets/21fc3fbd-015b-4cdd-820e-a95a9d1c8a3f" alt="ADE Mission Control v3.2.0 — Antigravity 向け Linear スタイル管理画面とスマホアプリ" width="100%" />
</a>

<br /><br />

<p>
  🌐 <a href="../../README.md">English</a> &nbsp;·&nbsp;
  <a href="./README.zh-HK.md">繁體中文（香港）</a> &nbsp;·&nbsp;
  <a href="./README.zh-TW.md">繁體中文（台灣）</a> &nbsp;·&nbsp;
  <a href="./README.zh-CN.md">简体中文</a> &nbsp;·&nbsp;
  <strong>日本語</strong> &nbsp;·&nbsp;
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

**[60 秒スタート](#quickstart)** &nbsp;·&nbsp;
**[画面プレビュー](#showcase)** &nbsp;·&nbsp;
**[ADE の強み](#why-ade)** &nbsp;·&nbsp;
**[構成とメモリ](#architecture)** &nbsp;·&nbsp;
**[カスタム Bot](#custom-bots)** &nbsp;·&nbsp;
**[ルーティング](#routing)** &nbsp;·&nbsp;
**[スマホアプリ](#phone-app)** &nbsp;·&nbsp;
**[インストール](#install)** &nbsp;·&nbsp;
**[FAQ](#faq)**

</div>

---

> **`/swarm` は速い。ADE は管理し、隔離し、育て、安全に出荷する。**

**ADE Mission Control** は、**Antigravity v2.43.1 + CLI v1.6.4 + Gemini Helium & Neon** 向けに設計されたローカルファースト・低オーバーヘッドのガバナンス層です。雑多なマルチエージェント開発を落ち着いた **Linear スタイル SaaS ワークスペース** にまとめ、**動く Grokbot SVG アバター**、**選択式ミッション部隊**、**カスタム Bot**、**人間承認制 Cache-First 長期メモリ**、**隔離 Git Worktree レーン**、**5 ゲート Draft-Only PR** を提供します。

> [!TIP]
> **まずは 1 文から：** `Main Goal` を固定し、**シンプルモード**（`1. 計画` → `2. 実装` → `3. 出荷`）のまま始めてください。手動の Bot 選択や `ownedFiles` ホワイトリスト、引き継ぎ確認が必要なときだけ **`プロ / 詳細`** を開けます。

---

<a id="quickstart"></a>
## 60 秒クイックスタート

面倒な初期設定は不要。3 ステップでアイデアから Draft PR まで進めます：

| ステップ | あなたの操作 | ADE が自動で行うこと |
| :---: | :--- | :--- |
| **1. 開く** | `ADE Mission Control を開いて Main Goal を固定して` と入力 | ローカル Git リポジトリを登録し、上部に 1 行の **Focus Lock** を固定 |
| **2. 指示** | 1 文だけ入力して `自動` / `バグ修正` / `機能 / UI` を選択 | 最適な **Neon / Helium** Bot を選び、隔離 Git Worktree レーンで実行 |
| **3. 出荷** | **出荷** を開く → **Visual Proof** と 5 つの緑ゲートを確認 → **Draft PR** | シークレット検査・`ownedFiles`・小タスク確認を通し、**Draft-Only PR** を作成 |

### 4 つの画面の使い分け

| タブ | 向いている用途 | 主な操作 |
| :--- | :--- | :--- |
| **司令室**（`司令室`） | 指示出し・停止解除 | 1 文でタスク開始、固定表示の「要対応」を解除、全体一時停止 |
| **出荷**（`レビューと出荷`） | 完了変更の確認 | Visual Proof スクショ・Unified Diff の確認、**差し戻し** / **Draft PR** |
| **Bot 隊**（`Bot 一覧`） | 部隊編成とルール学習 | 参加 Bot のオン・オフ、**カスタム Bot** 作成、**`Memory (N)`** 編集 |
| **運用**（`詳細ツール`） | 診断・クリーンアップ | Worktree レーン確認、harness 診断、孤立レーンの削除 |

### コピペですぐ使えるプロンプト

Antigravity にそのまま貼り付けられます：

```text
ADE Mission Control を開いて Main Goal を固定して
```

```text
リロード時にスコアが初期化されるバグを修正し、回帰テストを追加して verify を通して
```

```text
モバイル決済画面の余白を整え、デスクトップとモバイルのスクショを撮って Draft PR を準備して
```

```text
/ade-phone-boss を使って音声メモを Main Goal と小タスク一覧に整理して
```

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

<a id="showcase"></a>
## 画面プレビュー

### 司令室 — ダーク＆ライトテーマ
例外優先のインボックス。上部に 1 行の **Focus Lock**、音声対応コマンドバー、**要対応** のピン留め（**空転防止** 解除＋任意ルール保存）、ダーク／ライト両テーマに対応しています。

<p align="center">
  <img src="https://github.com/user-attachments/assets/2fbde7f6-b6b4-406e-93e3-6ab2f3cf4ef0" alt="ADE Mission Control ダークテーマ全幅画面" width="100%" />
</p>

<details>
<summary><strong>ライトテーマを見る</strong></summary>
<p align="center">
  <img src="https://github.com/user-attachments/assets/874cab2f-79fc-42bf-8aff-e6cc73cb79b5" alt="ADE Mission Control ライトテーマ全幅画面" width="100%" />
</p>
</details>

### 選択式部隊・カスタム Bot・動く Grokbot アバター
リポジトリごとに参加させる組み込み／カスタム Bot を切り替え可能（`12` 体：`9` 組み込み + `3` カスタム）。**Neon / Helium / Carbon / Hydrogen** ルートで専門 Bot を作成でき、**6 状態 SVG プレビュー**（`idle`、`thinking`、`working`、`spin`、`paused`、`done`）と **`Memory (N)`** ドロワーを備えます。

<p align="center">
  <img src="https://github.com/user-attachments/assets/f1092675-299d-49d4-ac33-618caf40dfa5" alt="Bot 部隊 12 カード全幅画面" width="100%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/8f2a2886-8da5-4cae-b750-d18c64918f31" alt="カスタム Bot 作成モーダル全幅画面" width="100%" />
</p>

### 3 秒・5 ゲート Draft PR（Visual Proof + Diff 展開）
**出荷キュー** では通過したゲートを細いバーにまとめ、サンドボックス内の **Visual Proof** スクショ、展開可能な **Unified Diff**、下部に固定した **差し戻し / Draft PR** バーを表示します。

<p align="center">
  <img src="https://github.com/user-attachments/assets/3e4e179f-0ef0-470d-9dc1-5a75f386f312" alt="5 ゲート出荷キュー・Visual Proof・Unified Diff" width="100%" />
</p>

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

<a id="why-ade"></a>
## `/swarm` 単体より ADE が強い理由

| 項目 | `/swarm` 単体・アドホック運用 | **ADE Mission Control v3.2.0** |
| :--- | :--- | :--- |
| **待機時コンテキスト** | 毎ターン多数のスキーマを注入 | **モデル公開ツールは 1 個のみ**（`open_ade_control`）· 32 個は `APP_ONLY` |
| **AGY 2.43 Auto モード** | 確認ダイアログが頻発 | **33/33 MCP `annotations`**（`9` 読取 · `6` 破壊 · `18` 更新）；読取系は **ディスク書込ゼロ** |
| **暴走ループ消費** | 失敗ステップを無限リトライ | **空転防止ブレーカー** が実 diff をハッシュ化し、2 回進展なしで自動一時停止 |
| **途中完了の誤報告** | 半端な状態で「完了」扱い | **小タスク完了ロック** が全 `[x]` まで `verified` / PR をブロック |
| **Bot 間のトークン浪費** | リポ再読や会話全文貼り付け | **共有 Repo Digest** ＋ **CJK 加重 `≤350` トークン差分引き継ぎ** |
| **Prompt Cache 安定性** | 動的メモリがプレフィックスを破壊 | **Cache-First 順序** で Top-3 BM25 ルール（`≤250t`）を **末尾** に配置 |
| **メモリ汚染リスク** | 未検証の出力を自動保存 | **明示的な人間確認が必須**（`humanConfirmed: true`、初期値オフ） |
| **秘密情報・ブランチ保護** | `.env` 流出や `main` 誤変更 | **5 つのハードゲート**（`origin/` 欠損時 fail-closed、rename 履歴検査、**Draft-Only PR**） |

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

<a id="architecture"></a>
## アーキテクチャと Cache-First メモリ

<p align="center">
  <img src="https://github.com/user-attachments/assets/68160562-bdc6-42fb-ac83-16c94e9ace27" alt="ADE エンドツーエンド構成と Cache-First メモリ" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. PLAN (Neon)<br/>1 文音声 / Focus Lock"] --> B["2. BUILD (Helium)<br/>Worktree + 二重ロック"]
    B --> C["3. TRAIN (人間確認)<br/>BM25 Top-3 末尾メモリ"]
    C --> D["4. SHIP (5 ゲート)<br/>Draft-Only PR"]
    D --> E["人間がレビュー・マージ"]
```

### Cache-First プロンプトコンパイラ（`compileBotPromptBundle`）
変化しやすい情報を末尾に置くことで、ディスパッチ間の Implicit Prompt Cache ヒット率を保ちます：

```text
[GUARDRAILS]     静的な役割安全・空転防止プレフィックス
[BOT-PLAYBOOK]   静的な <=20 行プレイブック（<=300 加重トークン・偽装ヘッダー対策）
[SHARED-DIGEST]  共有ワークスペース要約（見出し込み <=150 加重トークン）
[BOT-LESSONS]    動的な Top-3 BM25 人間承認ルール（<=250 加重トークン・無害化済み）
[BOSS-DIRECTIVE] 現在タスク、ownedFiles、差分引き継ぎ、小タスク（末尾）
```

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

<a id="custom-bots"></a>
## 選択式部隊・カスタム Bot・長期メモリ

- **Active Mission Squad**：リポジトリ別に `<dataDir>/bots/squad.json` へ保存（`readJsonStrict` 破損保護付き）。新規カスタム Bot は自動参加し、`role="auto"` は読取専用カスタム監査 Bot の書込レーン作成を厳格に拒否します。
- **カスタム Bot CRUD**：名前、専門領域、**Neon / Helium / Carbon / Hydrogen** ルート、**Worktree 書込 / 読取専用監査**、形状（`visor` / `round` / `box` / `antenna` / `crown` / `shield`）、9 色アクセント、静的 `playbook.md`（**≤20 行 / `≤300` 加重トークン**）を設定できます。
- **人間承認制メモリ（`lib/bot_memory.mjs`）**：未検証のエージェント出力は **絶対に自動保存しません**。**空転防止解除** や **差し戻し** で **「このルールを覚える」**（初期値オフ）にチェックしたときのみ `<dataDir>/bots/<bot-id>/lessons.md` へ保存。**`Memory (N)`** からいつでも確認・編集・削除・`.md` エクスポートでき、手書きのフッター行も保持されます。

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

<a id="routing"></a>
## Neon / Helium ルーティングと 9 体の専門 Bot

| Bot 役割 | ルート（予備） | 権限 | 4 ステップ手順 |
| :--- | :---: | :---: | :--- |
| **ボス総括** | `neon` (`pro`) | 管理 | 目標固定 → 非重複ファイル分割 → 部隊配分 → 最終承認 |
| **設計分割 Bot** | `neon` (`pro`) | 読取専用 | caller 調査 → 契約固定 → `ownedFiles` 分割 → `≤350t` 引き継ぎ |
| **実装 Bot** | `helium` (`flash`) | Worktree | レーン作成 → 要約確認 → 小タスク消化 → `verify` 合格 |
| **デバッグ Bot** | `helium` (`flash`) | Worktree | 原因再現 → 失敗テスト作成 → 最小修正 → `verify` 合格 |
| **UI/UX Bot** | `neon` (`pro`) | Worktree | トークン統一 → 階層整理 → アクセシブル motion → 2 画面検証 |
| **QA 守衛 Bot** | `helium` (`flash`) | Worktree | 境界パス点検 → 競合/失敗テスト → 全テスト → 断定の弱体化ゼロ |
| **RedTeam 監査** | `neon` (`pro` · `carbon`) | 読取専用 | `git diff` 盲審 → セキュリティ監査 → テスト確認 → `APPROVE`/`REJECT` |
| **性能節約 Bot** | `hydrogen` (`flash_lite`) | Worktree | 基準計測 → 冗長削減と要約軽量化 → 高速化 → 再計測 |
| **出荷文書 Bot** | `hydrogen` (`flash_lite`) | 管理 | 秘密情報スキャン → 更新履歴と文書 → 5 ゲート → **Draft-Only PR** |

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

<a id="phone-app"></a>
## Antigravity スマホアプリ＆多言語音声入力

<p align="center">
  <img src="https://github.com/user-attachments/assets/522210db-f603-4d46-9bb6-8f6fd1416995" alt="Antigravity スマホアプリ画面・3 接続モード・9 言語対応" width="100%" />
</p>

- **モバイル最適化 `≤780px` UI**：左サイドバーを底部 4 タブ（**司令室** / **出荷** / **運用** / **Bot 隊**）に折りたたみ、`16px` ズーム防止入力、`≥44px` タップ領域、`env(safe-area-inset-*)` 余白、`document.hidden` 時のポーリング自動停止に対応。
- **単一ソース音声スキル**：[`skills/ade-phone-boss/SKILL.md`](../../skills/ade-phone-boss/SKILL.md)（build 時に `.agents/skills/ade-phone-boss/SKILL.md` へ自動同期）が日本語・英語・広東語を含む全 9 言語の AGY 2.43 音声入力に対応し、誤変換を吸収して 1 つの `Main Goal` + `Little Jobs` へ整理します。
- **任意の HTTP コンパニオン（`npm run start:mobile`）**：デフォルトは loopback のみ、fail-closed `≥24` 文字 bearer token（`timingSafeEqual`）、Host/Origin DNS リバインディング＆CSRF 防御、レスポンスごとの CSP nonce、ステートレス `/mcp`。

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

<a id="languages"></a>
## 9 言語 README と実行時 UI 切替

デフォルト言語は英語（`en`）です。下から README 言語を選ぶか、アプリ左下（スマホは上部）で UI 言語をいつでも切り替えられます——**LLM ツールスキーマを翻訳で膨らませることはありません**：

| コード | 言語 | README | アプリ UI |
| :---: | :--- | :--- | :---: |
| `en` | English *（既定）* | [English を読む →](../../README.md) | 内蔵 |
| `zh-HK` | 繁體中文（香港） | [繁體中文（香港） を読む →](./README.zh-HK.md) | 内蔵 |
| `zh-TW` | 繁體中文（台灣） | [繁體中文（台灣） を読む →](./README.zh-TW.md) | 内蔵 |
| `zh-CN` | 简体中文 | [简体中文 を読む →](./README.zh-CN.md) | 内蔵 |
| `ja` | **日本語** | **このページ** | 内蔵 |
| `ko` | 한국어 | [한국어 を読む →](./README.ko.md) | 内蔵 |
| `es` | Español | [Español を読む →](./README.es.md) | 内蔵 |
| `de` | Deutsch | [Deutsch を読む →](./README.de.md) | 内蔵 |
| `fr` | Français | [Français を読む →](./README.fr.md) | 内蔵 |

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

<a id="ship-gates"></a>
## 5 ゲート審査と Draft-Only PR

すべてのレーンが **全 5 ゲート** を通過して初めて `gh pr create --draft` を実行します（`main` 自動マージなし。`scripts/issue_dispatch.py` でも `--draft` を強制）：

1. **秘密情報ゼロ（Zero Secrets）** — 作業ツリー、rename 前後、`baseRef` に対するブランチ履歴を検査（ローカルまたは `origin/`、欠損時は **fail-closed**）；`.env`、`*.env`、`*.pem`、`*.key`、`credentials.(json|ya?ml|toml)`、`*.tfstate`、`.dev.vars` を検出。
2. **ファイル非重複（Disjoint Ownership）** — `ownedFiles` 外の編集をブロック。
3. **小タスク全完了（Little Jobs Complete）** — チェックリストの全項目が `[x]`。
4. **最新 `HEAD` verify 合格（Fresh `HEAD` Verify）** — 現在の commit で `verify` が `exit 0`。
5. **独立盲審レビュー（Independent Blind Review）** — 読取専用 Red-Team による diff 監査（`APPROVE` / `REJECT`）。

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

<a id="install"></a>
## ステップバイステップ・インストール手順（macOS / Linux / Windows）

### 前提条件
- **Antigravity** デスクトップ v2.43+（または CLI `agy` v1.6+）
- **Node.js `>= 20`** & **npm**（`node -v`）— ローカル MCP サーバーと依存関係の実行に必須
- **Git**（`git --version`）
- *任意：* **GitHub CLI（`gh`）**（`gh auth login` 済み、Draft-Only PR 用）、**Python 3**（`scripts/issue_dispatch.py` 用）

### 1. クローン・依存インストール・検証
> `node_modules/` ごと Antigravity プラグインフォルダへコピーするため、`npm install` を先に実行してください。

```bash
git clone https://github.com/trexstudio-bot/ade-mission-control.git
cd ade-mission-control
npm install
npm run verify   # dist/app.html ビルド + skill 同期 + 19 テスト全実行
```

### 2. Antigravity Plugins フォルダへコピー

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

### 3. 検証して Antigravity で有効化
```bash
agy plugin validate ~/.gemini/config/plugins/ade-mission-control --strict
agy plugin list | grep ade-mission-control
```
1. **Antigravity → Settings → Plugins → MCP Servers** を開きます。
2. **`ade-mission-control`** が **enabled** になっていることを確認（無効ならオンに）。
3. **`ade-mission-control_control`** の **Reload** をクリック（または Antigravity を一度再起動）。

### 4. 最初のリポジトリを登録して開始
任意の Antigravity チャットで次を実行します：

> `ADE Mission Control を開いて Main Goal を固定して`

1. リポジトリ切替の横にある **`+`** を押し、任意の **ローカル Git リポジトリ** を登録。
2. 上部バー（**Focus Lock**）に 1 行の **`Main Goal`** を設定。
3. 1 文だけ入力（`自動` / `バグ修正` / `機能 / UI`）して **実行**。

### アップデートとアンインストール
- **アップデート：** クローン先で `git pull && npm install && npm run verify` を実行後、手順 2 をやり直して `ade-mission-control_control` をリロード。
- **アンインストール：** `~/.gemini/config/plugins/ade-mission-control/`（Windows：`$env:USERPROFILE\.gemini\config\plugins\ade-mission-control`）を削除。保存タスクやカスタム Bot も消す場合は `~/.gemini/antigravity/plugin_data/ade-mission-control/` も削除します。

<details>
<summary><strong>インストール時のトラブルシュート</strong></summary>

- **サーバーが起動しない（`Cannot find module '@modelcontextprotocol/sdk'`）：** `npm install` 前または `node_modules/` 未コピーのまま導入しています。`~/.gemini/config/plugins/ade-mission-control/` で `npm install` を実行し、MCP をリロードしてください。
- **GUI 起動の Antigravity で `node` が見つからない：** グローバルに Node `>= 20` を導入（Homebrew / Windows 公式インストーラー）し、Antigravity を再起動して `PATH` を引き継がせます。
- **導入後に `open_ade_control` が見えない：** `agy plugin list` で `ade-mission-control (enabled, 3.2.0)` を確認し、Antigravity を完全再起動してください。
- **Draft PR が認証エラーで失敗：** `gh auth login` を実行し、`gh auth status` を確認してください。
- **`Harness Doctor` が `OPTIONAL_NOT_INSTALLED` と表示：** 正常です。`agy-harness` は任意プラグインで、未導入でも ADE 本体は独立して動作します。

</details>

<details>
<summary><strong>任意設定・Webhook 通知・セキュリティ仕様</strong></summary>

- **アクション限定 Webhook（`lib/notify.mjs`）**：`ADE_WEBHOOK_URL`（Discord / Telegram / `ntfy.sh` / JSON）を設定すると、空転一時停止・ループ上限・Ready-to-Ship 時のみ通知します。HTTPS 限定、DNS 固定 SSRF 防止、`≤4s` タイムアウト、Slack/DB URI マスク、コード・秘密情報ゼロ。
- **スマホ HTTP コンパニオン**：`ADE_HTTP_TOKEN="$(openssl rand -hex 24)" npm run start:mobile`（既定は loopback `:3847`）。
- **MCP Tool Annotations（全 33 個）**：モデル公開 `1` 個（`open_ade_control`）＋ `APP_ONLY` `32` 個——**読取専用 `9`**（書込ゼロ）・**破壊的 `6`**・**非破壊更新 `18`**。
- **実行ファイルサイズ**：`esbuild` 製の依存ゼロ単一 UI（`dist/app.html`、約 781 KB、`<1 MiB`）。
- **Red-Team テスト**：`19/19` 自動検証（パス/symlink 境界、macOS symlink `dataDir` worktree、`role="auto"` 読取専用ガード、引き継ぎ上書き防止、内容ハッシュ空転検知、CJK 加重トークン上限、SSRF 防止、AGY LS モデル別名変換 `neon/carbon → pro`・`helium → flash`・`hydrogen → flash_lite`、XSS 対策済み Grokbot SVG）。

</details>

---

<a id="faq"></a>
## よくある質問（FAQ）・トラブルシュート

<details>
<summary><strong>インストールや更新後に Antigravity の再起動は必要ですか？</strong></summary>

**Plugins → MCP Servers** で **`ade-mission-control_control`** を再読み込み（または再起動）すれば、`33/33` MCP annotations と最新の `dist/app.html` が反映されます。
</details>

<details>
<summary><strong>ADE が誤って <code>main</code> へ直接 push / merge することはありますか？</strong></summary>

ありません。すべての Bot は隔離 Git Worktree レーンで動き、5 ゲート通過後も **Draft-Only PR**（`gh pr create --draft`）しか作りません。マージは必ず GitHub 上で人間が行います。
</details>

<details>
<summary><strong>アプリ内の表示言語はどうやって切り替えますか？</strong></summary>

デスクトップは左サイドバー下部、スマホは上部の言語セレクタから変更できます。初回はブラウザ言語を自動検出し、未訳キーは英語（`en`）にフォールバック、選択は `localStorage` に保存されます。
</details>

<details>
<summary><strong>Bot が「Spin blocked」で停止したときは？</strong></summary>

トークン浪費を防ぐため、実質的な進展がない操作を 2 回続けて検知すると自動停止します。ピン留めされた **要対応** カードに短いヒント（例：`src/auth/session.js 42行目を確認して`）を入力して **Enter** で再開できます。今後も残したい場合のみ **「このルールを覚える」** をオンにしてください。
</details>

<details>
<summary><strong>未確認の推測が勝手に長期メモリへ保存されることはありますか？</strong></summary>

ありません。保存には **明示的な人間確認**（`humanConfirmed: true`、チェックボックス初期値オフ）が必須です。**Bot 隊 → Memory (N)** からいつでも編集・削除・エクスポートできます。
</details>

<details>
<summary><strong>データはどこに保存されますか？アンインストール方法は？</strong></summary>

すべてローカルの `~/.gemini/antigravity/plugin_data/ade-mission-control/`（`0700` ディレクトリ / `0600` ファイル）に保存され、クラウド同期・テレメトリはありません。`~/.gemini/config/plugins/ade-mission-control/`（必要に応じて上記 `plugin_data` も）を削除すれば完了です。
</details>

<p align="right"><a href="#top">↑ トップへ戻る</a></p>

---

## プライバシーとローカルファースト保存

- 実行状態（`workspaces.json`、`ledger.json`、`context_bus.json`、`bots/`）はすべてローカルの `~/.gemini/antigravity/plugin_data/ade-mission-control/`（`0700` ディレクトリ / `0600` ファイル）のみに保存されます。
- 認証情報・メールアドレス・ホストパス・テレメトリの埋め込みはゼロです。

---

<p align="center">
  <sub>Antigravity v2.43.1 · CLI v1.6.4 · Gemini Helium &amp; Neon 対応 · ローカルファースト · テレメトリゼロ</sub>
</p>
