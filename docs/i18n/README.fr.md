<a id="top"></a>
<div align="center">

<a href="#showcase">
  <img src="https://github.com/user-attachments/assets/21fc3fbd-015b-4cdd-820e-a95a9d1c8a3f" alt="ADE Mission Control v3.2.0 — Interface SaaS façon Linear et app mobile pour Antigravity" width="100%" />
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
  <a href="./README.de.md">Deutsch</a> &nbsp;·&nbsp;
  <strong>Français</strong>
</p>

[![Version](https://img.shields.io/badge/version-3.2.0-5e6ad2?style=flat-square)](../../plugin.json)
[![Tests](https://img.shields.io/badge/red--team_suite-19%2F19_passing-22c55e?style=flat-square)](../../tests/ade_v3.test.mjs)
[![MCP Annotations](https://img.shields.io/badge/MCP_annotations-33%2F33_(9_ro_%C2%B7_6_dest_%C2%B7_18_mut)-5e6ad2?style=flat-square)](#why-ade)
[![Model Tools](https://img.shields.io/badge/model--visible_tools-1_only-22c55e?style=flat-square)](#why-ade)
[![Locales](https://img.shields.io/badge/i18n-9_locales_(en_default)-22c55e?style=flat-square)](#languages)
[![Phone App](https://img.shields.io/badge/Phone_App-iOS_%26_Android-22c55e?style=flat-square)](#phone-app)
[![PR Gate](https://img.shields.io/badge/PR_Gate-5_Gates_%C2%B7_Draft--Only-f59e0b?style=flat-square)](#ship-gates)

<br />

**[Départ 60s](#quickstart)** &nbsp;·&nbsp;
**[Aperçu](#showcase)** &nbsp;·&nbsp;
**[Pourquoi ADE](#why-ade)** &nbsp;·&nbsp;
**[Architecture](#architecture)** &nbsp;·&nbsp;
**[Bots perso](#custom-bots)** &nbsp;·&nbsp;
**[Routage](#routing)** &nbsp;·&nbsp;
**[App mobile](#phone-app)** &nbsp;·&nbsp;
**[Installer](#install)** &nbsp;·&nbsp;
**[FAQ](#faq)**

</div>

---

> **`/swarm` va vite ; ADE gouverne, isole, entraîne et livre sereinement.**

**ADE Mission Control** est une couche de gouvernance locale et légère conçue pour **Antigravity v2.43.1 + CLI v1.6.4 + Gemini Helium & Neon**. Elle transforme le multi-agent chaotique en un espace **SaaS façon Linear** apaisant, avec **avatars Grokbot SVG animés**, **équipes sélectionnables**, **bots personnalisés**, **mémoire Cache-First confirmée par l'humain**, **voies Git Worktree isolées** et **PRs en brouillon à 5 portes**.

> [!TIP]
> **Nouveau ici ? Commence en 1 phrase :** Verrouille ton `Main Goal`, reste en **Mode Simple** (`1. Plan` → `2. Build` → `3. Ship`) et ouvre **`Pro / Avancé`** uniquement pour choisir un bot manuellement, définir `ownedFiles` ou inspecter les passations.

---

<a id="quickstart"></a>
## Vos 60 premières secondes

Aucune configuration lourde — 3 étapes de l'idée au Draft PR :

| Étape | Ce que vous faites | Ce qu'ADE gère pour vous |
| :---: | :--- | :--- |
| **1. Ouvrir** | Lancez `Ouvre ADE Mission Control et verrouille mon Main Goal` | Enregistre votre dépôt Git local et épingle un **Focus Lock** d'1 ligne en haut |
| **2. Lancer** | Tapez une phrase et choisissez `Auto`, `Bug` ou `Feature / UI` | Oriente vers le bon bot **Neon / Helium** dans un Git Worktree isolé |
| **3. Livrer** | Ouvrez **Livrer** → vérifiez **Visual Proof** + 5 portes vertes → **Draft PR** | Scanne les secrets, contrôle `ownedFiles` et sous-tâches, puis ouvre un **Draft-Only PR** |

### Quelle vue ouvrir ?

| Onglet | Idéal pour | Action quotidienne |
| :--- | :--- | :--- |
| **Poste** (`Poste de commandement`) | Démarrer & débloquer les bots | Envoyer 1 phrase, traiter **À traiter**, arrêt global |
| **Livrer** (`Revue & Livraison`) | Valider les changements terminés | Voir les captures Visual Proof, lire le Unified Diff, **Renvoyer** ou **Draft PR** |
| **Équipe** (`Équipe Bot`) | Composer & entraîner les bots | Activer/désactiver les membres, créer des **bots perso**, éditer **`Memory (N)`** |
| **Ops** (`Opérations`) | Diagnostic & nettoyage | Inspecter les voies Worktree, lancer le diagnostic, purger les voies orphelines |

### Prompts prêts à copier

Collez-en un directement dans Antigravity :

```text
Ouvre ADE Mission Control et verrouille mon Main Goal
```

```text
Corrige le bug de reset du score au rechargement, ajoute un test de régression et lance verify
```

```text
Améliore les marges du paiement mobile, capture Desktop + Mobile et prépare un Draft PR
```

```text
Utilise /ade-phone-boss pour transformer ma note vocale en Main Goal et liste de petites tâches
```

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

<a id="showcase"></a>
## Aperçu produit

### Poste de commandement — Thèmes Sombre & Clair
Boîte de réception axée sur les exceptions : **Focus Lock** compact sur 1 ligne, barre vocale sur 1 ligne, section **Needs You** épinglée avec déblocage **Anti-Spin** + règle optionnelle mémorisable, et parité complète sombre/clair.

<p align="center">
  <img src="https://github.com/user-attachments/assets/2fbde7f6-b6b4-406e-93e3-6ab2f3cf4ef0" alt="ADE Mission Control Thème Sombre pleine largeur" width="100%" />
</p>

<details>
<summary><strong>Aperçu Thème Clair</strong></summary>
<p align="center">
  <img src="https://github.com/user-attachments/assets/874cab2f-79fc-42bf-8aff-e6cc73cb79b5" alt="ADE Mission Control Thème Clair pleine largeur" width="100%" />
</p>
</details>

### Équipe sélectionnable, bots perso & avatars Grokbot animés
Choisissez quels bots intégrés ou perso rejoignent la mission du dépôt (`12` bots : `9` intégrés + `3` perso). Créez des spécialistes **Neon / Helium / Carbon / Hydrogen** avec aperçu **SVG 6 états** (`idle`, `thinking`, `working`, `spin`, `paused`, `done`) et tiroir **`Memory (N)`**.

<p align="center">
  <img src="https://github.com/user-attachments/assets/f1092675-299d-49d4-ac33-618caf40dfa5" alt="Grille de 12 bots pleine largeur" width="100%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/8f2a2886-8da5-4cae-b750-d18c64918f31" alt="Fenêtre de création de bot personnalisé pleine largeur" width="100%" />
</p>

### Draft PR en 3 secondes et 5 portes (Visual Proof + Diff)
La **file de livraison** replie les portes vertes en un bandeau fin, joint les captures **Visual Proof**, affiche un **Unified Diff** dépliable et fixe en bas la barre **Renvoyer / Draft PR**.

<p align="center">
  <img src="https://github.com/user-attachments/assets/3e4e179f-0ef0-470d-9dc1-5a75f386f312" alt="File de livraison 5 portes avec Visual Proof et Unified Diff" width="100%" />
</p>

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

<a id="why-ade"></a>
## Pourquoi ADE surpasse `/swarm` brut

| Capacité | `/swarm` brut / Agents ad hoc | **ADE Mission Control v3.2.0** |
| :--- | :--- | :--- |
| **Coût contexte inactif** | Des dizaines de schémas à chaque tour | **1 seul outil visible** (`open_ade_control`) · 32 `APP_ONLY` |
| **Mode Auto AGY 2.43** | Popups de confirmation répétés | **33/33 `annotations` MCP** (`9` RO · `6` dest · `18` mut) ; RO **n'écrit jamais sur disque** |
| **Boucles infinies** | Réessaie indéfiniment | **Disjoncteur Anti-Spin** hache le diff réel et met en pause après 2 tours vides |
| **Clôtures prématurées** | Marque « terminé » à moitié fait | **Verrou Little-Jobs** bloque `verified` / PR tant que tout n'est pas `[x]` |
| **Gaspillage de tokens** | Relit le dépôt ou colle des chats | **Shared Repo Digest** + **passations delta `≤350` tokens CJK pondérés** |
| **Stabilité du cache** | La mémoire dynamique casse le préfixe | **Ordre Cache-First** plaçant le Top-3 BM25 (`≤250t`) **en fin de prompt** |
| **Poisoning mémoire** | Sauvegarde des sorties non vérifiées | **Confirmation humaine explicite** (`humanConfirmed: true`, décochée par défaut) |
| **Secrets & branche `main`** | Fuite `.env` ou écriture sur `main` | **5 portes strictes** (`origin/` fail-closed, scan des renommages, **Draft-Only PR**) |

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

<a id="architecture"></a>
## Architecture & Mémoire Cache-First

<p align="center">
  <img src="https://github.com/user-attachments/assets/68160562-bdc6-42fb-ac83-16c94e9ace27" alt="Architecture ADE et pile mémoire Cache-First" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. PLAN (Neon)<br/>Voix 1 ligne / Focus Lock"] --> B["2. BUILD (Helium)<br/>Worktree + Double Verrou"]
    B --> C["3. TRAIN (Gate Humain)<br/>Top-3 BM25 en queue"]
    C --> D["4. SHIP (5 Portes)<br/>Draft-Only PR"]
    D --> E["Revue &amp; Merge Humain"]
```

### Compilateur Cache-First (`compileBotPromptBundle`)
Placer les éléments dynamiques à la fin préserve un fort taux de réussite Implicit Prompt Cache :

```text
[GUARDRAILS]     préfixe statique de sécurité et d'anti-spin
[BOT-PLAYBOOK]   playbook statique <=20 lignes (<=300 tok pondérés ; en-têtes falsifiés neutralisés)
[SHARED-DIGEST]  résumé partagé du dépôt (<=150 tok pondérés avec en-tête)
[BOT-LESSONS]    Top-3 règles BM25 confirmées (<=250 tok pondérés, assainies)
[BOSS-DIRECTIVE] tâche en cours, ownedFiles, passation delta, petites tâches (fin)
```

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

<a id="custom-bots"></a>
## Équipe sélectionnable, bots perso & mémoire

- **Active Mission Squad** : Interrupteurs par dépôt stockés dans `<dataDir>/bots/squad.json` (protégé par `readJsonStrict`). Les nouveaux bots perso rejoignent automatiquement l'équipe et `role="auto"` empêche les auditeurs en lecture seule d'ouvrir une voie d'écriture.
- **CRUD Bots Perso** : Nom, spécialité, route **Neon / Helium / Carbon / Hydrogen**, **Écrivain Worktree vs Auditeur lecture seule**, silhouette (`visor` / `round` / `box` / `antenna` / `crown` / `shield`), 9 couleurs et `playbook.md` statique (**≤20 lignes / `≤300` tok pondérés**).
- **Mémoire Confirmée (`lib/bot_memory.mjs`)** : Aucune sortie non vérifiée n'est enregistrée automatiquement. Ce n'est qu'en cochant **« Mémoriser cette règle »** (décochée par défaut) lors d'un **Déblocage Anti-Spin** ou d'une **Demande de correction** qu'elle rejoint `<dataDir>/bots/<bot-id>/lessons.md`. Modifiable, supprimable ou exportable en `.md` dans **`Memory (N)`** — les pieds de page édités à la main sont préservés.

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

<a id="routing"></a>
## Routage Neon / Helium & 9 bots spécialisés

| Rôle du Bot | Route (Secours) | Accès | Workflow en 4 étapes |
| :--- | :---: | :---: | :--- |
| **Chef Ingénieur** | `neon` (`pro`) | Contrôle | Verrouiller le but → Découper les fichiers → Répartir → Valider |
| **Architecte** | `neon` (`pro`) | Lecture seule | Auditer les callers → Figer le contrat → Découper `ownedFiles` → Passation `≤350t` |
| **Développeur** | `helium` (`flash`) | Worktree | Ouvrir la voie → Lire le résumé → Finir les tâches → `verify` vert |
| **Chasseur de bugs** | `helium` (`flash`) | Worktree | Reproduire → Test en échec → Correctif ciblé → `verify` vert |
| **Design UI/UX** | `neon` (`pro`) | Worktree | Aligner les tokens → Clarifier la hiérarchie → Motion accessible → Double viewport |
| **Gardien QA** | `helium` (`flash`) | Worktree | Cas limites → Tests panne/concurrence → Suite complète → Zéro assert affaibli |
| **Red-Team** | `neon` (`pro` · `carbon`) | Lecture seule | Revue à l'aveugle `git diff` → Sécurité → Tests → `APPROVE`/`REJECT` |
| **Optimiseur** | `hydrogen` (`flash_lite`) | Worktree | Mesurer la base → Alléger code & résumé → Accélérer → Benchmark |
| **Livraison & Docs** | `hydrogen` (`flash_lite`) | Contrôle | Scan secrets → Changelog & docs → 5 portes → **Draft-Only PR** |

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

<a id="phone-app"></a>
## App mobile Antigravity & dictée multilingue

<p align="center">
  <img src="https://github.com/user-attachments/assets/522210db-f603-4d46-9bb6-8f6fd1416995" alt="Vues mobiles Antigravity, 3 modes de connexion et 9 langues" width="100%" />
</p>

- **Interface mobile `≤780px`** : La barre latérale se replie en 4 onglets en bas (**Poste** / **Livrer** / **Ops** / **Équipe**) avec champs `16px` anti-zoom, cibles tactiles `≥44px`, marges `env(safe-area-inset-*)` et pause automatique du polling lorsque `document.hidden` est vrai.
- **Skill vocale unique** : [`skills/ade-phone-boss/SKILL.md`](../../skills/ade-phone-boss/SKILL.md) (miroir auto vers `.agents/skills/ade-phone-boss/SKILL.md` au build) prend en charge le français, l'anglais, le cantonais et les 9 langues pour la dictée AGY 2.43 — transformant les fragments vocaux en 1 `Main Goal` + `Little Jobs`.
- **Compagnon HTTP optionnel (`npm run start:mobile`)** : Loopback par défaut, token bearer `≥24` caractères fail-closed (`timingSafeEqual`), protections Host/Origin DNS-rebinding & CSRF, nonce CSP par réponse et `/mcp` sans état.

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

<a id="languages"></a>
## README & Interface en 9 langues

L'anglais (`en`) est la langue par défaut dans `plugin.json`, `README.md` et l'application. Choisissez la langue du README ci-dessous ou changez celle de l'interface en direct — **sans alourdir les schémas d'outils LLM** :

| Code | Langue | README | Interface |
| :---: | :--- | :--- | :---: |
| `en` | English *(défaut)* | [Lire English →](../../README.md) | Intégrée |
| `zh-HK` | 繁體中文（香港） | [Lire 繁體中文（香港） →](./README.zh-HK.md) | Intégrée |
| `zh-TW` | 繁體中文（台灣） | [Lire 繁體中文（台灣） →](./README.zh-TW.md) | Intégrée |
| `zh-CN` | 简体中文 | [Lire 简体中文 →](./README.zh-CN.md) | Intégrée |
| `ja` | 日本語 | [Lire 日本語 →](./README.ja.md) | Intégrée |
| `ko` | 한국어 | [Lire 한국어 →](./README.ko.md) | Intégrée |
| `es` | Español | [Lire Español →](./README.es.md) | Intégrée |
| `de` | Deutsch | [Lire Deutsch →](./README.de.md) | Intégrée |
| `fr` | **Français** | **Vous êtes ici** | Intégrée |

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

<a id="ship-gates"></a>
## Revue en 5 portes & Draft-Only PR

Chaque voie doit franchir **les 5 portes** avant `gh pr create --draft` (aucun auto-merge sur `main` ; `scripts/issue_dispatch.py` impose `--draft`) :

1. **Zéro secret** — scanne l'arbre de travail, les renommages et l'historique par rapport à `baseRef` (local ou `origin/`, **fail-closed** si absent) ; bloque `.env`, `*.env`, `*.pem`, `*.key`, `credentials.(json|ya?ml|toml)`, `*.tfstate` et `.dev.vars`.
2. **Périmètre disjoint** — bloque toute modification hors de `ownedFiles`.
3. **Petites tâches complètes** — chaque case est cochée `[x]`.
4. **`verify` frais sur `HEAD`** — `verify` déterministe (`exit 0`) sur le commit exact.
5. **Revue à l'aveugle indépendante** — audit du diff via Red-Team en lecture seule (`APPROVE` / `REJECT`).

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

<a id="install"></a>
## Installation étape par étape (macOS / Linux / Windows)

### Prérequis
- **Antigravity** Desktop v2.43+ (ou CLI `agy` v1.6+)
- **Node.js `>= 20`** & **npm** (`node -v`) — requis pour exécuter le serveur MCP local et ses dépendances
- **Git** (`git --version`)
- *Optionnel :* **GitHub CLI (`gh`)** connecté (`gh auth login`) pour les Draft-Only PRs, et **Python 3** pour `scripts/issue_dispatch.py`

### 1. Cloner, installer les dépendances et vérifier
> Lancez `npm install` avant la copie afin d'inclure `node_modules/` dans le dossier de plugins.

```bash
git clone https://github.com/trexstudio-bot/ade-mission-control.git
cd ade-mission-control
npm install
npm run verify   # Compile dist/app.html + synchronise le skill + lance les 19 suites
```

### 2. Copier dans le dossier plugins d'Antigravity

**macOS / Linux :**
```bash
mkdir -p ~/.gemini/config/plugins/ade-mission-control
rsync -a --exclude .git --exclude .DS_Store --exclude __pycache__ \
  ./ ~/.gemini/config/plugins/ade-mission-control/
```

**Windows (PowerShell) :**
```powershell
$dst = "$env:USERPROFILE\.gemini\config\plugins\ade-mission-control"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
robocopy . $dst /E /XD .git __pycache__ /XF .DS_Store Thumbs.db
```

### 3. Valider et activer dans Antigravity
```bash
agy plugin validate ~/.gemini/config/plugins/ade-mission-control --strict
agy plugin list | grep ade-mission-control
```
1. Ouvrez **Antigravity → Settings → Plugins → MCP Servers**.
2. Vérifiez que **`ade-mission-control`** est **enabled**.
3. Cliquez sur **Reload** sur **`ade-mission-control_control`** (ou redémarrez Antigravity).

### 4. Enregistrer votre premier dépôt et démarrer
Dans n'importe quel chat Antigravity :

> `Ouvre ADE Mission Control et verrouille mon Main Goal`

1. Cliquez sur **`+`** à côté du sélecteur de dépôt et choisissez un **dépôt Git local**.
2. Définissez un **`Main Goal`** sur 1 ligne dans la barre supérieure (**Focus Lock**).
3. Saisissez une phrase (`Auto` / `Bug` / `Feature / UI`) puis envoyez.

### Mise à jour & désinstallation
- **Mettre à jour :** Dans le clone, lancez `git pull && npm install && npm run verify`, répétez l'étape 2 puis rechargez `ade-mission-control_control`.
- **Désinstaller :** Supprimez `~/.gemini/config/plugins/ade-mission-control/` (Windows : `$env:USERPROFILE\.gemini\config\plugins\ade-mission-control`). Pour effacer aussi les tâches et bots perso, supprimez `~/.gemini/antigravity/plugin_data/ade-mission-control/`.

<details>
<summary><strong>Dépannage d'installation</strong></summary>

- **Échec au démarrage (`Cannot find module '@modelcontextprotocol/sdk'`) :** Copie effectuée sans `npm install` ou `node_modules/` manquant. Lancez `npm install` dans `~/.gemini/config/plugins/ade-mission-control/` puis rechargez MCP.
- **`node` introuvable (lancement GUI) :** Installez Node `>= 20` globalement (Homebrew / installeur Windows) puis redémarrez Antigravity.
- **`open_ade_control` n'apparaît pas :** Vérifiez que `agy plugin list` affiche `ade-mission-control (enabled, 3.2.0)` puis redémarrez complètement Antigravity.
- **Échec auth Draft PR :** Lancez `gh auth login` et vérifiez `gh auth status`.
- **`Harness Doctor` indique `OPTIONAL_NOT_INSTALLED` :** Tout à fait normal — `agy-harness` est optionnel ; ADE fonctionne indépendamment.

</details>

<details>
<summary><strong>Configuration optionnelle, Webhook &amp; Sécurité</strong></summary>

- **Webhook d'action uniquement (`lib/notify.mjs`)** : Définissez `ADE_WEBHOOK_URL` (Discord / Telegram / `ntfy.sh` / JSON) pour n'être alerté qu'en pause Anti-Spin, plafond de boucle ou Ready-to-Ship. HTTPS uniquement, blocage SSRF avec DNS épinglé, timeout `≤4s`, filtrage Slack/DB URI, zéro code ou secret.
- **Compagnon HTTP mobile** : `ADE_HTTP_TOKEN="$(openssl rand -hex 24)" npm run start:mobile` (loopback `:3847`).
- **Annotations MCP (33 au total)** : `1` visible par le modèle (`open_ade_control`) + `32` `APP_ONLY` — **`9` lecture seule** (zéro écriture disque), **`6` destructives**, **`18` mutantes non destructives**.
- **Empreinte légère** : UI mono-fichier sans dépendance (`dist/app.html`, ~781 Ko, `<1 MiB`) compilée via `esbuild`.
- **Suite Red-Team** : `19/19` tests automatisés (confinement chemins/symlinks, worktrees `dataDir` macOS, gardes `role="auto"` lecture seule, passations non écrasées, hachage Anti-Spin, limites CJK, SSRF, correspondance d'alias LS `neon/carbon → pro`·`helium → flash`·`hydrogen → flash_lite` et SVG Grokbot protégé XSS).

</details>

---

<a id="faq"></a>
## FAQ & dépannage rapide

<details>
<summary><strong>Faut-il redémarrer Antigravity après l'installation ou une mise à jour ?</strong></summary>

Rechargez **`ade-mission-control_control`** dans **Plugins → MCP Servers** (ou redémarrez Antigravity) pour charger les `33/33` annotations MCP et la dernière `dist/app.html`.
</details>

<details>
<summary><strong>ADE peut-il pousser ou fusionner directement sur <code>main</code> ?</strong></summary>

Non. Les bots travaillent dans des voies Git Worktree isolées, doivent franchir les 5 portes et ouvrent uniquement des **Draft-Only PRs** (`gh pr create --draft`). La fusion sur `main` exige toujours un clic humain sur GitHub.
</details>

<details>
<summary><strong>Comment changer la langue dans l'application elle-même ?</strong></summary>

Utilisez le sélecteur de langue en bas de la barre latérale gauche (Desktop) ou en haut (Mobile). La langue du navigateur est détectée au premier lancement, avec repli sur l'anglais (`en`) et sauvegarde dans `localStorage`.
</details>

<details>
<summary><strong>Un bot s'est mis en pause « Spin blocked », que faire ?</strong></summary>

Il a détecté 2 actions vides ou identiques consécutives pour économiser des tokens. Dans la carte épinglée **Needs You**, saisissez un indice court (ex. `Vérifie src/auth/session.js ligne 42`) et appuyez sur **Entrée**. Ne cochez **« Mémoriser cette règle »** que pour la conserver durablement.
</details>

<details>
<summary><strong>Les bots enregistrent-ils des hypothèses non vérifiées dans la mémoire ?</strong></summary>

Non. Toute écriture exige une **confirmation humaine explicite** (`humanConfirmed: true`, case **décochée par défaut**). Éditez, supprimez ou exportez vos règles dans **Équipe → Memory (N)**.
</details>

<details>
<summary><strong>Où sont stockées mes données et comment désinstaller ?</strong></summary>

Tout reste en local sous `~/.gemini/antigravity/plugin_data/ade-mission-control/` (dossiers `0700` / fichiers `0600`) — zéro cloud, zéro télémétrie. Supprimez `~/.gemini/config/plugins/ade-mission-control/` (et éventuellement ce dossier `plugin_data`).
</details>

<p align="right"><a href="#top">↑ Haut de page</a></p>

---

## Confidentialité & stockage local

- Tout l'état d'exécution (`workspaces.json`, `ledger.json`, `context_bus.json`, `bots/`) réside strictement en local sous `~/.gemini/antigravity/plugin_data/ade-mission-control/` (`0700` / `0600`).
- Zéro identifiant, email, chemin local ou télémétrie codés en dur.

---

<p align="center">
  <sub>Conçu pour Antigravity v2.43.1 · CLI v1.6.4 · Gemini Helium &amp; Neon · Local-first · Zéro télémétrie</sub>
</p>
