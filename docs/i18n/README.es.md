<a id="top"></a>
<div align="center">

<a href="#showcase">
  <img src="https://github.com/user-attachments/assets/21fc3fbd-015b-4cdd-820e-a95a9d1c8a3f" alt="ADE Mission Control v3.2.0 — Panel SaaS estilo Linear y app móvil para Antigravity" width="100%" />
</a>

<br /><br />

<p>
  🌐 <a href="../../README.md">English</a> &nbsp;·&nbsp;
  <a href="./README.zh-HK.md">繁體中文（香港）</a> &nbsp;·&nbsp;
  <a href="./README.zh-TW.md">繁體中文（台灣）</a> &nbsp;·&nbsp;
  <a href="./README.zh-CN.md">简体中文</a> &nbsp;·&nbsp;
  <a href="./README.ja.md">日本語</a> &nbsp;·&nbsp;
  <a href="./README.ko.md">한국어</a> &nbsp;·&nbsp;
  <strong>Español</strong> &nbsp;·&nbsp;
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

**[Inicio 60s](#quickstart)** &nbsp;·&nbsp;
**[Galería](#showcase)** &nbsp;·&nbsp;
**[Por qué ADE](#why-ade)** &nbsp;·&nbsp;
**[Arquitectura](#architecture)** &nbsp;·&nbsp;
**[Bots propios](#custom-bots)** &nbsp;·&nbsp;
**[Rutas](#routing)** &nbsp;·&nbsp;
**[App móvil](#phone-app)** &nbsp;·&nbsp;
**[Instalar](#install)** &nbsp;·&nbsp;
**[FAQ](#faq)**

</div>

---

> **`/swarm` corre rápido; ADE gobierna, aísla, entrena y entrega seguro.**

**ADE Mission Control** es una capa de gobernanza local-first y sin peso extra diseñada para **Antigravity v2.43.1 + CLI v1.6.4 + Gemini Helium & Neon**. Convierte el caos multi-agente en un espacio **SaaS estilo Linear** sereno, con **avatares Grokbot SVG animados**, **equipos seleccionables**, **bots personalizados**, **memoria Cache-First confirmada por humanos**, **carriles Git Worktree aislados** y **PRs en borrador con 5 puertas**.

> [!TIP]
> **¿Empiezas ahora? Usa 1 frase:** Fija tu `Main Goal`, quédate en **Modo Simple** (`1. Plan` → `2. Build` → `3. Ship`) y abre **`Pro / Avanzado`** solo cuando necesites elegir bot manualmente, listas blancas `ownedFiles` o revisar traspasos.

---

<a id="quickstart"></a>
## Tus primeros 60 segundos

Sin configuración pesada — 3 pasos de la idea al Draft PR:

| Paso | Qué haces | Qué gestiona ADE |
| :---: | :--- | :--- |
| **1. Abrir** | Ejecuta `Abre ADE Mission Control y fija mi Main Goal` | Registra tu repo Git local y fija un **Focus Lock** de 1 línea arriba |
| **2. Ordenar** | Escribe una frase y elige `Auto`, `Corregir Bug` o `Función / UI` | Enruta al bot **Neon / Helium** adecuado dentro de un Git Worktree aislado |
| **3. Entregar** | Ve a **Enviar** → revisa **Visual Proof** + 5 puertas verdes → **Draft PR** | Escanea secretos, verifica `ownedFiles` y subtareas, y abre un **Draft-Only PR** |

### ¿Qué vista debo abrir?

| Pestaña | Ideal para | Acción diaria |
| :--- | :--- | :--- |
| **Mando** (`Sala de mando`) | Lanzar tareas y desbloquear bots | Enviar 1 frase, atender **Necesita tu acción**, parada global |
| **Enviar** (`Revisar y enviar`) | Aprobar cambios terminados | Ver capturas Visual Proof, leer Unified Diff, **Devolver** o **Draft PR** |
| **Equipo** (`Equipo Bot`) | Elegir y entrenar bots | Activar/desactivar miembros, crear **bots propios**, editar **`Memory (N)`** |
| **Ops** (`Operaciones`) | Diagnóstico y limpieza | Inspeccionar carriles Worktree, ejecutar chequeos, limpiar carriles huérfanos |

### Prompts listos para copiar

Pega cualquiera directamente en Antigravity:

```text
Abre ADE Mission Control y fija mi Main Goal
```

```text
Corrige el bug de reinicio del marcador al recargar, añade test de regresión y ejecuta verify
```

```text
Mejora el espaciado del pago móvil, captura Desktop + Móvil y prepara un Draft PR
```

```text
Usa /ade-phone-boss para convertir mi nota de voz en un Main Goal y lista de tareas pequeñas
```

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

<a id="showcase"></a>
## Galería

### Control de Misión — Temas Oscuro y Claro
Bandeja centrada en excepciones: **Focus Lock** compacto de 1 línea, barra de comandos por voz, sección **Needs You** fija con desbloqueo **Anti-Spin** + memoria opcional y paridad total entre tema oscuro y claro.

<p align="center">
  <img src="https://github.com/user-attachments/assets/2fbde7f6-b6b4-406e-93e3-6ab2f3cf4ef0" alt="ADE Mission Control Tema Oscuro ancho completo" width="100%" />
</p>

<details>
<summary><strong>Ver Tema Claro</strong></summary>
<p align="center">
  <img src="https://github.com/user-attachments/assets/874cab2f-79fc-42bf-8aff-e6cc73cb79b5" alt="ADE Mission Control Tema Claro ancho completo" width="100%" />
</p>
</details>

### Equipo Seleccionable, Bots Propios y Avatares Grokbot Animados
Activa o desactiva qué bots integrados o propios participan en cada repo (`12` bots: `9` integrados + `3` propios). Crea especialistas en **Neon / Helium / Carbon / Hydrogen** con vista previa **SVG de 6 estados** (`idle`, `thinking`, `working`, `spin`, `paused`, `done`) y cajón **`Memory (N)`**.

<p align="center">
  <img src="https://github.com/user-attachments/assets/f1092675-299d-49d4-ac33-618caf40dfa5" alt="Cuadrícula de 12 bots ancho completo" width="100%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/8f2a2886-8da5-4cae-b750-d18c64918f31" alt="Modal de creación de bot personalizado ancho completo" width="100%" />
</p>

### Draft PR de 5 Puertas en 3 Segundos (Visual Proof + Diff)
**Cola de envío** compacta las puertas verdes en una barra delgada, adjunta capturas **Visual Proof**, muestra el **Unified Diff** desplegable y fija abajo los botones **Devolver / Draft PR**.

<p align="center">
  <img src="https://github.com/user-attachments/assets/3e4e179f-0ef0-470d-9dc1-5a75f386f312" alt="Cola de envío de 5 puertas con Visual Proof y Unified Diff" width="100%" />
</p>

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

<a id="why-ade"></a>
## Por qué ADE supera a `/swarm` sin control

| Capacidad | `/swarm` directo / Agentes sueltos | **ADE Mission Control v3.2.0** |
| :--- | :--- | :--- |
| **Contexto en reposo** | Decenas de esquemas en cada turno | **1 sola herramienta visible** (`open_ade_control`) · 32 `APP_ONLY` |
| **Modo Auto AGY 2.43** | Confirmaciones repetidas | **33/33 `annotations` MCP** (`9` RO · `6` dest · `18` mut); RO **nunca escribe en disco** |
| **Bucles descontrolados** | Reintentos infinitos | **Anti-Spin Circuit Breaker** calcula hash del diff real y pausa tras 2 pasos vacíos |
| **Cierres prematuros** | Marca "listo" a medias | **Little-Jobs Lock** bloquea `verified` / PR hasta marcar todo `[x]` |
| **Desperdicio de tokens** | Relee todo el repo o pega chats | **Shared Repo Digest** + **traspasos delta `≤350` tokens CJK ponderados** |
| **Estabilidad del caché** | Memoria dinámica rompe el prefijo | **Orden Cache-First**: Top-3 reglas BM25 (`≤250t`) **al final** |
| **Envenenamiento de memoria** | Guarda salidas sin verificar | **Confirmación humana explícita** (`humanConfirmed: true`, desmarcada por defecto) |
| **Seguridad de ramas y claves** | Fugas de `.env` o cambios en `main` | **5 puertas estrictas** (`origin/` fail-closed, escaneo de renombres, **Draft-Only PR**) |

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

<a id="architecture"></a>
## Arquitectura y Memoria Cache-First

<p align="center">
  <img src="https://github.com/user-attachments/assets/68160562-bdc6-42fb-ac83-16c94e9ace27" alt="Arquitectura ADE y pila de memoria Cache-First" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. PLAN (Neon)<br/>Voz 1 línea / Focus Lock"] --> B["2. BUILD (Helium)<br/>Worktree + Doble Bloqueo"]
    B --> C["3. TRAIN (Gate Humano)<br/>Top-3 BM25 al final"]
    C --> D["4. SHIP (5 Puertas)<br/>Draft-Only PR"]
    D --> E["Revisión y Merge Humano"]
```

### Compilador Cache-First (`compileBotPromptBundle`)
Colocar datos dinámicos al final conserva el acierto de Implicit Prompt Cache:

```text
[GUARDRAILS]     prefijo estático de seguridad y anti-spin
[BOT-PLAYBOOK]   playbook estático <=20 líneas (<=300 tok ponderados; bloquea cabeceras falsas)
[SHARED-DIGEST]  resumen compartido del repo (<=150 tok ponderados con cabecera)
[BOT-LESSONS]    Top-3 reglas BM25 confirmadas por humanos (<=250 tok ponderados, sanitizadas)
[BOSS-DIRECTIVE] tarea actual, ownedFiles, traspaso delta, subtareas (final)
```

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

<a id="custom-bots"></a>
## Equipo Seleccionable, Bots Propios y Memoria

- **Active Mission Squad**: Interruptores por repo guardados en `<dataDir>/bots/squad.json` con protección `readJsonStrict`. Los bots propios nuevos se unen automáticamente y `role="auto"` impide que auditores de solo lectura abran carriles de escritura.
- **CRUD de Bots Propios**: Configura nombre, especialidad, ruta **Neon / Helium / Carbon / Hydrogen**, **Escritor Worktree vs Auditor solo lectura**, silueta (`visor` / `round` / `box` / `antenna` / `crown` / `shield`), 9 colores y `playbook.md` estático (**≤20 líneas / `≤300` tok ponderados**).
- **Memoria Confirmada (`lib/bot_memory.mjs`)**: Ninguna salida sin verificar se guarda sola. Solo al marcar **«Recordar esta regla»** (desmarcada por defecto) en **Desbloqueo Anti-Spin** o **Pedir cambios** se guarda en `<dataDir>/bots/<bot-id>/lessons.md`. Revisa, edita, borra o exporta `.md` en **`Memory (N)`** — las líneas de pie editadas a mano se conservan.

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

<a id="routing"></a>
## Rutas Neon / Helium y 9 Bots Especializados

| Rol del Bot | Ruta (Respaldo) | Acceso | Flujo de 4 pasos |
| :--- | :---: | :---: | :--- |
| **Jefe Ingeniero** | `neon` (`pro`) | Control | Fijar meta → Dividir archivos → Asignar equipo → Aprobar |
| **Arquitecto** | `neon` (`pro`) | Solo lectura | Auditar callers → Fijar contrato → Dividir `ownedFiles` → Traspaso `≤350t` |
| **Implementador** | `helium` (`flash`) | Worktree | Abrir carril → Leer resumen → Completar subtareas → `verify` verde |
| **Cazabugs** | `helium` (`flash`) | Worktree | Reproducir causa → Test que falla → Arreglo mínimo → `verify` verde |
| **Diseño UI/UX** | `neon` (`pro`) | Worktree | Alinear tokens → Pulir jerarquía → Motion accesible → Doble viewport |
| **Guardián QA** | `helium` (`flash`) | Worktree | Revisar bordes → Tests de fallo/carreras → Suite completa → Sin asertos débiles |
| **Red-Team** | `neon` (`pro` · `carbon`) | Solo lectura | Revisar `git diff` a ciegas → Seguridad → Tests → `APPROVE`/`REJECT` |
| **Optimizador** | `hydrogen` (`flash_lite`) | Worktree | Medir línea base → Recortar peso/resumen → Acelerar → Comparar |
| **Entrega y Docs** | `hydrogen` (`flash_lite`) | Control | Escaneo de claves → Changelog y docs → 5 puertas → **Draft-Only PR** |

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

<a id="phone-app"></a>
## App Móvil de Antigravity y Voz Multilingüe

<p align="center">
  <img src="https://github.com/user-attachments/assets/522210db-f603-4d46-9bb6-8f6fd1416995" alt="Vistas móviles de Antigravity, 3 modos de conexión y 9 idiomas" width="100%" />
</p>

- **Interfaz móvil `≤780px`**: La barra lateral pasa a 4 pestañas inferiores (**Mando** / **Enviar** / **Ops** / **Equipo**) con entradas `16px` antizoom, objetivos táctiles `≥44px`, márgenes `env(safe-area-inset-*)` y pausa automática del polling cuando `document.hidden` es true.
- **Skill de voz única**: [`skills/ade-phone-boss/SKILL.md`](../../skills/ade-phone-boss/SKILL.md) (espejada en `.agents/skills/ade-phone-boss/SKILL.md` al compilar) soporta español, inglés, cantonés y los 9 idiomas para dictado AGY 2.43, convirtiendo notas de voz en 1 `Main Goal` + `Little Jobs`.
- **Compañero HTTP opcional (`npm run start:mobile`)**: Loopback por defecto, token bearer `≥24` caracteres fail-closed (`timingSafeEqual`), guardas Host/Origin contra DNS-rebinding y CSRF, nonces CSP por respuesta y `/mcp` sin estado.

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

<a id="languages"></a>
## README e Interfaz en 9 Idiomas

El idioma predeterminado es inglés (`en`). Elige el idioma del README abajo o cambia la interfaz en vivo desde la barra lateral o superior móvil — **sin inflar esquemas de herramientas LLM**:

| Código | Idioma | README | Interfaz |
| :---: | :--- | :--- | :---: |
| `en` | English *(predeterminado)* | [Leer English →](../../README.md) | Incluido |
| `zh-HK` | 繁體中文（香港） | [Leer 繁體中文（香港） →](./README.zh-HK.md) | Incluido |
| `zh-TW` | 繁體中文（台灣） | [Leer 繁體中文（台灣） →](./README.zh-TW.md) | Incluido |
| `zh-CN` | 简体中文 | [Leer 简体中文 →](./README.zh-CN.md) | Incluido |
| `ja` | 日本語 | [Leer 日本語 →](./README.ja.md) | Incluido |
| `ko` | 한국어 | [Leer 한국어 →](./README.ko.md) | Incluido |
| `es` | **Español** | **Estás aquí** | Incluido |
| `de` | Deutsch | [Leer Deutsch →](./README.de.md) | Incluido |
| `fr` | Français | [Leer Français →](./README.fr.md) | Incluido |

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

<a id="ship-gates"></a>
## Revisión de 5 Puertas y Draft-Only PR

Cada carril debe pasar **las 5 puertas** antes de ejecutar `gh pr create --draft` (nunca fusiona `main` automáticamente; `scripts/issue_dispatch.py` exige `--draft`):

1. **Cero Secretos** — escanea árbol de trabajo, orígenes/destinos de renombres e historial frente a `baseRef` (local u `origin/`, **fail-closed** si falta); detecta `.env`, `*.env`, `*.pem`, `*.key`, `credentials.(json|ya?ml|toml)`, `*.tfstate` y `.dev.vars`.
2. **Propiedad Disjunta** — bloquea cambios fuera de `ownedFiles`.
3. **Subtareas Completas** — cada elemento marcado `[x]`.
4. **`verify` Fresco en `HEAD`** — `verify` determinista en `exit 0` sobre el commit exacto.
5. **Revisión a Ciegas Independiente** — auditoría del diff vía Red-Team solo lectura (`APPROVE` / `REJECT`).

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

<a id="install"></a>
## Instalación Paso a Paso (macOS / Linux / Windows)

### Requisitos previos
- **Antigravity** Desktop v2.43+ (o CLI `agy` v1.6+)
- **Node.js `>= 20`** y **npm** (`node -v`) — necesario para ejecutar el servidor MCP local y sus dependencias
- **Git** (`git --version`)
- *Opcional:* **GitHub CLI (`gh`)** con sesión iniciada (`gh auth login`) para Draft-Only PRs, y **Python 3** para `scripts/issue_dispatch.py`

### 1. Clonar, instalar dependencias y verificar
> Ejecuta `npm install` antes de copiar para incluir `node_modules/` dentro de tu carpeta de plugins.

```bash
git clone https://github.com/trexstudio-bot/ade-mission-control.git
cd ade-mission-control
npm install
npm run verify   # Compila dist/app.html + sincroniza skill + ejecuta las 19 suites
```

### 2. Copiar a la carpeta de plugins de Antigravity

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

### 3. Validar y activar en Antigravity
```bash
agy plugin validate ~/.gemini/config/plugins/ade-mission-control --strict
agy plugin list | grep ade-mission-control
```
1. Abre **Antigravity → Settings → Plugins → MCP Servers**.
2. Confirma que **`ade-mission-control`** esté en **enabled**.
3. Pulsa **Reload** en **`ade-mission-control_control`** (o reinicia Antigravity).

### 4. Registrar tu primer repositorio
En cualquier chat de Antigravity, ejecuta:

> `Abre ADE Mission Control y fija mi Main Goal`

1. Pulsa **`+`** junto al selector de repos y elige cualquier **repo Git local**.
2. Define un **`Main Goal`** de 1 línea en la barra superior (**Focus Lock**).
3. Escribe una frase (`Auto` / `Corregir Bug` / `Función / UI`) y pulsa **Enviar**.

### Actualizar y desinstalar
- **Actualizar:** En el clon ejecuta `git pull && npm install && npm run verify`, repite el paso 2 y recarga `ade-mission-control_control`.
- **Desinstalar:** Elimina `~/.gemini/config/plugins/ade-mission-control/` (Windows: `$env:USERPROFILE\.gemini\config\plugins\ade-mission-control`). Para borrar tareas y bots propios, elimina también `~/.gemini/antigravity/plugin_data/ade-mission-control/`.

<details>
<summary><strong>Solución de problemas de instalación</strong></summary>

- **El servidor no arranca (`Cannot find module '@modelcontextprotocol/sdk'`):** Copiaste la carpeta sin `npm install` o falta `node_modules/`. Ejecuta `npm install` en `~/.gemini/config/plugins/ade-mission-control/` y recarga MCP.
- **Antigravity no encuentra `node` desde GUI:** Instala Node `>= 20` globalmente (Homebrew o instalador oficial de Windows) y reinicia Antigravity.
- **No aparece `open_ade_control`:** Verifica con `agy plugin list` que salga `ade-mission-control (enabled, 3.2.0)` y reinicia Antigravity por completo.
- **Draft PR falla por autenticación:** Ejecuta `gh auth login` y comprueba `gh auth status`.
- **`Harness Doctor` muestra `OPTIONAL_NOT_INSTALLED`:** Es normal — `agy-harness` es opcional y ADE funciona de forma independiente.

</details>

<details>
<summary><strong>Configuración opcional, Webhook y Seguridad</strong></summary>

- **Webhook solo cuando toca actuar (`lib/notify.mjs`)**: Configura `ADE_WEBHOOK_URL` (Discord / Telegram / `ntfy.sh` / JSON) para avisos únicamente en pausa Anti-Spin, límite de bucles o Ready-to-Ship. Solo HTTPS, bloqueo SSRF con DNS fijado, timeout `≤4s`, limpieza de URIs Slack/DB, cero código ni secretos.
- **Compañero HTTP móvil**: `ADE_HTTP_TOKEN="$(openssl rand -hex 24)" npm run start:mobile` (loopback `:3847`).
- **Anotaciones MCP (33 total)**: `1` visible para modelo (`open_ade_control`) + `32` `APP_ONLY` — **`9` solo lectura** (cero escrituras en disco), **`6` destructivas**, **`18` mutables no destructivas**.
- **Huella ligera**: UI de archivo único sin dependencias (`dist/app.html`, ~781 KB, `<1 MiB`) compilada con `esbuild`.
- **Suite Red-Team**: `19/19` pruebas automáticas (contención de rutas/symlinks, worktrees `dataDir` en macOS, guardas `role="auto"` solo lectura, traspasos sin sobrescritura, hash de contenido Anti-Spin, límites CJK, SSRF, mapeo de alias LS `neon/carbon → pro`·`helium → flash`·`hydrogen → flash_lite` y SVG Grokbot seguro ante XSS).

</details>

---

<a id="faq"></a>
## Preguntas Frecuentes (FAQ)

<details>
<summary><strong>¿Necesito reiniciar Antigravity tras instalar o actualizar?</strong></summary>

Recarga **`ade-mission-control_control`** en **Plugins → MCP Servers** (o reinicia Antigravity) para cargar las `33/33` anotaciones MCP y la última `dist/app.html`.
</details>

<details>
<summary><strong>¿Puede ADE hacer push o merge directo a <code>main</code>?</strong></summary>

No. Los bots trabajan en carriles Git Worktree aislados, pasan las 5 puertas y solo abren **Draft-Only PRs** (`gh pr create --draft`). El merge siempre requiere un clic humano en GitHub.
</details>

<details>
<summary><strong>¿Cómo cambio el idioma dentro de la app?</strong></summary>

Usa el selector de idioma abajo en la barra lateral izquierda (Escritorio) o arriba (Móvil). Detecta tu navegador al abrir por primera vez, usa inglés (`en`) si falta alguna clave y guarda tu elección en `localStorage`.
</details>

<details>
<summary><strong>Un bot se pausó con "Spin blocked", ¿qué hago?</strong></summary>

Detectó 2 movimientos vacíos o repetidos para ahorrar tokens. En la tarjeta fija **Needs You**, escribe una pista breve (ej. `"Revisa src/auth/session.js línea 42"`) y pulsa **Enter**. Marca **«Recordar esta regla»** solo si quieres guardarla permanentemente.
</details>

<details>
<summary><strong>¿Los bots guardan suposiciones sin verificar en la memoria?</strong></summary>

No. Toda escritura exige **confirmación humana explícita** (`humanConfirmed: true`, casilla **desmarcada por defecto**). Puedes editar, borrar o exportar reglas en **Equipo → Memory (N)**.
</details>

<details>
<summary><strong>¿Dónde se guardan mis datos y cómo desinstalo?</strong></summary>

Todo se guarda localmente en `~/.gemini/antigravity/plugin_data/ade-mission-control/` (dirs `0700` / archivos `0600`) — sin nube ni telemetría. Borra `~/.gemini/config/plugins/ade-mission-control/` (y opcionalmente esa carpeta `plugin_data`).
</details>

<p align="right"><a href="#top">↑ Volver arriba</a></p>

---

## Privacidad y Almacenamiento Local

- Todo el estado (`workspaces.json`, `ledger.json`, `context_bus.json`, `bots/`) vive estrictamente en local bajo `~/.gemini/antigravity/plugin_data/ade-mission-control/` (`0700` / `0600`).
- Cero credenciales, correos, rutas personales ni telemetría integrada.

---

<p align="center">
  <sub>Hecho para Antigravity v2.43.1 · CLI v1.6.4 · Gemini Helium &amp; Neon · Local-first · Cero telemetría</sub>
</p>
