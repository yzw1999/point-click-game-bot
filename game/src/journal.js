// The keeper's journal: a parchment overlay the player opens with J (or the 行囊边上的
// 日志 hint) that remembers the story so far. Each entry unlocks at a milestone and is
// stamped with the run time it happened at, so after a restart the page tells the run's
// own tale. Pure data plus a painter: the journal reads the world's flags and never
// writes them, so it cannot change the story's rules.
import { COLORS, VIEW_H, VIEW_W } from './config.js';

/**
 * The journal's entries, in the order a playthrough meets them. `unlocked(flags)` reads
 * the world's story flags; `stamp` is filled in when the entry unlocks.
 */
export const JOURNAL_ENTRIES = [
  {
    id: 'watch',
    title: '值夜',
    text: '黄昏。雾从海面漫上来，归雁号预计今晚进港。灯却灭了——灯芯湿了，油也快见底。',
    unlocked: () => true,
  },
  {
    id: 'oil',
    title: '煤油壶',
    text: '架子上的煤油壶还有大半壶。倒进灯座里，火才接得上。',
    unlocked: (flags) => flags.hasOil,
  },
  {
    id: 'matches',
    title: '火柴',
    text: '火柴在抽屉里，樟脑味很重。老周早上放的，说"备着雾夜"。',
    unlocked: (flags) => flags.hasMatches,
  },
  {
    id: 'lamp',
    title: '灯亮了',
    text: '火柴划亮的一瞬，整间灯房都黄了。光柱扫进雾里，海面亮出一条路。',
    unlocked: (flags) => flags.lampLit,
  },
  {
    id: 'cat',
    title: '阿橘',
    text: '猫也值夜班。它睡在抽屉上，尾巴一扫，像在数浪。',
    unlocked: (flags) => flags.catPetted,
  },
  {
    id: 'early-bell',
    title: '空钟',
    text: '钟响了，可灯没亮——船看不见钟声从哪儿来。下一次，先点灯。',
    unlocked: (flags) => flags.bellRungEarly,
  },
  {
    id: 'bell',
    title: '归雁号',
    text: '雾钟三响，汽笛应了。雾散处，船影进港。今晚值完了。',
    unlocked: (flags) => flags.bellAnswered,
  },
];

/** A fresh journal: no entry has a stamp yet. */
export function freshJournal() {
  return { stamps: new Map(), open: false };
}

/**
 * Fold the world's flags into the journal: unlock any entry whose condition is now true,
 * stamping it with the current time the first time. Returns the ids newly unlocked this
 * call, so the caller can play a page-turn sound.
 */
export function updateJournal(journal, flags, timeSeconds) {
  const newly = [];
  for (const entry of JOURNAL_ENTRIES) {
    if (journal.stamps.has(entry.id)) continue;
    if (entry.unlocked(flags)) {
      journal.stamps.set(entry.id, timeSeconds);
      newly.push(entry.id);
    }
  }
  return newly;
}

/** The journal's rendered entries: unlocked ones stamped, in playthrough order. */
export function journalLines(journal) {
  const lines = [];
  for (const entry of JOURNAL_ENTRIES) {
    const stamp = journal.stamps.get(entry.id);
    if (stamp === undefined) continue;
    lines.push({ title: entry.title, text: entry.text, stamp });
  }
  return lines;
}

/** True once every entry has its stamp: the journal is a finished night's tale. */
export function journalComplete(journal) {
  return JOURNAL_ENTRIES.every((entry) => journal.stamps.has(entry.id));
}

/** The clock text a stamp shows, the same format the inventory strip uses. */
function stampText(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.font = `${weight} ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/**
 * Paint the journal over the scene. Unlocked entries read like a log; the still-locked
 * ones show as a single faint line, so the page grows with the story instead of
 * spoiling what is ahead.
 */
export function drawJournal(ctx, journal) {
  ctx.fillStyle = 'rgba(8, 14, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const panelW = 700;
  const panelH = 520;
  const x0 = (VIEW_W - panelW) / 2;
  const y0 = (VIEW_H - panelH) / 2;
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, x0, y0, panelW, panelH, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.wood;
  ctx.lineWidth = 3;
  roundRect(ctx, x0, y0, panelW, panelH, 14);
  ctx.stroke();

  text(ctx, '守塔日志', x0 + panelW / 2, y0 + 44, 32, COLORS.ink, 'center', 'bold');
  text(ctx, 'J 或 日志 收起', x0 + panelW / 2, y0 + 80, 16, 'rgba(43, 38, 32, 0.6)', 'center');

  const lines = journalLines(journal);
  const locked = JOURNAL_ENTRIES.length - lines.length;
  if (lines.length === 0) {
    text(ctx, '这一夜还没写下什么。', x0 + panelW / 2, y0 + 160, 22, 'rgba(43, 38, 32, 0.7)', 'center');
    return;
  }
  let rowY = y0 + 122;
  for (const line of lines) {
    text(ctx, `${stampText(line.stamp)}  ${line.title}`, x0 + 40, rowY, 22, COLORS.ink, 'left', 'bold');
    text(ctx, line.text, x0 + 64, rowY + 28, 17, 'rgba(43, 38, 32, 0.85)', 'left');
    rowY += 62;
    if (rowY > y0 + panelH - 40) break;
  }
  if (locked > 0) {
    text(ctx, `—— 还有 ${locked} 页没写 ——`, x0 + panelW / 2, y0 + panelH - 30, 16, 'rgba(43, 38, 32, 0.45)', 'center');
  }
}
