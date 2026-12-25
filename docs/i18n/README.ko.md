<a id="top"></a>
<div align="center">

<a href="#showcase">
  <img src="https://github.com/user-attachments/assets/21fc3fbd-015b-4cdd-820e-a95a9d1c8a3f" alt="ADE Mission Control v3.2.0 — Antigravity용 Linear 스타일 제어판 및 모바일 앱" width="100%" />
</a>

<br /><br />

<p>
  🌐 <a href="../../README.md">English</a> &nbsp;·&nbsp;
  <a href="./README.zh-HK.md">繁體中文（香港）</a> &nbsp;·&nbsp;
  <a href="./README.zh-TW.md">繁體中文（台灣）</a> &nbsp;·&nbsp;
  <a href="./README.zh-CN.md">简体中文</a> &nbsp;·&nbsp;
  <a href="./README.ja.md">日本語</a> &nbsp;·&nbsp;
  <strong>한국어</strong> &nbsp;·&nbsp;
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

**[60초 시작](#quickstart)** &nbsp;·&nbsp;
**[화면 미리보기](#showcase)** &nbsp;·&nbsp;
**[ADE의 강점](#why-ade)** &nbsp;·&nbsp;
**[아키텍처](#architecture)** &nbsp;·&nbsp;
**[커스텀 봇](#custom-bots)** &nbsp;·&nbsp;
**[라우팅](#routing)** &nbsp;·&nbsp;
**[모바일 앱](#phone-app)** &nbsp;·&nbsp;
**[설치](#install)** &nbsp;·&nbsp;
**[FAQ](#faq)**

</div>

---

> **`/swarm`은 빠릅니다. ADE는 통제하고, 격리하고, 학습시켜 안전하게 출시합니다.**

**ADE Mission Control**은 **Antigravity v2.43.1 + CLI v1.6.4 + Gemini Helium & Neon**을 위한 로컬 우선·경량 거버넌스 레이어입니다. 복잡한 멀티 에이전트 코딩을 깔끔한 **Linear 스타일 SaaS 워크스페이스**로 바꾸며, **애니메이션 Grokbot SVG 아바타**, **선택형 미션 스쿼드**, **커스텀 봇**, **사람 확인 기반 Cache-First 장기 메모리**, **격리 Git Worktree 레인**, **5단계 Draft-Only PR**을 제공합니다.

> [!TIP]
> **처음이신가요? 한 문장만 입력하세요:** `Main Goal`을 고정하고 **심플 모드**(`1. 계획` → `2. 구현` → `3. 출시`)로 시작한 뒤, 수동 봇 선택이나 `ownedFiles` 화이트리스트·핸드오프 확인이 필요할 때만 **`프로 / 고급`**을 여세요.

---

<a id="quickstart"></a>
## 60초 빠른 시작

복잡한 설정 없이 3단계로 아이디어부터 Draft PR까지 진행합니다:

| 단계 | 사용자 작업 | ADE가 대신 처리하는 일 |
| :---: | :--- | :--- |
| **1. 열기** | `ADE Mission Control 열고 Main Goal 고정해줘` 입력 | 로컬 Git 저장소를 등록하고 상단에 한 줄 **Focus Lock** 고정 |
| **2. 지시** | 한 문장 입력 후 `자동`, `버그 수정`, `기능 / UI` 중 선택 | 알맞은 **Neon / Helium** 봇으로 라우팅해 격리 Git Worktree 레인에서 실행 |
| **3. 출시** | **출시** 탭 열기 → **Visual Proof**와 5개 초록 게이트 확인 → **Draft PR** | 시크릿 스캔·`ownedFiles`·소작업 완료 확인 후 **Draft-Only PR** 생성 |

### 4개 화면 한눈에 보기

| 탭 | 추천 상황 | 주요 작업 |
| :--- | :--- | :--- |
| **관제실** (`관제실`) | 작업 시작 및 중단 해제 | 한 문장 지시, 상단 고정 **요청 대기** 해제, 전체 일시정지 |
| **출시** (`리뷰 및 출시`) | 완료된 변경 사항 검수 | Visual Proof 스크린샷·Unified Diff 확인, **되돌리기** / **Draft PR** |
| **봇 팀** (`봇 팀 목록`) | 스쿼드 구성 및 규칙 학습 | 참여 봇 토글, **커스텀 봇** 생성, **`Memory (N)`** 편집 |
| **도구** (`고급 도구`) | 진단 및 정리 | Worktree 레인 조회, harness 점검, 고아 레인 정리 |

### 바로 복사해 쓰는 프롬프트

Antigravity에 그대로 붙여 넣으세요:

```text
ADE Mission Control 열고 Main Goal 고정해줘
```

```text
새로고침 시 점수가 초기화되는 버그를 수정하고 회귀 테스트 추가 후 verify 통과시켜줘
```

```text
모바일 결제 UI 여백을 다듬고 데스크톱+모바일 스크린샷으로 검증한 뒤 Draft PR 준비해줘
```

```text
/ade-phone-boss로 내 음성 메모를 Main Goal과 소작업 체크리스트로 정리해줘
```

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

<a id="showcase"></a>
## 화면 미리보기

### 관제실 — 다크 & 라이트 테마
예외 우선 인박스: 상단 한 줄 **Focus Lock**, 음성 우선 한 줄 커맨드 바, 상단 고정 **Needs You**(인라인 **공회전 방지** 해제 + 선택형 규칙 저장), 다크/라이트 토큰 일관성을 제공합니다.

<p align="center">
  <img src="https://github.com/user-attachments/assets/2fbde7f6-b6b4-406e-93e3-6ab2f3cf4ef0" alt="ADE Mission Control 다크 테마 전체 화면" width="100%" />
</p>

<details>
<summary><strong>라이트 테마 미리보기</strong></summary>
<p align="center">
  <img src="https://github.com/user-attachments/assets/874cab2f-79fc-42bf-8aff-e6cc73cb79b5" alt="ADE Mission Control 라이트 테마 전체 화면" width="100%" />
</p>
</details>

### 선택형 스쿼드, 커스텀 봇 & 애니메이션 Grokbot 아바타
저장소별로 참여할 기본/커스텀 봇을 켜고 끌 수 있습니다(`12`종: 기본 `9` + 커스텀 `3`). **Neon / Helium / Carbon / Hydrogen** 라우트로 전문 봇을 만들고, 실시간 **6상태 SVG 프리뷰**(`idle`, `thinking`, `working`, `spin`, `paused`, `done`)와 **`Memory (N)`** 드로어를 제공합니다.

<p align="center">
  <img src="https://github.com/user-attachments/assets/f1092675-299d-49d4-ac33-618caf40dfa5" alt="봇 팀 12 카드 전체 화면" width="100%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/8f2a2886-8da5-4cae-b750-d18c64918f31" alt="커스텀 봇 생성 모달 전체 화면" width="100%" />
</p>

### 3초 5단계 Draft PR (Visual Proof + Diff 펼치기)
**출시 큐**는 통과한 게이트를 얇은 상태 바로 접고, 샌드박스 **Visual Proof** 스크린샷과 펼칠 수 있는 **Unified Diff**, 하단 고정 **되돌리기 / Draft PR** 바를 표시합니다.

<p align="center">
  <img src="https://github.com/user-attachments/assets/3e4e179f-0ef0-470d-9dc1-5a75f386f312" alt="5단계 출시 큐, Visual Proof 및 Unified Diff" width="100%" />
</p>

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

<a id="why-ade"></a>
## `/swarm` 단독 사용보다 ADE가 나은 이유

| 항목 | `/swarm` 단독 / 임시 에이전트 | **ADE Mission Control v3.2.0** |
| :--- | :--- | :--- |
| **대기 컨텍스트 비용** | 매 턴 수십 개 스키마 주입 | **모델 노출 도구 1개뿐** (`open_ade_control`) · 32개 `APP_ONLY` |
| **AGY 2.43 Auto 모드** | 권한 확인 팝업 반복 | **33/33 MCP `annotations`** (`9` 읽기 · `6` 파괴 · `18` 수정); 읽기 도구는 **디스크 쓰기 제로** |
| **무한 루프 토큰 소모** | 실패 단계를 무한 재시도 | **공회전 방지 차단기**가 실제 diff를 해시해 2회 무진전 시 자동 일시정지 |
| **조기 완료 보고** | 절반만 끝내고 "완료" 표시 | **소작업 완료 잠금**이 모든 `[x]` 전까지 `verified` / PR 차단 |
| **봇 간 토큰 낭비** | 저장소 재탐색·대화 원문 붙여넣기 | **공유 Repo Digest** + **CJK 가중 `≤350` 토큰 델타 핸드오프** |
| **Prompt Cache 안정성** | 동적 메모리가 prefix cache 파괴 | **Cache-First 순서**로 Top-3 BM25 규칙(`≤250t`)을 **끝부분**에 배치 |
| **메모리 오염 방지** | 미검증 출력을 자동 저장 | **명시적 사람 확인 필수** (`humanConfirmed: true`, 기본 해제) |
| **시크릿·브랜치 안전** | `.env` 유출·`main` 직접 수정 위험 | **5개 하드 게이트** (`origin/` 누락 시 fail-closed, rename 이력 검사, **Draft-Only PR**) |

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

<a id="architecture"></a>
## 아키텍처 & Cache-First 메모리

<p align="center">
  <img src="https://github.com/user-attachments/assets/68160562-bdc6-42fb-ac83-16c94e9ace27" alt="ADE 엔드투엔드 아키텍처 및 Cache-First 메모리" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. PLAN (Neon)<br/>한 줄 음성 / Focus Lock"] --> B["2. BUILD (Helium)<br/>Worktree + 이중 잠금"]
    B --> C["3. TRAIN (사람 확인)<br/>BM25 Top-3 후미 메모리"]
    C --> D["4. SHIP (5 게이트)<br/>Draft-Only PR"]
    D --> E["사람 검토 및 병합"]
```

### Cache-First 프롬프트 컴파일러 (`compileBotPromptBundle`)
동적 데이터를 맨 뒤에 두어 반복 디스패치에서도 높은 Implicit Prompt Cache 적중률을 유지합니다:

```text
[GUARDRAILS]     정적 역할 안전 및 공회전 방지 프리픽스
[BOT-PLAYBOOK]   정적 <=20줄 플레이북 (<=300 가중 토큰, 위조 헤더 차단)
[SHARED-DIGEST]  공유 워크스페이스 요약 (헤더 포함 <=150 가중 토큰)
[BOT-LESSONS]    동적 Top-3 BM25 사람 확인 규칙 (<=250 가중 토큰, 정제됨)
[BOSS-DIRECTIVE] 현재 작업, ownedFiles, 델타 핸드오프, 소작업 (끝부분)
```

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

<a id="custom-bots"></a>
## 선택형 스쿼드, 커스텀 봇 & 메모리

- **Active Mission Squad**: 저장소별 스위치를 `<dataDir>/bots/squad.json`에 저장(`readJsonStrict` 손상 방지). 새 커스텀 봇은 자동 합류하며, `role="auto"`는 읽기 전용 커스텀 감사 봇이 쓰기 레인을 생성하지 못하도록 차단합니다.
- **커스텀 봇 CRUD**: 이름, 전문 분야, **Neon / Helium / Carbon / Hydrogen** 라우트, **Worktree 쓰기 / 읽기 전용 감사**, 실루엣(`visor` / `round` / `box` / `antenna` / `crown` / `shield`), 9색 팔레트, 정적 `playbook.md`(**≤20줄 / `≤300` 가중 토큰**)를 설정합니다.
- **사람 확인 메모리 (`lib/bot_memory.mjs`)**: 미검증 에이전트 출력은 **절대 자동 저장하지 않습니다**. **공회전 해제**나 **수정 요청**에서 **「이 규칙 기억하기」**(기본 해제)를 선택할 때만 `<dataDir>/bots/<bot-id>/lessons.md`에 저장합니다. **`Memory (N)`**에서 언제든 확인·수정·삭제·`.md` 내보내기가 가능하며 수동 푸터 줄도 보존됩니다.

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

<a id="routing"></a>
## Neon / Helium 라우팅 & 9종 전문 봇

| 봇 역할 | 라우트 (폴백) | 권한 | 4단계 워크플로 |
| :--- | :---: | :---: | :--- |
| **보스 총괄** | `neon` (`pro`) | 제어 | 목표 고정 → 비중복 파일 분할 → 팀 배정 → 최종 승인 |
| **아키텍트** | `neon` (`pro`) | 읽기 전용 | caller 점검 → 계약 고정 → `ownedFiles` 분할 → `≤350t` 핸드오프 |
| **빌더 코더** | `helium` (`flash`) | Worktree | 레인 생성 → 요약 확인 → 소작업 완료 → `verify` 통과 |
| **버그 헌터** | `helium` (`flash`) | Worktree | 원인 재현 → 실패 테스트 → 최소 수정 → `verify` 통과 |
| **UI/UX 크래프트** | `neon` (`pro`) | Worktree | 토큰 정렬 → 계층 정리 → 접근성 모션 → 듀얼 뷰포트 검증 |
| **QA 가디언** | `helium` (`flash`) | Worktree | 엣지 케이스 점검 → 경합/실패 테스트 → 전체 스위트 → 단언 약화 금지 |
| **RedTeam 감사** | `neon` (`pro` · `carbon`) | 읽기 전용 | `git diff` 블라인드 리뷰 → 보안 점검 → 테스트 확인 → `APPROVE`/`REJECT` |
| **성능 최적화** | `hydrogen` (`flash_lite`) | Worktree | 기준 측정 → 군더더기/요약 경량화 → 최적화 → 벤치마크 |
| **릴리스/문서** | `hydrogen` (`flash_lite`) | 제어 | 시크릿 스캔 → 변경 로그·문서 → 5 게이트 → **Draft-Only PR** |

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

<a id="phone-app"></a>
## Antigravity 모바일 앱 & 다국어 음성

<p align="center">
  <img src="https://github.com/user-attachments/assets/522210db-f603-4d46-9bb6-8f6fd1416995" alt="Antigravity 모바일 앱 화면, 3가지 연결 모드 및 9개 언어 지원" width="100%" />
</p>

- **모바일 우선 `≤780px` 셸**: 왼쪽 사이드바가 하단 4탭(**관제실** / **출시** / **도구** / **봇 팀**)으로 접히며, `16px` 확대 방지 입력창, `≥44px` 터치 영역, `env(safe-area-inset-*)` 여백, `document.hidden` 시 자동 폴링 일시정지를 지원합니다.
- **단일 소스 음성 스킬**: [`skills/ade-phone-boss/SKILL.md`](../../skills/ade-phone-boss/SKILL.md)(빌드 시 `.agents/skills/ade-phone-boss/SKILL.md`로 자동 미러링)가 한국어·영어·광둥어를 포함한 9개 언어 AGY 2.43 음성 받아쓰기를 지원해 1개의 `Main Goal` + `Little Jobs`로 정리합니다.
- **선택형 HTTP 컴패니언 (`npm run start:mobile`)**: 기본 loopback 바인딩, fail-closed `≥24`자 bearer 토큰(`timingSafeEqual`), Host/Origin DNS 리바인딩 및 CSRF 방어, 응답별 CSP nonce, 무상태 `/mcp`.

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

<a id="languages"></a>
## 9개 언어 README & 런타임 UI 전환

기본 언어는 영어(`en`)입니다. 아래에서 README 언어를 고르거나 앱 좌측 하단(모바일 상단)에서 UI 언어를 실시간으로 전환하세요 — **LLM 도구 스키마에 번역 문자열을 부풀려 넣지 않습니다**:

| 코드 | 언어 | README | 앱 UI |
| :---: | :--- | :--- | :---: |
| `en` | English *(기본값)* | [English 보기 →](../../README.md) | 내장 |
| `zh-HK` | 繁體中文（香港） | [繁體中文（香港） 보기 →](./README.zh-HK.md) | 내장 |
| `zh-TW` | 繁體中文（台灣） | [繁體中文（台灣） 보기 →](./README.zh-TW.md) | 내장 |
| `zh-CN` | 简体中文 | [简体中文 보기 →](./README.zh-CN.md) | 내장 |
| `ja` | 日本語 | [日本語 보기 →](./README.ja.md) | 내장 |
| `ko` | **한국어** | **현재 페이지** | 내장 |
| `es` | Español | [Español 보기 →](./README.es.md) | 내장 |
| `de` | Deutsch | [Deutsch 보기 →](./README.de.md) | 내장 |
| `fr` | Français | [Français 보기 →](./README.fr.md) | 내장 |

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

<a id="ship-gates"></a>
## 5단계 리뷰 & Draft-Only PR

모든 레인은 **5개 게이트 모두**를 통과해야 `gh pr create --draft`를 실행합니다(`main` 자동 병합 없음; `scripts/issue_dispatch.py`에서 `--draft` 강제):

1. **시크릿 제로 (Zero Secrets)** — 작업 트리, rename 전후 경로, `baseRef` 대비 브랜치 이력 검사(로컬 또는 `origin/`, 누락 시 **fail-closed**); `.env`, `*.env`, `*.pem`, `*.key`, `credentials.(json|ya?ml|toml)`, `*.tfstate`, `.dev.vars` 차단.
2. **비중복 소유권 (Disjoint Ownership)** — `ownedFiles` 밖 수정 차단.
3. **소작업 완료 (Little Jobs Complete)** — 모든 체크리스트 항목 `[x]`.
4. **최신 `HEAD` 검증 (Fresh `HEAD` Verify)** — 현재 커밋에서 `verify` 통과(`exit 0`).
5. **독립 블라인드 리뷰 (Independent Blind Review)** — 읽기 전용 Red-Team의 diff 감사(`APPROVE` / `REJECT`).

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

<a id="install"></a>
## 단계별 설치 가이드 (macOS / Linux / Windows)

### 사전 요구 사항
- **Antigravity** 데스크톱 v2.43+ (또는 CLI `agy` v1.6+)
- **Node.js `>= 20`** & **npm** (`node -v`) — 로컬 MCP 서버 및 의존성 실행용
- **Git** (`git --version`)
- *선택:* **GitHub CLI (`gh`)** (`gh auth login`, Draft-Only PR용), **Python 3** (`scripts/issue_dispatch.py`용)

### 1. 저장소 클론, 의존성 설치 및 검증
> `node_modules/`까지 Antigravity 플러그인 폴더에 복사되도록 반드시 `npm install`을 먼저 실행하세요.

```bash
git clone https://github.com/trexstudio-bot/ade-mission-control.git
cd ade-mission-control
npm install
npm run verify   # dist/app.html 빌드 + skill 미러 동기화 + 19개 테스트 실행
```

### 2. Antigravity Plugins 폴더로 복사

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

### 3. 검증 및 Antigravity에서 활성화
```bash
agy plugin validate ~/.gemini/config/plugins/ade-mission-control --strict
agy plugin list | grep ade-mission-control
```
1. **Antigravity → Settings → Plugins → MCP Servers**를 엽니다.
2. **`ade-mission-control`**이 **enabled** 상태인지 확인합니다.
3. **`ade-mission-control_control`**에서 **Reload**를 클릭하거나 Antigravity를 재시작합니다.

### 4. 첫 저장소 등록 및 시작
아무 Antigravity 채팅에서 실행하세요:

> `ADE Mission Control 열고 Main Goal 고정해줘`

1. 저장소 전환기 옆 **`+`**를 눌러 **로컬 Git 저장소**를 등록합니다.
2. 상단 **Focus Lock**에 한 줄 **`Main Goal`**을 설정합니다.
3. 한 문장 입력 후(`자동` / `버그 수정` / `기능 / UI`) 실행하세요.

### 업데이트 및 제거
- **업데이트:** 클론 폴더에서 `git pull && npm install && npm run verify` 실행 후 2단계를 반복하고 `ade-mission-control_control`을 다시 로드하세요.
- **제거:** `~/.gemini/config/plugins/ade-mission-control/`(Windows: `$env:USERPROFILE\.gemini\config\plugins\ade-mission-control`)을 삭제하세요. 저장된 작업과 커스텀 봇까지 지우려면 `~/.gemini/antigravity/plugin_data/ade-mission-control/`도 삭제하세요.

<details>
<summary><strong>설치 문제 해결</strong></summary>

- **서버 시작 실패 (`Cannot find module '@modelcontextprotocol/sdk'`):** `npm install`을 실행하기 전에 복사했거나 `node_modules/`가 누락되었습니다. `~/.gemini/config/plugins/ade-mission-control/`에서 `npm install`을 실행하고 MCP를 다시 로드하세요.
- **GUI Antigravity에서 `node`를 찾지 못함:** Node `>= 20`을 전역 설치(macOS Homebrew / Windows 공식 설치기) 후 Antigravity를 재시작하세요.
- **`open_ade_control`이 보이지 않음:** `agy plugin list`에 `ade-mission-control (enabled, 3.2.0)`이 보이는지 확인하고 Antigravity를 완전히 재시작하세요.
- **Draft PR 인증 오류:** `gh auth login` 후 `gh auth status`를 확인하세요.
- **`Harness Doctor`에 `OPTIONAL_NOT_INSTALLED` 표시:** 정상입니다. `agy-harness`는 선택 플러그인이며 없어도 ADE는 정상 작동합니다.

</details>

<details>
<summary><strong>선택 설정, Webhook 알림 & 보안 사양</strong></summary>

- **조치 필요 시에만 알림 (`lib/notify.mjs`)**: `ADE_WEBHOOK_URL`(Discord / Telegram / `ntfy.sh` / JSON) 설정 시 공회전 일시정지·루프 한도·Ready-to-Ship에서만 발송합니다. HTTPS 전용, DNS 고정 SSRF 차단, `≤4s` 타임아웃, Slack/DB URI 마스킹, 코드·시크릿 미포함.
- **모바일 HTTP 컴패니언**: `ADE_HTTP_TOKEN="$(openssl rand -hex 24)" npm run start:mobile` (기본 loopback `:3847`).
- **MCP Tool Annotations (총 33개)**: 모델 노출 `1`개(`open_ade_control`) + `APP_ONLY` `32`개 — **읽기 전용 `9`**(쓰기 제로), **파괴적 `6`**, **비파괴 수정 `18`**.
- **런타임 크기**: `esbuild`로 번들링된 무의존성 단일 파일 UI (`dist/app.html`, 약 781 KB, `<1 MiB`).
- **Red-Team 스위트**: `19/19` 자동 검증 (경로/심볼릭 링크 경계, macOS symlink `dataDir` worktree, `role="auto"` 읽기 전용 가드, 비중복 핸드오프, 내용 해시 공회전 감지, CJK 가중 토큰 상한, SSRF 차단, AGY LS 모델 별칭 매핑 `neon/carbon → pro`·`helium → flash`·`hydrogen → flash_lite`, XSS 방지 Grokbot SVG).

</details>

---

<a id="faq"></a>
## 자주 묻는 질문(FAQ) & 문제 해결

<details>
<summary><strong>설치나 업데이트 후 Antigravity를 재시작해야 하나요?</strong></summary>

**Plugins → MCP Servers**에서 **`ade-mission-control_control`**을 새로 고침하거나 Antigravity를 재시작하면 최신 `33/33` MCP annotations와 `dist/app.html`이 적용됩니다.
</details>

<details>
<summary><strong>ADE가 실수로 <code>main</code>에 직접 push하거나 merge할 수 있나요?</strong></summary>

아니요. 모든 봇은 격리 Git Worktree 레인에서 작업하고, 5개 게이트 통과 후에도 **Draft-Only PR**(`gh pr create --draft`)만 엽니다. 병합은 항상 사람이 GitHub에서 직접 합니다.
</details>

<details>
<summary><strong>앱 안에서 UI 언어를 바꾸는 방법은?</strong></summary>

데스크톱 좌측 사이드바 하단(모바일 상단)의 언어 선택기를 클릭하세요. 첫 실행 시 브라우저 언어를 자동 감지하고 누락 키는 영어(`en`)로 대체하며, 선택값은 `localStorage`에 저장됩니다.
</details>

<details>
<summary><strong>봇이 "Spin blocked"로 일시정지됐을 때는?</strong></summary>

토큰 낭비를 막기 위해 진전 없는 작업이 2회 연속 감지되어 멈춘 것입니다. 상단 고정 **Needs You** 카드에 짧은 힌트(예: `src/auth/session.js 42번째 줄 확인`)를 입력하고 **Enter**를 눌러 재개하세요. 앞으로도 기억하게 하려면 **「이 규칙 기억하기」**만 직접 체크하세요.
</details>

<details>
<summary><strong>검증되지 않은 추측이 장기 메모리에 자동 저장되나요?</strong></summary>

아니요. 메모리 저장은 **명시적인 사람 확인**(`humanConfirmed: true`, 기본 해제)이 있어야만 실행됩니다. **봇 팀 → Memory (N)**에서 언제든 수정·삭제·내보낼 수 있습니다.
</details>

<details>
<summary><strong>데이터는 어디에 저장되고 어떻게 삭제하나요?</strong></summary>

모든 상태는 로컬 `~/.gemini/antigravity/plugin_data/ade-mission-control/`(`0700` 폴더 / `0600` 파일)에만 저장됩니다. 클라우드 동기화나 텔레메트리가 없으며, `~/.gemini/config/plugins/ade-mission-control/`(원하면 해당 `plugin_data` 폴더 포함)을 삭제하면 깔끔히 제거됩니다.
</details>

<p align="right"><a href="#top">↑ 맨 위로</a></p>

---

## 개인정보 보호 & 로컬 우선 저장

- 모든 실행 상태(`workspaces.json`, `ledger.json`, `context_bus.json`, `bots/`)는 로컬 `~/.gemini/antigravity/plugin_data/ade-mission-control/`(`0700` 디렉터리 / `0600` 파일)에만 저장됩니다.
- 하드코딩된 자격 증명, 이메일, 호스트 경로, 텔레메트리는 제로입니다.

---

<p align="center">
  <sub>Antigravity v2.43.1 · CLI v1.6.4 · Gemini Helium &amp; Neon용 · 로컬 우선 · 텔레메트리 제로</sub>
</p>
