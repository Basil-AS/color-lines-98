import { describe, expect, it } from 'vitest';
import { DEFAULT_CUSTOM } from '../src/appearance';
import { encodeContext, sanitizeContext, contextTheme, describeContext } from '../src/playContext';
import { attachHistoryContexts, compactHistory, expandHistory, historyContexts, sanitizeHistory } from '../src/stats';
import type { GameRecord } from '../src/stats';
import { mergeHistories, historyToCsv } from '../src/backup';
import { emptyCognition } from '../src/engine/telemetry';
const code = '11ub3234243'; // material, night/preview/next/android/auto, all media, explicit overrides
const legacy: GameRecord = { score: 100, endedAt: 12345, moves: 30, lines: 4, balls: 20, completed: true, maxLine: 5, durationMs: 2000, mode: 'easy' };
describe('versioned play context', () => {
  it('uses the same fixed code on both platforms', () => {
    const c = encodeContext({ theme: 'material', shade: 'night', scheme: 'auto', overrides: { volume: 'glossy', contrast: 'high', shapes: 'digits', palette: 'soft', ballSize: 'normal', grid: 'bold', cells: 'round' }, custom: DEFAULT_CUSTOM, spawnPreview: true, showNext: true, effects: 'full', sound: true, vibration: true, platform: 'android' });
    expect(c).toBe('11vb3234243');
    expect(contextTheme(c)).toBe('material');
    expect(describeContext(c)).toContain('grid=bold');
    expect(sanitizeContext(c)).toBe(c);
    expect(sanitizeContext('11vb9999999')).toBeUndefined();
    expect(sanitizeContext('=cmd')).toBeUndefined();
  });
  it('keeps legacy rows intact and restores the optional extension', () => {
    const rich = { ...legacy, context: code };
    expect(compactHistory([rich])).toEqual(compactHistory([legacy]));
    expect(attachHistoryContexts(expandHistory(compactHistory([rich])), historyContexts([rich]))).toEqual([rich]);
    expect(sanitizeHistory([legacy, { ...legacy, context: '=bad' }])).toEqual([legacy, legacy]);
    expect(sanitizeHistory([rich])).toEqual([rich]);
  });
  it('merges complementary metadata and includes it in CSV', () => {
    const rich = { ...legacy, context: code };
    const measured = { ...legacy, cog: emptyCognition() };
    expect(mergeHistories([rich], [measured])).toEqual([{ ...measured, context: code }]);
    expect(mergeHistories([measured], [rich])).toEqual([{ ...measured, context: code }]);
    expect(historyToCsv([rich])).toContain('theme_at_end,context_code,context_settings');
    expect(historyToCsv([rich])).toContain('material,' + code);
  });
});
