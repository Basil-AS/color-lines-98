import { HALL_SIZE, sanitizeHall } from './dos/hall';
import type { HallEntry } from './dos/hall';
import { ledgerFromHistory, sanitizeLedger } from './ledger';
import type { Ledger } from './ledger';
import { DAYS_LIMIT, emptyProgress, isProgressWithinLimits, rebuildProgress, sanitizeProgress } from './progress';
import type { Progress } from './progress';
import { isEffectsLevel } from './effects';
import type { EffectsLevel } from './effects';
import { localTime } from './engine/telemetry';
import { gameKey, sanitizeHistory } from './stats';
import { contextTheme, describeContext } from './playContext';
import type { GameRecord } from './stats';
import { isModeId } from './engine/modes';
import type { ModeId } from './engine/modes';
import { sanitizeCustom, sanitizeLookStore } from './appearance';
import type { CustomTheme, LookStore } from './appearance';
import { knownTheme, parseColorScheme, schemeOfLegacyTheme } from './themes';
import type { ColorScheme, Theme } from './themes';
import {
  DATA_MAX_COUNT,
  DATA_MAX_ITEMS,
  DATA_MAX_LONG_COUNT,
  DATA_MAX_MILLIS,
  isDataCount,
  isDataLongCount,
  isDataMillis,
} from './dataLimits';

/** A file with everything worth moving between devices; the same format is written by the web app and by Android. */
export const BACKUP_FORMAT = 'color-lines-backup';
export const BACKUP_VERSION = 2;
/** Files bigger than this are not read: a real backup is a few megabytes even after years. */
export const BACKUP_MAX_BYTES = 64 * 1024 * 1024;

export interface BackupSettings {
  theme?: Theme;
  /** Day, night or follow the device. */
  scheme?: ColorScheme;
  language?: 'auto' | 'en' | 'ru';
  playerName?: string;
  soundEnabled?: boolean;
  spawnPreview?: boolean | null;
  showNext?: boolean;
  mode?: ModeId;
  effects?: EffectsLevel;
  vibration?: boolean;
  /** Choices from the look studio, per theme, and the colours of the custom theme (web 3.0 and newer). */
  looks?: LookStore;
  custom?: CustomTheme;
}

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: number;
  app: { platform: string; version: string };
  history: GameRecord[];
  ledger: Ledger;
  progress: Progress;
  hall: HallEntry[];
  settings: BackupSettings;
}

export function buildBackup(data: Omit<Backup, 'format' | 'version'>): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, ...data };
}

export type ParsedBackup = { ok: true; backup: Backup } | { ok: false; error: 'empty' | 'tooBig' | 'notJson' | 'notBackup' | 'newer' };

function sanitizeSettings(raw: unknown): BackupSettings {
  if (typeof raw !== 'object' || raw === null) return {};
  const r = raw as Record<string, unknown>;
  const out: BackupSettings = {};
  const theme = knownTheme(r.theme);
  if (theme !== null) out.theme = theme;
  const scheme = parseColorScheme(r.scheme) ?? schemeOfLegacyTheme(r.theme);
  if (scheme !== null) out.scheme = scheme;
  if (r.language === 'auto' || r.language === 'en' || r.language === 'ru') out.language = r.language;
  if (typeof r.playerName === 'string') out.playerName = r.playerName.slice(0, 12);
  if (typeof r.soundEnabled === 'boolean') out.soundEnabled = r.soundEnabled;
  if (typeof r.spawnPreview === 'boolean' || r.spawnPreview === null) out.spawnPreview = r.spawnPreview;
  if (typeof r.showNext === 'boolean') out.showNext = r.showNext;
  if (isModeId(r.mode)) out.mode = r.mode;
  if (isEffectsLevel(r.effects)) out.effects = r.effects;
  if (typeof r.vibration === 'boolean') out.vibration = r.vibration;
  if (typeof r.looks === 'object' && r.looks !== null) out.looks = sanitizeLookStore(r.looks);
  if (typeof r.custom === 'object' && r.custom !== null) out.custom = sanitizeCustom(r.custom);
  return out;
}

/** A profile from an older or other-platform file may lack the per-mode counters: derive them from the games. */
function withModeCounters(progress: Progress, raw: unknown, history: readonly GameRecord[]): Progress {
  const has = (key: string) => typeof raw === 'object' && raw !== null && typeof (raw as Record<string, unknown>)[key] === 'object';
  if (has('gamesByMode') && has('bestByMode')) return progress;
  const derived = rebuildProgress(history);
  return { ...progress, gamesByMode: has('gamesByMode') ? progress.gamesByMode : derived.gamesByMode, bestByMode: has('bestByMode') ? progress.bestByMode : derived.bestByMode };
}

const PROGRESS_COUNT_FIELDS = [
  'totalGames', 'completedGames', 'totalScore', 'totalLines', 'totalBalls', 'totalMoves',
  'bestScore', 'bestLine', 'mostLinesInGame', 'longestGameMoves', 'bonusXp',
] as const;
const RECORD_COUNT_FIELDS = ['score', 'moves', 'lines', 'balls', 'maxLine'] as const;
const LEDGER_COUNT_FIELDS = ['games', 'completed', 'best'] as const;
const LEDGER_LONG_FIELDS = ['score', 'moves', 'lines', 'playMs'] as const;

const oversized = (value: unknown, max: number): boolean =>
  typeof value === 'number' && value >= 0 && (!Number.isSafeInteger(value) || value > max);

/** Reject resource-amplifying numbers and collections before tolerant legacy sanitizers can reinterpret them. */
function rawImportWithinLimits(raw: Record<string, unknown>): boolean {
  if (Array.isArray(raw.history)) {
    if (raw.history.length > DATA_MAX_ITEMS) return false;
    for (const item of raw.history) {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) continue;
      const record = item as Record<string, unknown>;
      if (RECORD_COUNT_FIELDS.some((key) => oversized(record[key], DATA_MAX_COUNT))) return false;
      if (oversized(record.durationMs, DATA_MAX_MILLIS) || oversized(record.endedAt, 253402300799999)) return false;
    }
  }

  if (typeof raw.progress === 'object' && raw.progress !== null && !Array.isArray(raw.progress)) {
    const progress = raw.progress as Record<string, unknown>;
    if (PROGRESS_COUNT_FIELDS.some((key) => oversized(progress[key], DATA_MAX_COUNT))) return false;
    if (oversized(progress.totalPlayMs, DATA_MAX_MILLIS)) return false;
    for (const key of ['gamesByMode', 'bestByMode', 'achievements'] as const) {
      const map = progress[key];
      if (typeof map !== 'object' || map === null || Array.isArray(map)) continue;
      const entries = Object.values(map);
      if (entries.length > DATA_MAX_ITEMS) return false;
      const max = key === 'achievements' ? DATA_MAX_MILLIS : DATA_MAX_COUNT;
      if (entries.some((value) => oversized(value, max))) return false;
    }
    for (const key of ['days', 'goalDays'] as const) {
      if (Array.isArray(progress[key]) && progress[key].length > DATA_MAX_ITEMS) return false;
    }
  }

  if (typeof raw.ledger === 'object' && raw.ledger !== null && !Array.isArray(raw.ledger)) {
    const entries = Object.values(raw.ledger);
    if (entries.length > DATA_MAX_ITEMS) return false;
    for (const item of entries) {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) continue;
      const day = item as Record<string, unknown>;
      if (LEDGER_COUNT_FIELDS.some((key) => oversized(day[key], DATA_MAX_COUNT))) return false;
      if (LEDGER_LONG_FIELDS.some((key) => oversized(day[key], DATA_MAX_LONG_COUNT))) return false;
    }
  }
  return true;
}

export function isImportHistoryWithinLimits(history: readonly GameRecord[]): boolean {
  if (history.length > DATA_MAX_ITEMS) return false;
  const totals = { score: 0, moves: 0, lines: 0, balls: 0, durationMs: 0 };
  for (const record of history) {
    if (!isDataCount(record.score) || !isDataCount(record.moves) || !isDataCount(record.lines) || !isDataCount(record.balls) ||
        !isDataCount(record.maxLine) || !isDataMillis(record.durationMs)) return false;
    totals.score += record.score;
    totals.moves += record.moves;
    totals.lines += record.lines;
    totals.balls += record.balls;
    totals.durationMs += record.durationMs;
    if (totals.score > DATA_MAX_COUNT || totals.moves > DATA_MAX_COUNT || totals.lines > DATA_MAX_COUNT ||
        totals.balls > DATA_MAX_COUNT || totals.durationMs > DATA_MAX_MILLIS) return false;
  }
  return true;
}

/** The fully parsed or merged state must satisfy this before any import write occurs. */
export function isImportStateWithinLimits(history: readonly GameRecord[], progress: Progress, ledger: Ledger): boolean {
  if (!isImportHistoryWithinLimits(history) || Object.keys(ledger).length > DATA_MAX_ITEMS || !isProgressWithinLimits(progress)) return false;
  let games = 0;
  let completed = 0;
  for (const day of Object.values(ledger)) {
    if (!isDataCount(day.games) || !isDataCount(day.completed) || !isDataCount(day.best) ||
        !isDataLongCount(day.score) || !isDataLongCount(day.moves) || !isDataLongCount(day.lines) || !isDataLongCount(day.playMs)) return false;
    games += day.games;
    completed += day.completed;
    if (games > DATA_MAX_COUNT || completed > DATA_MAX_COUNT) return false;
  }
  return true;
}

/** Reads a backup file; nothing from it is trusted, every part goes through the same validation as stored data. */
export function parseBackup(text: string): ParsedBackup {
  if (text.trim() === '') return { ok: false, error: 'empty' };
  if (text.length > BACKUP_MAX_BYTES) return { ok: false, error: 'tooBig' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'notJson' };
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, error: 'notBackup' };
  const r = raw as Record<string, unknown>;
  if (r.format !== BACKUP_FORMAT || typeof r.version !== 'number' || !Number.isInteger(r.version) || r.version < 1) return { ok: false, error: 'notBackup' };
  if (r.version > BACKUP_VERSION) return { ok: false, error: 'newer' };
  if (!rawImportWithinLimits(r)) return { ok: false, error: 'notBackup' };
  // Newest first whatever the order in the file.
  const history = sanitizeHistory(r.history).sort((a, b) => b.endedAt - a.endedAt);
  // The file's own ledger is trusted over one rebuilt in this device's time zone (games near midnight would double up).
  const ledger = r.ledger === undefined ? ledgerFromHistory(history) : sanitizeLedger(r.ledger);
  const app = (typeof r.app === 'object' && r.app !== null ? r.app : {}) as Record<string, unknown>;
  const backup: Backup = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: typeof r.exportedAt === 'number' && Number.isSafeInteger(r.exportedAt) && r.exportedAt >= 0 && r.exportedAt <= 253402300799999 ? r.exportedAt : 0,
    app: { platform: typeof app.platform === 'string' ? app.platform.slice(0, 20) : 'unknown', version: typeof app.version === 'string' ? app.version.slice(0, 20) : '' },
    history,
    ledger,
    progress: r.progress === undefined ? rebuildProgress(history) : withModeCounters(sanitizeProgress(r.progress), r.progress, history),
    hall: sanitizeHall(r.hall),
    settings: sanitizeSettings(r.settings),
  };
  if (!isImportStateWithinLimits(backup.history, backup.progress, backup.ledger)) return { ok: false, error: 'notBackup' };
  return { ok: true, backup };
}

/** Adds the games of a backup to the current ones without duplicates; nothing already here is lost. */
export function mergeHistories(current: readonly GameRecord[], incoming: readonly GameRecord[]): GameRecord[] {
  const seen = new Map<string, number>();
  const out: GameRecord[] = [];
  for (const g of [...current, ...incoming]) {
    const key = gameKey(g);
    const at = seen.get(key);
    if (at !== undefined) {
      // The same game on both sides: keep the copy that carries the play data.
      const old = out[at];
      const preferred = !old.cog && g.cog ? g : old;
      const context = old.context ?? g.context;
      out[at] = context ? { ...preferred, context } : preferred;
      continue;
    }
    seen.set(key, out.length);
    out.push(g);
  }
  return out.sort((a, b) => b.endedAt - a.endedAt);
}

export function mergeHalls(a: readonly HallEntry[], b: readonly HallEntry[]): HallEntry[] {
  const seen = new Set<string>();
  const all = [...a, ...b].filter((h) => {
    const key = `${h.name}:${h.score}:${h.at}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return all.sort((x, y) => y.score - x.score || x.at - y.at).slice(0, HALL_SIZE);
}

/** The merged profile: rebuilt from the merged games, never below what either side had earned as bonus XP or goal days. */
export function mergeProgress(current: Progress, incoming: Progress, history: readonly GameRecord[]): Progress {
  const rebuilt = rebuildProgress(history);
  const base = history.length > 0 ? rebuilt : emptyProgress();
  const days = [...new Set([...current.days, ...incoming.days, ...base.days])].sort().slice(-DAYS_LIMIT);
  const achievements = { ...incoming.achievements, ...current.achievements };
  for (const [id, when] of Object.entries(base.achievements)) achievements[id] = Math.min(when, achievements[id] ?? when);
  return {
    ...base,
    totalGames: Math.max(base.totalGames, current.totalGames, incoming.totalGames),
    totalScore: Math.max(base.totalScore, current.totalScore, incoming.totalScore),
    totalLines: Math.max(base.totalLines, current.totalLines, incoming.totalLines),
    totalBalls: Math.max(base.totalBalls, current.totalBalls, incoming.totalBalls),
    totalMoves: Math.max(base.totalMoves, current.totalMoves, incoming.totalMoves),
    totalPlayMs: Math.max(base.totalPlayMs, current.totalPlayMs, incoming.totalPlayMs),
    completedGames: Math.max(base.completedGames, current.completedGames, incoming.completedGames),
    bestScore: Math.max(base.bestScore, current.bestScore, incoming.bestScore),
    bestLine: Math.max(base.bestLine, current.bestLine, incoming.bestLine),
    mostLinesInGame: Math.max(base.mostLinesInGame, current.mostLinesInGame, incoming.mostLinesInGame),
    longestGameMoves: Math.max(base.longestGameMoves, current.longestGameMoves, incoming.longestGameMoves),
    bonusXp: Math.max(current.bonusXp, incoming.bonusXp),
    goalDays: [...new Set([...current.goalDays, ...incoming.goalDays])].sort(),
    days,
    achievements,
    gamesByMode: Object.fromEntries(Object.keys(base.gamesByMode).map((m) => [m, Math.max(base.gamesByMode[m as ModeId], current.gamesByMode[m as ModeId], incoming.gamesByMode[m as ModeId])])) as Progress['gamesByMode'],
    bestByMode: Object.fromEntries(Object.keys(base.bestByMode).map((m) => [m, Math.max(base.bestByMode[m as ModeId], current.bestByMode[m as ModeId], incoming.bestByMode[m as ModeId])])) as Progress['bestByMode'],
  };
}

/** What a backup file holds, for the confirmation dialog. */
export function describeBackup(b: Backup): { games: number; first: number | null; last: number | null; exportedAt: number } {
  let first: number | null = null;
  let last: number | null = null;
  for (const g of b.history) {
    first = first === null ? g.endedAt : Math.min(first, g.endedAt);
    last = last === null ? g.endedAt : Math.max(last, g.endedAt);
  }
  return { games: Math.max(b.progress.totalGames, b.history.length), first, last, exportedAt: b.exportedAt };
}

const csvCell = (v: string | number | boolean) => {
  const s = String(v);
  // A leading = + - @ would be run as a formula by spreadsheets.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** The games as a spreadsheet: one row per game, oldest first, with the play data (empty for games without it). */
export function historyToCsv(history: readonly GameRecord[]): string {
  const rows = [[
    'date', 'mode', 'score', 'moves', 'lines', 'balls', 'longest_line', 'play_seconds', 'completed',
    'local_hour', 'weekday', 'avg_decision_s', 'decision_spread_s', 'fast_moves', 'slow_moves', 'undos', 'hints', 'misses', 'clearing_moves', 'danger_moves', 'fewest_free_cells',
    'theme_at_end', 'context_code', 'context_settings', 'timed_moves', 'total_decision_ms', 'longest_decision_ms', 'first_touch_ms', 'multi_clears', 'estimated_start',
  ]];
  for (const g of [...history].reverse()) {
    const c = g.cog;
    const mean = c && c.tm > 0 ? c.think / c.tm : 0;
    const spread = c && c.tm > 1 ? Math.sqrt(Math.max(0, (c.thinkSq * 10_000) / c.tm - mean * mean)) : 0;
    const when = localTime(g.endedAt, c?.tz);
    const play: (string | number)[] = c
      ? [when.hour, when.weekday + 1, (mean / 1000).toFixed(2), (spread / 1000).toFixed(2), c.fast, c.slow, c.undo, c.hint, c.miss, c.clears, c.danger, c.minEmpty]
      : ['', '', '', '', '', '', '', '', '', '', '', ''];
    rows.push([new Date(g.endedAt).toISOString(), g.mode, g.score, g.moves, g.lines, g.balls, g.maxLine, Math.round(g.durationMs / 1000), g.completed, ...play, contextTheme(g.context) ?? '', g.context ?? '', g.context ? describeContext(g.context) : '', c?.tm ?? '', c?.think ?? '', c?.thinkMax ?? '', c?.lat ?? '', c?.multi ?? '', g.durationMs > 0 ? new Date(Math.max(0, g.endedAt - g.durationMs)).toISOString() : ''].map(csvCell));
  }
  return rows.map((r) => r.join(',')).join('\n') + '\n';
}
