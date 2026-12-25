// Crisp uniform 16px Lucide-style inline SVG icon system (zero emoji UI chrome)
const PATHS = {
  crown: '<path d="M2 7l4 4 6-7 6 7 4-4-2 11H4L2 7z"/><path d="M4 21h16"/>',
  compass: '<circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  bug: '<path d="M8 2l1.88 1.88"/><path d="M14.12 3.88L16 2"/><path d="M9 7.13v-1a3 3 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
  'check-shield': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  radar: '<path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="M13.41 10.59L19 5"/>',
  gauge: '<path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  send: '<path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  bot: '<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1"/><path d="M9 14h.01"/><path d="M15 14h.01"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  refresh: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
  'git-branch': '<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  'git-pr': '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  'arrow-right': '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  'arrow-left': '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
  sparkles: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  repeat: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  smartphone: '<rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  'more-horizontal': '<circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/><circle cx="5" cy="12" r="1.2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  'chevron-down': '<polyline points="6 9 12 15 18 9"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  'panel-left': '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>',
  mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41-1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  brain: '<path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.04z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
};

export function icon(name, size = 15, cls = '') {
  const body = Object.hasOwn(PATHS, name) ? PATHS[name] : PATHS.bot;
  return `<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const VALID_AVATAR_STATES = new Set(['idle', 'thinking', 'working', 'spin', 'frozen', 'celebrate']);
const SAFE_HEX_RE = /^#[0-9a-f]{6}$/i;

export function resolveBotAnimState(task, bossPaused = false) {
  if (bossPaused) return 'frozen';
  if (!task) return 'idle';
  const isSpin =
    (task.controlState === 'paused' &&
      (task.pauseReason === 'empty_movement_detected' || task.pauseReason === 'autopilot_loop_limit')) ||
    Number(task.retryCount || 0) >= Number(task.maxRetries || 99);
  if (isSpin) return 'spin';
  if (task.controlState === 'paused' || task.controlState === 'recalled' || task.controlState === 'terminated') {
    return 'frozen';
  }
  if (['verified', 'blind_reviewed', 'draft_pr_ready', 'merged'].includes(task.status)) {
    return 'celebrate';
  }
  if (task.status === 'running' && (task.botRole === 'architect' || task.botRole === 'redteam' || task.botRole === 'boss')) {
    return 'thinking';
  }
  if (task.status === 'running' || task.status === 'scoped') {
    return 'working';
  }
  return 'idle';
}

export function botAvatar(botOrOpts = {}, animState = 'idle', size = 34) {
  const style = typeof botOrOpts?.avatarStyle === 'string' ? botOrOpts.avatarStyle : 'visor';
  const rawColor = typeof botOrOpts?.accentColor === 'string' ? botOrOpts.accentColor : '#5e6ad2';
  const accent = SAFE_HEX_RE.test(rawColor) ? rawColor : '#5e6ad2';
  const st = VALID_AVATAR_STATES.has(animState) ? animState : 'idle';
  const px = Math.min(Math.max(Number(size) || 34, 18), 96);

  const crest =
    style === 'crown'
      ? `<path d="M12 11l3.5-5 4.5 3.5L24.5 6 28 11z" fill="${accent}" opacity="0.95"/>`
      : style === 'antenna'
        ? `<line x1="20" y1="5" x2="20" y2="11" stroke="${accent}" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="4.5" r="2.3" fill="${accent}"/>`
        : style === 'shield'
          ? `<path d="M16 7.5L20 5.5l4 2v3h-8z" fill="${accent}" opacity="0.9"/>`
          : `<line x1="20" y1="7" x2="20" y2="11" stroke="${accent}" stroke-width="1.8" stroke-linecap="round"/><circle cx="20" cy="6.5" r="1.7" fill="${accent}"/>`;

  const headShape =
    style === 'round'
      ? `<rect x="6" y="11" width="28" height="22" rx="11" fill="var(--surface-3)" stroke="${accent}" stroke-width="1.8"/>`
      : style === 'box'
        ? `<rect x="7" y="11" width="26" height="22" rx="6" fill="var(--surface-3)" stroke="${accent}" stroke-width="1.8"/>`
        : `<rect x="6.5" y="11" width="27" height="22" rx="8.5" fill="var(--surface-3)" stroke="${accent}" stroke-width="1.8"/>`;

  const eyeColor = st === 'spin' ? '#f59e0b' : st === 'celebrate' ? '#22c55e' : st === 'frozen' ? '#94a3b8' : accent;

  let eyesMarkup = '';
  if (st === 'spin') {
    eyesMarkup = `
      <g class="gbot-eyes-spin" stroke="#f59e0b" stroke-width="2.1" stroke-linecap="round">
        <line x1="12.5" y1="19.5" x2="17" y2="24"/><line x1="17" y1="19.5" x2="12.5" y2="24"/>
        <line x1="23" y1="19.5" x2="27.5" y2="24"/><line x1="27.5" y1="19.5" x2="23" y2="24"/>
      </g>`;
  } else if (st === 'celebrate') {
    eyesMarkup = `
      <g class="gbot-eyes-happy" stroke="#22c55e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <polyline points="12,23.5 14.8,19.8 17.6,23.5"/>
        <polyline points="22.4,23.5 25.2,19.8 28,23.5"/>
      </g>`;
  } else if (st === 'frozen') {
    eyesMarkup = `
      <g stroke="#94a3b8" stroke-width="2.2" stroke-linecap="round">
        <line x1="12.2" y1="22" x2="17.2" y2="22"/>
        <line x1="22.8" y1="22" x2="27.8" y2="22"/>
      </g>`;
  } else {
    eyesMarkup = `
      <g class="gbot-eyes">
        <rect x="12.5" y="19.5" width="4.4" height="5.2" rx="2.1" fill="${eyeColor}"/>
        <rect x="23.1" y="19.5" width="4.4" height="5.2" rx="2.1" fill="${eyeColor}"/>
      </g>`;
  }

  const visorSweep =
    st === 'thinking'
      ? `<g class="gbot-visor-sweep"><rect x="10" y="17.8" width="6.5" height="8.6" rx="2.5" fill="${accent}" opacity="0.5"/></g>`
      : '';

  const sparks =
    st === 'working'
      ? `<g class="gbot-sparks" fill="${accent}">
          <circle cx="5" cy="9" r="1.5"/>
          <circle cx="35" cy="10" r="1.3"/>
          <circle cx="34.5" cy="30" r="1.4"/>
        </g>`
      : '';

  const ringStroke = st === 'spin' ? '#f59e0b' : st === 'celebrate' ? '#22c55e' : accent;
  const mouth =
    st === 'celebrate'
      ? `<path d="M16.5 27.6c1.5 1.8 5.5 1.8 7 0" stroke="${eyeColor}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`
      : st === 'spin'
        ? `<path d="M16 28.4q2-1.8 4 0t4 0" stroke="#f59e0b" stroke-width="1.5" stroke-linecap="round" fill="none"/>`
        : `<rect x="16.5" y="27.4" width="7" height="1.5" rx="0.75" fill="${ringStroke}" opacity="0.55"/>`;

  return `<svg class="gbot gbot-${st}" width="${px}" height="${px}" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <g class="gbot-body">
      ${crest}
      <rect x="3" y="18" width="3.5" height="7" rx="1.7" fill="${ringStroke}" opacity="0.55"/>
      <rect x="33.5" y="18" width="3.5" height="7" rx="1.7" fill="${ringStroke}" opacity="0.55"/>
      ${headShape}
      <rect x="10" y="16.5" width="20" height="10.2" rx="4.2" fill="var(--code-bg)" opacity="0.92"/>
      ${visorSweep}
      ${eyesMarkup}
      ${mouth}
      ${sparks}
    </g>
  </svg>`;
}
