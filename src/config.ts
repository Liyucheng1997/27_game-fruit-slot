// 经典水果机配置:24 格外圈灯位,顺时针排布,与参考截图 1:1 对应

export type SymbolId =
  | "bar"
  | "seven"
  | "star"
  | "melon"
  | "bell"
  | "mango"
  | "orange"
  | "apple";

export interface BetDef {
  id: SymbolId;
  name: string;
  odds: number;
  /** 押注区药丸底色 */
  pill: string;
}

/** 底部押注区,从左到右,与截图顺序一致 */
export const BETS: BetDef[] = [
  { id: "bar", name: "BAR", odds: 120, pill: "linear-gradient(180deg,#ff8f8f,#e5484d)" },
  { id: "seven", name: "7", odds: 40, pill: "linear-gradient(180deg,#ffc46b,#f07f1d)" },
  { id: "star", name: "星星", odds: 30, pill: "linear-gradient(180deg,#ffd75e,#f0a219)" },
  { id: "melon", name: "西瓜", odds: 20, pill: "linear-gradient(180deg,#8fe37a,#3aa832)" },
  { id: "bell", name: "铃铛", odds: 20, pill: "linear-gradient(180deg,#7fd8ef,#2b9fc9)" },
  { id: "mango", name: "芒果", odds: 15, pill: "linear-gradient(180deg,#6fe0c8,#1fa98c)" },
  { id: "orange", name: "橙子", odds: 10, pill: "linear-gradient(180deg,#ffd06b,#f09a1d)" },
  { id: "apple", name: "苹果", odds: 5, pill: "linear-gradient(180deg,#c99bf0,#8e4fd0)" },
];

export const ODDS: Record<SymbolId, number> = Object.fromEntries(
  BETS.map((b) => [b.id, b.odds]),
) as Record<SymbolId, number>;

export interface CellDef {
  /** 图标渲染 key,对应 icons.ts */
  icon: string;
  /** 结算符号;tree 为送灯(奖励格) */
  sym: SymbolId | "tree";
  /** 倍数(x3 格为 3) */
  mult: number;
  /** 覆盖赔率(三色 BAR 用) */
  odds?: number;
  /** 角标文字,如 x3 */
  tag?: string;
  /** 随机落点权重,越大越容易停 */
  weight: number;
}

/**
 * 24 格,顺时针:顶行 9 格(左→右)、右列 3 格(上→下)、
 * 底行 9 格(右→左)、左列 3 格(下→上)。
 */
export const CELLS: CellDef[] = [
  // ── 顶行 ──
  { icon: "bell2", sym: "bell", mult: 3, tag: "x3", weight: 3 },
  { icon: "orange", sym: "orange", mult: 1, weight: 65 },
  { icon: "bell", sym: "bell", mult: 1, weight: 22 },
  { icon: "bar25", sym: "bar", mult: 1, odds: 25, weight: 5 },
  { icon: "bar120", sym: "bar", mult: 1, odds: 120, weight: 1 },
  { icon: "bar50", sym: "bar", mult: 1, odds: 50, weight: 3 },
  { icon: "apple", sym: "apple", mult: 1, weight: 200 },
  { icon: "mango", sym: "mango", mult: 1, weight: 36 },
  { icon: "melon", sym: "melon", mult: 1, weight: 26 },
  // ── 右列 ──
  { icon: "melon2", sym: "melon", mult: 3, tag: "x3", weight: 3 },
  { icon: "tree", sym: "tree", mult: 1, weight: 20 },
  { icon: "orange3", sym: "orange", mult: 3, tag: "x3", weight: 4 },
  // ── 底行(顺时针即右→左) ──
  { icon: "orange", sym: "orange", mult: 1, weight: 65 },
  { icon: "apple", sym: "apple", mult: 1, weight: 200 },
  { icon: "bell", sym: "bell", mult: 1, weight: 22 },
  { icon: "seven77", sym: "seven", mult: 3, tag: "x3", weight: 1 },
  { icon: "seven", sym: "seven", mult: 1, weight: 5 },
  { icon: "apple", sym: "apple", mult: 1, weight: 200 },
  { icon: "mango3", sym: "mango", mult: 3, tag: "x3", weight: 3 },
  { icon: "mango", sym: "mango", mult: 1, weight: 36 },
  { icon: "star", sym: "star", mult: 1, weight: 10 },
  // ── 左列(下→上) ──
  { icon: "star2", sym: "star", mult: 3, tag: "x3", weight: 2 },
  { icon: "tree", sym: "tree", mult: 1, weight: 20 },
  { icon: "apple", sym: "apple", mult: 1, weight: 200 },
];

/** 顶行赔率横条(从左到右),两端大块 */
export const ODDS_STRIP = [120, 40, 30, 20, 20, 15, 10, 5];

export const INITIAL_CREDIT = 500;
export const MAX_BET_PER_SYMBOL = 99;

export type SpecialKind = "grandSlam" | "bigThree" | "bigFour" | "smallThree" | "smallSlam" | "train";
/** 转到树以后的结果:吞灯 / 送灯(免费再开) / 各种特殊玩法 */
export type TreeOutcome = "eat" | "freeSpins" | SpecialKind;

/** 转到树且没被吞灯时,各结果的相对权重 */
export const TREE_OUTCOME_WEIGHT: Record<Exclude<TreeOutcome, "eat">, number> = {
  freeSpins: 40, // 送灯:免费再开 2~5 次
  train: 20, // 开火车:灯连跑,一路连开
  smallThree: 12, // 小三元:双星 x3 / 77 x3 / 双铃 x3
  bigFour: 8, // 大四喜:铃铛/西瓜/橙子/芒果四个 x3 格
  bigThree: 8, // 大三元:三色 BAR 依次开出
  smallSlam: 6, // 小满贯:8 个符号各开一个普通格
  grandSlam: 3, // 大满贯:8 个符号各开最高倍格
};

/** 吞灯概率:胜率 0 → 0.5,胜率 0.5 → 0.3,胜率 1 → 0.1 */
export function eatChance(winRate: number): number {
  return 0.5 - 0.4 * winRate;
}

/** 各特殊玩法要开出的格子(icon 名,见 CELLS) */
export const SPECIAL_CELLS: Partial<Record<SpecialKind, string[]>> = {
  bigThree: ["bar25", "bar50", "bar120"],
  bigFour: ["bell2", "melon2", "orange3", "mango3"],
  smallThree: ["star2", "seven77", "bell2"],
};

/** 送灯(树)奖励:额外免费开奖次数范围 */
export const TREE_BONUS_SPINS: [number, number] = [2, 5];
