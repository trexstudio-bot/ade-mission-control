<a id="top"></a>
<div align="center">

<a href="#showcase">
  <img src="https://github.com/user-attachments/assets/21fc3fbd-015b-4cdd-820e-a95a9d1c8a3f" alt="ADE Mission Control v3.2.0 — Linear SaaS Control Plane and Phone App for Antigravity" width="100%" />
</a>

<br /><br />

<p>
  🌐 <strong>English</strong> &nbsp;·&nbsp;
  <a href="docs/i18n/README.zh-HK.md">繁體中文（香港）</a> &nbsp;·&nbsp;
  <a href="docs/i18n/README.zh-TW.md">繁體中文（台灣）</a> &nbsp;·&nbsp;
  <a href="docs/i18n/README.zh-CN.md">简体中文</a> &nbsp;·&nbsp;
  <a href="docs/i18n/README.ja.md">日本語</a> &nbsp;·&nbsp;
  <a href="docs/i18n/README.ko.md">한국어</a> &nbsp;·&nbsp;
  <a href="docs/i18n/README.es.md">Español</a> &nbsp;·&nbsp;
  <a href="docs/i18n/README.de.md">Deutsch</a> &nbsp;·&nbsp;
  <a href="docs/i18n/README.fr.md">Français</a>
</p>

[![Version](https://img.shields.io/badge/version-3.2.0-5e6ad2?style=flat-square)](plugin.json)
[![Tests](https://img.shields.io/badge/red--team_suite-19%2F19_passing-22c55e?style=flat-square)](tests/ade_v3.test.mjs)
[![MCP Annotations](https://img.shields.io/badge/MCP_annotations-33%2F33_(9_ro_%C2%B7_6_dest_%C2%B7_18_mut)-5e6ad2?style=flat-square)](#why-ade)
[![Model Tools](https://img.shields.io/badge/model--visible_tools-1_only-22c55e?style=flat-square)](#why-ade)
[![Locales](https://img.shields.io/badge/i18n-9_locales_(en_default)-22c55e?style=flat-square)](#languages)
[![Phone App](https://img.shields.io/badge/Phone_App-iOS_%26_Android-22c55e?style=flat-square)](#phone-app)
[![PR Gate](https://img.shields.io/badge/PR_Gate-5_Gates_%C2%B7_Draft--Only-f59e0b?style=flat-square)](#ship-gates)

<br />

**[60-Sec Start](#quickstart)** &nbsp;·&nbsp;
**[Showcase](#showcase)** &nbsp;·&nbsp;
**[Why ADE](#why-ade)** &nbsp;·&nbsp;
**[Architecture](#architecture)** &nbsp;·&nbsp;
**[Custom Bots](#custom-bots)** &nbsp;·&nbsp;
**[Routing](#routing)** &nbsp;·&nbsp;
**[Phone App](#phone-app)** &nbsp;·&nbsp;
**[Install](#install)** &nbsp;·&nbsp;
**[FAQ](#faq)**

</div>

---

> **`/swarm` runs fast; ADE governs, isolates, trains, and ships safely.**

**ADE Mission Control** is a local-first, zero-bloat governance layer built for **Antigravity v2.43.1 + CLI v1.6.4 + Gemini Helium & Neon**. It turns chaotic multi-agent coding into a calm **Linear-style SaaS workspace** with **animated Grokbot SVG bots**, **selectable Mission Squads**, **Custom Bots**, **human-confirmed Cache-First long-term memory**, **isolated Git Worktree lanes**, and **5-Gate Draft-Only PRs**.

> [!TIP]
> **New here? Start in 1 sentence:** Lock your `Main Goal`, stay in **Simple Mode** (`Plan` → `Build` → `Ship`), and open **`Pro / Advanced`** only when you want manual bot picking, `ownedFiles` whitelists, or handoff inspection.

---

<a id="quickstart"></a>
## Your First 60 Seconds

No complex setup — just 3 steps from idea to Draft PR:

| Step | What you do | What ADE handles for you |
| :---: | :--- | :--- |
| **1. Open** | Run `Open ADE Mission Control and lock my Main Goal` | Registers your local Git repo and pins a slim 1-line **Focus Lock** at the top |
| **2. Dispatch** | Type one plain sentence and pick `Auto`, `Fix Bug`, or `Feature / UI` | Routes to the right **Neon / Helium** bot inside an isolated Git Worktree lane |
| **3. Ship** | Open **Ship** → glance at **Visual Proof** + 5 green gates → click **Draft PR** | Runs secret scrub, checks `ownedFiles` & Little Jobs, and opens a **Draft-Only PR** |

### Which View Should I Use?

| Tab | Best for | Everyday action |
| :--- | :--- | :--- |
| **Command** (`Boss Room`) | Starting work & unblocking bots | Dispatch 1 sentence, handle pinned **Needs You** items, toggle global stop |
| **Ship** (`Review & Ship`) | Reviewing finished changes | Inspect Visual Proof screenshots, read Unified Diff, click **Send Back** or **Draft PR** |
| **Crew** (`Bot Crew`) | Choosing & training bots | Toggle active squad switches, create **Custom Bots**, edit **`Memory (N)`** rules |
| **Ops** (`Operations`) | Power tools & cleanup | Inspect Worktree lanes, run harness diagnostics, prune orphan lanes |

### Ready-to-Copy Prompts

Paste any of these straight into Antigravity:

```text
Open ADE Mission Control and lock my Main Goal
```

```text
Fix the score reset bug on reload, add a regression test, and verify
```

```text
Polish the mobile checkout spacing, capture Desktop + Mobile screenshots, and prepare a Draft PR
```

```text
Use /ade-phone-boss to turn my voice note into a Main Goal and Little Jobs checklist
```

<p align="right"><a href="#top">↑ Back to top</a></p>

---

<a id="showcase"></a>
## Product Showcase

### Mission Control — Dark & Light Themes
Exception-first inbox: slim 1-line **Focus Lock** at the top, single-line **Voice-First** command bar, **Needs You** pinned with inline **Anti-Spin** unblock + opt-in rule memory, and full dark/light token parity.

<p align="center">
  <img src="https://github.com/user-attachments/assets/2fbde7f6-b6b4-406e-93e3-6ab2f3cf4ef0" alt="ADE Mission Control Dark Theme Full Width" width="100%" />
</p>

<details>
<summary><strong>Preview Light Theme</strong></summary>
<p align="center">
  <img src="https://github.com/user-attachments/assets/874cab2f-79fc-42bf-8aff-e6cc73cb79b5" alt="ADE Mission Control Light Theme Full Width" width="100%" />
</p>
</details>

### Selectable Squad, Custom Bots & Animated Grokbot Avatars
Toggle which built-in or custom bots join the active repo Mission (`12` balanced bots: `9` built-in + `3` custom). Create custom specialists on **Neon / Helium / Carbon / Hydrogen** routes with live **6-state SVG previews** (`idle`, `thinking`, `working`, `spin`, `paused`, `done`) and inspectable **`Memory (N)`** drawers.

<p align="center">
  <img src="https://github.com/user-attachments/assets/f1092675-299d-49d4-ac33-618caf40dfa5" alt="Bot Squad 12-Card Grid Full Width" width="100%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/8f2a2886-8da5-4cae-b750-d18c64918f31" alt="Create Custom Bot Modal Full Width" width="100%" />
</p>

### 3-Second 5-Gate Draft PR (Visual Proof + Expanded Diff)
**Ship Queue** collapses green gates into a slim status strip, attaches sandboxed **Visual Proof** screenshots, shows an expandable **Unified Diff**, and pins a sticky **Send Back / Draft PR** action bar.

<p align="center">
  <img src="https://github.com/user-attachments/assets/3e4e179f-0ef0-470d-9dc1-5a75f386f312" alt="5-Gate Ship Queue with Visual Proof and Unified Diff" width="100%" />
</p>

<p align="right"><a href="#top">↑ Back to top</a></p>

---

<a id="why-ade"></a>
## Why ADE Beats Raw `/swarm`

| Capability | Raw `/swarm` / Ad-Hoc Agents | **ADE Mission Control v3.2.0** |
| :--- | :--- | :--- |
| **Idle Context Cost** | Dozens of schemas injected every turn | **1 model-visible tool** (`open_ade_control`) · 32 tools `APP_ONLY` |
| **AGY 2.43 Auto Mode** | Repeated permission prompts | **33/33 MCP `annotations`** (`9` RO · `6` dest · `18` mut); RO tools **never write to disk** |
| **Runaway Loop Burn** | Retries failing steps indefinitely | **Anti-Spin Circuit Breaker** hashes real diff content and pauses on 2 empty moves |
| **Premature Closes** | Marks tasks "done" half-finished | **Little-Jobs Completion Lock** blocks `verified` / PR until every item is `[x]` |
| **Cross-Bot Token Waste** | Re-reads repo or dumps raw chat | **Shared Repo Digest** + **weighted CJK `≤350`-token Delta Handoffs** |
| **Prompt Cache Stability** | Dynamic memory breaks prefix cache | **Cache-First ordering** puts Top-3 BM25 lessons (`≤250t`) **at the tail** |
| **Memory Poisoning** | Unverified agent output auto-saved | **Explicit human confirmation** (`humanConfirmed: true`, default unchecked) |
| **Secret & Branch Safety** | Easy to leak `.env` or touch `main` | **5 Hard Gates** (fail-closed `origin/` scan, rename history scrub, **Draft-Only PR**) |

<p align="right"><a href="#top">↑ Back to top</a></p>

---

<a id="architecture"></a>
## Architecture & Cache-First Memory

<p align="center">
  <img src="https://github.com/user-attachments/assets/68160562-bdc6-42fb-ac83-16c94e9ace27" alt="End-to-End ADE Architecture and Cache-First Memory Stack" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. PLAN (Neon)<br/>1-Line Voice / Focus Lock"] --> B["2. BUILD (Helium)<br/>Worktree + Twin-Lock"]
    B --> C["3. TRAIN (Human Gate)<br/>BM25 Top-3 Tail Memory"]
    C --> D["4. SHIP (5 Gates)<br/>Draft-Only PR"]
    D --> E["Human Review &amp; Merge"]
```

### Cache-First Prompt Compiler (`compileBotPromptBundle`)
Keeping dynamic data at the tail preserves Implicit Prompt Cache hit rates across bot dispatches:

```text
[GUARDRAILS]     static role safety & anti-spin prefix
[BOT-PLAYBOOK]   static <=20-line playbook (<=300 weighted tok; spoofed headers neutralized)
[SHARED-DIGEST]  shared workspace digest (<=150 weighted tok incl. header)
[BOT-LESSONS]    dynamic Top-3 BM25 human-confirmed rules (<=250 weighted tok, sanitized)
[BOSS-DIRECTIVE] current task, ownedFiles, delta handoff, little jobs (tail)
```

<p align="right"><a href="#top">↑ Back to top</a></p>

---

<a id="custom-bots"></a>
## Selectable Squad, Custom Bots & Memory

- **Active Mission Squad**: Per-repo switches (`role="switch"`) persisted in `<dataDir>/bots/squad.json` with `readJsonStrict` corruption protection. New custom bots auto-join your squad, and `role="auto"` enforces access levels strictly — blocking read-only custom auditors from creating write lanes.
- **Custom Bots CRUD**: Pick name, specialty, **Neon / Helium / Carbon / Hydrogen** route, **Worktree Writer vs Read-Only Auditor**, silhouette (`visor` / `round` / `box` / `antenna` / `crown` / `shield`), 9-color accent palette, and static `playbook.md` (**≤20 lines / `≤300` weighted tok**).
- **Human-Confirmed Memory (`lib/bot_memory.mjs`)**: Unverified agent output is **never** auto-saved. Opt-in **"Remember this rule"** checkboxes (default unchecked) on **Anti-Spin Unlock** and **Request Fix** save verified rules to `<dataDir>/bots/<bot-id>/lessons.md`. Inspect, edit, delete, or export `.md` anytime in **`Memory (N)`** — hand-edited footer lines stay intact.

<p align="right"><a href="#top">↑ Back to top</a></p>

---

<a id="routing"></a>
## Neon / Helium Routing & 9 Specialized Bots

| Bot Role | Route (Fallback) | Access | 4-Step Workflow |
| :--- | :---: | :---: | :--- |
| **Boss Engineer** | `neon` (`pro`) | Control | Lock Goal → Slice Disjoint Files → Dispatch Crew → Sign Off |
| **Architect** | `neon` (`pro`) | Read-Only | Audit Callers → Lock Contract → Slice `ownedFiles` → `≤350t` Handoff |
| **Builder Coder** | `helium` (`flash`) | Worktree | Open Lane → Read Digest → Clear Little Jobs → Green `verify` |
| **Bug Hunter** | `helium` (`flash`) | Worktree | Repro Cause → Failing Test → Surgical Fix → Green `verify` |
| **UI/UX Craft** | `neon` (`pro`) | Worktree | Align Tokens → Refine Hierarchy → Accessible Motion → Dual-Viewport Audit |
| **QA Guardian** | `helium` (`flash`) | Worktree | Scan Edge Paths → Race/Failure Tests → Full Suite → Zero Weakened Asserts |
| **Red-Team Reviewer** | `neon` (`pro` · `carbon`) | Read-Only | Blind-Read `git diff` → Security Audit → Verify Check → `APPROVE`/`REJECT` |
| **Optimizer** | `hydrogen` (`flash_lite`) | Worktree | Measure Baseline → Trim Bloat & Digest → Speedup → Benchmark |
| **Release & Docs** | `hydrogen` (`flash_lite`) | Control | Secret Scrub → Changelog & Docs → 5 Gates → **Draft-Only PR** |

<p align="right"><a href="#top">↑ Back to top</a></p>

---

<a id="phone-app"></a>
## Antigravity Phone App & Multilingual Voice

<p align="center">
  <img src="https://github.com/user-attachments/assets/522210db-f603-4d46-9bb6-8f6fd1416995" alt="Antigravity Phone App Views, 3 Companion Modes, and 9-Locale Voice" width="100%" />
</p>

- **Mobile-First `≤780px` Shell**: Collapses the left sidebar into a 4-tab bottom bar (**Command** / **Ship** / **Ops** / **Crew**) with `16px` anti-zoom inputs, `≥44px` touch targets, `env(safe-area-inset-*)` clearance, and automatic polling pause when `document.hidden` is true.
- **Single-Source Voice Skill**: [`skills/ade-phone-boss/SKILL.md`](skills/ade-phone-boss/SKILL.md) (auto-mirrored to `.agents/skills/ade-phone-boss/SKILL.md` on build) supports English, Cantonese (`zh-HK`), and all 9 locales for AGY 2.43 Live Voice dictation — normalizing ASR homophones into 1 `Main Goal` + `Little Jobs`.
- **Optional HTTP Companion (`npm run start:mobile`)**: Loopback default, fail-closed `≥24`-char bearer token (`timingSafeEqual`), Host/Origin DNS-rebinding & CSRF guards, per-response CSP nonces, and stateless `/mcp`.

<p align="right"><a href="#top">↑ Back to top</a></p>

---

<a id="languages"></a>
## 9-Locale README & Runtime UI

English (`en`) is default across `plugin.json`, `README.md`, and the UI. Choose your README language below, or switch the app UI at runtime from the sidebar or mobile top bar — **zero bloated translated LLM tool schemas**:

| Code | Language | README | App UI |
| :---: | :--- | :--- | :---: |
| `en` | **English** *(default)* | **You are here** | Built-in |
| `zh-HK` | 繁體中文（香港） | [Read 繁體中文（香港） →](docs/i18n/README.zh-HK.md) | Built-in |
| `zh-TW` | 繁體中文（台灣） | [Read 繁體中文（台灣） →](docs/i18n/README.zh-TW.md) | Built-in |
| `zh-CN` | 简体中文 | [Read 简体中文 →](docs/i18n/README.zh-CN.md) | Built-in |
| `ja` | 日本語 | [Read 日本語 →](docs/i18n/README.ja.md) | Built-in |
| `ko` | 한국어 | [Read 한국어 →](docs/i18n/README.ko.md) | Built-in |
| `es` | Español | [Read Español →](docs/i18n/README.es.md) | Built-in |
| `de` | Deutsch | [Read Deutsch →](docs/i18n/README.de.md) | Built-in |
| `fr` | Français | [Read Français →](docs/i18n/README.fr.md) | Built-in |

<p align="right"><a href="#top">↑ Back to top</a></p>

---

<a id="ship-gates"></a>
## 5-Gate Review & Draft-Only PR

Every lane must clear **all 5 gates** before `gh pr create --draft` runs (never auto-merges `main`; `scripts/issue_dispatch.py` enforces `--draft` unconditionally):

1. **Zero Secrets** — scans working tree, rename sources/targets, and branch history against `baseRef` (local or `origin/`, **fail-closed** if missing); catches `.env`, `*.env`, `*.pem`, `*.key`, `credentials.(json|ya?ml|toml)`, `*.tfstate`, and `.dev.vars`.
2. **Disjoint Ownership** — blocks out-of-bounds edits outside `ownedFiles`.
3. **Little Jobs Complete** — every checklist item checked `[x]`.
4. **Fresh `HEAD` Verify** — deterministic `verify` passed (`exit 0`) on the exact current commit.
5. **Independent Blind Review** — read-only diff review via Red-Team (`APPROVE` / `REJECT`).

<p align="right"><a href="#top">↑ Back to top</a></p>

---

<a id="install"></a>
## Step-by-Step Installation

### Prerequisites
- **Antigravity** Desktop v2.43+ (or CLI `agy` v1.6+)
- **Node.js `>= 20`** & **npm** (`node -v`) — required to run the local MCP server and bundle dependencies
- **Git** (`git --version`)
- *Optional:* **GitHub CLI (`gh`)** logged in (`gh auth login`) for Draft-Only PRs, and **Python 3** for `scripts/issue_dispatch.py`

### 1. Clone, Install Dependencies & Verify
> `npm install` is required so `node_modules/` gets copied into your Antigravity plugins folder.

```bash
git clone https://github.com/trexstudio-bot/ade-mission-control.git
cd ade-mission-control
npm install
npm run verify   # Rebuilds dist/app.html + syncs skill mirror + passes all 19 tests
```

### 2. Copy into Your Antigravity Plugins Folder

**macOS / Linux:**
```bash
mkdir -p ~/.gemini/config/plugins/ade-mission-control
rsync -a --exclude .git --exclude .DS_Store --exclude __pycache__ \
  ./ ~/.gemini/config/plugins/ade-mission-control/
```

**Windows (PowerShell):**
```powershell
$dst = "$env:USERPROFILE\.gemini\config\plugins\ade-mission-control"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
robocopy . $dst /E /XD .git __pycache__ /XF .DS_Store Thumbs.db
```

### 3. Validate & Enable in Antigravity
```bash
agy plugin validate ~/.gemini/config/plugins/ade-mission-control --strict
agy plugin list | grep ade-mission-control
```
1. Open **Antigravity → Settings → Plugins → MCP Servers**.
2. Confirm **`ade-mission-control`** is **enabled** (if disabled, toggle it on).
3. Click **Reload** on **`ade-mission-control_control`** (or restart Antigravity once).

### 4. Register Your First Repo & Start
In any Antigravity chat, run:

> `Open ADE Mission Control and lock my Main Goal`

1. Click **`+`** next to the repo switcher and pick any **local Git repository**.
2. Set a 1-line **`Main Goal`** at the top bar (**Focus Lock**).
3. Type one sentence (`Auto` / `Fix Bug` / `Feature / UI`) and click **Dispatch**.

### Updating & Uninstalling
- **Update:** Inside your clone, run `git pull && npm install && npm run verify`, repeat Step 2 to copy over `~/.gemini/config/plugins/ade-mission-control/`, then reload `ade-mission-control_control`.
- **Uninstall:** Remove `~/.gemini/config/plugins/ade-mission-control/` (macOS/Linux) or `$env:USERPROFILE\.gemini\config\plugins\ade-mission-control` (Windows). To wipe saved tasks and custom bots too, delete `~/.gemini/antigravity/plugin_data/ade-mission-control/`.

<details>
<summary><strong>Install Troubleshooting</strong></summary>

- **Server fails to start (`Cannot find module '@modelcontextprotocol/sdk'`):** You copied the repo before running `npm install`, or excluded `node_modules/`. Run `npm install` inside `~/.gemini/config/plugins/ade-mission-control/` and reload the MCP server.
- **`node` not found when Antigravity launches from GUI:** Install Node `>= 20` globally (e.g. Homebrew `/opt/homebrew/bin/node`, official installer on Windows) and restart Antigravity so it inherits `PATH`.
- **`open_ade_control` doesn't appear after install:** Confirm `agy plugin list` shows `ade-mission-control (enabled, 3.2.0)`, then fully restart Antigravity once.
- **Draft PR fails with auth error:** Run `gh auth login` and verify `gh auth status` succeeds.
- **`Harness Doctor` says `OPTIONAL_NOT_INSTALLED`:** Totally normal — `agy-harness` is an optional companion plugin; ADE Mission Control runs independently without it.

</details>

<details>
<summary><strong>Optional Configuration, Webhook &amp; Security Specs</strong></summary>

- **Action-Only Push Webhook (`lib/notify.mjs`)**: Set `ADE_WEBHOOK_URL` (Discord / Telegram / `ntfy.sh` / JSON) to notify only on spin pause, loop cap, or Ready-to-Ship. HTTPS-only, DNS-pinned SSRF blocking, `≤4s` timeout, Slack/DB URI scrubbing, zero code or secrets in payloads.
- **Mobile HTTP Companion**: `ADE_HTTP_TOKEN="$(openssl rand -hex 24)" npm run start:mobile` (listens on loopback `:3847` by default).
- **MCP Tool Annotations (33 total)**: `1` model-visible (`open_ade_control`) + `32` `APP_ONLY` — **`9` read-only** (zero disk writes), **`6` destructive**, **`18` non-destructive mutating**.
- **Runtime Footprint**: Zero-dependency single-file UI (`dist/app.html`, ~781 KB, `<1 MiB`) built via `esbuild`.
- **Red-Team Suite**: `19/19` automated checks covering path/symlink containment, macOS symlinked `dataDir` worktrees, `role="auto"` read-only custom bot guards, non-shadowing handoffs, content-hashed Anti-Spin checks, weighted CJK token caps, SSRF guards, AGY LS model-alias routing (`neon/carbon → pro`, `helium → flash`, `hydrogen → flash_lite`), and XSS-safe Grokbot SVG rendering.

</details>

---

<a id="faq"></a>
## FAQ & Quick Troubleshooting

<details>
<summary><strong>Do I need to restart Antigravity after installing or updating?</strong></summary>

Reload **`ade-mission-control_control`** in **Plugins → MCP Servers** (or restart Antigravity). Reloading refreshes the `33/33` MCP tool annotations and the latest single-file UI (`dist/app.html`).
</details>

<details>
<summary><strong>Can ADE push or merge directly to <code>main</code>?</strong></summary>

No. Bots work in isolated Git Worktree lanes, must clear all 5 gates, and open **Draft-Only PRs** (`gh pr create --draft`). Merging to `main` always requires a human click on GitHub.
</details>

<details>
<summary><strong>How do I switch the UI language inside the app?</strong></summary>

Click the language dropdown in the bottom of the left sidebar (Desktop) or top bar (Mobile). ADE auto-detects your browser language on first launch, falls back to English (`en`) for missing keys, and saves your pick in `localStorage`.
</details>

<details>
<summary><strong>A bot paused itself with "Spin blocked" — what should I do?</strong></summary>

It detected 2 consecutive empty or duplicate moves so you don't waste tokens. Open the pinned **Needs You** card, type a short hint (e.g., `"Check src/auth/session.js line 42"`), and press **Enter** to unblock. Check **"Remember this rule"** only if you want that tip saved permanently.
</details>

<details>
<summary><strong>Will bots automatically save unverified guesses into long-term memory?</strong></summary>

No. Memory writes strictly require **explicit human confirmation** (`humanConfirmed: true`, checkbox **unchecked by default**). You can edit, delete, or export every saved rule inside **Crew → Memory (N)**.
</details>

<details>
<summary><strong>Where is my data stored, and how do I uninstall cleanly?</strong></summary>

All runtime state lives strictly locally under `~/.gemini/antigravity/plugin_data/ade-mission-control/` (`0700` dirs / `0600` files) — zero cloud sync, zero telemetry. Remove `~/.gemini/config/plugins/ade-mission-control/` (and optionally that `plugin_data` folder) to uninstall.
</details>

<p align="right"><a href="#top">↑ Back to top</a></p>

---

## Privacy & Local-First Storage

- All runtime state (`workspaces.json`, `ledger.json`, `context_bus.json`, `bots/`) lives strictly locally under `~/.gemini/antigravity/plugin_data/ade-mission-control/` (`0700` dirs / `0600` files).
- Zero hardcoded credentials, emails, host paths, or telemetry.

---

<p align="center">
  <sub>Built for Antigravity v2.43.1 · CLI v1.6.4 · Gemini Helium &amp; Neon · Local-first · Zero telemetry</sub>
</p>
