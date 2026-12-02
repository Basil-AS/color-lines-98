import type { Theme, Shade, ColorScheme } from './themes';
import type { CustomTheme, LookOverrides } from './appearance';
import type { EffectsLevel } from './effects';

/** Wire format v1: these orders are frozen independently of the UI picker. */
const themes = ['modern', 'material', 'neon', 'synthwave', 'ocean', 'paper', 'gameboy', 'terminal', 'contrast', 'clear', 'retro98', 'spectrum', 'meadow', 'orchid', 'custom', 'lines98', 'lines98plus', 'colorlines92'] as const;
const options = [
  ['flat', 'soft', 'glossy'], ['normal', 'high', 'max'], ['off', 'shapes', 'digits'],
  ['classic', 'vivid', 'distinct', 'soft', 'custom'], ['compact', 'normal', 'large'],
  ['plain', 'none', 'thin', 'bold', 'checker', 'checkerLines', 'dots'], ['square', 'rounded', 'round'],
] as const;
const keys = ['volume', 'contrast', 'shapes', 'palette', 'ballSize', 'grid', 'cells'] as const;
const colors = ['red', 'green', 'blue', 'cyan', 'magenta', 'yellow', 'brown'] as const;
const effects = ['off', 'calm', 'full'] as const;
export interface ContextInput {
  theme: Theme; shade: Shade; scheme: ColorScheme; overrides?: LookOverrides; custom: CustomTheme;
  spawnPreview: boolean; showNext: boolean; effects: EffectsLevel; sound: boolean; vibration: boolean;
  platform: 'web' | 'android';
}
function fingerprint(custom: CustomTheme): string {
  const values = [custom.page, custom.board, custom.cell, custom.accent, ...colors.map((c) => custom.balls[c])];
  const canonical = (custom.dark ? '1' : '0') + values.map((s) => s.toLowerCase().replace(/^#/, '')).join('');
  let h = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) h = Math.imul(h ^ canonical.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}
/** Settings at record time, not an assertion that the whole game used them. */
export function encodeContext(c: ContextInput): string {
  const theme = themes.indexOf(c.theme);
  const flags = Number(c.shade === 'night') + 2 * Number(c.spawnPreview) + 4 * Number(c.showNext)
    + 8 * Number(c.platform === 'android') + 16 * Number(c.scheme === 'auto');
  const media = effects.indexOf(c.effects) + 3 * Number(c.sound) + 6 * Number(c.vibration);
  const overrides = theme >= 15 ? undefined : c.overrides;
  const digits = keys.map((k, i) => String((options[i] as readonly (string | undefined)[]).indexOf(overrides?.[k]) + 1)).join('');
  const custom = c.theme === 'custom' || overrides?.palette === 'custom';
  return '1' + theme.toString(36) + flags.toString(36) + media.toString(36) + digits + (custom ? fingerprint(c.custom) : '');
}
export function sanitizeContext(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !/^1[0-9a-h][0-9a-v][0-9ab][0-9]{7}(?:[0-9a-f]{8})?$/.test(raw)) return undefined;
  const digits = raw.slice(4, 11);
  if (options.some((opts, i) => Number(digits[i]) > opts.length)) return undefined;
  const theme = parseInt(raw[1], 36);
  if (theme >= 15 && digits !== '0000000') return undefined;
  const custom = theme === 14 || digits[3] === '5';
  return raw.length === (custom ? 19 : 11) ? raw : undefined;
}
export function contextTheme(code: string | undefined): Theme | undefined {
  const valid = sanitizeContext(code);
  return valid ? themes[parseInt(valid[1], 36)] : undefined;
}
export function describeContext(code: string): string {
  const valid = sanitizeContext(code);
  if (!valid) return '';
  const flags = parseInt(valid[2], 36);
  const media = parseInt(valid[3], 36);
  const overrides = keys.flatMap((k, i) => {
    const n = Number(valid[4 + i]);
    return n === 0 ? [] : [k + '=' + options[i][n - 1]];
  });
  return [flags & 8 ? 'Android' : 'Web', flags & 1 ? 'night' : 'day',
    flags & 16 ? 'auto' : 'fixed', 'preview=' + Number(!!(flags & 2)), 'next=' + Number(!!(flags & 4)),
    'effects=' + effects[media % 3], 'sound=' + Number(!!(Math.floor(media / 3) & 1)),
    'vibration=' + Number(media >= 6), ...overrides, ...(valid.length === 19 ? ['custom=' + valid.slice(11)] : [])].join(' · ');
}
