import {
  MAX_DIGEST_TOKENS,
  MAX_LESSON_TOKENS,
  MAX_PLAYBOOK_CHARS,
  estimateTokens,
  normalizePlaybook,
  retrieveTopLessons,
} from './bot_memory.mjs';
import { sanitizeUntrustedText } from './security.mjs';

export const BOT_CATALOG = [
  {
    id: 'boss',
    name: '老細總工程師',
    shortName: '老細',
    enName: 'Boss Engineer',
    icon: 'crown',
    avatarStyle: 'crown',
    accentColor: '#5e6ad2',
    tier: 'pro',
    modelRoute: 'neon',
    fallbackModel: 'pro',
    tierLabel: 'Neon 高智',
    needsLane: false,
    readOnly: false,
    summary: '統籌主線目標、拆零重疊切片、分配專才 Bot 同控制全局煞停',
    workflow: ['鎖定主線目標', '零重疊拆解小任務', '派單俾專才 Bot', '驗收交接拍板'],
    abilities: ['主線聚焦鎖', '全局暫停／召回', '共享摘要分發'],
    defaultHandoffs: ['architect', 'coder', 'debugger', 'ui', 'qa'],
    placeholder: '講一句你想成隊完成咩大目標，老細幫你拆片同派工',
  },
  {
    id: 'architect',
    name: '架構拆片 Bot',
    shortName: '架構',
    enName: 'Architect',
    icon: 'compass',
    avatarStyle: 'visor',
    accentColor: '#38bdf8',
    tier: 'pro',
    modelRoute: 'neon',
    fallbackModel: 'pro',
    tierLabel: 'Neon 規劃',
    needsLane: false,
    readOnly: true,
    summary: '唯讀掃描依賴同介面契約，劃分零重疊檔案白名單防止撞車',
    workflow: ['查清 Caller 與型別', '鎖定介面契約', '切分零重疊檔案', '輸出精簡交接包'],
    abilities: ['盲區審計', '零重疊檔案切片', '介面契約鎖定'],
    defaultHandoffs: ['coder', 'ui', 'debugger'],
    placeholder: '例如：拆解新支付流程嘅前後端檔案邊界同資料介面',
  },
  {
    id: 'coder',
    name: '實作工程師 Bot',
    shortName: '實作',
    enName: 'Builder Coder',
    icon: 'code',
    avatarStyle: 'box',
    accentColor: '#22c55e',
    tier: 'flash',
    modelRoute: 'helium',
    fallbackModel: 'flash',
    tierLabel: 'Helium 平行',
    needsLane: true,
    readOnly: false,
    summary: '於隔離 Worktree 寫最小完整程式碼，逐項清完小任務再跑 Verify',
    workflow: ['開隔離 Worktree', '讀共享摘要與白名單', '逐項清完小任務', '實測 Verify 轉綠'],
    abilities: ['隔離泳道實作', 'APFS 零成本預熱', '最小 Diff 紀律'],
    defaultHandoffs: ['qa', 'redteam'],
    placeholder: '例如：新增深色／淺色主題持久化設定與單元測試',
  },
  {
    id: 'debugger',
    name: '除錯獵人 Bot',
    shortName: '除錯',
    enName: 'Bug Hunter',
    icon: 'bug',
    avatarStyle: 'antenna',
    accentColor: '#f59e0b',
    tier: 'flash',
    modelRoute: 'helium',
    fallbackModel: 'flash',
    tierLabel: 'Helium 平行',
    needsLane: true,
    readOnly: false,
    summary: '先重現 Bug 同寫失敗測試，再落最小手術式修復，防重複翻發',
    workflow: ['重現問題根因', '寫失敗回歸測試', '最小手術修復', '驗證全綠交接'],
    abilities: ['重現優先除錯', '回歸測試保護', '防空轉熔斷'],
    defaultHandoffs: ['qa', 'redteam'],
    placeholder: '例如：修復重複點擊提交按鈕引致嘅狀態競態 Bug',
  },
  {
    id: 'ui',
    name: '介面視覺 Bot',
    shortName: '視覺',
    enName: 'UI/UX Craft',
    icon: 'layout',
    avatarStyle: 'round',
    accentColor: '#ec4899',
    tier: 'pro',
    modelRoute: 'neon',
    fallbackModel: 'pro',
    tierLabel: 'Neon 設計',
    needsLane: true,
    readOnly: false,
    summary: '按設計系統重建簡潔易用廣東話介面，做桌面＋手機雙視口幾何驗收',
    workflow: ['對齊設計 Token', '精修資訊層次', '實作微動效與無障礙', '雙視口零溢位實測'],
    abilities: ['設計系統對齊', '響應式雙視口檢查', '無障礙鍵盤焦點'],
    defaultHandoffs: ['redteam', 'shipper'],
    placeholder: '例如：簡化設定頁表單層次，確保 390px 手機零橫向捲動',
  },
  {
    id: 'qa',
    name: '測試守門 Bot',
    shortName: '測試',
    enName: 'QA Guardian',
    icon: 'check-shield',
    avatarStyle: 'shield',
    accentColor: '#14b8a6',
    tier: 'flash',
    modelRoute: 'helium',
    fallbackModel: 'flash',
    tierLabel: 'Helium 平行',
    needsLane: true,
    readOnly: false,
    summary: '專補空值、斷網、連按競態同舊資料兼容測試，嚴禁削弱原有斷言',
    workflow: ['掃描未測邊界路徑', '撰寫異常與回歸測試', '跑全套測試套件', '確認零回歸交接'],
    abilities: ['異常路徑魔鬼測試', '零削弱斷言保護', 'E2E 驗證'],
    defaultHandoffs: ['redteam', 'shipper'],
    placeholder: '例如：補齊空陣列、損毀 JSON 與快速連按嘅自動化測試',
  },
  {
    id: 'redteam',
    name: '紅隊盲審 Bot',
    shortName: '紅隊',
    enName: 'Red-Team Reviewer',
    icon: 'radar',
    avatarStyle: 'shield',
    accentColor: '#ef4444',
    tier: 'pro',
    modelRoute: 'neon',
    fallbackModel: 'pro',
    auditModel: 'carbon',
    tierLabel: 'Neon 審計',
    needsLane: false,
    readOnly: true,
    summary: '獨立唯讀對抗式滲透審查，只審真實 Diff 與實測輸出，專捉安全與邏輯洞',
    workflow: ['盲讀真實 Git Diff', '注入／XSS／權限滲透', '核對 Verify 與所有權', '輸出 APPROVE/REJECT'],
    abilities: ['對抗式紅隊審查', '洩密與越權攔截', '盲審防自我盲點'],
    defaultHandoffs: ['shipper', 'boss'],
    placeholder: '例如：針對剛完成嘅泳道做完整紅隊滲透與邊界邏輯審查',
  },
  {
    id: 'optimizer',
    name: '效能省流 Bot',
    shortName: '省流',
    enName: 'Token & Perf Optimizer',
    icon: 'gauge',
    avatarStyle: 'visor',
    accentColor: '#a78bfa',
    tier: 'flash_lite',
    modelRoute: 'hydrogen',
    fallbackModel: 'flash_lite',
    tierLabel: 'Hydrogen 省流',
    needsLane: true,
    readOnly: false,
    summary: '壓縮共享交接摘要、刪死碼、減 Bundle 與查詢延遲，確保零 Token 浪費',
    workflow: ['量度目前耗時與體積', '壓縮冗餘與共享上下文', '最小化重構提速', '前後基準數據對比'],
    abilities: ['Token 浪費診斷', 'Bundle／查詢提速', '共享摘要壓縮'],
    defaultHandoffs: ['redteam', 'boss'],
    placeholder: '例如：壓縮前端單檔體積並清理冗餘狀態輪詢開支',
  },
  {
    id: 'shipper',
    name: '發佈文件 Bot',
    shortName: '發佈',
    enName: 'Release & Docs',
    icon: 'send',
    avatarStyle: 'round',
    accentColor: '#f97316',
    tier: 'flash_lite',
    modelRoute: 'hydrogen',
    fallbackModel: 'flash_lite',
    tierLabel: 'Hydrogen 省流',
    needsLane: false,
    readOnly: false,
    summary: '清查個人資料與敏感檔、寫精準變更摘要與 README，開 Draft-Only PR 等人類拍板',
    workflow: ['掃描私隱與敏感檔', '整理變更摘要與文件', '核對 5 大發佈閘門', '建立 Draft PR 待合併'],
    abilities: ['私隱淨化檢查', '變更摘要生成', 'Draft-Only 安全發佈'],
    defaultHandoffs: ['boss'],
    placeholder: '例如：清理敏感路徑、更新 README 並整理 Draft PR 交付摘要',
  },
];

export const BOT_ROLE_MAP = Object.fromEntries(BOT_CATALOG.map((b) => [b.id, b]));
export const VALID_BOT_ROLES = new Set(['', ...BOT_CATALOG.map((b) => b.id), 'red_team', 'custom']);
export const VALID_BOT_MODELS = new Set([
  'flash_lite',
  'flash',
  'pro',
  'neon',
  'helium',
  'carbon',
  'hydrogen',
]);
export const NATIVE_MODEL_ID_RE = /^gemini-[a-z0-9][a-z0-9._-]{0,47}$/;
export const IMPLEMENTATION_BOT_ROLES = new Set(['coder', 'debugger', 'ui', 'optimizer']);
export const RELAYABLE_AUTOPILOT_ROLES = new Set(['coder', 'debugger', 'ui', 'optimizer', 'qa']);

export function isAllowedModelId(rawModel) {
  const m = typeof rawModel === 'string' ? rawModel.trim().toLowerCase() : '';
  if (!m || m.length > 55) return false;
  return VALID_BOT_MODELS.has(m) || NATIVE_MODEL_ID_RE.test(m);
}

export function resolveModelRoute(role = 'coder', requestedModel = '', customBot = null) {
  const bot = customBot && typeof customBot === 'object' ? customBot : BOT_ROLE_MAP[normalizeBotRole(role)] || BOT_ROLE_MAP.coder;
  const fallback = bot.fallbackModel || bot.tier || 'flash';
  const route = bot.modelRoute || fallback;
  const req = typeof requestedModel === 'string' ? requestedModel.trim().toLowerCase() : '';
  const model = req && isAllowedModelId(req) ? req : route;
  return {
    model,
    route,
    fallback,
    ...(bot.auditModel ? { auditModel: bot.auditModel } : {}),
  };
}

export function normalizeBotRole(rawRole) {
  const s = String(rawRole || '').trim().toLowerCase();
  if (s === 'red_team' || s === 'red-team') return 'redteam';
  return VALID_BOT_ROLES.has(s) ? s : '';
}

export function resolveAutopilotNextRole(currentRole, configuredTarget = 'qa') {
  const role = normalizeBotRole(currentRole);
  const target = normalizeBotRole(configuredTarget) === 'redteam' ? 'redteam' : 'qa';
  if (role === 'qa') return 'redteam';
  if (IMPLEMENTATION_BOT_ROLES.has(role)) return target;
  return '';
}

export const TEAM_RECIPES = [
  {
    id: 'auto',
    name: '老細自動分配',
    badge: '最簡單',
    desc: '打一句話就得，老細自動揀最省流又啱使嘅專才 Bot',
    roles: [],
  },
  {
    id: 'quick-fix',
    name: '單人快修',
    badge: '省流',
    desc: '除錯獵人 Bot 獨立開隔離泳道重現、修復並實測',
    roles: ['debugger'],
  },
  {
    id: 'feature-crew',
    name: '功能開發小隊',
    badge: '推薦',
    desc: '實作 Bot 開工，完成後於工作台一鍵交接俾測試與紅隊盲審',
    roles: ['coder'],
    nextChain: ['qa', 'redteam'],
  },
  {
    id: 'ui-upgrade',
    name: '介面升級組',
    badge: 'UIUX',
    desc: '介面視覺 Bot 改版＋雙視口檢查，完成後一鍵交接俾紅隊盲審',
    roles: ['ui'],
    nextChain: ['redteam'],
  },
  {
    id: 'full-fleet',
    name: '老細全線攻堅',
    badge: '多 Bot',
    desc: '由老細總工程師先拆零重疊切片，再逐棒交接俾專才與紅隊',
    roles: ['boss'],
    nextChain: ['coder', 'qa', 'redteam', 'shipper'],
  },
];

export function recommendBotRole(missionText = '', allowedRoles = null) {
  const s = String(missionText || '').toLowerCase();
  let preferred = 'coder';
  if (!s.trim()) preferred = 'coder';
  else if (/(紅隊|red.?team|安全|審查|review|漏洞|audit|滲透|security|xss|injection)/i.test(s)) preferred = 'redteam';
  else if (/(架構|拆片|設計文件|spec|plan|規劃|介面契約|refactor plan|architecture)/i.test(s)) preferred = 'architect';
  else if (/(測試|test|qa|e2e|playwright|回歸|邊界|coverage)/i.test(s)) preferred = 'qa';
  else if (/(ui|ux|介面|界面|排版|樣式|css|設計|視覺|動畫|手機版|responsive|button|theme|深色)/i.test(s)) preferred = 'ui';
  else if (/(bug|修|fix|crash|報錯|錯誤|壞咗|閃退|卡死|除錯|debug|異常)/i.test(s)) preferred = 'debugger';
  else if (/(優化|效能|慢|token|省流|壓縮|perf|bundle|cache|清理死碼|optimize)/i.test(s)) preferred = 'optimizer';
  else if (/(發佈|發布|pr|readme|changelog|文件|docs|github|push|release|私隱)/i.test(s)) preferred = 'shipper';
  else if (/(成隊|艦隊|平行|拆俾|統籌|大目標|multi.?bot|fleet)/i.test(s)) preferred = 'boss';
  if (allowedRoles) {
    const allowed = allowedRoles instanceof Set ? allowedRoles : new Set(Array.isArray(allowedRoles) ? allowedRoles : []);
    if (allowed.size > 0 && !allowed.has(preferred)) {
      if (allowed.has('coder')) return 'coder';
      const first = allowed.values().next().value;
      if (first) return first;
    }
  }
  return preferred;
}

export function buildDefaultChecklist(role, missionTitle) {
  const clean = sanitizeUntrustedText(missionTitle || '主線任務', 90).trim();
  if (role === 'debugger') {
    return [
      `重現「${clean}」問題並鎖定根因`,
      '補上可重現失敗測試並完成最小手術修復',
      '執行確定性 Verify 全綠且無新增回歸',
    ];
  }
  if (role === 'ui') {
    return [
      `按設計系統與廣東話規範實作「${clean}」`,
      '驗證桌面與手機窄屏零水平溢位、鍵盤焦點與對比度',
      '執行 Verify 建置測試通過並確認零 Console 報錯',
    ];
  }
  if (role === 'qa') {
    return [
      `補齊「${clean}」核心與異常路徑自動化測試`,
      '確認絕無削弱既有測試斷言',
      '執行全套 Verify 驗證全數通過',
    ];
  }
  if (role === 'redteam') {
    return [
      '唯讀審查真實 git diff（無修改程式碼）',
      '完成注入／XSS／越界／洩密／競態紅隊檢查',
      '輸出明確 APPROVE 或逐條 file:line REJECT 報告',
    ];
  }
  if (role === 'optimizer') {
    return [
      `量度「${clean}」優化前基準（體積／耗時／Token）`,
      '套用最小完整優化並更新共享上下文摘要',
      '實測 Verify 通過並附前後對比數據',
    ];
  }
  if (role === 'architect') {
    return [
      `盤點「${clean}」相關 Caller、型別與風險盲區`,
      '鎖定零重疊 ownedFiles 切片與介面契約',
      '寫入精簡共享交接包（<=350 tokens）俾實作 Bot',
    ];
  }
  if (role === 'shipper') {
    return [
      '掃描敏感檔與個人資料確保零外洩',
      '更新必要文件與精準變更說明',
      '核對全部閘門通過並準備 Draft-Only PR',
    ];
  }
  if (role === 'boss') {
    return [
      `鎖定主線目標「${clean}」並更新共享專案摘要`,
      '拆出零重疊小任務清單派俾專才 Bot',
      '跟進實測與盲審證據，拍板準備交付',
    ];
  }
  return [
    `喺白名單範圍內完成「${clean}」最小完整實作`,
    '補齊或更新對應單元測試並確認零越界改檔',
    '執行確定性 Verify（exit 0）並提交清晰 commit',
  ];
}

export function compileBotPromptBundle({
  role = 'coder',
  customBot = null,
  mission = '',
  mainGoal = null,
  task = null,
  workspace = '',
  worktreePath = '',
  branch = '',
  sharedDigest = null,
  incomingHandoff = null,
  bossHint = '',
  botPlaybook = '',
  botLessons = [],
} = {}) {
  const normKey = normalizeBotRole(role);
  const bot = customBot && typeof customBot === 'object'
    ? customBot
    : (Object.hasOwn(BOT_ROLE_MAP, normKey) ? BOT_ROLE_MAP[normKey] : BOT_ROLE_MAP.coder);
  const targetDir = sanitizeUntrustedText(worktreePath || task?.worktreePath || workspace, 260).replace(/[\r\n]+/g, ' ');
  const branchTag = sanitizeUntrustedText(branch || task?.branch || '', 90).replace(/[\r\n]+/g, '');
  const taskId = sanitizeUntrustedText(task?.id || '', 40).replace(/[\r\n]+/g, '');
  const owned = (Array.isArray(task?.ownedFiles) ? task.ownedFiles : [])
    .map((f) => sanitizeUntrustedText(f, 180).replace(/[\r\n]+/g, ''))
    .filter(Boolean);
  const checklist = Array.isArray(task?.checklist) ? task.checklist : [];
  const routeInfo = resolveModelRoute(role, task?.botModel, customBot);
  const auditNote = routeInfo.auditModel ? `；長審計 ${routeInfo.auditModel}` : '';
  const modelLabel =
    routeInfo.model !== routeInfo.route
      ? `${routeInfo.model}（建議 ${routeInfo.route}，fallback ${routeInfo.fallback}${auditNote}）`
      : `${routeInfo.route}（fallback ${routeInfo.fallback}${auditNote}）`;
  const goalTitle = sanitizeUntrustedText(mainGoal?.title || mission || '完成本輪主線任務', 140);
  const missionText = sanitizeUntrustedText(mission || task?.title || '', 180);

  const sections = [];

  // Cache-First 1: 100% static guardrails prefix (identical across turns & tasks for role)
  sections.push(
    [
      '[GUARDRAILS]',
      '1. 唔准半途收工：未完成所有 [LITTLE-JOBS] 同確定性 Verify（exit 0）前，禁止宣告完成。',
      '2. 嚴禁空轉燒 Token：同一錯誤失敗 2 次或連續 2 步冇實質進展，必須立即停手，用 3 行列出阻塞原因交返老細。',
      '3. 零浪費協作：只讀白名單檔案同直接依賴，平行批次讀寫，完事用 <=10 行交回 diff stat、已清小任務與 verify 證據。',
      bot.readOnly
        ? '4. 唯讀身份：絕對唔准修改任何源碼，完事輸出 APPROVE 或逐條 file:line 缺陷。'
        : '4. 安全紅線：嚴禁改動無關設定、嚴禁直接 push/merge main、嚴禁洩露機密檔，完事交人類審核開 Draft PR。',
    ].join('\n')
  );

  // Cache-First 2: Static bot playbook (<=300 tok, 20 lines max)
  const playbookSource =
    typeof botPlaybook === 'string' && botPlaybook.trim()
      ? botPlaybook
      : `${bot.name} (${bot.enName})\n[WORKFLOW] ${(bot.workflow || []).join(' → ')}`;
  const pbNorm = normalizePlaybook(playbookSource);
  const pbClean = pbNorm.text.replace(/^\[(GUARDRAILS|BOT-PLAYBOOK|SHARED-DIGEST|BOT-LESSONS|BOSS-DIRECTIVE|HANDOFF-DELTA|BOSS-REDIRECT|LITTLE-JOBS)\]/gim, '($1)');
  const pbText = pbClean.length > MAX_PLAYBOOK_CHARS ? pbClean.slice(0, Math.floor(MAX_PLAYBOOK_CHARS)).trimEnd() : pbClean;
  sections.push(`[BOT-PLAYBOOK]\n${pbText}`);

  // Cache-First 3: Shared workspace repoDigest (<=150 tok including header)
  if (sharedDigest?.summary) {
    const digestHeader = '[SHARED-DIGEST]（由老細共享，免重複掃倉）\n';
    let cappedDigest = sanitizeUntrustedText(sharedDigest.summary, Math.floor(MAX_DIGEST_TOKENS * 3.5)).trim();
    while (cappedDigest.length > 0 && estimateTokens(`${digestHeader}${cappedDigest}`) > MAX_DIGEST_TOKENS) {
      cappedDigest = cappedDigest.slice(0, cappedDigest.length - Math.max(2, Math.ceil((estimateTokens(`${digestHeader}${cappedDigest}`) - MAX_DIGEST_TOKENS) * 0.8))).trimEnd();
    }
    if (cappedDigest) {
      sections.push(`${digestHeader}${cappedDigest}`);
    }
  }

  // Cache-First 4: Dynamic Top-3 BM25-retrieved human-confirmed lessons (<=250 tok)
  const queryParts = [missionText, goalTitle, owned.join(' '), bossHint].filter(Boolean).join(' ');
  const retrieved = retrieveTopLessons(botLessons, queryParts, { k: 3, maxTokens: MAX_LESSON_TOKENS });
  if (retrieved.text) {
    sections.push(retrieved.text);
  }

  // Cache-First 5: Dynamic current task payload at the tail to preserve >90% prompt cache hits
  const taskLines = [
    `[BOSS-DIRECTIVE] 你係【${bot.name} (${bot.enName})】｜模型路由：${modelLabel}｜只聽命於老細總工程師。`,
    `- 全隊主線目標：${goalTitle}${mainGoal?.focusLock !== false ? '（主線鎖定 ON：嚴禁偏離主線或順手重構無關檔案）' : ''}`,
    `- 你的專屬工作：${missionText}`,
    `- 執行位置：\`${targetDir}\`${branchTag ? `（分支 \`${branchTag}\`）` : ''}${taskId ? `｜任務 ID：${taskId}` : ''}`,
  ];
  if (owned.length > 0) {
    taskLines.push(`- 檔案所有權白名單（越界即攔截）：${owned.map((f) => `\`${f}\``).join(', ')}`);
  }
  if (incomingHandoff?.summary) {
    const filesTxt = (incomingHandoff.changedFiles || []).slice(0, 8).join(', ');
    const fromKey = normalizeBotRole(incomingHandoff.fromRole);
    const fromLabel = Object.hasOwn(BOT_ROLE_MAP, fromKey) ? BOT_ROLE_MAP[fromKey].name : incomingHandoff.fromRole;
    taskLines.push(
      '',
      `[HANDOFF-DELTA] 來自 ${fromLabel}：`,
      `- 摘要：${sanitizeUntrustedText(incomingHandoff.summary, 240)}`,
      filesTxt ? `- 異動檔：${filesTxt}` : '',
      incomingHandoff.nextAction ? `- 下一步指示：${sanitizeUntrustedText(incomingHandoff.nextAction, 180)}` : ''
    );
  }
  if (bossHint) {
    taskLines.push('', `[BOSS-REDIRECT] 老細最新糾偏／解鎖提示：${sanitizeUntrustedText(bossHint, 280)}`);
  }
  if (checklist.length > 0) {
    taskLines.push('', '[LITTLE-JOBS]（未清晒全部小任務禁止宣佈完成或收工！）');
    checklist.slice(0, 8).forEach((item, idx) => {
      taskLines.push(`${idx + 1}. [${item.done ? 'x' : ' '}] ${sanitizeUntrustedText(item.text, 140)}`);
    });
  }
  sections.push(taskLines.filter((l) => l !== null && l !== undefined && l !== '').join('\n'));

  const prompt = sections.join('\n\n').trim();
  return {
    prompt,
    routeInfo,
    retrievedLessons: retrieved.items,
    memoryTokens: retrieved.estTokens,
    playbookTokens: estimateTokens(pbText),
    estTokens: estimateTokens(prompt),
  };
}

export function compileBotPrompt(opts = {}) {
  return compileBotPromptBundle(opts).prompt;
}
