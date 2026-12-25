<a id="top"></a>
<div align="center">

<a href="#showcase">
  <img src="https://github.com/user-attachments/assets/21fc3fbd-015b-4cdd-820e-a95a9d1c8a3f" alt="ADE Mission Control v3.2.0 — Linear-SaaS-Steuerung und Mobile-App für Antigravity" width="100%" />
</a>

<br /><br />

<p>
  🌐 <a href="../../README.md">English</a> &nbsp;·&nbsp;
  <a href="./README.zh-HK.md">繁體中文（香港）</a> &nbsp;·&nbsp;
  <a href="./README.zh-TW.md">繁體中文（台灣）</a> &nbsp;·&nbsp;
  <a href="./README.zh-CN.md">简体中文</a> &nbsp;·&nbsp;
  <a href="./README.ja.md">日本語</a> &nbsp;·&nbsp;
  <a href="./README.ko.md">한국어</a> &nbsp;·&nbsp;
  <a href="./README.es.md">Español</a> &nbsp;·&nbsp;
  <strong>Deutsch</strong> &nbsp;·&nbsp;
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

**[60-Sek-Start](#quickstart)** &nbsp;·&nbsp;
**[Vorschau](#showcase)** &nbsp;·&nbsp;
**[Warum ADE](#why-ade)** &nbsp;·&nbsp;
**[Architektur](#architecture)** &nbsp;·&nbsp;
**[Eigene Bots](#custom-bots)** &nbsp;·&nbsp;
**[Routing](#routing)** &nbsp;·&nbsp;
**[Phone App](#phone-app)** &nbsp;·&nbsp;
**[Installation](#install)** &nbsp;·&nbsp;
**[FAQ](#faq)**

</div>

---

> **`/swarm` läuft schnell; ADE steuert, isoliert, trainiert und liefert sicher.**

**ADE Mission Control** ist eine lokale, schlanke Governance-Schicht für **Antigravity v2.43.1 + CLI v1.6.4 + Gemini Helium & Neon**. Sie verwandelt chaotisches Multi-Agent-Coding in einen ruhigen **Linear-SaaS-Workspace** mit **animierten Grokbot-SVG-Bots**, **wählbaren Mission-Teams**, **eigenen Bots**, **menschlich bestätigtem Cache-First-Gedächtnis**, **isolierten Git-Worktree-Lanes** und **5-Gate-Draft-Only-PRs**.

> [!TIP]
> **Neu hier? Starte mit 1 Satz:** Setze dein `Main Goal`, bleibe im **Einfach-Modus** (`1. Plan` → `2. Build` → `3. Ship`) und öffne **`Pro / Erweitert`** nur bei Bedarf für manuelle Bot-Auswahl, `ownedFiles`-Whitelist oder Handoff-Details.

---

<a id="quickstart"></a>
## Deine ersten 60 Sekunden

Ohne kompliziertes Setup — 3 Schritte von der Idee zum Draft PR:

| Schritt | Was du tust | Was ADE für dich übernimmt |
| :---: | :--- | :--- |
| **1. Öffnen** | `Öffne ADE Mission Control und sperre mein Main Goal` ausführen | Registriert dein lokales Git-Repo und pinnt oben einen 1-Zeilen-**Focus Lock** |
| **2. Starten** | Einen Satz tippen und `Auto`, `Bugfix` oder `Feature / UI` wählen | Routet zum passenden **Neon / Helium**-Bot in einer isolierten Git-Worktree-Lane |
| **3. Liefern** | **Ship** öffnen → **Visual Proof** + 5 grüne Gates prüfen → **Draft PR** | Prüft Secrets, `ownedFiles` & Teilaufgaben und öffnet einen **Draft-Only PR** |

### Welche Ansicht passt wofür?

| Tab | Ideal für | Tägliche Aktion |
| :--- | :--- | :--- |
| **Start** (`Leitstand`) | Aufgaben starten & Bots entsperren | 1 Satz absenden, **Needs You** lösen, global pausieren |
| **Ship** (`Prüfen & Senden`) | Fertige Änderungen freigeben | Visual Proof prüfen, Unified Diff lesen, **Zurück** oder **Draft PR** |
| **Team** (`Bot-Team`) | Bots wählen & trainieren | Squad-Schalter umschalten, **eigene Bots** bauen, **`Memory (N)`** pflegen |
| **Ops** (`Betrieb`) | Diagnose & Aufräumen | Worktree-Lanes prüfen, Harness-Check starten, verwaiste Lanes entfernen |

### Prompts zum direkten Kopieren

Einfach in Antigravity einfügen:

```text
Öffne ADE Mission Control und sperre mein Main Goal
```

```text
Behebe den Punkte-Reset-Bug beim Neuladen, ergänze einen Regressionstest und führe verify aus
```

```text
Poliere den mobilen Checkout-Abstand, mache Desktop- & Mobil-Screenshots und bereite einen Draft PR vor
```

```text
Nutze /ade-phone-boss, um meine Sprachnotiz in ein Main Goal und eine Checkliste umzuwandeln
```

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

<a id="showcase"></a>
## Produktvorschau

### Leitstand — Dark & Light Theme
Ausnahmeorientierter Posteingang: kompakter 1-Zeilen-**Focus Lock**, einzeilige Sprachbefehlsleiste, angehefteter **Needs You**-Bereich mit **Anti-Spin**-Entsperrung + optionaler Regel-Speicherung sowie konsistente Dark/Light-Tokens.

<p align="center">
  <img src="https://github.com/user-attachments/assets/2fbde7f6-b6b4-406e-93e3-6ab2f3cf4ef0" alt="ADE Mission Control Dark Theme volle Breite" width="100%" />
</p>

<details>
<summary><strong>Light Theme ansehen</strong></summary>
<p align="center">
  <img src="https://github.com/user-attachments/assets/874cab2f-79fc-42bf-8aff-e6cc73cb79b5" alt="ADE Mission Control Light Theme volle Breite" width="100%" />
</p>
</details>

### Wählbares Team, eigene Bots & animierte Grokbot-Avatare
Schalte pro Repo fest, welche integrierten oder eigenen Bots mitarbeiten (`12` Bots: `9` integriert + `3` eigen). Erstelle Spezialisten auf **Neon / Helium / Carbon / Hydrogen** mit Live-**6-Status-SVG-Vorschau** (`idle`, `thinking`, `working`, `spin`, `paused`, `done`) und **`Memory (N)`**-Panel.

<p align="center">
  <img src="https://github.com/user-attachments/assets/f1092675-299d-49d4-ac33-618caf40dfa5" alt="Bot-Team 12-Karten-Raster volle Breite" width="100%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/8f2a2886-8da5-4cae-b750-d18c64918f31" alt="Dialog Eigener Bot volle Breite" width="100%" />
</p>

### 3-Sekunden-5-Gate-Draft-PR (Visual Proof + Diff)
Die **Ship Queue** klappt grüne Gates in einen schlanken Statusbalken ein, hängt sandboxed **Visual Proof**-Screenshots an, zeigt einen klappbaren **Unified Diff** und pinnt unten **Zurück / Draft PR**.

<p align="center">
  <img src="https://github.com/user-attachments/assets/3e4e179f-0ef0-470d-9dc1-5a75f386f312" alt="5-Gate Ship Queue mit Visual Proof und Unified Diff" width="100%" />
</p>

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

<a id="why-ade"></a>
## Warum ADE besser ist als rohes `/swarm`

| Funktion | Rohes `/swarm` / Ad-hoc-Agenten | **ADE Mission Control v3.2.0** |
| :--- | :--- | :--- |
| **Leerlauf-Kontext** | Dutzende Schemas pro Turn | **1 sichtbares Modell-Tool** (`open_ade_control`) · 32 `APP_ONLY` |
| **AGY 2.43 Auto-Modus** | Häufige Bestätigungs-Popups | **33/33 MCP-`annotations`** (`9` RO · `6` dest · `18` mut); RO **schreibt nie auf Disk** |
| **Endlosschleifen-Kosten** | Wiederholt Fehlschläge endlos | **Anti-Spin Circuit Breaker** hasht den echten Diff und pausiert nach 2 Leerzügen |
| **Verfrühtes Schließen** | Meldet halbfertige Tasks als fertig | **Little-Jobs Lock** blockiert `verified` / PR bis alles `[x]` ist |
| **Token-Verlust im Team** | Liest Repos neu oder dumpt Chats | **Shared Repo Digest** + **CJK-gewichtete `≤350`-Token-Delta-Handoffs** |
| **Prompt-Cache-Treffer** | Dynamische Regeln zerstören Präfix | **Cache-First-Reihenfolge** setzt Top-3 BM25-Regeln (`≤250t`) **ans Ende** |
| **Speicher-Vergiftung** | Ungeprüfter Output landet im Memory | **Explizite Bestätigung** (`humanConfirmed: true`, standardmäßig aus) |
| **Secret- & Branch-Schutz** | `.env`-Leaks oder Änderungen an `main` | **5 harte Gates** (`origin/` fail-closed, Rename-Verlauf, **Draft-Only PR**) |

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

<a id="architecture"></a>
## Architektur & Cache-First-Speicher

<p align="center">
  <img src="https://github.com/user-attachments/assets/68160562-bdc6-42fb-ac83-16c94e9ace27" alt="ADE Architektur und Cache-First-Speicherstack" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. PLAN (Neon)<br/>1-Zeilen-Sprache / Focus Lock"] --> B["2. BUILD (Helium)<br/>Worktree + Twin-Lock"]
    B --> C["3. TRAIN (Mensch-Gate)<br/>BM25 Top-3 am Ende"]
    C --> D["4. SHIP (5 Gates)<br/>Draft-Only PR"]
    D --> E["Mensch prüft &amp; merged"]
```

### Cache-First Prompt-Compiler (`compileBotPromptBundle`)
Dynamische Inhalte am Ende halten die Implicit-Prompt-Cache-Rate hoch:

```text
[GUARDRAILS]     statischer Sicherheits- & Anti-Spin-Präfix
[BOT-PLAYBOOK]   statisches <=20-Zeilen-Playbook (<=300 gewichtete Tok; gegen Header-Spoofing)
[SHARED-DIGEST]  geteilte Repo-Zusammenfassung (<=150 gewichtete Tok inkl. Header)
[BOT-LESSONS]    dynamische Top-3 BM25-Regeln (<=250 gewichtete Tok, bereinigt)
[BOSS-DIRECTIVE] aktueller Task, ownedFiles, Delta-Handoff, Teilaufgaben (Ende)
```

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

<a id="custom-bots"></a>
## Wählbares Team, eigene Bots & Gedächtnis

- **Active Mission Squad**: Pro Repo in `<dataDir>/bots/squad.json` gespeichert (`readJsonStrict` gegen Beschädigung). Neue eigene Bots treten automatisch bei; `role="auto"` blockiert Schreib-Lanes für schreibgeschützte Auditoren.
- **Eigene Bots CRUD**: Name, Spezialgebiet, **Neon / Helium / Carbon / Hydrogen**-Route, **Worktree-Writer vs Read-Only-Auditor**, Form (`visor` / `round` / `box` / `antenna` / `crown` / `shield`), 9 Farben und statisches `playbook.md` (**≤20 Zeilen / `≤300` gewichtete Tok**).
- **Bestätigtes Gedächtnis (`lib/bot_memory.mjs`)**: Ungeprüfte Agent-Ausgaben werden **nie** automatisch gespeichert. Nur bei aktivierter Option **„Diese Regel merken“** (Standard: aus) in **Anti-Spin-Entsperrung** oder **Nachbesserung anfordern** wird `<dataDir>/bots/<bot-id>/lessons.md` aktualisiert. In **`Memory (N)`** jederzeit einsehen, bearbeiten, löschen oder als `.md` exportieren — manuelle Fußzeilen bleiben erhalten.

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

<a id="routing"></a>
## Neon / Helium Routing & 9 Spezial-Bots

| Bot-Rolle | Route (Fallback) | Zugriff | 4-Schritt-Workflow |
| :--- | :---: | :---: | :--- |
| **Boss-Ingenieur** | `neon` (`pro`) | Steuerung | Ziel sperren → Dateien trennen → Team starten → Freigeben |
| **Architekt** | `neon` (`pro`) | Read-Only | Caller prüfen → Vertrag sperren → `ownedFiles` schneiden → `≤350t` Handoff |
| **Entwickler** | `helium` (`flash`) | Worktree | Lane öffnen → Digest lesen → Teilaufgaben lösen → `verify` grün |
| **Bug-Jäger** | `helium` (`flash`) | Worktree | Ursache reproduzieren → Fehlschlag-Test → Chirurgischer Fix → `verify` grün |
| **UI/UX-Design** | `neon` (`pro`) | Worktree | Tokens angleichen → Hierarchie schärfen → Barrierefreie Motion → Dual-Viewport |
| **QA-Wächter** | `helium` (`flash`) | Worktree | Randfälle prüfen → Race-/Fehler-Tests → Gesamte Suite → Keine schwachen Asserts |
| **Red-Team** | `neon` (`pro` · `carbon`) | Read-Only | `git diff` blind prüfen → Sicherheit → Tests → `APPROVE`/`REJECT` |
| **Optimierer** | `hydrogen` (`flash_lite`) | Worktree | Baseline messen → Ballast & Digest kürzen → Beschleunigen → Benchmark |
| **Release & Doku** | `hydrogen` (`flash_lite`) | Steuerung | Secret-Scan → Changelog & Doku → 5 Gates → **Draft-Only PR** |

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

<a id="phone-app"></a>
## Antigravity Phone App & mehrsprachige Spracheingabe

<p align="center">
  <img src="https://github.com/user-attachments/assets/522210db-f603-4d46-9bb6-8f6fd1416995" alt="Antigravity Phone App Ansichten, 3 Verbindungsmodi und 9 Sprachen" width="100%" />
</p>

- **Mobiles `≤780px`-Layout**: Klappt die Seitenleiste auf 4 untere Tabs (**Start** / **Ship** / **Ops** / **Team**) ein — mit `16px` Anti-Zoom-Eingaben, `≥44px` Touch-Zielen, `env(safe-area-inset-*)`-Abstand und Polling-Pause bei `document.hidden`.
- **Single-Source Voice-Skill**: [`skills/ade-phone-boss/SKILL.md`](../../skills/ade-phone-boss/SKILL.md) (beim Build automatisch nach `.agents/skills/ade-phone-boss/SKILL.md` gespiegelt) unterstützt Deutsch, Englisch, Kantonesisch und alle 9 Sprachen für AGY 2.43 Live Voice — inkl. automatischer Zerlegung in 1 `Main Goal` + `Little Jobs`.
- **Optionaler HTTP-Companion (`npm run start:mobile`)**: Loopback standardmäßig, fail-closed `≥24`-Zeichen-Bearer-Token (`timingSafeEqual`), Host/Origin DNS-Rebinding- & CSRF-Schutz, CSP-Nonce pro Antwort und zustandsloses `/mcp`.

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

<a id="languages"></a>
## README & App-UI in 9 Sprachen

Englisch (`en`) ist Standard in `plugin.json`, `README.md` und der App. Wähle unten die README-Sprache oder schalte die App-Sprache live in der Seitenleiste bzw. mobilen Kopfleiste um — **ohne aufgeblähte übersetzte LLM-Tool-Schemas**:

| Code | Sprache | README | App-UI |
| :---: | :--- | :--- | :---: |
| `en` | English *(Standard)* | [English lesen →](../../README.md) | Integriert |
| `zh-HK` | 繁體中文（香港） | [繁體中文（香港） lesen →](./README.zh-HK.md) | Integriert |
| `zh-TW` | 繁體中文（台灣） | [繁體中文（台灣） lesen →](./README.zh-TW.md) | Integriert |
| `zh-CN` | 简体中文 | [简体中文 lesen →](./README.zh-CN.md) | Integriert |
| `ja` | 日本語 | [日本語 lesen →](./README.ja.md) | Integriert |
| `ko` | 한국어 | [한국어 lesen →](./README.ko.md) | Integriert |
| `es` | Español | [Español lesen →](./README.es.md) | Integriert |
| `de` | **Deutsch** | **Du bist hier** | Integriert |
| `fr` | Français | [Français lesen →](./README.fr.md) | Integriert |

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

<a id="ship-gates"></a>
## 5-Gate-Prüfung & Draft-Only PR

Jede Lane muss **alle 5 Gates** bestehen, bevor `gh pr create --draft` läuft (kein Auto-Merge nach `main`; `scripts/issue_dispatch.py` erzwingt `--draft`):

1. **Keine Secrets** — prüft Arbeitsbaum, Rename-Quellen/-Ziele und Branch-Historie gegen `baseRef` (lokal oder `origin/`, **fail-closed** bei Fehlen); fängt `.env`, `*.env`, `*.pem`, `*.key`, `credentials.(json|ya?ml|toml)`, `*.tfstate` und `.dev.vars`.
2. **Strikte Dateigrenzen** — blockiert Änderungen außerhalb von `ownedFiles`.
3. **Teilaufgaben vollständig** — jeder Eintrag ist `[x]`.
4. **Frisches `HEAD`-`verify`** — deterministisches `verify` (`exit 0`) auf genau diesem Commit.
5. **Unabhängiges Blind-Review** — Read-Only-Red-Team-Diff-Prüfung (`APPROVE` / `REJECT`).

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

<a id="install"></a>
## Schritt-für-Schritt-Installation (macOS / Linux / Windows)

### Voraussetzungen
- **Antigravity** Desktop v2.43+ (oder CLI `agy` v1.6+)
- **Node.js `>= 20`** & **npm** (`node -v`) — erforderlich für den lokalen MCP-Server und Abhängigkeiten
- **Git** (`git --version`)
- *Optional:* **GitHub CLI (`gh`)** (`gh auth login`) für Draft-Only PRs und **Python 3** für `scripts/issue_dispatch.py`

### 1. Klonen, Abhängigkeiten installieren & prüfen
> Führe `npm install` vorher aus, damit `node_modules/` mit in den Plugin-Ordner kopiert wird.

```bash
git clone https://github.com/trexstudio-bot/ade-mission-control.git
cd ade-mission-control
npm install
npm run verify   # Baut dist/app.html + spiegelt Skill + startet alle 19 Testsuiten
```

### 2. In den Antigravity-Plugins-Ordner kopieren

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

### 3. Validieren & in Antigravity aktivieren
```bash
agy plugin validate ~/.gemini/config/plugins/ade-mission-control --strict
agy plugin list | grep ade-mission-control
```
1. Öffne **Antigravity → Settings → Plugins → MCP Servers**.
2. Prüfe, dass **`ade-mission-control`** auf **enabled** steht.
3. Klicke bei **`ade-mission-control_control`** auf **Reload** (oder starte Antigravity einmal neu).

### 4. Erstes Repo registrieren & loslegen
Führe in einem beliebigen Antigravity-Chat aus:

> `Öffne ADE Mission Control und sperre mein Main Goal`

1. Klicke neben dem Repo-Umschalter auf **`+`** und wähle ein **lokales Git-Repo**.
2. Setze oben im **Focus Lock** dein 1-Zeilen-**`Main Goal`**.
3. Tippe einen Satz (`Auto` / `Bugfix` / `Feature / UI`) und starte die Aufgabe.

### Update & Deinstallation
- **Update:** Im Klon `git pull && npm install && npm run verify` ausführen, Schritt 2 wiederholen und `ade-mission-control_control` neu laden.
- **Deinstallieren:** Lösche `~/.gemini/config/plugins/ade-mission-control/` (Windows: `$env:USERPROFILE\.gemini\config\plugins\ade-mission-control`). Für ein komplettes Zurücksetzen lösche optional auch `~/.gemini/antigravity/plugin_data/ade-mission-control/`.

<details>
<summary><strong>Hilfe bei Installationsproblemen</strong></summary>

- **Server startet nicht (`Cannot find module '@modelcontextprotocol/sdk'`):** Ohne `npm install` kopiert oder `node_modules/` fehlt. Führe `npm install` in `~/.gemini/config/plugins/ade-mission-control/` aus und lade MCP neu.
- **`node` nicht gefunden (GUI-Start):** Installiere Node `>= 20` global (Homebrew / Windows-Installer) und starte Antigravity neu.
- **`open_ade_control` erscheint nicht:** Prüfe per `agy plugin list`, ob `ade-mission-control (enabled, 3.2.0)` gelistet ist, und starte Antigravity vollständig neu.
- **Draft PR scheitert an Auth:** Führe `gh auth login` aus und prüfe `gh auth status`.
- **`Harness Doctor` meldet `OPTIONAL_NOT_INSTALLED`:** Völlig normal — `agy-harness` ist optional; ADE läuft eigenständig weiter.

</details>

<details>
<summary><strong>Optionale Konfiguration, Webhook &amp; Sicherheitsdetails</strong></summary>

- **Action-Only-Webhook (`lib/notify.mjs`)**: `ADE_WEBHOOK_URL` (Discord / Telegram / `ntfy.sh` / JSON) meldet nur Spin-Pausen, Loop-Limits oder Ready-to-Ship. HTTPS-only, DNS-gepinnter SSRF-Schutz, `≤4s` Timeout, Slack/DB-URI-Bereinigung, null Code oder Secrets.
- **Mobiler HTTP-Companion**: `ADE_HTTP_TOKEN="$(openssl rand -hex 24)" npm run start:mobile` (Loopback `:3847`).
- **MCP Tool Annotations (33 gesamt)**: `1` modellsichtbar (`open_ade_control`) + `32` `APP_ONLY` — **`9` read-only** (null Disk-Schreibzugriffe), **`6` destruktiv**, **`18` nicht-destruktiv mutierend**.
- **Größe**: Abhängigkeitsfreie Single-File-UI (`dist/app.html`, ~781 KB, `<1 MiB`) via `esbuild`.
- **Red-Team-Suite**: `19/19` automatische Tests (Pfad-/Symlink-Grenzen, macOS-Symlink-`dataDir`-Worktrees, `role="auto"` Read-Only-Schutz, nicht-überschreibende Handoffs, inhaltsgehashte Anti-Spin-Checks, gewichtete CJK-Token-Limits, SSRF-Schutz, AGY-LS-Modellmapping `neon/carbon → pro`·`helium → flash`·`hydrogen → flash_lite` und XSS-sicheres Grokbot-SVG).

</details>

---

<a id="faq"></a>
## FAQ & schnelle Hilfe

<details>
<summary><strong>Muss ich Antigravity nach der Installation oder einem Update neu starten?</strong></summary>

Lade **`ade-mission-control_control`** unter **Plugins → MCP Servers** neu (oder starte Antigravity neu), um alle `33/33` MCP-Annotations und die aktuelle `dist/app.html` zu aktivieren.
</details>

<details>
<summary><strong>Kann ADE versehentlich direkt auf <code>main</code> pushen oder mergen?</strong></summary>

Nein. Bots arbeiten in isolierten Git-Worktree-Lanes, müssen alle 5 Gates bestehen und öffnen ausschließlich **Draft-Only PRs** (`gh pr create --draft`). Den Merge klickt immer ein Mensch auf GitHub.
</details>

<details>
<summary><strong>Wie wechsle ich die Sprache in der App selbst?</strong></summary>

Klicke auf die Sprachauswahl unten in der linken Seitenleiste (Desktop) oder oben (Mobil). Beim ersten Start wird die Browsersprache erkannt, fehlende Keys fallen auf Englisch (`en`) zurück und deine Wahl landet in `localStorage`.
</details>

<details>
<summary><strong>Ein Bot hat mit „Spin blocked“ pausiert — was tun?</strong></summary>

Er hat 2 leere oder identische Züge in Folge erkannt, um Tokens zu sparen. Tippe in der angehefteten **Needs You**-Karte einen kurzen Hinweis ein (z. B. `Prüfe src/auth/session.js Zeile 42`) und drücke **Enter**. Setze **„Diese Regel merken“** nur, wenn er sie dauerhaft behalten soll.
</details>

<details>
<summary><strong>Speichern Bots unbestätigte Vermutungen automatisch im Langzeitgedächtnis?</strong></summary>

Nein. Speicher-Schreibzugriffe erfordern immer **explizite menschliche Bestätigung** (`humanConfirmed: true`, Standard: aus). Unter **Team → Memory (N)** kannst du jede Regel bearbeiten, löschen oder exportieren.
</details>

<details>
<summary><strong>Wo liegen meine Daten und wie deinstalliere ich sauber?</strong></summary>

Alles liegt lokal unter `~/.gemini/antigravity/plugin_data/ade-mission-control/` (`0700`-Ordner / `0600`-Dateien) — ohne Cloud-Sync und ohne Telemetrie. Lösche `~/.gemini/config/plugins/ade-mission-control/` (optional inkl. `plugin_data`).
</details>

<p align="right"><a href="#top">↑ Nach oben</a></p>

---

## Datenschutz & lokale Speicherung

- Sämtliche Zustände (`workspaces.json`, `ledger.json`, `context_bus.json`, `bots/`) verbleiben lokal unter `~/.gemini/antigravity/plugin_data/ade-mission-control/` (`0700` / `0600`).
- Keine fest einprogrammierten Zugangsdaten, E-Mails, Pfade oder Telemetrie.

---

<p align="center">
  <sub>Gebaut für Antigravity v2.43.1 · CLI v1.6.4 · Gemini Helium &amp; Neon · Local-first · Keine Telemetrie</sub>
</p>
