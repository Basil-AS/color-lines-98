import { describe, expect, it } from 'vitest';
import { performanceReport } from '../src/performance';
import type { GameRecord } from '../src/stats';
const game = (score: number, endedAt: number, extra: Partial<GameRecord> = {}): GameRecord => ({
  score, endedAt, moves: 20, lines: 1, balls: 5, completed: true, maxLine: 5, durationMs: 60000, mode: 'easy', ...extra,
});
describe('performance', () => {
  it('uses robust quantiles, separates modes and counts unknown contexts', () => {
    const r = performanceReport([game(10, 1), game(20, 2, { context: '11vb3234243' }), game(30, 3), game(10000, 4), game(999, 5, { completed: false }), game(500, 6, { mode: 'classic' })]).find((x) => x.mode === 'easy')!;
    expect(r.all.median).toBe(25);
    expect(r.all.q1).toBe(17.5);
    expect(r.all.q3).toBe(2522.5);
    expect(r.abandoned).toBe(1);
    expect(r.known).toBe(1);
    expect(r.themes[0].key).toBe('material');
    expect(r.all.decisionMs).toBeNull();
  });
  it('compares adjacent 20-game windows without requiring telemetry', () => {
    const r = performanceReport(Array.from({ length: 40 }, (_, i) => game(i < 20 ? 100 : 200, i)))[0];
    expect(r.recent).toEqual({ previous: 100, latest: 200, n: 20 });
  });
});
