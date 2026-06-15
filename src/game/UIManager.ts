import type { SymbolType } from "./types";
import { SlotBoard } from "./SlotBoard";
import { SYMBOLS } from "./config";

export class UIManager {
  private shownCredits = -1;
  private shownPrize = -1;

  constructor(private readonly board: SlotBoard) {}

  setCredits(value: number): void {
    const rounded = Math.max(0, Math.floor(value));
    if (rounded === this.shownCredits) return;
    this.shownCredits = rounded;
    this.board.setCredits(rounded);
  }

  setPrize(value: number): void {
    const rounded = Math.max(0, Math.floor(value));
    if (rounded === this.shownPrize) return;
    this.shownPrize = rounded;
    this.board.setPrize(rounded);
  }

  setMessage(title: string, subtitle = ""): void {
    this.board.setCentralMessage(title, subtitle);
  }

  updateBets(entries: Array<[SymbolType, number]>): void {
    entries.forEach(([symbol, amount]) => this.board.setBet(symbol, amount));
  }

  clearBetPulses(): void {
    SYMBOLS.forEach((symbol) => this.board.pulseBet(symbol.type, false));
  }

  pulseBet(symbol: SymbolType, active: boolean): void {
    this.board.pulseBet(symbol, active);
  }
}
