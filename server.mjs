import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import {
  getAdeState,
  getTelemetry,
  runHarnessDoctor,
  searchKnowledge,
} from './lib/ade_scanner.mjs';
import {
  addBotLesson,
  assertSafeBotId,
  bindTaskToBot,
  deleteBotLesson,
  deleteCustomBot,
  getBotWorkspaceOverview,
  getCustomBot,
  getTaskBotBindings,
  listBotLessons,
  listCustomBots,
  saveCustomBot,
  setActiveSquad,
  unbindTask,
  updateBotLesson,
} from './lib/bot_memory.mjs';
import {
  BOT_CATALOG,
  BOT_ROLE_MAP,
  compileBotPromptBundle,
  normalizeBotRole,
  recommendBotRole,
} from './lib/bots.mjs';
import {
  getHandoff,
  getWorkspaceBus,
  publishHandoff,
  setBossPauseAll,
  setMainGoal,
  updateRepoDigest,
} from './lib/context_bus.mjs';
import { startHttpBridge } from './lib/http_bridge.mjs';
import {
  assertTaskControllable,
  controlAllWorkspaceTasks,
  controlTask,
  deleteTask,
  getTask,
  linkConversation,
  reportBotStep,
  transitionTask,
  updateTaskChecklist,
  upsertTask,
} from './lib/ledger.mjs';
import { fireActionNotification } from './lib/notify.mjs';
import { resolveDataDir, sanitizeUntrustedText } from './lib/security.mjs';
import { annotateSession, launchBackgroundSession, listSessions } from './lib/sessions.mjs';
import {
  computeLaneFingerprint,
  createLane,
  createLaneDraftPr,
  inspectLaneReview,
  pruneOrphanLanes,
  removeLane,
  runLaneVerify,
} from './lib/worktrees.mjs';
import { registerWorkspace, removeWorkspace } from './lib/workspaces.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function parseCliArgs(argv) {
  const opts = { dataDir: '', http: false, host: '127.0.0.1', port: 3847, tokenFile: '', allowRemote: false };
  const takeValue = (flag, inlineVal, iRef) => {
    const val = inlineVal !== undefined ? inlineVal : argv[iRef.i + 1];
    if (inlineVal === undefined) {
      if (val === undefined || val.startsWith('--')) {
        throw new Error(`CLI 參數 ${flag} 缺少有效值`);
      }
      iRef.i += 1;
    }
    if (!String(val).trim()) {
      throw new Error(`CLI 參數 ${flag} 不可為空`);
    }
    return val;
  };

  for (const ref = { i: 0 }; ref.i < argv.length; ref.i += 1) {
    const arg = argv[ref.i];
    if (arg === '--http') opts.http = true;
    else if (arg === '--allow-remote') opts.allowRemote = true;
    else if (arg === '--data-dir') opts.dataDir = takeValue('--data-dir', undefined, ref);
    else if (arg.startsWith('--data-dir=')) opts.dataDir = takeValue('--data-dir', arg.slice('--data-dir='.length), ref);
    else if (arg === '--host') opts.host = takeValue('--host', undefined, ref);
    else if (arg.startsWith('--host=')) opts.host = takeValue('--host', arg.slice('--host='.length), ref);
    else if (arg === '--token-file') opts.tokenFile = takeValue('--token-file', undefined, ref);
    else if (arg.startsWith('--token-file=')) opts.tokenFile = takeValue('--token-file', arg.slice('--token-file='.length), ref);
    else if (arg === '--port' || arg.startsWith('--port=')) {
      const rawPort = arg === '--port' ? takeValue('--port', undefined, ref) : takeValue('--port', arg.slice('--port='.length), ref);
      if (!/^\d+$/.test(rawPort)) throw new Error(`無效嘅埠號（--port 必須為 0–65535 整數）：${rawPort}`);
      const num = Number(rawPort);
      if (!Number.isInteger(num) || num < 0 || num > 65535) {
        throw new Error(`無效嘅埠號（--port 必須為 0–65535 整數）：${rawPort}`);
      }
      opts.port = num;
    }
  }
  return opts;
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(__filename);
  } catch {
    return path.resolve(process.argv[1]) === __filename;
  }
})();
const CLI_OPTS = isMain ? parseCliArgs(process.argv.slice(2)) : { dataDir: '', http: false, host: '127.0.0.1', port: 3847, tokenFile: '', allowRemote: false };
const DATA_DIR = resolveDataDir(CLI_OPTS.dataDir);
const APP_VERSION = '3.2.0';
const APP_URI = 'ui://ade-mission-control/app.html';
const APP_MIME = 'text/html;profile=mcp-app';
const APP_HTML_PATH = process.env.ADE_CONTROL_HTML || path.join(__dirname, 'dist', 'app.html');

function buildTextSummary(state) {
  const { kpis, git, contextBus, workspaceName, ledger } = state;
  const goalTitle = contextBus?.mainGoal?.title || '尚未設定主線目標';
  const activeTasks = (ledger?.tasks || []).filter((t) => !['merged', 'aborted'].includes(t.status));
  const lines = [
    `ADE 指揮台 v${APP_VERSION} 摘要（${workspaceName}）`,
    `- 老細主線：${goalTitle}（鎖定 ${contextBus?.mainGoal?.focusLock !== false ? 'ON' : 'OFF'}｜自動接力 ${contextBus?.autopilot?.enabled ? `ON (≤${contextBus.autopilot.maxAutoLoops}輪)` : 'OFF'}｜煞停 ${contextBus?.mainGoal?.bossPaused ? 'ON' : 'OFF'}）`,
    `- Bot 團隊：進行中 ${kpis.ledgerActive} ｜ 待拍板 ${kpis.readyToShip} ｜ 已暫停 ${kpis.pausedBots}（擋空轉 ${kpis.emptyMovementsBlocked} 次）`,
    `- 省流實績：估省 ~${kpis.estTokensSaved} tokens ｜ 擋提早收工 ${kpis.prematureClosesBlocked} 次`,
    `- 隔離泳道：活躍 ${kpis.activeLanes} ｜ 孤兒 ${kpis.orphanLanes} ｜ 分支 ${git.branch || '非 Git 倉'}`,
  ];
  if (activeTasks.length > 0) {
    lines.push('- 活躍 Bot 清單：');
    activeTasks.slice(0, 6).forEach((t) => {
      const done = (t.checklist || []).filter((c) => c.done).length;
      const total = (t.checklist || []).length;
      const roleName = BOT_ROLE_MAP[t.botRole]?.shortName || t.botRole || 'Bot';
      const flag =
        t.controlState === 'paused' && t.pauseReason === 'empty_movement_detected'
          ? ' [空轉已停]'
          : t.controlState !== 'active'
            ? ` [${t.controlState}]`
            : '';
      lines.push(`  • [${roleName}] ${t.title}（${t.status}${total ? ` · 小任務 ${done}/${total}` : ''}${flag}）`);
    });
  }
  return lines.join('\n');
}

function okResult(text, structuredContent) {
  return {
    content: [{ type: 'text', text }],
    structuredContent,
  };
}

function errResult(err) {
  const msg = sanitizeUntrustedText(err?.message || String(err), 1200);
  return {
    content: [{ type: 'text', text: `[錯誤] ${msg}` }],
    structuredContent: { ok: false, error: msg },
  };
}

const APP_ONLY = { ui: { visibility: ['app'] } };
const READ_ONLY_ANNOTATIONS = { readOnlyHint: true, destructiveHint: false };
const MUTATING_ANNOTATIONS = { readOnlyHint: false, destructiveHint: false };
const DESTRUCTIVE_ANNOTATIONS = { readOnlyHint: false, destructiveHint: true };

export const TOOL_DEFINITIONS = [
    {
      name: 'open_ade_control',
      title: 'ADE 指揮台',
      description:
        '打開 Antigravity ADE 指揮台 v3.2（老細總工程師＋9 位專才 Bot 控制平面，支援 Gemini Neon/Helium 與廣東話語音指揮）：設定主線目標、一鍵派工俾隔離 Worktree 專才 Bot、控制暫停／改派／召回／緊急煞停、小任務驗收鎖＋防空轉省流、共享精簡交接與 Draft-Only PR 審核。',
      annotations: READ_ONLY_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: {
            type: 'string',
            description: '可選：目標 Git 倉庫絕對路徑',
          },
          tab: {
            type: 'string',
            enum: ['boss', 'bots', 'review', 'ops', 'tasks', 'lanes'],
            description: '可選：預設打開視圖（boss / review / ops）',
          },
        },
      },
      _meta: {
        ui: {
          resourceUri: APP_URI,
        },
        'com.google.antigravity/ui': {
          entrypoints: [
            { type: 'global', title: 'ADE 指揮台' },
            { type: 'aux_pane', title: 'ADE 指揮台', hideFloatingComposer: true },
          ],
        },
      },
    },
    {
      name: 'get_ade_state',
      title: '重新整理 ADE 狀態',
      description: '重新掃描目標倉庫嘅主線目標、Bot 團隊台帳、Worktree 泳道、交接匯流排與會話。',
      annotations: READ_ONLY_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
        },
      },
      _meta: APP_ONLY,
    },
    {
      name: 'register_workspace',
      title: '登記本地 Git 倉庫',
      description: '驗證並登記新嘅本地 Git 倉庫供多專案即時切換。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          label: { type: 'string' },
        },
        required: ['path'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'remove_workspace',
      title: '移除已登記倉庫',
      description: '從多專案清單移除指定本地倉庫（只移清單，唔會刪除磁碟檔案）。',
      annotations: DESTRUCTIVE_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          path: { type: 'string' },
        },
        required: ['path'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'boss_set_main_goal',
      title: '設定老細主線目標與共享摘要',
      description: '鎖定團隊唯一主線目標、主線聚焦範圍與共享 Repo 摘要（節省重複掃倉 Token）。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          title: { type: 'string' },
          notes: { type: 'string' },
          scopePaths: { type: 'array', items: { type: 'string' } },
          focusLock: { type: 'boolean' },
          repoDigestSummary: { type: 'string' },
          repoDigestInterfaces: { type: 'string' },
          autopilotEnabled: { type: 'boolean' },
          autopilotTarget: { type: 'string', enum: ['qa', 'redteam', 'red_team'] },
          autopilotMaxLoops: { type: 'number' },
        },
        required: ['workspace'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'boss_emergency_stop',
      title: '老細全域緊急煞停／解除',
      description: '一鍵暫停或恢復目標倉庫內全部活躍 Bot 與派單動作。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          paused: { type: 'boolean' },
          reason: { type: 'string' },
        },
        required: ['workspace', 'paused'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'boss_control_bot',
      title: '控制單一 Bot（暫停／繼續／解鎖／改派／召回／中止）',
      description: '老細即時控制指定 Bot 狀態，包含解除空轉煞停與同步標記會話。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          taskId: { type: 'string' },
          action: { type: 'string', enum: ['pause', 'resume', 'unblock', 'recall', 'redirect', 'abort'] },
          notes: { type: 'string' },
          title: { type: 'string' },
          ownedFiles: { type: 'array', items: { type: 'string' } },
          checklist: { type: 'array', items: { type: 'string' } },
          bossOverride: { type: 'boolean' },
        },
        required: ['taskId', 'action'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'boss_publish_handoff',
      title: '發布精簡共享交接包（省流）',
      description: '將目前 Bot 嘅成果壓縮為 <=350 token 結構化 Delta 寫入共享匯流排，避免貼完整對話浪費 Token。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          fromTaskId: { type: 'string' },
          fromRole: { type: 'string' },
          toRole: { type: 'string' },
          toTaskId: { type: 'string' },
          summary: { type: 'string' },
          changedFiles: { type: 'array', items: { type: 'string' } },
          verifyRef: { type: 'string' },
          blockers: { type: 'array', items: { type: 'string' } },
          nextAction: { type: 'string' },
        },
        required: ['workspace', 'summary'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'compile_bot_prompt',
      title: '編譯精簡省流 Bot 派單契約',
      description: '按角色、老細主線、共享摘要、小任務清單與防空轉守則編譯精簡派單指令。',
      annotations: READ_ONLY_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          taskId: { type: 'string' },
          role: { type: 'string' },
          mission: { type: 'string' },
          worktreePath: { type: 'string' },
          branch: { type: 'string' },
          handoffId: { type: 'string' },
          bossHint: { type: 'string' },
        },
        required: ['workspace'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'task_update_checklist',
      title: '管理 Bot 小任務驗收清單',
      description: '新增、剔選或刪除 Bot 嘅小任務；未清晒前禁止收工或開 PR。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          taskId: { type: 'string' },
          op: { type: 'string', enum: ['add', 'toggle', 'update', 'remove'] },
          itemId: { type: 'string' },
          text: { type: 'string' },
          done: { type: 'boolean' },
          evidence: { type: 'string' },
        },
        required: ['taskId', 'op'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'task_report_step',
      title: '記錄 Bot 進度心跳（防空轉檢測）',
      description: '比對工作樹與小任務指紋；連續無進展即自動暫停 Bot 慳 Token。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          taskId: { type: 'string' },
          headCommit: { type: 'string' },
          dirtyDiffHash: { type: 'string' },
          note: { type: 'string' },
          madeProgress: { type: 'boolean' },
        },
        required: ['taskId'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'ledger_upsert_task',
      title: '建立或更新任務台帳項目',
      description: '新增或更新持久化 Bot 任務（含主線鎖定、檔案所有權衝突檢查與預設小任務清單）。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          workspace: { type: 'string' },
          title: { type: 'string' },
          botRole: { type: 'string' },
          botModel: { type: 'string' },
          source: { type: 'string' },
          issueNumber: { type: 'number' },
          featureId: { type: 'string' },
          branch: { type: 'string' },
          worktreePath: { type: 'string' },
          reviewTargetLane: { type: 'string' },
          baseBranch: { type: 'string' },
          ownedFiles: { type: 'array', items: { type: 'string' } },
          checklist: { type: 'array', items: { type: 'string' } },
          useDefaultChecklist: { type: 'boolean' },
          parentTaskId: { type: 'string' },
          handoffId: { type: 'string' },
          maxRetries: { type: 'number' },
          conversationId: { type: 'string' },
          notes: { type: 'string' },
          allowOverlap: { type: 'boolean' },
          bossOverride: { type: 'boolean' },
        },
      },
      _meta: APP_ONLY,
    },
    {
      name: 'ledger_transition_task',
      title: '推進任務狀態機',
      description: '按確定性狀態機規則推進任務（含小任務完成鎖、Verify 閘門、盲審與重試熔斷）。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          taskId: { type: 'string' },
          toStatus: { type: 'string' },
          reviewer: { type: 'string' },
          notes: { type: 'string' },
          prUrl: { type: 'string' },
          conversationId: { type: 'string' },
          reviewRejected: { type: 'boolean' },
        },
        required: ['taskId', 'toStatus'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'ledger_link_session',
      title: '綁定任務與背景會話',
      description: '將原生背景新對話或 ConversationService 回傳嘅 conversationId 寫入台帳任務。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          taskId: { type: 'string' },
          conversationId: { type: 'string' },
          note: { type: 'string' },
        },
        required: ['taskId', 'conversationId'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'ledger_delete_task',
      title: '刪除台帳任務',
      description: '從持久化任務台帳刪除指定任務紀錄。',
      annotations: DESTRUCTIVE_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          taskId: { type: 'string' },
        },
        required: ['taskId'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'create_worktree_lane',
      title: '建立持久化 Worktree 泳道',
      description: '為目標倉庫開立隔離 Git Worktree 泳道，支援 macOS APFS CoW 預熱與所有權衝突檢查。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          slug: { type: 'string' },
          branchName: { type: 'string' },
          baseBranch: { type: 'string' },
          copyDeps: { type: 'boolean' },
          reuseBranch: { type: 'boolean' },
          taskId: { type: 'string' },
          createTask: { type: 'boolean' },
          taskTitle: { type: 'string' },
          botRole: { type: 'string' },
          botModel: { type: 'string' },
          source: { type: 'string' },
          issueNumber: { type: 'number' },
          ownedFiles: { type: 'array', items: { type: 'string' } },
          checklist: { type: 'array', items: { type: 'string' } },
          useDefaultChecklist: { type: 'boolean' },
          parentTaskId: { type: 'string' },
          handoffId: { type: 'string' },
          allowOverlap: { type: 'boolean' },
          bossOverride: { type: 'boolean' },
        },
        required: ['workspace', 'slug'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'inspect_lane_review',
      title: '載入 Run-Centric 審核包',
      description: '讀取指定 Worktree 泳道嘅 Diff、敏感檔掃描、所有權越界、小任務狀態、Verify 證據與 PR 就緒狀態。',
      annotations: READ_ONLY_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          worktreePath: { type: 'string' },
        },
        required: ['workspace', 'worktreePath'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'run_lane_verify',
      title: '執行泳道確定性 Verify',
      description: '喺指定 Worktree 泳道執行白名單驗證預設，執行小任務與防空轉檢查並寫入台帳。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          worktreePath: { type: 'string' },
          preset: { type: 'string' },
          taskId: { type: 'string' },
        },
        required: ['workspace', 'worktreePath'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'create_lane_draft_pr',
      title: '建立 Draft PR（人機合併閘門）',
      description: '通過全部 5 大閘門後推送分支並建立 Draft PR（永不自動 Merge）。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          worktreePath: { type: 'string' },
          title: { type: 'string' },
          body: { type: 'string' },
          baseBranch: { type: 'string' },
          taskId: { type: 'string' },
          allowOwnershipOverride: { type: 'boolean' },
        },
        required: ['workspace', 'worktreePath'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'remove_worktree_lane',
      title: '移除 Worktree 泳道',
      description: '安全移除非主分支 Worktree 泳道及可選刪除分支。',
      annotations: DESTRUCTIVE_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          worktreePath: { type: 'string' },
          deleteBranch: { type: 'boolean' },
          force: { type: 'boolean' },
        },
        required: ['workspace', 'worktreePath'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'prune_orphan_lanes',
      title: '清理孤兒 Worktree',
      description: '回收殘留或已失聯嘅孤兒 Git Worktree 紀錄與空目錄。',
      annotations: DESTRUCTIVE_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
        },
        required: ['workspace'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'list_sessions',
      title: '列出 Antigravity 活躍會話',
      description: '查詢本機 ConversationService 或 agy CLI 取得最近會話與運行狀態。',
      annotations: READ_ONLY_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          limit: { type: 'number' },
        },
      },
      _meta: APP_ONLY,
    },
    {
      name: 'launch_background_session',
      title: '啟動背景派單會話',
      description: '透過本機 ConversationService 建立背景新對話，否則指示前端改用原生背景派單。',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          prompt: { type: 'string' },
          model: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
          taskId: { type: 'string' },
        },
        required: ['prompt'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'run_harness_doctor',
      title: '執行環境全機體檢',
      description: '執行環境健康檢查並回傳結構化報告。',
      annotations: READ_ONLY_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
        },
      },
      _meta: APP_ONLY,
    },
    {
      name: 'get_telemetry',
      title: '讀取遙測捉鬼報告',
      description: '掃描 7/30 日對話異常與免疫建議。',
      annotations: READ_ONLY_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          days: { type: 'number' },
        },
      },
      _meta: APP_ONLY,
    },
    {
      name: 'search_knowledge',
      title: '搜尋跨專案 FTS5 經驗庫',
      description: '以 BM25 檢索跨專案踩坑經驗。',
      annotations: READ_ONLY_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          limit: { type: 'number' },
        },
        required: ['query'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'list_bot_memory',
      title: 'Read bot playbook and long-term memory',
      description: 'Read a bot static playbook.md, verified lessons.md entries, and exportable Markdown.',
      annotations: READ_ONLY_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          botId: { type: 'string' },
        },
        required: ['botId'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'add_bot_lesson',
      title: 'Save human-confirmed bot lesson',
      description: 'Append a verified rule to lessons.md. Requires humanConfirmed: true.',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          botId: { type: 'string' },
          text: { type: 'string' },
          source: { type: 'string', enum: ['fix', 'unlock', 'manual'] },
          humanConfirmed: { type: 'boolean' },
        },
        required: ['botId', 'text', 'humanConfirmed'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'update_bot_lesson',
      title: 'Edit a bot lesson',
      description: 'Update an existing human-confirmed lesson in lessons.md.',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          botId: { type: 'string' },
          lessonId: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['botId', 'lessonId', 'text'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'delete_bot_lesson',
      title: 'Delete a bot lesson',
      description: 'Remove an entry from a bot lessons.md.',
      annotations: DESTRUCTIVE_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          botId: { type: 'string' },
          lessonId: { type: 'string' },
        },
        required: ['botId', 'lessonId'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'save_custom_bot',
      title: 'Create or update custom bot or playbook',
      description: 'Save a custom bot profile + 20-line playbook.md under dataDir/bots/<bot-id>/.',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          shortName: { type: 'string' },
          specialty: { type: 'string' },
          modelRoute: { type: 'string', enum: ['neon', 'helium', 'carbon', 'hydrogen', 'pro', 'flash', 'flash_lite'] },
          readOnly: { type: 'boolean' },
          avatarStyle: { type: 'string', enum: ['visor', 'round', 'box', 'antenna', 'crown', 'shield'] },
          accentColor: { type: 'string' },
          playbook: { type: 'string' },
        },
      },
      _meta: APP_ONLY,
    },
    {
      name: 'delete_custom_bot',
      title: 'Delete custom bot',
      description: 'Delete a user-created custom bot directory (built-in 9 bots cannot be deleted).',
      annotations: DESTRUCTIVE_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          botId: { type: 'string' },
        },
        required: ['botId'],
      },
      _meta: APP_ONLY,
    },
    {
      name: 'set_active_squad',
      title: 'Select active Mission Squad bots',
      description: 'Persist which bots join the active Mission Squad for a workspace.',
      annotations: MUTATING_ANNOTATIONS,
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string' },
          botIds: { type: 'array', items: { type: 'string' } },
        },
        required: ['workspace', 'botIds'],
      },
      _meta: APP_ONLY,
    },
];

export const KNOWN_TOOL_NAMES = new Set(TOOL_DEFINITIONS.map((t) => t.name));

function normalizeTab(tab) {
  const map = {
    boss: 'boss',
    crew: 'crew',
    bots: 'crew',
    sessions: 'boss',
    tasks: 'boss',
    kanban: 'boss',
    review: 'review',
    lanes: 'ops',
    worktrees: 'ops',
    ops: 'ops',
    health: 'ops',
    knowledge: 'ops',
  };
  return map[tab] || 'boss';
}

function resolveBotTarget(dataDir, rawRole, workspace, hintText = '', taskId = '') {
  const reqRole = typeof rawRole === 'string' ? rawRole.trim().toLowerCase() : '';
  const bindings = getTaskBotBindings(dataDir);
  const boundId = typeof taskId === 'string' && Object.hasOwn(bindings, taskId) ? bindings[taskId] : '';
  const activeSquad = workspace ? getBotWorkspaceOverview(dataDir, workspace, BOT_CATALOG).activeSquad : null;

  // Resolve existing task binding first so read-only custom bots cannot be bypassed via omitted/overridden botRole
  let customBot = null;
  if (boundId && !Object.hasOwn(BOT_ROLE_MAP, normalizeBotRole(boundId))) {
    try {
      customBot = getCustomBot(dataDir, boundId);
    } catch {
      customBot = null;
    }
  }

  let candidateRole = reqRole;
  if (reqRole === 'auto') {
    candidateRole = recommendBotRole(hintText || '', activeSquad);
  }

  if (!customBot && candidateRole && candidateRole !== 'custom' && !Object.hasOwn(BOT_ROLE_MAP, normalizeBotRole(candidateRole))) {
    try {
      customBot = getCustomBot(dataDir, candidateRole);
    } catch {
      customBot = null;
    }
  }

  const normalizedRole = customBot ? 'custom' : normalizeBotRole(candidateRole);
  return {
    customBot,
    role: normalizedRole,
    effectiveBotId: customBot ? customBot.id : normalizedRole || 'coder',
    activeSquad,
  };
}

export async function executeAdeTool(dataDir, name, rawArgs) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};
  try {
    if (name === 'open_ade_control' || name === 'get_ade_state') {
      // Strictly read-only: never write workspaces.json or bots/ from either readOnlyHint tool
      const state = await getAdeState(dataDir, args?.workspace, {
        persistWorkspace: false,
      });
      const botOverview = getBotWorkspaceOverview(dataDir, state.workspace, BOT_CATALOG);
      const payload = {
        ...state,
        ...botOverview,
        version: APP_VERSION,
        initialTab: normalizeTab(args?.tab),
      };
      return okResult(buildTextSummary(state), payload);
    }

    if (name === 'register_workspace') {
      const res = registerWorkspace(dataDir, args.path, args.label);
      return okResult(`已登記倉庫：${res.label}（${res.workspace}）`, res);
    }

    if (name === 'remove_workspace') {
      const res = removeWorkspace(dataDir, args.path);
      return okResult(`已從清單移除 ${res.removed} 個倉庫`, res);
    }

    if (name === 'boss_set_main_goal') {
      const res = setMainGoal(dataDir, args.workspace, {
        title: args.title,
        notes: args.notes,
        scopePaths: args.scopePaths,
        focusLock: args.focusLock,
        repoDigestSummary: args.repoDigestSummary,
        repoDigestInterfaces: args.repoDigestInterfaces,
        autopilotEnabled: args.autopilotEnabled,
        autopilotTarget: args.autopilotTarget,
        autopilotMaxLoops: args.autopilotMaxLoops,
        updatedBy: 'boss',
      });
      return okResult(`已更新老細主線目標：${res.bus.mainGoal.title || '（只更新設定）'}`, res);
    }

    if (name === 'boss_emergency_stop') {
      const paused = Boolean(args.paused);
      const busRes = setBossPauseAll(dataDir, args.workspace, paused, args.reason);
      const taskRes = controlAllWorkspaceTasks(
        dataDir,
        args.workspace,
        paused ? 'pause_all' : 'resume_all',
        args.reason
      );
      return okResult(
        paused
          ? `全域緊急煞停已啟動（已暫停 ${taskRes.affected} 隻 Bot）`
          : `已解除全域煞停（已恢復 ${taskRes.affected} 隻 Bot）`,
        { ok: true, paused, affected: taskRes.affected, bus: busRes.bus }
      );
    }

    if (name === 'boss_control_bot') {
      const res = controlTask(dataDir, args.taskId, args.action, {
        notes: args.notes,
        title: args.title,
        ownedFiles: args.ownedFiles,
        checklist: args.checklist,
        bossOverride: Boolean(args.bossOverride),
      });
      if (res.task?.conversationId) {
        const tag = `ade-${res.task.controlState}`;
        await annotateSession(res.task.conversationId, {
          tags: ['ade', res.task.botRole || 'bot', tag],
          archived: args.action === 'abort' ? true : undefined,
        });
      }
      return okResult(`已對 ${res.task.id} 執行「${args.action}」（現狀態：${res.task.controlState}）`, res);
    }

    if (name === 'boss_publish_handoff') {
      const res = publishHandoff(dataDir, args.workspace, {
        fromTaskId: args.fromTaskId,
        fromRole: args.fromRole,
        toRole: args.toRole,
        toTaskId: args.toTaskId,
        summary: args.summary,
        changedFiles: args.changedFiles,
        verifyRef: args.verifyRef,
        blockers: args.blockers,
        nextAction: args.nextAction,
      });
      return okResult(`已發布精簡交接包 ${res.handoff.id}（~${res.handoff.estTokens} tokens）`, res);
    }

    if (name === 'compile_bot_prompt') {
      const bus = getWorkspaceBus(dataDir, args.workspace);
      const task = args.taskId ? getTask(dataDir, args.taskId) : null;
      const target = resolveBotTarget(
        dataDir,
        args.role || task?.botRole || 'coder',
        args.workspace,
        args.mission || task?.title || '',
        task?.id || ''
      );
      const { customBot, effectiveBotId } = target;
      const role = customBot ? 'custom' : target.role || task?.botRole || 'coder';

      const handoff = args.handoffId
        ? getHandoff(dataDir, args.workspace, args.handoffId)
        : task?.handoffId
          ? getHandoff(dataDir, args.workspace, task.handoffId)
          : null;

      let botPlaybook = '';
      let botLessons = [];
      try {
        const mem = listBotLessons(dataDir, effectiveBotId);
        botPlaybook = mem.playbook || '';
        botLessons = mem.lessons || [];
      } catch {
        // non-fatal if no persisted bot dir exists yet
      }

      const bundle = compileBotPromptBundle({
        role,
        customBot,
        mission: args.mission || task?.title || '',
        mainGoal: bus.mainGoal,
        task,
        workspace: args.workspace,
        worktreePath: args.worktreePath || task?.worktreePath || args.workspace,
        branch: args.branch || task?.branch || '',
        sharedDigest: bus.repoDigest,
        incomingHandoff: handoff,
        bossHint: args.bossHint || task?.bossHint || '',
        botPlaybook,
        botLessons,
      });
      return okResult(bundle.prompt, {
        ok: true,
        role: customBot ? customBot.id : role,
        botId: effectiveBotId,
        model: bundle.routeInfo.model,
        modelRoute: bundle.routeInfo.route,
        fallbackModel: bundle.routeInfo.fallback,
        ...(bundle.routeInfo.auditModel ? { auditModel: bundle.routeInfo.auditModel } : {}),
        prompt: bundle.prompt,
        estTokens: bundle.estTokens,
        memoryTokens: bundle.memoryTokens,
        playbookTokens: bundle.playbookTokens,
        retrievedLessons: bundle.retrievedLessons,
        cacheFirstOrder: true,
      });
    }

    if (name === 'task_update_checklist') {
      const res = updateTaskChecklist(dataDir, args.taskId, {
        op: args.op,
        itemId: args.itemId,
        text: args.text,
        done: args.done,
        evidence: args.evidence,
      });
      return okResult(`已更新 ${res.task.id} 小任務清單（尚餘 ${res.pendingCount} 項未完成）`, res);
    }

    if (name === 'task_report_step') {
      const existing = getTask(dataDir, args.taskId);
      let headCommit = args.headCommit;
      let dirtyDiffHash = args.dirtyDiffHash;
      let serverVerified = false;
      if (existing?.worktreePath && existing?.workspace) {
        try {
          const fp = computeLaneFingerprint(existing.workspace, existing.worktreePath);
          headCommit = fp.headCommit;
          dirtyDiffHash = fp.dirtyDiffHash;
          serverVerified = true;
        } catch {
          // fall back if worktree missing
        }
      }
      const res = reportBotStep(dataDir, args.taskId, {
        headCommit,
        dirtyDiffHash,
        note: args.note,
        madeProgress: Boolean(args.madeProgress),
        serverVerified,
      });
      if (res.autoPaused && res.task) {
        const doneJ = (res.task.checklist || []).filter((c) => c.done).length;
        const totalJ = (res.task.checklist || []).length;
        fireActionNotification({
          event: 'spin_paused',
          workspaceName: path.basename(String(res.task.workspace || '').trim()),
          taskId: res.task.id,
          botRole: BOT_ROLE_MAP[res.task.botRole]?.name || res.task.botRole || 'Bot',
          title: res.task.title,
          reason: `防空轉煞停（無進展 ${res.task.idleGuard?.noProgressStreak || 0}/${res.task.idleGuard?.maxNoProgress || 2}）`,
          checklist: totalJ ? `${doneJ}/${totalJ}` : '',
        });
      }
      return okResult(
        res.autoPaused ? `防空轉煞停：${res.task.id} 已自動暫停` : `已記錄步數心跳（${res.task.idleGuard.stepCount}）`,
        res
      );
    }

    if (name === 'ledger_upsert_task') {
      const target = resolveBotTarget(dataDir, args.botRole, args.workspace, args.title || '', args.id || '');
      const { customBot } = target;
      const safeInput = {
        id: args.id,
        workspace: args.workspace,
        title: args.title,
        botRole: customBot ? 'custom' : target.role || args.botRole,
        botModel: customBot ? customBot.modelRoute || customBot.fallbackModel : args.botModel,
        source: args.source,
        issueNumber: args.issueNumber,
        featureId: args.featureId,
        branch: args.branch,
        worktreePath: customBot?.readOnly ? '' : args.worktreePath,
        reviewTargetLane: customBot?.readOnly ? args.reviewTargetLane || args.worktreePath : args.reviewTargetLane,
        baseBranch: args.baseBranch,
        ownedFiles: args.ownedFiles,
        checklist: args.checklist,
        useDefaultChecklist: args.useDefaultChecklist,
        parentTaskId: args.parentTaskId,
        handoffId: args.handoffId,
        maxRetries: args.maxRetries,
        conversationId: args.conversationId,
        notes: args.notes,
        allowOverlap: Boolean(args.allowOverlap),
        bossOverride: Boolean(args.bossOverride),
      };
      const res = upsertTask(dataDir, safeInput);
      if (customBot && res.task?.id) {
        bindTaskToBot(dataDir, res.task.id, customBot.id);
      }
      return okResult(`任務已保存：${res.task.id}（${res.task.status}）`, {
        ...res,
        ...(customBot ? { customBotId: customBot.id } : {}),
      });
    }

    if (name === 'ledger_transition_task') {
      // Strictly whitelist allowed metadata fields — never forward raw args or allow resetRetries bypass
      const safeMeta = {
        reviewer: args.reviewer,
        notes: args.notes,
        prUrl: args.prUrl,
        prNumber: args.prNumber,
        conversationId: args.conversationId,
        reviewRejected: Boolean(args.reviewRejected),
      };
      const res = transitionTask(dataDir, args.taskId, args.toStatus, safeMeta);
      const t = res.task;
      if (res.autopilot?.pausedForBoss) {
        fireActionNotification({
          event: 'loop_paused',
          workspaceName: path.basename(String(res.autopilot.workspace || t.workspace || '').trim()),
          taskId: res.autopilot.taskId || t.id,
          botRole: BOT_ROLE_MAP[res.autopilot.botRole || t.botRole]?.name || t.botRole || 'Bot',
          title: res.autopilot.title || t.title,
          reason: res.autopilot.reason || '自動接力達退回上限，暫停待老細解鎖',
          autoLoops: `${res.autopilot.loopCount}/${res.autopilot.maxAutoLoops}`,
        });
      } else if (res.autopilot?.action === 'bounced_to_implementer' && res.autopilot.compiledPrompt) {
        // Best-effort non-blocking background relaunch when ConversationService is available
        const bounceBindings = getTaskBotBindings(dataDir);
        const bounceBoundId = Object.hasOwn(bounceBindings, res.autopilot.taskId) ? bounceBindings[res.autopilot.taskId] : '';
        let bounceCustom = null;
        if (bounceBoundId && !Object.hasOwn(BOT_ROLE_MAP, bounceBoundId)) {
          try { bounceCustom = getCustomBot(dataDir, bounceBoundId); } catch { bounceCustom = null; }
        }
        const bounceShort = bounceCustom?.shortName || BOT_ROLE_MAP[res.autopilot.toRole]?.shortName || 'Bot';
        const bounceModel = bounceCustom?.modelRoute || BOT_ROLE_MAP[res.autopilot.toRole]?.modelRoute || BOT_ROLE_MAP[res.autopilot.toRole]?.tier || 'helium';
        launchBackgroundSession({
          title: `${bounceShort}｜自動修正 ${res.autopilot.loopCount}/${res.autopilot.maxAutoLoops}`,
          prompt: res.autopilot.compiledPrompt,
          model: bounceModel,
          tags: ['ade', 'autopilot-bounce', bounceCustom?.id || res.autopilot.toRole, res.autopilot.taskId].filter(Boolean),
        })
          .then((bg) => {
            if (bg?.ok && bg.conversationId) {
              try {
                linkConversation(dataDir, res.autopilot.taskId, bg.conversationId, `Autopilot 退回重做 (${res.autopilot.loopCount}/${res.autopilot.maxAutoLoops})`);
              } catch {
                // non-fatal
              }
            }
          })
          .catch(() => {});
      } else if (t.status === 'blind_reviewed') {
        const doneJ = (t.checklist || []).filter((c) => c.done).length;
        const totalJ = (t.checklist || []).length;
        fireActionNotification({
          event: 'ready_to_ship',
          workspaceName: path.basename(String(t.workspace || '').trim()),
          taskId: t.id,
          botRole: BOT_ROLE_MAP[t.botRole]?.name || t.botRole || 'Bot',
          title: t.title,
          reason: '紅隊盲審通過，可建立 Draft PR',
          checklist: totalJ ? `${doneJ}/${totalJ}` : '',
        });
      }
      return okResult(`任務 ${t.id} 已推進至 ${t.status}`, res);
    }

    if (name === 'ledger_link_session') {
      const res = linkConversation(dataDir, args.taskId, args.conversationId, args.note);
      return okResult(`已綁定會話 ${args.conversationId} 至 ${res.task.id}`, res);
    }

    if (name === 'ledger_delete_task') {
      const res = deleteTask(dataDir, args.taskId);
      unbindTask(dataDir, args.taskId);
      return okResult(`已刪除台帳任務 ${res.deleted}`, res);
    }

    if (name === 'create_worktree_lane') {
      const target = resolveBotTarget(dataDir, args.botRole, args.workspace, args.taskTitle || args.slug || '', args.taskId || '');
      const { customBot } = target;
      if (customBot?.readOnly) {
        throw new Error(`Security block: read-only custom bot "${customBot.id}" cannot create a write Worktree lane`);
      }
      const resolvedRole = customBot ? 'custom' : target.role || args.botRole;
      const res = createLane(dataDir, args.workspace, {
        slug: args.slug,
        branchName: args.branchName,
        baseBranch: args.baseBranch,
        copyDeps: args.copyDeps,
        reuseBranch: Boolean(args.reuseBranch),
        taskId: args.taskId,
        createTask: Boolean(args.createTask),
        taskTitle: args.taskTitle,
        botRole: resolvedRole,
        botModel: customBot ? customBot.modelRoute || customBot.fallbackModel : args.botModel,
        source: args.source,
        issueNumber: args.issueNumber,
        ownedFiles: args.ownedFiles,
        checklist: args.checklist,
        useDefaultChecklist: args.useDefaultChecklist,
        parentTaskId: args.parentTaskId,
        handoffId: args.handoffId,
        allowOverlap: Boolean(args.allowOverlap),
        bossOverride: Boolean(args.bossOverride),
      });
      if (customBot && res.linkedTask?.id) {
        bindTaskToBot(dataDir, res.linkedTask.id, customBot.id);
      }
      return okResult(`已建立泳道 ${res.lane.branch}（${res.lane.path}）`, {
        ...res,
        ...(customBot ? { customBotId: customBot.id } : {}),
      });
    }

    if (name === 'inspect_lane_review') {
      const res = inspectLaneReview(dataDir, args.workspace, args.worktreePath);
      const proofSuffix = res.visualProofs?.length ? ` · ${res.visualProofs.length} 張視覺截圖` : '';
      return okResult(`已載入泳道「${res.branch}」審查包（${res.allTouchedFiles.length} 個變更檔${proofSuffix}）`, res);
    }

    if (name === 'run_lane_verify') {
      const res = await runLaneVerify(dataDir, args.workspace, args.worktreePath, {
        preset: args.preset,
        taskId: args.taskId,
      });
      const ut = res.updatedTask;
      if (res.autoRelay?.triggered && res.autoRelay.compiledPrompt && res.autoRelay.relayTask) {
        const relayRole = res.autoRelay.toRole;
        launchBackgroundSession({
          title: `${BOT_ROLE_MAP[relayRole]?.shortName || relayRole}｜自動接力 ${res.autoRelay.relayTask.id}`,
          prompt: res.autoRelay.compiledPrompt,
          model: BOT_ROLE_MAP[relayRole]?.modelRoute || BOT_ROLE_MAP[relayRole]?.tier || 'helium',
          tags: ['ade', 'autopilot-relay', relayRole, res.autoRelay.relayTask.id].filter(Boolean),
        })
          .then((bg) => {
            if (bg?.ok && bg.conversationId) {
              try {
                linkConversation(dataDir, res.autoRelay.relayTask.id, bg.conversationId, `Autopilot 自動接力 (${relayRole})`);
              } catch {
                // non-fatal
              }
            }
          })
          .catch(() => {});
      }
      if (res.autoPaused && ut) {
        const doneJ = (ut.checklist || []).filter((c) => c.done).length;
        const totalJ = (ut.checklist || []).length;
        fireActionNotification({
          event: 'spin_paused',
          workspaceName: path.basename(String(ut.workspace || args.workspace || '').trim()),
          taskId: ut.id,
          botRole: BOT_ROLE_MAP[ut.botRole]?.name || ut.botRole || 'Bot',
          title: ut.title,
          reason: ut.pauseReason === 'retry_breaker_tripped' ? '重試達上限已熔斷' : 'Verify 重複無進展已空轉煞停',
          checklist: totalJ ? `${doneJ}/${totalJ}` : '',
        });
      } else if (
        res.verifyResult.ok &&
        res.verifyHeadBound &&
        !res.isMain &&
        ut &&
        ut.status === 'verified' &&
        !res.autoRelay?.triggered &&
        !res.autopilotSuppressedReady &&
        !res.blockedByChecklist
      ) {
        const doneJ = (ut.checklist || []).filter((c) => c.done).length;
        const totalJ = (ut.checklist || []).length;
        fireActionNotification({
          event: 'ready_to_ship',
          workspaceName: path.basename(String(ut.workspace || args.workspace || '').trim()),
          taskId: ut.id,
          botRole: BOT_ROLE_MAP[ut.botRole]?.name || ut.botRole || 'Bot',
          title: ut.title,
          reason: `HEAD Verify 綠燈通過（${res.verifyResult.cmd}），可建立 Draft PR`,
          checklist: totalJ ? `${doneJ}/${totalJ}` : '',
        });
      }
      const statusText = res.verifyResult.ok ? 'PASSED' : `FAILED (exit ${res.verifyResult.exitCode})`;
      const relayNote = res.autoRelay?.triggered ? ` → 已自動接力 ${res.autoRelay.toRole}` : '';
      return okResult(`Verify ${statusText}: ${res.verifyResult.cmd}${relayNote}`, res);
    }

    if (name === 'create_lane_draft_pr') {
      const res = createLaneDraftPr(dataDir, args.workspace, args.worktreePath, {
        title: args.title,
        body: args.body,
        baseBranch: args.baseBranch,
        taskId: args.taskId,
        allowOwnershipOverride: Boolean(args.allowOwnershipOverride),
      });
      return okResult(`已建立 Draft PR：${res.prUrl}`, res);
    }

    if (name === 'remove_worktree_lane') {
      const res = removeLane(dataDir, args.workspace, args.worktreePath, {
        deleteBranch: Boolean(args.deleteBranch),
        force: Boolean(args.force),
      });
      return okResult(`已移除泳道：${res.removedPath}`, res);
    }

    if (name === 'prune_orphan_lanes') {
      const res = pruneOrphanLanes(dataDir, args.workspace);
      return okResult(`已清理 ${res.prunedCount} 個孤兒 Worktree`, res);
    }

    if (name === 'list_sessions') {
      const res = await listSessions({ limit: args.limit });
      return okResult(`查詢到 ${res.sessions.length} 個會話（來源：${res.source}）`, res);
    }

    if (name === 'launch_background_session') {
      if (args.taskId) {
        const task = getTask(dataDir, args.taskId);
        if (!task) throw new Error(`搵唔到指定任務：${args.taskId}`);
        assertTaskControllable(dataDir, task);
      }
      const res = await launchBackgroundSession({
        title: args.title,
        prompt: args.prompt,
        model: args.model,
        tags: args.tags,
      });
      if (res.ok && args.taskId && res.conversationId) {
        linkConversation(dataDir, args.taskId, res.conversationId, `ConversationService 啟動 (${res.model})`);
      }
      return okResult(
        res.ok ? `已啟動背景會話：${res.conversationId}` : res.reason || '改用前端原生背景派單',
        res
      );
    }

    if (name === 'run_harness_doctor') {
      const report = await runHarnessDoctor(dataDir, args?.workspace);
      const status = report.optionalMissing
        ? 'OPTIONAL_NOT_INSTALLED'
        : report.healthy
          ? 'HEALTHY'
          : report.timedOut
            ? 'TIMED_OUT'
            : 'ISSUES_FOUND';
      return okResult(`Harness Doctor: ${status}`, report);
    }

    if (name === 'get_telemetry') {
      const rawDays = Number(args?.days);
      const days = Number.isFinite(rawDays) ? Math.min(Math.max(Math.trunc(rawDays), 1), 365) : 7;
      const report = getTelemetry(days);
      return okResult(`遙測掃描完成（最近 ${days} 日）`, report);
    }

    if (name === 'search_knowledge') {
      const rawLimit = Number(args?.limit);
      const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 20) : 5;
      const safeQuery = sanitizeUntrustedText(String(args?.query || ''), 400).trim();
      const res = searchKnowledge(safeQuery, limit);
      return okResult(`搵到 ${res.results?.length || 0} 條經驗紀錄`, res);
    }

    if (name === 'list_bot_memory') {
      const res = listBotLessons(dataDir, assertSafeBotId(args.botId));
      return okResult(`Loaded ${res.count} lessons for ${res.botId}`, res);
    }

    if (name === 'add_bot_lesson') {
      const res = addBotLesson(dataDir, args.botId, {
        text: args.text,
        source: args.source,
        humanConfirmed: args.humanConfirmed === true,
      });
      return okResult(
        res.duplicate ? `Rule already saved for ${res.botId}` : `Saved verified lesson ${res.lesson.id} for ${res.botId}`,
        res
      );
    }

    if (name === 'update_bot_lesson') {
      const res = updateBotLesson(dataDir, args.botId, args.lessonId, { text: args.text });
      return okResult(`Updated lesson ${res.lesson.id} for ${res.botId}`, res);
    }

    if (name === 'delete_bot_lesson') {
      const res = deleteBotLesson(dataDir, args.botId, args.lessonId);
      return okResult(`Deleted lesson ${res.deleted} from ${res.botId}`, res);
    }

    if (name === 'save_custom_bot') {
      const res = saveCustomBot(dataDir, args);
      const label = res.isBuiltinPlaybook ? `Updated playbook for ${res.id}` : `Saved custom bot ${res.bot.name}`;
      return okResult(label, res);
    }

    if (name === 'delete_custom_bot') {
      const res = deleteCustomBot(dataDir, args.botId);
      return okResult(`Deleted custom bot ${res.deleted}`, res);
    }

    if (name === 'set_active_squad') {
      const allIds = [...BOT_CATALOG, ...listCustomBots(dataDir)].map((b) => b.id);
      const res = setActiveSquad(dataDir, args.workspace, args.botIds, allIds);
      return okResult(`Updated active Mission Squad (${res.activeSquad.length} bots)`, res);
    }

    throw new Error(`Unknown tool: ${name}`);
  } catch (err) {
    return errResult(err);
  }
}

export function createAdeServer(dataDir = DATA_DIR) {
  const srv = new Server(
    {
      name: 'ade-mission-control',
      version: APP_VERSION,
    },
    {
      capabilities: {
        tools: {},
        resources: {},
      },
    }
  );

  srv.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: [
      {
        uri: APP_URI,
        name: 'ADE 指揮台 v3.2 UI',
        description:
          'Grokbot 雙欄＋手機原生老細指揮台：9 位專才 Bot、主線聚焦鎖、小任務完成鎖、防空轉熔斷、共享精簡交接省流與 Draft-Only PR 審核閘門',
        mimeType: APP_MIME,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  }));

  srv.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    if (request.params.uri !== APP_URI) {
      throw new Error(`Unknown resource URI: ${request.params.uri}`);
    }
    const html = fs.readFileSync(APP_HTML_PATH, 'utf8');
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: APP_MIME,
          text: html,
        },
      ],
    };
  });

  srv.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOL_DEFINITIONS,
  }));

  srv.setRequestHandler(CallToolRequestSchema, async (request) => {
    const name = request.params?.name;
    const args = request.params?.arguments && typeof request.params.arguments === 'object' ? request.params.arguments : {};
    return executeAdeTool(dataDir, name, args);
  });

  return srv;
}

if (isMain) {
  if (CLI_OPTS.http) {
    const bridge = await startHttpBridge({
      host: CLI_OPTS.host,
      port: CLI_OPTS.port,
      allowRemote: CLI_OPTS.allowRemote,
      tokenFile: CLI_OPTS.tokenFile,
      htmlPath: APP_HTML_PATH,
      version: APP_VERSION,
      allowedToolNames: KNOWN_TOOL_NAMES,
      executeTool: (name, args) => executeAdeTool(DATA_DIR, name, args),
      createMcpServer: () => createAdeServer(DATA_DIR),
    });
    // Defense in depth: scrub token from current process env after bridge captures it in closure
    delete process.env.ADE_HTTP_TOKEN;
    console.error(`[ade-mission-control] Mobile Companion + Streamable HTTP MCP ready on ${bridge.url} (MCP: ${bridge.url}/mcp)`);
  } else {
    const server = createAdeServer(DATA_DIR);
    const transport = new StdioServerTransport();
    await server.connect(transport);
  }
}
