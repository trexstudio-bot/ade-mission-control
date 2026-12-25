# ADE Mission Control — DESIGN.md (v3.2 Linear SaaS + Grokbot Avatars)

## Visual Direction (Operate Mode · Full-Viewport Desktop + Mobile `<=780px`)
- **Full-Viewport Linear SaaS Shell**:
  - **Desktop (`> 780px`)**: Edge-to-edge layout (`width: 100%`) with collapsible left sidebar (`248px` → `64px` rail, persisted to `localStorage`): workspace/repo switcher, 4 primary views (**Mission**, **Worktrees**, **Ship Queue**, **Bot Squad**), live active bots rail with mini animated Grokbot SVGs, and bottom utility stack (**Auto 0-Popup** status card, **9-locale** selector, **Dark/Light** toggle).
  - **Mobile (`<= 780px` or `hostContext.platform === "mobile"`)**: `100dvh` flex app shell — slim 1-line Focus Top Bar (`flex-shrink: 0`) + independently scrolling `.stage-body` (`padding-bottom + env(safe-area-inset-bottom)`) + optional sticky Review dual-action bar + 4-tab bottom navigation (`Mission` / `Worktrees` / `Ship` / `Squad`).
- **Grokbot-Style Pure Inline SVG Animated Bot Avatars (`src/icons.js`)**:
  - Zero external assets; silhouette styles (`visor`, `round`, `box`, `antenna`, `crown`, `shield`) + curated accent hex palette.
  - 6 GPU-only CSS state animations (honoring `@media (prefers-reduced-motion: reduce)`): `idle` (gentle float + blink), `thinking` (Neon visor sweep), `working` (Helium bounce + sparks), `spin` (amber dizzy `X X` eyes), `frozen` (calm paused `- -` eyes), `celebrate` (green `^ ^` jump).
- **Voice-First Single-Line Command Bar & 60s Simple Mode**:
  - Compact single-line input bar with mic icon, Enter-to-dispatch (`e.isComposing` CJK/IME guard), 3 quick cards (`Plan` / `Build` / `Ship`), and expandable `Pro / Advanced` mode.
- **Selectable Squad, Custom Bots & Trainable Memory**:
  - **Bot Squad** view: per-bot Mission Squad switch (`role="switch"`), **Create Custom Bot** modal with live animated Grokbot state preview, 2-tap safe Delete for custom bots, and slide-over **Memory Drawer** (`playbook.md` capped at 20 lines / `<=300` tok, human-confirmed `lessons.md` CRUD + Export `.md`).
  - Human-confirmed **"Remember this rule"** toggle (default unchecked) on **Anti-Spin Unlock** and **Request Fix** flows. Never auto-saves unverified agent output.
- **Cache-First Prompt Compiler (`lib/bots.mjs`)**:
  - `static guardrails → static bot playbook (<=300 tok) → shared repoDigest (<=150 tok) → dynamic Top-3 BM25 lessons (<=250 tok) → current task`.
- **9-Locale i18n & Surface Invariants**:
  - `en` default + `zh-HK`, `zh-TW`, `zh-CN`, `ja`, `ko`, `es`, `de`, `fr`. 4-step dark/light token ladder (`--canvas` → `--surface-1..3`), accent `#5e6ad2` / `#4e59c7`, `16px` mobile inputs, `>=44px` touch targets, hover gated behind `@media (hover: hover) and (pointer: fine)`.
