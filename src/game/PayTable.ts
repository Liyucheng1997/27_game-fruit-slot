import { DEBUG_FORCE_SYMBOL, MODE_WEIGHTS, SYMBOLS, SYMBOL_WEIGHTS, TRACK_SYMBOLS } from "./config";
import type { SpinMode, SpinPlan, SymbolType } from "./types";

export class PayTable {
  getPay(symbol: SymbolType): number {
    return SYMBOLS.find((item) => item.type === symbol)?.pay ?? 0;
  }

  randomSymbol(): SymbolType {
    if (DEBUG_FORCE_SYMBOL) return DEBUG_FORCE_SYMBOL;
    const total = Object.values(SYMBOL_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
    let cursor = Math.random() * total;
    for (const [symbol, weight] of Object.entries(SYMBOL_WEIGHTS) as Array<[SymbolType, number]>) {
      cursor -= weight;
      if (cursor <= 0) return symbol;
    }
    return "apple";
  }

  randomPlan(): SpinPlan {
    const mode = this.randomMode();
    const count = mode === "single" ? 1 : mode === "bigThree" ? 3 : mode === "bigFour" ? 4 : 5;
    const symbols: SymbolType[] = [];
    while (symbols.length < count) {
      const symbol = this.randomSymbol();
      if (!symbols.includes(symbol)) symbols.push(symbol);
    }
    return {
      mode,
      primary: symbols[0],
      symbols,
    };
  }

  randomTrackIndexFor(symbol: SymbolType): number {
    const candidates = TRACK_SYMBOLS.map((trackSymbol, index) => (trackSymbol === symbol ? index : -1)).filter((index) => index >= 0);
    if (candidates.length === 0) return 0;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private randomMode(): SpinMode {
    const total = Object.values(MODE_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
    let cursor = Math.random() * total;
    for (const [mode, weight] of Object.entries(MODE_WEIGHTS) as Array<[SpinMode, number]>) {
      cursor -= weight;
      if (cursor <= 0) return mode;
    }
    return "single";
  }
}
