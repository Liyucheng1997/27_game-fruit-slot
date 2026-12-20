import {
  BETS,
  CELLS,
  INITIAL_CREDIT,
  MAX_BET_PER_SYMBOL,
  ODDS,
  SPECIAL_CELLS,
  TREE_BONUS_SPINS,
  TREE_OUTCOME_WEIGHT,
  eatChance,
  type SpecialKind,
  type TreeOutcome,
  type SymbolId,
} from "./config";
import type { AudioEngine } from "./audio";

export type Phase = "idle" | "spinning" | "settle" | "gamble" | "special";

export interface GameEvents {
  onLight(index: number, trail: number[]): void;
  onLand(index: number, prize: number, hits: number): void;
  onBrake(): void;
  onCollect(amount: number): void;
  onCredit(v: number): void;
  onWin(v: number): void;
  onBets(bets: Record<SymbolId, number>): void;
  onCenter(v: string): void; // 中间 00 显示
  onMessage(text: string, big?: boolean): void;
  onPhase(phase: Phase): void;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** 在给定格子集合里按权重随机(默认全部 24 格) */
function weightedPick(candidates: number[] = CELLS.map((_, i) => i)): number {
  const total = candidates.reduce((s, i) => s + CELLS[i].weight, 0);
  let r = Math.random() * total;
  for (const i of candidates) {
    r -= CELLS[i].weight;
    if (r <= 0) return i;
  }
  return candidates[candidates.length - 1];
}

const WIN_RATE_KEY = "fruit-slot-win-rate";

export class Game {
  credit = INITIAL_CREDIT;
  win = 0;
  bets: Record<SymbolId, number> = Object.fromEntries(BETS.map((b) => [b.id, 0])) as Record<
    SymbolId,
    number
  >;
  lastBets: Record<SymbolId, number> | null = null;
  phase: Phase = "idle";
  lightIndex = 0;
  private braking = false;
  private running = false;
  private hits = 0;
  stake = 0;
  /** 调试:下一局强制转到树,并强制树的结果 */
  private forced: TreeOutcome | null = null;
  /** 胜率 0~1:每把有这么大概率把落点限定在押了注的格子(含送灯)里;特殊玩法概率也按它放大 */
  winRate = (() => {
    const v = Number(localStorage.getItem(WIN_RATE_KEY) ?? 0.5);
    return Number.isFinite(v) && v >= 0 ? Math.min(1, v) : 0.5;
  })();

  setWinRate(v: number) {
    this.winRate = Math.max(0, Math.min(1, v));
    localStorage.setItem(WIN_RATE_KEY, String(this.winRate));
  }

  /** 按胜率选落点 */
  private pickTarget(): number {
    if (Math.random() < this.winRate) {
      const good = CELLS.map((c, i) => ({ c, i }))
        .filter(({ c }) => c.sym === "tree" || this.bets[c.sym] > 0)
        .map(({ i }) => i);
      if (good.length > 0) return weightedPick(good);
    }
    return weightedPick();
  }

  constructor(
    private audio: AudioEngine,
    private ev: GameEvents,
  ) {}

  private setPhase(p: Phase) {
    this.phase = p;
    this.ev.onPhase(p);
  }

  private totalBet(): number {
    return Object.values(this.bets).reduce((a, b) => a + b, 0);
  }

  // ── 押注 ──

  addBet(id: SymbolId, amount = 1): boolean {
    if (this.phase !== "idle" && this.phase !== "settle") return false;
    if (this.credit + this.win < amount) {
      this.audio.deny();
      this.ev.onMessage("积分不足，请先上分");
      return false;
    }
    if (this.bets[id] + amount > MAX_BET_PER_SYMBOL) {
      this.audio.deny();
      return false;
    }
    // 有未领奖先自动落袋
    this.collectWin(false);
    this.bets[id] += amount;
    this.credit -= amount;
    this.audio.bet(BETS.findIndex((b) => b.id === id));
    this.ev.onBets(this.bets);
    this.ev.onCredit(this.credit);
    return true;
  }

  allPlusOne() {
    if (this.phase !== "idle" && this.phase !== "settle") return;
    const need = BETS.filter(b => this.bets[b.id] < MAX_BET_PER_SYMBOL).length;
    if (this.credit + this.win < need) {
      this.audio.deny();
      this.ev.onMessage("积分不足，请先上分");
      return;
    }
    this.collectWin(false);
    for (const b of BETS) {
      if (this.bets[b.id] < MAX_BET_PER_SYMBOL) {
        this.bets[b.id] += 1;
        this.credit -= 1;
      }
    }
    this.audio.allBet();
    this.ev.onBets(this.bets);
    this.ev.onCredit(this.credit);
  }

  clearBets() {
    if (this.phase !== "idle" && this.phase !== "settle") return;
    const refund = this.totalBet();
    if (refund === 0) return;
    this.credit += refund;
    for (const b of BETS) this.bets[b.id] = 0;
    this.audio.bet();
    this.ev.onBets(this.bets);
    this.ev.onCredit(this.credit);
  }

  rebet() {
    if ((this.phase !== "idle" && this.phase !== "settle") || !this.lastBets) return;
    const need = Object.values(this.lastBets).reduce((a, b) => a + b, 0);
    if (this.totalBet() > 0 || need === 0) return;
    if (this.credit + this.win < need) {
      this.audio.deny();
      return;
    }
    this.collectWin(false);
    this.bets = { ...this.lastBets };
    this.credit -= need;
    this.audio.allBet();
    this.ev.onBets(this.bets);
    this.ev.onCredit(this.credit);
  }

  addCredit(v: number) {
    this.credit += v;
    this.audio.credit();
    this.ev.onCredit(this.credit);
    this.ev.onMessage(`上分 +${v}`);
  }

  /** WIN 落袋进 CREDIT */
  collectWin(playRing = true): number {
    if (this.phase !== "settle" || this.win <= 0) return 0;
    const amount = this.win;
    this.win = 0;
    this.credit += amount;
    this.ev.onWin(0);
    this.ev.onCredit(this.credit);
    this.setPhase("idle");
    if (playRing) {
      if (amount > this.stake) this.audio.playRingtone();
      else this.audio.credit();
      this.ev.onCollect(amount);
    }
    return amount;
  }

  // ── 开奖主流程 ──

  async go() {
    if (this.running && !this.braking) {
      this.braking = true;
      this.ev.onBrake();
      this.audio.brake();
      return;
    }
    if (this.phase === "settle") {
      // 有奖未领:GO = 领奖 + 铃声
      this.collectWin(true);
      return;
    }
    if (this.phase !== "idle") return;
    if (this.totalBet() === 0) {
      // 自动复押上一局
      if (this.lastBets && Object.values(this.lastBets).some((v) => v > 0)) {
        this.rebet();
      }
      if (this.totalBet() === 0) {
        this.audio.deny();
        this.ev.onMessage("先押注再开始");
        return;
      }
    }

    this.audio.stopRingtone();
    this.lastBets = { ...this.bets };
    this.stake = this.totalBet();
    this.hits = 0;
    this.setPhase("spinning");

    // 先正常转;转到树才有后戏(吞灯 / 送灯 / 特殊玩法)
    const forced = this.forced;
    this.forced = null;
    let target = forced ? CELLS.findIndex((c) => c.sym === "tree") : this.pickTarget();
    if (target < 0) target = this.pickTarget();
    await this.spinTo(target, 3);
    await this.settleCell(target);
    if (CELLS[target].sym === "tree") {
      await this.runTree(forced);
    }

    this.finishRound();
  }

  /** 调试:下一局强制转到树并指定结果,立刻开始(没押注就自动全押 +1) */
  debugTrigger(kind: TreeOutcome) {
    if (this.phase !== "idle" && this.phase !== "settle") return;
    if (this.phase === "settle") this.collectWin(false);
    if (this.totalBet() === 0) this.allPlusOne();
    if (this.totalBet() === 0) return;
    this.forced = kind;
    void this.go();
  }

  private finishRound() {
    for (const b of BETS) this.bets[b.id] = 0;
    this.ev.onBets(this.bets);
    if (this.win > 0) {
      this.setPhase("settle");
      if (this.win > this.stake) this.audio.playWinSong();
    } else {
      this.setPhase("idle");
    }
  }

  /** 跑灯到目标格:laps 圈 + 缓动减速 */
  private async spinTo(target: number, laps: number) {
    const n = CELLS.length;
    const from = this.lightIndex;
    const distance = laps * n + ((target - from + n) % n);
    this.running = true;
    this.braking = false;
    this.audio.spinStart();
    for (let step = 1; step <= distance; step++) {
      // 急停只跳过中间帧。保留最后几格的制动，落点始终由开局决定。
      if (this.braking) step = Math.max(step, distance - 4);
      this.lightIndex = (from + step) % n;
      const left = distance - step;
      this.ev.onLight(this.lightIndex, left ? this.trail() : []);
      if (!left) break;
      // 前 10 格逐步提速，中段每圈约 0.72 秒，最后 16 格渐慢收尾。
      const delay = this.braking
        ? 22 + (4 - left) * 11
        : 30 + Math.max(0, 10 - step) * 5 + 230 * Math.max(0, 1 - left / 16) ** 3;
      this.audio.tick();
      await sleep(delay);
    }
    this.running = false;
    this.audio.land();
  }

  /** 快速跑到目标(特殊玩法用) */
  private async dashTo(target: number, extraLap = 0) {
    const n = CELLS.length;
    const from = this.lightIndex;
    const distance = extraLap * n + ((target - from + n) % n) || n;
    for (let step = 1; step <= distance; step++) {
      this.lightIndex = (from + step) % n;
      this.ev.onLight(this.lightIndex, step === distance ? [] : this.trail());
      this.audio.tick();
      if (step < distance) await sleep(23);
    }
    this.audio.land();
  }

  private trail(): number[] {
    const n = CELLS.length;
    return [1, 2, 3].map((d) => (this.lightIndex - d + n) % n);
  }

  /** 结算单格 */
  private async settleCell(index: number, train = false) {
    const cell = CELLS[index];
    if (cell.sym === "tree") {
      this.ev.onLand(index, 0, this.hits);
      await sleep(260);
      return;
    }
    const bet = this.bets[cell.sym];
    const odds = cell.odds ?? ODDS[cell.sym];
    const prize = bet * odds * cell.mult;
    if (prize) this.hits++;
    this.ev.onLand(index, prize, this.hits);
    if (prize > 0) {
      if (!train && this.win + prize > this.stake) this.audio.winFanfare(cell.sym);
      if (this.phase === "special") this.audio.chime(this.hits);
      await this.countUpWin(prize, train);
      await sleep(train ? 100 : 200);
    } else {
      await sleep(train ? 110 : 300);
    }
  }

  /** WIN 数字滚动 + 金币声 */
  private async countUpWin(prize: number, train: boolean) {
    const from = this.win;
    const to = from + prize;
    const duration = train ? 175 : Math.min(600, 240 + prize * 4);
    const steps = Math.min(prize, Math.ceil(duration / 28));
    if (!train) this.audio.coin();
    for (let i = 1; i <= steps; i++) {
      this.win = Math.round(from + (prize * i) / steps);
      this.ev.onWin(this.win);
      await sleep(duration / steps);
    }
    this.win = to;
    this.ev.onWin(this.win);
  }

  // ── 特殊玩法 ──

  private static readonly SPECIAL_NAME: Record<SpecialKind, string> = {
    grandSlam: "大满贯!",
    bigThree: "大三元!",
    bigFour: "大四喜!",
    smallThree: "小三元!",
    smallSlam: "小满贯!",
    train: "开火车!",
  };

  /** 大三元 / 大四喜 / 小三元:按 SPECIAL_CELLS 依次开出指定格 */
  private async runCellList(kind: SpecialKind) {
    this.setPhase("special");
    this.ev.onMessage(Game.SPECIAL_NAME[kind], true);
    this.audio.specialFanfare(kind);
    await sleep(1400);
    const icons = SPECIAL_CELLS[kind] ?? [];
    for (const icon of icons) {
      const idx = CELLS.findIndex((c) => c.icon === icon);
      if (idx < 0) continue;
      await this.dashTo(idx, 1);
      await this.settleCell(idx);
    }
  }

  /** 小满贯:每个押注符号各开一个 x1 格 */
  private async runSmallSlam() {
    this.setPhase("special");
    this.ev.onMessage("小满贯!", true);
    this.audio.specialFanfare("smallSlam");
    await sleep(1400);
    const picks: number[] = [];
    for (const b of BETS) {
      const idx = CELLS.findIndex((c) => c.sym === b.id && c.mult === 1 && !c.odds);
      const fallback = CELLS.findIndex((c) => c.sym === b.id);
      picks.push(idx >= 0 ? idx : fallback);
    }
    picks.sort((a, b) => a - b);
    for (const idx of picks) {
      await this.dashTo(idx);
      await this.settleCell(idx);
    }
  }

  /** 大满贯:每个押注符号轮流开一遍 */
  private async runGrandSlam() {
    this.setPhase("special");
    this.ev.onMessage("大满贯!", true);
    this.audio.specialFanfare("grandSlam");
    await sleep(1400);
    // 每个符号选一个代表格(优先高倍)
    const picks: number[] = [];
    for (const b of BETS) {
      const candidates = CELLS.map((c, i) => ({ c, i })).filter(({ c }) => c.sym === b.id);
      if (candidates.length === 0) continue;
      candidates.sort((x, y) => (y.c.odds ?? b.odds) * y.c.mult - (x.c.odds ?? b.odds) * x.c.mult);
      picks.push(candidates[0].i);
    }
    const n = CELLS.length;
    const from = this.lightIndex;
    picks.sort((a, b) => ((a - from + n) % n) - ((b - from + n) % n));
    for (const idx of picks) {
      await this.dashTo(idx);
      await this.settleCell(idx);
    }
  }

  /** 开火车:灯从当前位置一格一格顺时针前进,走过的每一格依次结算,连开 8~14 格 */
  private async runTrain() {
    this.setPhase("special");
    this.ev.onMessage("开火车!", true);
    this.audio.trainWhistle();
    await sleep(1600);
    const stops = 8 + Math.floor(Math.random() * 7);
    const n = CELLS.length;
    for (let s = 0; s < stops; s++) {
      this.lightIndex = (this.lightIndex + 1) % n;
      this.ev.onLight(this.lightIndex, s === stops - 1 ? [] : this.trail());
      this.audio.tick();
      await sleep(160);
      await this.settleCell(this.lightIndex, true);
    }
    this.audio.trainStop();
    if (this.win > this.stake) this.audio.winFanfare();
  }

  /** 转到树:先判吞灯,没吞就抽一个结果 */
  private async runTree(forced: TreeOutcome | null) {
    let outcome: TreeOutcome;
    if (forced) outcome = forced;
    else if (Math.random() < eatChance(this.winRate)) outcome = "eat";
    else {
      const entries = Object.entries(TREE_OUTCOME_WEIGHT) as [Exclude<TreeOutcome, "eat">, number][];
      let r = Math.random() * entries.reduce((s, [, w]) => s + w, 0);
      outcome = entries[entries.length - 1][0];
      for (const [k, w] of entries) {
        r -= w;
        if (r < 0) {
          outcome = k;
          break;
        }
      }
    }
    if (outcome === "eat") {
      this.setPhase("special");
      this.audio.treeEat();
      this.ev.onMessage("吞灯!", true);
      await sleep(1600);
      return;
    }
    this.audio.treeGive();
    await sleep(500);
    if (outcome === "freeSpins") await this.runTreeBonus();
    else if (outcome === "grandSlam") await this.runGrandSlam();
    else if (outcome === "smallSlam") await this.runSmallSlam();
    else if (outcome === "train") await this.runTrain();
    else await this.runCellList(outcome);
  }

  /** 送灯:免费再开 2~5 次 */
  private async runTreeBonus() {
    this.setPhase("special");
    const [lo, hi] = TREE_BONUS_SPINS;
    const times = lo + Math.floor(Math.random() * (hi - lo + 1));
    this.ev.onMessage(`送灯 x${times}!`, true);
    await sleep(900);
    for (let i = 0; i < times; i++) {
      let target = this.pickTarget();
      // 送灯不再送灯,避免套娃
      while (CELLS[target].sym === "tree") target = this.pickTarget();
      await this.dashTo(target, 1);
      await this.settleCell(target);
    }
  }

  // ── 比倍(猜数字 1~13,7 通吃) ──

  async gamble(side: "low" | "high") {
    if (this.phase !== "settle" || this.win <= 0) {
      this.audio.deny();
      return;
    }
    this.setPhase("gamble");
    const result = 1 + Math.floor(Math.random() * 13);
    // 骰子滚动动画
    const rolls = 14 + Math.floor(Math.random() * 6);
    this.audio.diceRoll();
    for (let i = 0; i < rolls; i++) {
      const show = 1 + Math.floor(Math.random() * 13);
      this.ev.onCenter(String(show).padStart(2, "0"));
      this.audio.diceTick();
      await sleep(60 + i * 14);
    }
    this.ev.onCenter(String(result).padStart(2, "0"));
    await sleep(500);

    const won = side === "low" ? result >= 1 && result <= 6 : result >= 8 && result <= 13;
    if (result === 7) {
      this.audio.stopRingtone();
      this.audio.gambleLose();
      this.win = 0;
      this.ev.onWin(0);
      this.setPhase("idle");
    } else if (won) {
      this.audio.gambleWin();
      this.win *= 2;
      this.ev.onWin(this.win);
      this.setPhase("settle");
    } else {
      this.audio.stopRingtone();
      this.audio.gambleLose();
      this.win = 0;
      this.ev.onWin(0);
      this.setPhase("idle");
    }
  }
}
