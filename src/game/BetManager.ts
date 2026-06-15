import { SYMBOLS } from "./config";
import type { SymbolType } from "./types";

export class BetManager {
  private readonly bets = new Map<SymbolType, number>();

  constructor() {
    this.clear();
  }

  add(symbol: SymbolType, amount: number): void {
    this.bets.set(symbol, this.get(symbol) + amount);
  }

  get(symbol: SymbolType): number {
    return this.bets.get(symbol) ?? 0;
  }

  total(): number {
    return [...this.bets.values()].reduce((sum, value) => sum + value, 0);
  }

  clear(): void {
    SYMBOLS.forEach((symbol) => this.bets.set(symbol.type, 0));
  }

  snapshot(): Array<[SymbolType, number]> {
    return this.entries().filter(([, amount]) => amount > 0);
  }

  restore(entries: Array<[SymbolType, number]>): void {
    this.clear();
    entries.forEach(([symbol, amount]) => this.bets.set(symbol, amount));
  }

  entries(): Array<[SymbolType, number]> {
    return [...this.bets.entries()];
  }
}
