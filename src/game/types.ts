import type * as THREE from "three";

export type SymbolType =
  | "orange"
  | "bell"
  | "bar"
  | "apple"
  | "watermelon"
  | "star"
  | "seven"
  | "banana";

export type SpinMode = "single" | "bigThree" | "bigFour" | "train";

export type GameState = "idle" | "betting" | "spinning" | "settling" | "win" | "lose" | "bonus";

export type ButtonAction = "coin" | "start" | "cashOut" | "double" | "volume";

export interface SymbolConfig {
  type: SymbolType;
  label: string;
  shortLabel: string;
  color: string;
  pay: number;
  weight: number;
}

export interface InteractiveObject extends THREE.Object3D {
  userData: {
    action?: ButtonAction;
    symbol?: SymbolType;
    kind?: "button" | "bet" | "track";
    pressable?: boolean;
  };
}

export interface SpinResult {
  index: number;
  symbol: SymbolType;
}

export interface SpinPlan {
  mode: SpinMode;
  primary: SymbolType;
  symbols: SymbolType[];
}
