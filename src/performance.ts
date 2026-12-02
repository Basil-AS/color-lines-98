import { MODE_IDS } from './engine/modes';
import type { ModeId } from './engine/modes';
import type { GameRecord } from './stats';
import { contextTheme, sanitizeContext } from './playContext';

export interface PerformanceRow {
  key: string; games: number; median: number; q1: number; q3: number; best: number;
  pointsPerMove: number | null; pointsPerMinute: number | null;
  decisionMs: number | null; timedCoverage: number | null; dangerPer100: number | null;
}
export interface ModePerformance {
  mode: ModeId; all: PerformanceRow; abandoned: number; known: number;
  recent: { previous: number; latest: number; n: number } | null;
  themes: PerformanceRow[]; configurations: PerformanceRow[];
}
const sum = (xs: readonly GameRecord[], f: (g: GameRecord) => number) => xs.reduce((a, g) => a + f(g), 0);
export function quantile(sorted: readonly number[], p: number): number {
  if (!sorted.length) return 0;
  const x = (sorted.length - 1) * p;
  const i = Math.floor(x);
  return sorted[i] + (sorted[Math.min(i + 1, sorted.length - 1)] - sorted[i]) * (x - i);
}
const ratio = (a: number, b: number, scale = 1): number | null => b > 0 ? a * scale / b : null;
function row(key: string, games: readonly GameRecord[]): PerformanceRow {
  const scores = games.map((g) => g.score).sort((a, b) => a - b);
  const observed = games.filter((g) => g.cog);
  const timed = games.filter((g) => g.durationMs > 0);
  const executed = sum(observed, (g) => g.moves + g.cog!.undo);
  return {
    key, games: games.length, median: quantile(scores, 0.5), q1: quantile(scores, 0.25), q3: quantile(scores, 0.75),
    best: scores[scores.length - 1] ?? 0,
    pointsPerMove: ratio(sum(games, (g) => g.score), sum(games, (g) => g.moves)),
    pointsPerMinute: ratio(sum(timed, (g) => g.score), sum(timed, (g) => g.durationMs), 60000),
    decisionMs: ratio(sum(observed, (g) => g.cog!.think), sum(observed, (g) => g.cog!.tm)),
    timedCoverage: ratio(sum(observed, (g) => g.cog!.tm), executed, 100),
    dangerPer100: ratio(sum(observed, (g) => g.cog!.danger), executed, 100),
  };
}
function groups(games: readonly GameRecord[], key: (g: GameRecord) => string | undefined): PerformanceRow[] {
  const map = new Map<string, GameRecord[]>();
  for (const g of games) {
    const k = key(g);
    if (!k) continue;
    const bucket = map.get(k);
    if (bucket) bucket.push(g); else map.set(k, [g]);
  }
  return [...map].map(([k, gs]) => row(k, gs)).sort((a, b) => b.games - a.games || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}
/** Compare only completed games within the same mode. No inferred theme for older games. */
export function performanceReport(history: readonly GameRecord[]): ModePerformance[] {
  return MODE_IDS.flatMap((mode) => {
    const all = history.filter((g) => g.mode === mode);
    if (!all.length) return [];
    const games = all.filter((g) => g.completed).sort((a, b) => a.endedAt - b.endedAt);
    const n = 20;
    const recent = games.length >= 2 * n
      ? { previous: row('', games.slice(-2 * n, -n)).median, latest: row('', games.slice(-n)).median, n }
      : null;
    return [{ mode, all: row(mode, games), abandoned: all.length - games.length,
      known: games.filter((g) => sanitizeContext(g.context)).length, recent,
      themes: groups(games, (g) => contextTheme(g.context)),
      configurations: groups(games, (g) => sanitizeContext(g.context)) }];
  });
}
