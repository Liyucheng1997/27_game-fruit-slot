import * as THREE from "three";
import { BetManager } from "./BetManager";
import { AudioManager } from "./AudioManager";
import { EffectsManager } from "./EffectsManager";
import { PayTable } from "./PayTable";
import { ReelLightTrack } from "./ReelLightTrack";
import { SceneManager } from "./SceneManager";
import { SlotBoard } from "./SlotBoard";
import { UIManager } from "./UIManager";
import { BET_UNIT, COIN_VALUE, INITIAL_CREDITS } from "./config";
import type { ButtonAction, GameState, InteractiveObject, SpinMode, SpinPlan, SymbolType } from "./types";

export class Game {
  private readonly scene: SceneManager;
  private readonly board: SlotBoard;
  private readonly track: ReelLightTrack;
  private readonly effects: EffectsManager;
  private readonly audio = new AudioManager();
  private readonly bets = new BetManager();
  private readonly payTable = new PayTable();
  private readonly ui: UIManager;

  private state: GameState = "idle";
  private credits = INITIAL_CREDITS;
  private displayCredits = INITIAL_CREDITS;
  private prize = 0;
  private displayPrize = 0;
  private lastWin = 0;
  private lastBetSnapshot: Array<[SymbolType, number]> = [];
  private readonly volumeLevels = [0, 0.35, 0.7, 1, 1.4];
  private volumeIndex = 4;
  private winFlashSymbols: SymbolType[] = [];
  private winFlashTime = 0;
  private running = false;
  private lastFrame = performance.now();

  constructor(canvas: HTMLCanvasElement) {
    document.documentElement.dataset.gamePhase = "ctor-start";
    this.scene = new SceneManager(canvas);
    document.documentElement.dataset.gamePhase = "scene";
    this.board = new SlotBoard((object) => this.scene.registerInteractive(object));
    document.documentElement.dataset.gamePhase = "board";
    this.track = new ReelLightTrack((object) => this.scene.registerInteractive(object));
    document.documentElement.dataset.gamePhase = "track";
    this.effects = new EffectsManager(this.scene.root);
    document.documentElement.dataset.gamePhase = "effects";
    this.ui = new UIManager(this.board);
    document.documentElement.dataset.gamePhase = "ui";

    this.scene.root.add(this.board.group);
    this.scene.root.add(this.track.group);
    this.scene.setHitHandler((object) => void this.handleInteraction(object));
    this.syncAll();
    this.writeDebug();
    document.documentElement.dataset.gamePhase = "ready";
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    requestAnimationFrame((time) => this.frame(time));
  }

  private handleInteraction(object: InteractiveObject): void {
    void this.audio.init();

    if (object.userData.action) {
      this.board.press(object.userData.action);
      if (object.userData.action !== "volume") this.audio.playButton();
      this.handleButton(object.userData.action);
      return;
    }

    if (object.userData.symbol) {
      this.placeBet(object.userData.symbol);
    }
  }

  private handleButton(action: ButtonAction): void {
    if (action === "volume") {
      this.volumeIndex = (this.volumeIndex + 1) % this.volumeLevels.length;
      const volume = this.volumeLevels[this.volumeIndex];
      this.audio.setVolume(volume);
      this.board.setButtonLabel("volume", `音${this.volumeIndex}`);
      this.audio.playButton();
      this.ui.setMessage(volume <= 0 ? "音量 0" : `音量 ${Math.round(volume * 100)}%`, `每币 ${COIN_VALUE} 分`);
      this.writeDebug();
      return;
    }

    if (this.state === "spinning" || this.state === "settling") return;

    if (action === "coin") {
      this.credits += COIN_VALUE;
      if (this.state === "win" || this.state === "lose" || this.state === "bonus") this.state = "idle";
      this.audio.playInsertCoin();
      this.ui.setMessage("投币成功", `+${COIN_VALUE} 分，当前 ${this.credits}`);
      this.writeDebug();
    } else if (action === "start") {
      void this.startSpin();
    } else if (action === "cashOut") {
      const refund = this.bets.total();
      this.credits += refund;
      this.bets.clear();
      this.state = "idle";
      this.ui.updateBets(this.bets.entries());
      this.ui.setMessage("已退币", refund > 0 ? `退回 ${refund} 分` : `金币 ${this.credits}`);
      this.writeDebug();
    } else if (action === "double") {
      this.doubleOrNothing();
    }
  }

  private placeBet(symbol: SymbolType): void {
    if (this.state === "spinning" || this.state === "settling") return;
    if (this.prize > 0) {
      this.ui.setMessage("先领取获奖", "按开始把获奖转入金币");
      this.audio.playButton();
      this.writeDebug();
      return;
    }
    if (this.credits < BET_UNIT) {
      this.ui.setMessage("金币不足", "先投币，再点水果下注");
      this.audio.playLose();
      return;
    }
    this.credits -= BET_UNIT;
    this.state = "betting";
    this.bets.add(symbol, BET_UNIT);
    this.lastWin = 0;
    this.audio.playBet();
    this.ui.updateBets(this.bets.entries());
    this.ui.setMessage("下注成功", `${symbolName(symbol)} +${BET_UNIT}，总注 ${this.bets.total()}`);
    this.writeDebug();
  }

  private async startSpin(): Promise<void> {
    if (this.state === "spinning" || this.state === "settling") return;
    if (this.prize > 0) {
      this.collectPrize("获奖入账");
      return;
    }
    let totalBet = this.bets.total();
    if (totalBet <= 0 && this.lastBetSnapshot.length > 0) {
      const repeatTotal = this.lastBetSnapshot.reduce((sum, [, amount]) => sum + amount, 0);
      if (this.credits < repeatTotal) {
        this.ui.setMessage("金币不足", "投币后可复押上一局");
        this.audio.playLose();
        return;
      }
      this.credits -= repeatTotal;
      this.bets.restore(this.lastBetSnapshot);
      this.ui.updateBets(this.bets.entries());
      totalBet = repeatTotal;
      this.ui.setMessage("复押上一局", `总注 ${totalBet}`);
    }
    if (totalBet <= 0) {
      this.ui.setMessage("请选择押注", "先投币，再点底部图标下注");
      this.audio.playLose();
      return;
    }
    this.state = "spinning";
    this.winFlashSymbols = [];
    this.ui.clearBetPulses();
    this.ui.setMessage("好运转动中", "霓虹跑灯正在加速");
    this.audio.playSpinStart();
    this.writeDebug();

    const plan = this.payTable.randomPlan();
    const targetIndex = this.payTable.randomTrackIndexFor(plan.primary);
    await this.track.spinTo(targetIndex, (_index, progress) => {
      if (progress > 0.78) this.audio.playSlowTick();
      else this.audio.playTick(1 - progress);
    });
    this.settle(plan);
  }

  private settle(plan: SpinPlan): void {
    this.state = "settling";
    this.audio.playStop();
    const win = plan.symbols.reduce((sum, symbol) => {
      return sum + this.bets.get(symbol) * this.payTable.getPay(symbol);
    }, 0);
    const snapshot = this.bets.snapshot();
    if (snapshot.length > 0) this.lastBetSnapshot = snapshot;
    this.bets.clear();
    this.ui.updateBets(this.bets.entries());

    if (win > 0) {
      this.lastWin = win;
      this.prize = win;
      this.winFlashSymbols = plan.symbols;
      this.winFlashTime = 2.2;
      const jackpot = plan.mode !== "single" || win >= 50;
      this.state = jackpot ? "bonus" : "win";
      this.ui.setMessage(modeTitle(plan.mode, jackpot), `${plan.symbols.map(symbolName).join("、")}  赢 ${win}`);
      this.effects.fireworks(0, 62, jackpot);
      this.effects.coins(0, -18);
      if (plan.mode === "train") this.audio.playTrain();
      else if (plan.mode === "bigFour") this.audio.playBigFour();
      else if (plan.mode === "bigThree") this.audio.playBigThree();
      else if (jackpot) this.audio.playJackpot();
      else this.audio.playWin(win);
    } else {
      this.lastWin = 0;
      this.prize = 0;
      this.state = "lose";
      this.ui.setMessage("再接再厉", `${plan.symbols.map(symbolName).join("、")} 未押中`);
      this.effects.dimLose();
      this.audio.playLose();
    }
    this.writeDebug();
  }

  private doubleOrNothing(): void {
    if (this.prize <= 0 || (this.state !== "win" && this.state !== "bonus")) {
      this.ui.setMessage("暂无可比倍", "中奖后可尝试比倍");
      return;
    }
    const won = Math.random() > 0.5;
    if (won) {
      this.prize *= 2;
      this.lastWin = this.prize;
      this.ui.setMessage("比倍成功", `获奖变为 ${this.prize}`);
      this.effects.fireworks(0, 58, true);
      this.audio.playJackpot();
    } else {
      this.lastWin = 0;
      this.prize = 0;
      this.state = "lose";
      this.ui.setMessage("比倍失败", "彩金归零");
      this.audio.playLose();
    }
    this.writeDebug();
  }

  private frame(time: number): void {
    const dt = Math.min(0.05, (time - this.lastFrame) / 1000);
    this.lastFrame = time;
    const seconds = time / 1000;

    this.displayCredits = THREE.MathUtils.lerp(this.displayCredits, this.credits, 1 - Math.pow(0.001, dt));
    this.displayPrize = THREE.MathUtils.lerp(this.displayPrize, this.prize, 1 - Math.pow(0.001, dt));
    if (Math.abs(this.displayCredits - this.credits) < 0.5) this.displayCredits = this.credits;
    if (Math.abs(this.displayPrize - this.prize) < 0.5) this.displayPrize = this.prize;

    this.ui.setCredits(this.displayCredits);
    this.ui.setPrize(this.displayPrize);
    this.writeDebug();
    this.board.update(seconds);
    this.track.update(seconds);
    this.effects.update(dt);

    if (this.winFlashSymbols.length > 0 && this.winFlashTime > 0) {
      this.winFlashTime -= dt;
      this.track.flashSymbols(this.winFlashSymbols, seconds);
      this.winFlashSymbols.forEach((symbol) => this.ui.pulseBet(symbol, Math.sin(seconds * 22) > 0));
      if (this.winFlashTime <= 0) {
        this.ui.clearBetPulses();
        this.winFlashSymbols = [];
      }
    }

    this.scene.render();
    requestAnimationFrame((nextTime) => this.frame(nextTime));
  }

  private syncAll(): void {
    this.ui.setCredits(this.credits);
    this.ui.setPrize(this.prize);
    this.ui.updateBets(this.bets.entries());
    this.board.setButtonLabel("volume", `音${this.volumeIndex}`);
    this.ui.setMessage("请先投币", "1 个币 = 10 分");
  }

  private collectPrize(title: string): void {
    const amount = this.prize;
    if (amount <= 0) return;
    this.credits += amount;
    this.prize = 0;
    this.lastWin = 0;
    if (this.state === "win" || this.state === "bonus" || this.state === "lose") this.state = "idle";
    this.ui.setMessage(title, `+${amount} 分，金币 ${this.credits}`);
    this.audio.playInsertCoin();
    this.writeDebug();
  }

  private writeDebug(): void {
    document.documentElement.dataset.gameState = this.state;
    document.documentElement.dataset.credits = this.credits.toString();
    document.documentElement.dataset.prize = this.prize.toString();
    document.documentElement.dataset.totalBet = this.bets.total().toString();
    document.documentElement.dataset.volume = this.audio.getVolume().toString();
  }
}

function symbolName(symbol: SymbolType): string {
  const names: Record<SymbolType, string> = {
    orange: "橙子",
    bell: "铃铛",
    bar: "BAR",
    apple: "苹果",
    watermelon: "西瓜",
    star: "星星",
    seven: "777",
    banana: "香蕉",
  };
  return names[symbol];
}

function modeTitle(mode: SpinMode, jackpot: boolean): string {
  if (mode === "bigThree") return "大三元";
  if (mode === "bigFour") return "大四喜";
  if (mode === "train") return "开火车";
  return jackpot ? "中大奖" : "恭喜中奖";
}
