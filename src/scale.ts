/** Scale relative to the automatically fitted board; never introduce horizontal scroll. */
export const BOARD_SCALE_MIN = 60;
export const BOARD_SCALE_MAX = 100;
export const TEXT_SCALE_MIN = 100;
export const TEXT_SCALE_MAX = 150;
export const SCALE_STEP = 10;

export function normalizeScale(raw: unknown, min: number, max: number, fallback: number): number {
  const value = typeof raw === 'number' ? raw : typeof raw === 'string' && /^\d{2,3}$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value / SCALE_STEP) * SCALE_STEP));
}
export const boardScaleOf = (raw: unknown): number => normalizeScale(raw, BOARD_SCALE_MIN, BOARD_SCALE_MAX, 100);
export const textScaleOf = (raw: unknown): number => normalizeScale(raw, TEXT_SCALE_MIN, TEXT_SCALE_MAX, 100);
