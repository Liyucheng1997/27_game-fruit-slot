import type { SpinMode, SymbolConfig, SymbolType } from "./types";

export const BOARD_WIDTH = 320;
export const BOARD_HEIGHT = 480;
export const HALF_WIDTH = BOARD_WIDTH / 2;
export const HALF_HEIGHT = BOARD_HEIGHT / 2;

export const INITIAL_CREDITS = 0;
export const COIN_VALUE = 10;
export const BET_UNIT = 1;
export const DEBUG_FORCE_SYMBOL: SymbolType | null = null;

export const SYMBOLS: SymbolConfig[] = [
  { type: "apple", label: "苹果", shortLabel: "苹", color: "#e83c38", pay: 3, weight: 28 },
  { type: "orange", label: "橙子", shortLabel: "橙", color: "#ff9829", pay: 5, weight: 24 },
  { type: "banana", label: "香蕉", shortLabel: "蕉", color: "#ffd75a", pay: 6, weight: 22 },
  { type: "watermelon", label: "西瓜", shortLabel: "瓜", color: "#43d267", pay: 10, weight: 16 },
  { type: "bell", label: "铃铛", shortLabel: "铃", color: "#ffd44c", pay: 12, weight: 14 },
  { type: "star", label: "星星", shortLabel: "星", color: "#ffd449", pay: 20, weight: 9 },
  { type: "seven", label: "777", shortLabel: "777", color: "#ff333d", pay: 50, weight: 5 },
  { type: "bar", label: "BAR", shortLabel: "BAR", color: "#e9eef4", pay: 100, weight: 2 },
];

export const PAY_TABLE = Object.fromEntries(SYMBOLS.map((item) => [item.type, item.pay])) as Record<SymbolType, number>;
export const SYMBOL_WEIGHTS = Object.fromEntries(SYMBOLS.map((item) => [item.type, item.weight])) as Record<SymbolType, number>;

export const TRACK_SYMBOLS: SymbolType[] = [
  "orange",
  "bell",
  "banana",
  "apple",
  "bar",
  "seven",
  "star",
  "watermelon",
  "apple",
  "bar",
  "orange",
  "bell",
  "banana",
  "apple",
  "star",
  "watermelon",
  "apple",
  "seven",
  "orange",
  "bell",
  "bar",
  "banana",
  "apple",
  "watermelon",
  "star",
  "orange",
  "bell",
  "banana",
];

export const SYMBOL_MAP = Object.fromEntries(SYMBOLS.map((item) => [item.type, item])) as Record<SymbolType, SymbolConfig>;

export const MODE_WEIGHTS: Record<SpinMode, number> = {
  single: 76,
  bigThree: 13,
  bigFour: 7,
  train: 4,
};
