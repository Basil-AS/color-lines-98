/** Cross-platform numeric and collection limits for stored and imported statistics. */
export const DATA_MAX_COUNT = 100_000_000;
export const DATA_MAX_LONG_COUNT = 100_000_000_000;
export const DATA_MAX_MILLIS = 8_999_999_999_999_999;
export const DATA_MAX_ITEMS = 50_000;
export const DATA_MAX_HISTOGRAM_BARS = 200;
export const DATA_MAX_XP = DATA_MAX_COUNT * 17;

export const isDataCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= DATA_MAX_COUNT;

export const isDataLongCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= DATA_MAX_LONG_COUNT;

export const isDataMillis = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= DATA_MAX_MILLIS;

export const addDataCount = (left: number, right: number): number => Math.min(DATA_MAX_COUNT, left + right);
export const addDataLongCount = (left: number, right: number): number => Math.min(DATA_MAX_LONG_COUNT, left + right);
export const addDataMillis = (left: number, right: number): number => Math.min(DATA_MAX_MILLIS, left + right);
