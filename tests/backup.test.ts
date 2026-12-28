import { describe, expect, it } from 'vitest';
import { emptyCognition } from '../src/engine/telemetry';
import { BACKUP_FORMAT, buildBackup, describeBackup, historyToCsv, mergeHalls, mergeHistories, mergeProgress, parseBackup } from '../src/backup';
import { ledgerFromHistory } from '../src/ledger';
import { rebuildProgress, emptyProgress } from '../src/progress';
import type { GameRecord } from '../src/stats';
import { DATA_MAX_COUNT } from '../src/dataLimits';

const g = (score: number, at: number, over: Partial<GameRecord> = {}): GameRecord => ({
  score, endedAt: at, moves: 30, lines: 2, balls: 10, completed: true, maxLine: 5, durationMs: 60_000, mode: 'classic', ...over,
});

const history = [g(300, 3000), g(200, 2000), g(100, 1000, { mode: 'easy' })];
const make = () =>
  buildBackup({
    exportedAt: 5000,
    app: { platform: 'web', version: '1.5.0' },
    history,
    ledger: ledgerFromHistory(history),
    progress: rebuildProgress(history),
    hall: [{ name: 'Ann', score: 300, at: 3000 }],
    settings: { theme: 'neon', language: 'ru', playerName: 'Ann', soundEnabled: false, spawnPreview: null, showNext: true, mode: 'blitz' },
  });

describe('backup files', () => {
  it('round-trips through JSON without losing anything', () => {
    const parsed = parseBackup(JSON.stringify(make()));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.backup.history).toEqual(history);
    expect(parsed.backup.settings).toEqual({ theme: 'neon', language: 'ru', playerName: 'Ann', soundEnabled: false, spawnPreview: null, showNext: true, mode: 'blitz' });
    expect(parsed.backup.progress.totalGames).toBe(3);
    expect(parsed.backup.hall).toEqual([{ name: 'Ann', score: 300, at: 3000 }]);
    expect(describeBackup(parsed.backup)).toEqual({ games: 3, first: 1000, last: 3000, exportedAt: 5000 });
  });

  it('refuses files that are not backups, with a reason', () => {
    expect(parseBackup('')).toEqual({ ok: false, error: 'empty' });
    expect(parseBackup('{oops')).toEqual({ ok: false, error: 'notJson' });
    expect(parseBackup('[1,2]')).toEqual({ ok: false, error: 'notBackup' });
    expect(parseBackup('{"format":"other","version":1}')).toEqual({ ok: false, error: 'notBackup' });
    expect(parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 99 }))).toEqual({ ok: false, error: 'newer' });
    expect(parseBackup('x'.repeat(65 * 1024 * 1024))).toEqual({ ok: false, error: 'tooBig' });
  });

  it('refuses counters that exceed the shared statistics domain', () => {
    const wrap = (body: Record<string, unknown>) => JSON.stringify({ format: BACKUP_FORMAT, version: 1, ...body });
    expect(parseBackup(wrap({ progress: { totalLines: 1e308 } }))).toEqual({ ok: false, error: 'notBackup' });
    expect(parseBackup(wrap({ progress: { totalScore: 2_147_483_647 } }))).toEqual({ ok: false, error: 'notBackup' });
    expect(parseBackup(wrap({ history: [g(DATA_MAX_COUNT + 1, 1)] }))).toEqual({ ok: false, error: 'notBackup' });
    expect(parseBackup(wrap({ ledger: { '2026-01-01': { games: 1, score: 1e308 } } }))).toEqual({ ok: false, error: 'notBackup' });
  });

  it('never trusts the content: bad games, themes and names are dropped or cut', () => {
    const evil = {
      format: BACKUP_FORMAT, version: 1, exportedAt: 'soon',
      history: [{ score: -1 }, { score: 5, endedAt: 1, moves: 1, lines: 0, balls: 0, completed: true, mode: 'classic' }, 'x', null],
      settings: { theme: '<script>', language: 'xx', playerName: 'A'.repeat(100), soundEnabled: 'yes', mode: 'turbo' },
      hall: [{ name: 'x', score: 'lots', at: 1 }],
      progress: 'nope',
      ledger: { '2026-01-01': { games: 'many' } },
    };
    const p = parseBackup(JSON.stringify(evil));
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.backup.history).toHaveLength(1);
    expect(p.backup.settings).toEqual({ playerName: 'A'.repeat(12) });
    expect(p.backup.hall).toEqual([]);
    expect(p.backup.exportedAt).toBe(0);
    expect(p.backup.progress).toMatchObject({ totalGames: 0, bonusXp: 0, achievements: {} });
    expect(emptyProgress().totalGames).toBe(0);
  });

  it('merges games without duplicates, newest first, and keeps everything from both sides', () => {
    const merged = mergeHistories([g(300, 3000), g(50, 500)], [g(300, 3000), g(400, 4000)]);
    expect(merged.map((x) => x.score)).toEqual([400, 300, 50]);
    expect(mergeHistories([], [])).toEqual([]);
  });

  it('merges halls by score and progress without going backwards', () => {
    const hall = mergeHalls([{ name: 'A', score: 10, at: 1 }], [{ name: 'A', score: 10, at: 1 }, { name: 'B', score: 20, at: 2 }]);
    expect(hall.map((h) => h.name)).toEqual(['B', 'A']);
    const a = { ...rebuildProgress([g(100, 1000)]), bonusXp: 50, goalDays: ['2026-01-01'] };
    const b = { ...rebuildProgress([g(900, 9000, { maxLine: 9 })]), bonusXp: 25, goalDays: ['2026-01-02'] };
    const all = mergeHistories([g(100, 1000)], [g(900, 9000, { maxLine: 9 })]);
    const m = mergeProgress(a, b, all);
    expect(m.bestScore).toBe(900);
    expect(m.bestLine).toBe(9);
    expect(m.bonusXp).toBe(50);
    expect(m.goalDays).toEqual(['2026-01-01', '2026-01-02']);
    expect(m.totalGames).toBe(2);
  });

  it('writes a spreadsheet that cannot run formulas', () => {
    const csv = historyToCsv([g(200, Date.UTC(2026, 0, 3), { mode: '=cmd' as never }), g(100, Date.UTC(2026, 0, 2))]);
    const lines = csv.trim().split('\n');
    expect(lines[0].startsWith('date,mode,score,moves,lines,balls,longest_line,play_seconds,completed,local_hour,')).toBe(true);
    expect(lines).toHaveLength(3);
    // The history is newest first, the sheet reads oldest first.
    expect(lines[2].startsWith('2026-01-03T00:00:00.000Z,')).toBe(true);
    expect(lines[1].startsWith('2026-01-02T00:00:00.000Z,classic,100,')).toBe(true);
    expect(lines[2]).toContain("'=cmd");
  });

  it('reads a file written by the Android app', () => {
    // Produced by Backups.encode() in core-engine (Kotlin); the two apps must understand each other.
    const fromAndroid = "{\"format\":\"color-lines-backup\",\"version\":1,\"exportedAt\":1790000000000,\"app\":{\"platform\":\"android\",\"version\":\"1.5.0\"},\"history\":[{\"score\":300,\"endedAt\":1788436800000,\"moves\":50,\"lines\":4,\"balls\":20,\"completed\":true,\"maxLine\":6,\"durationMs\":90000,\"mode\":\"classic\"},{\"score\":120,\"endedAt\":1788350400000,\"moves\":20,\"lines\":1,\"balls\":5,\"completed\":false,\"maxLine\":5,\"durationMs\":30000,\"mode\":\"easy\"}],\"ledger\":{\"2026-09-02\":{\"games\":1,\"completed\":0,\"score\":120,\"best\":120,\"moves\":20,\"lines\":1,\"playMs\":30000},\"2026-09-03\":{\"games\":1,\"completed\":1,\"score\":300,\"best\":300,\"moves\":50,\"lines\":4,\"playMs\":90000}},\"progress\":{\"totalGames\":2,\"completedGames\":1,\"totalScore\":420,\"totalLines\":5,\"totalBalls\":25,\"totalMoves\":70,\"totalPlayMs\":120000,\"bestScore\":300,\"bestLine\":6,\"mostLinesInGame\":4,\"longestGameMoves\":50,\"days\":[\"2026-09-02\",\"2026-09-03\"],\"achievements\":{\"first_game\":1788350400000,\"first_line\":1788350400000,\"score_100\":1788350400000,\"score_250\":1788436800000}},\"hall\":[{\"name\":\"Ann\",\"score\":300,\"at\":1}],\"settings\":{\"theme\":\"neon\",\"language\":\"ru\",\"playerName\":\"Ann\",\"soundEnabled\":false,\"spawnPreview\":null,\"showNext\":true,\"mode\":\"blitz\"}}";
    const p = parseBackup(fromAndroid);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.backup.app).toEqual({ platform: 'android', version: '1.5.0' });
    expect(p.backup.history.map((x) => [x.score, x.mode, x.completed])).toEqual([[300, 'classic', true], [120, 'easy', false]]);
    expect(p.backup.settings).toEqual({ theme: 'neon', language: 'ru', playerName: 'Ann', soundEnabled: false, spawnPreview: null, showNext: true, mode: 'blitz' });
    expect(p.backup.hall).toEqual([{ name: 'Ann', score: 300, at: 1 }]);
    expect(p.backup.progress.totalGames).toBe(2);
    expect(Object.keys(p.backup.ledger)).toHaveLength(2);
  });

  it('keeps the newest games when a file is in the wrong order and trusts the ledger it carries', () => {
    const file = JSON.stringify({
      format: BACKUP_FORMAT, version: 1,
      history: [g(1, 10), g(2, 99)],
      ledger: { '2026-01-01': { games: 7, completed: 7, score: 70, best: 20, moves: 1, lines: 1, playMs: 1 } },
    });
    const p = parseBackup(file);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.backup.history.map((x) => x.endedAt)).toEqual([99, 10]);
    expect(Object.keys(p.backup.ledger)).toEqual(['2026-01-01']);
  });

  it('derives the per-mode counters from the games when the file has none (a file from Android)', () => {
    const file = JSON.stringify({
      format: BACKUP_FORMAT, version: 1,
      history: [g(120, 5, { mode: 'daily' }), g(300, 4, { mode: 'daily' }), g(50, 3, { mode: 'easy' })],
      progress: { totalGames: 3, achievements: { goals_7: 9 } },
    });
    const p = parseBackup(file);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.backup.progress.gamesByMode).toMatchObject({ daily: 2, easy: 1, classic: 0 });
    expect(p.backup.progress.bestByMode.daily).toBe(300);
  });
});

describe('play data in backups', () => {
  // The same file is read by BackupTest.kt: the two apps must understand each other.
  const v2 = JSON.stringify({"format": "color-lines-backup", "version": 2, "exportedAt": 1790000000000, "app": {"platform": "web", "version": "2.0.0"}, "history": [{"score": 300, "endedAt": 1788436800000, "moves": 50, "lines": 4, "balls": 20, "completed": true, "maxLine": 6, "durationMs": 90000, "mode": "classic", "cog": {"tz": 112, "tm": 40, "think": 120000, "thinkMax": 15000, "thinkSq": 5200, "fast": 5, "slow": 3, "lat": 60000, "first": 4000, "p1": 50000, "n1": 20, "p2": 70000, "n2": 20, "p3": 0, "n3": 0, "undo": 2, "hint": 1, "miss": 3, "clears": 6, "multi": 1, "danger": 4, "minEmpty": 9}}], "settings": {"effects": "calm", "vibration": false}});

  it('reads games with play data and the effects settings', () => {
    const parsed = parseBackup(v2);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.backup.history[0].cog).toMatchObject({ tz: 112, think: 120000, minEmpty: 9 });
    expect(parsed.backup.settings).toMatchObject({ effects: 'calm', vibration: false });
  });

  it('keeps the copy with play data when the same game is on both sides', () => {
    const plain = { score: 5, endedAt: 9, moves: 20, lines: 1, balls: 5, completed: true, maxLine: 5, durationMs: 1000, mode: 'classic' as const };
    const rich = { ...plain, cog: { ...emptyCognition(), tz: 100 } };
    expect(mergeHistories([plain], [rich])[0].cog).toBeDefined();
    expect(mergeHistories([rich], [plain])[0].cog).toBeDefined();
  });
});


it('rejects nonpositive and fractional backup schema versions', () => {
  for (const version of [0, -1, 1.5]) {
    expect(parseBackup(JSON.stringify({ format: 'color-lines-backup', version }))).toEqual({ ok: false, error: 'notBackup' });
  }
});
