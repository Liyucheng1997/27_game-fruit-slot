import { Arcade, screen } from "./arcade";
import "./styles.css";
import "./mobile.css";
import { BETS, CELLS, type SymbolId, type TreeOutcome } from "./config";
import { createSegDisplay } from "./sevenseg";
import { AudioEngine } from "./audio";
import { Game, type Phase } from "./game";

const app = document.getElementById("app")!;
const IMG = "arcade/img/";
app.style.backgroundImage = `url(${IMG}SlotBg.png)`;

// ── 整机底图 SlotMachine.png 的原始尺寸,所有坐标以它为准 ──
const MACHINE_W = 1497;
const MACHINE_H = 1440;

// 24 格外圈:9 列 x 5 行,格子 115px,间距 118px,左上角 (219,318)
const CELL_X0 = 219;
const CELL_Y0 = 318;
const CELL_PITCH = 118;
const CELL_SIZE = 115;

// 棋盘格位 → 行列(顺时针 24 格)
function cellPos(i: number): { row: number; col: number } {
  if (i <= 8) return { row: 0, col: i };
  if (i <= 11) return { row: i - 8, col: 8 };
  if (i <= 20) return { row: 4, col: 8 - (i - 12) };
  return { row: 3 - (i - 21), col: 0 };
}

/** 押注药丸图片 */
const PILL_IMG: Record<SymbolId, string> = {
  bar: "Bar",
  seven: "7",
  star: "Star",
  melon: "Watermelon",
  bell: "Bell",
  mango: "Mango",
  orange: "Orange",
  apple: "Apple",
};

/** 赔率提示灯(底图已画死 120 和 5,中间 6 个是可亮灭的贴图) */
const RATE_HINTS: { sym: SymbolId; img: string }[] = [
  { sym: "seven", img: "RateHint_40" },
  { sym: "star", img: "RateHint_30" },
  { sym: "melon", img: "RateHint_20" },
  { sym: "bell", img: "RateHint_20" },
  { sym: "mango", img: "RateHint_15" },
  { sym: "orange", img: "RateHint_10" },
];

function imgBtn(id: string, name: string, x: number, y: number, w: number, h: number, title: string) {
  return `<button class="img-btn" id="${id}" title="${title}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">
    <img class="up" src="${IMG}${name}.png" alt="${title}" draggable="false">
    <img class="down" src="${IMG}${name}_Pressed.png" alt="" draggable="false">
  </button>`;
}

// ── DOM 结构 ──
app.innerHTML = `
<div class="scores">
  <div>积分<strong id="mobileCredit"></strong><button id="topUp" aria-label="上分 100">+100</button></div>
  <div>本局押分<strong id="mobileStake">0</strong></div>
  <div>待领取<strong id="mobileWin">0</strong></div>
</div>
<div id="playfield">
<div id="stage" style="width:${MACHINE_W}px;height:${MACHINE_H}px">
  <img id="machineBg" src="${IMG}SlotMachine.png" alt="街机水果机" draggable="false">

  <div id="cells"></div>

  <button class="hit" id="creditBtn" title="上分 +100" style="left:185px;top:140px;width:140px;height:72px"></button>
  <button class="hit" id="winBtn" title="领奖落袋" style="left:1178px;top:140px;width:140px;height:72px"></button>

  <div class="led" id="winSeg" style="left:811px;top:152px;width:312px;height:46px"></div>
  <div class="led" id="creditSeg" style="left:378px;top:152px;width:312px;height:46px"></div>

  <div class="marquee">★ 水果派对 ★</div>
  <div class="screen-overlay" id="screenOverlay">${screen}</div>
  <div class="msg-line" id="msgLine" role="status"></div>

  <div id="rateRow"></div>
  <div id="betRow"></div>

  ${imgBtn("clearBtn", "LeftButton", 160, 1283, 143, 107, "退注(清空押注)")}
  ${imgBtn("rebetBtn", "RightButton", 335, 1288, 144, 100, "复押上一局")}
  ${imgBtn("goBtn", "GoButton", 578, 1298, 343, 114, "GO 开始 / 领奖")}
  ${imgBtn("lowBtn", "SmallButton", 996, 1251, 166, 54, "比倍:猜 1~6")}
  ${imgBtn("highBtn", "BigButton", 1011, 1306, 174, 64, "比倍:猜 8~13")}
  ${imgBtn("allBtn", "AllButton", 1250, 1250, 152, 116, "全押 +1")}

  <div id="lamps"></div>
  <div id="effects" aria-hidden="true"></div>
</div>
</div>
<div class="touch-deck">
  <div class="bet-guide">
    <span id="touchHint" aria-live="polite"></span>
    <button id="touchRepeat" disabled>↻ 复押</button>
  </div>
  <div class="touch-actions">
    <button id="touchLeft"></button>
    <button id="touchGo"></button>
    <button id="touchRight"></button>
  </div>
</div>
<div class="tools">
  <div class="mobile-title">水果派对</div>
  <button id="specialBtn" aria-expanded="false" aria-controls="debugPanel">特殊玩法 ▾</button>
  <button id="motionBtn">全动效</button>
  <button id="soundBtn" title="音量">音量 60%</button>
  <div id="debugPanel" hidden>
    <div class="debug-title">指定本局玩法</div>
    <small>未押分时自动全押 8 分</small>
    <button data-kind="grandSlam">大满贯</button>
    <button data-kind="bigThree">大三元</button>
    <button data-kind="bigFour">大四喜</button>
    <button data-kind="smallThree">小三元</button>
    <button data-kind="smallSlam">小满贯</button>
    <button data-kind="train">开火车</button>
    <button data-kind="freeSpins">送灯</button>
    <button data-kind="eat">吞灯</button>
    <label class="debug-slider">命中偏好 <span id="winRateVal"></span>
      <input type="range" id="winRate" min="0" max="100" step="5">
    </label>
  </div>
</div>`;

// ── 四周跑马灯:覆盖底图上 8 颗固定星光,依次点亮 ──
const LAMP_POS: [number, number][] = [
  [128, 108], [1368, 108], [1368, 470], [1368, 835], [1368, 1170],
  [128, 1170], [128, 835], [128, 470],
];
const lampsHost = document.getElementById("lamps")!;
LAMP_POS.forEach(([x, y], i) => {
  const el = document.createElement("div");
  el.className = "lamp";
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.animationDelay = `${(i / LAMP_POS.length) * 1.6}s`;
  lampsHost.appendChild(el);
});

// ── 调试面板 ──
const panel = document.getElementById("debugPanel")!;
const specialBtn = document.getElementById("specialBtn")!;
function togglePanel(open: boolean) {
  panel.hidden = !open;
  specialBtn.setAttribute("aria-expanded", String(open));
}
specialBtn.onclick = () => togglePanel(panel.hidden);
document.addEventListener("pointerdown", e => {
  if (!(e.target as Element).closest(".tools")) togglePanel(false);
});
panel.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-kind]");
  if (!btn) return;
  togglePanel(false);
  game.debugTrigger(btn.dataset.kind as TreeOutcome);
});

// ── 生成 24 格跑灯罩 ──
const cellsHost = document.getElementById("cells")!;
const cellEls: HTMLElement[] = [];
CELLS.forEach((cell, i) => {
  const { row, col } = cellPos(i);
  const el = document.createElement("div");
  el.className = "cell" + (cell.icon === "tree" ? " cell-tree" : "");
  el.style.left = `${CELL_X0 + col * CELL_PITCH}px`;
  el.style.top = `${CELL_Y0 + row * CELL_PITCH}px`;
  el.style.width = `${CELL_SIZE}px`;
  el.style.height = `${CELL_SIZE}px`;
  cellsHost.appendChild(el);
  cellEls.push(el);
});

// ── 赔率提示灯 ──
const rateRow = document.getElementById("rateRow")!;
const rateEls: { sym: SymbolId; img: HTMLImageElement; name: string }[] = [];
RATE_HINTS.forEach((h, i) => {
  const img = document.createElement("img");
  img.className = "rate-hint";
  img.src = `${IMG}${h.img}_Off.png`;
  img.draggable = false;
  img.style.left = `${337 + i * 140}px`;
  img.style.top = `947px`;
  rateRow.appendChild(img);
  rateEls.push({ sym: h.sym, img, name: h.img });
});

// ── 押注区 ──
const betRow = document.getElementById("betRow")!;
const betSegs: { update(v: number | string): void }[] = [];
const podEls: HTMLElement[] = [];
BETS.forEach((b, i) => {
  const pod = document.createElement("button");
  pod.className = "bet-pod";
  pod.title = `押 ${b.name}(赔率 ${b.odds})`;
  pod.style.left = `${181 + i * 143}px`;
  pod.style.top = `1008px`;
  pod.innerHTML = `
    <span class="odds">×${b.odds}</span>
    <div class="bet-seg"></div>
    <img class="bet-pill" src="${IMG}${PILL_IMG[b.id]}.png" alt="${b.name}" draggable="false">`;
  betRow.appendChild(pod);
  podEls.push(pod);
  betSegs.push(
    createSegDisplay(pod.querySelector<HTMLElement>(".bet-seg")!, {
      digits: 2,
      color: "#c9a6ff",
      dimColor: "rgba(255,255,255,0.05)",
    }),
  );
});

// ── LED 屏 ──
const winSeg = createSegDisplay(document.getElementById("winSeg")!, { digits: 6, color: "#4df0cf" });
const creditSeg = createSegDisplay(document.getElementById("creditSeg")!, { digits: 6, color: "#4df0cf" });

// ── 游戏实例 ──
const audio = new AudioEngine();
const mobileCredit = document.getElementById("mobileCredit")!;
const mobileWin = document.getElementById("mobileWin")!;
const mobileStake = document.getElementById("mobileStake")!;
const repeat = document.getElementById("touchRepeat") as HTMLButtonElement;
function updateMobileStake() {
  const amount = Object.values(game.bets).reduce((a, b) => a + b, 0);
  mobileStake.textContent = String(game.phase === "idle" ? amount : game.stake);
  repeat.disabled = !game.lastBets || amount > 0 || game.phase !== "idle";
}
const msgLine = document.getElementById("msgLine")!;
let arcade: Arcade;
let msgTimer = 0;

const game = new Game(audio, {
  onLight(index, trail) {
    cellEls.forEach((el, i) => {
      el.classList.toggle("lit", i === index);
      el.classList.remove("trail-1", "trail-2", "trail-3");
      const t = trail.indexOf(i);
      if (t >= 0) el.classList.add(`trail-${t + 1}`);
    });
  },
  onLand(index, prize, hits) {
    arcade.land(index, prize, hits);
  },
  onBrake() {
    arcade.brake();
  },
  onCollect(amount) {
    arcade.collect(amount);
  },
  onCredit(v) {
    creditSeg.update(v);
    mobileCredit.textContent = String(v);
  },
  onWin(v) {
    winSeg.update(v);
    mobileWin.textContent = String(v);
    arcade.count(v);
  },
  onBets(bets) {
    msgLine.classList.remove("visible");
    updateMobileStake();
    arcade.bets(bets);
    BETS.forEach((b, i) => {
      betSegs[i].update(bets[b.id]);
      podEls[i].classList.toggle("has-bet", bets[b.id] > 0);
      podEls[i].setAttribute("aria-label", `${b.name}，${b.odds} 倍，已押 ${bets[b.id]} 分`);
    });
    for (const r of rateEls) {
      r.img.src = `${IMG}${r.name}_${bets[r.sym] > 0 ? "On" : "Off"}.png`;
    }
  },
  onCenter(v) {
    arcade.roll(v);
  },
  onMessage(text, big) {
    if (big) {
      arcade.message(text);
    } else {
      msgLine.textContent = text;
      msgLine.classList.toggle("visible", !!text);
      window.clearTimeout(msgTimer);
      if (text) {
        msgTimer = window.setTimeout(() => msgLine.classList.remove("visible"), 4000);
      }
    }
  },
  onPhase(phase: Phase) {
    msgLine.classList.remove("visible");
    updateMobileStake();
    arcade.phase(phase);
    togglePanel(false);
    specialBtn.toggleAttribute("disabled", phase !== "idle" && phase !== "settle");
    lampsHost.classList.toggle("fast", phase === "spinning" || phase === "special");
    lampsHost.classList.toggle("party", phase === "settle" && game.win > game.stake);
    const gambleOn = phase === "settle";
    document.getElementById("goBtn")!.classList.toggle("glow", gambleOn);
    document.getElementById("lowBtn")!.classList.toggle("glow", gambleOn);
    document.getElementById("highBtn")!.classList.toggle("glow", gambleOn);
  },
});

creditSeg.update(game.credit);
mobileCredit.textContent = String(game.credit);
repeat.onclick = () => game.rebet();
document.getElementById("topUp")!.onclick = () => game.addCredit(100);
arcade = new Arcade(game, audio, cellEls, podEls);

// ── 胜率滑杆 ──
const winRateInput = document.getElementById("winRate") as HTMLInputElement;
const winRateVal = document.getElementById("winRateVal")!;
function showWinRate() {
  winRateVal.textContent = `${Math.round(game.winRate * 100)}%`;
}
winRateInput.value = String(Math.round(game.winRate * 100));
showWinRate();
winRateInput.addEventListener("input", () => {
  game.setWinRate(Number(winRateInput.value) / 100);
  showWinRate();
});

// ── 交互 ──
let unlocked = false;
function unlock(e: Event) {
  if (unlocked) return;
  unlocked = true;
  audio.unlock();
  if (!(e.target as Element).closest?.(".tools, #cells, #goBtn")) audio.startMusic();
}
document.addEventListener("pointerdown", unlock, { once: true, capture: true });
document.addEventListener("keydown", unlock, { once: true });

// 押注:点按 +1,长按连加
podEls.forEach((pod, i) => {
  let holdTimer = 0;
  let repeatTimer = 0;
  const id = BETS[i].id as SymbolId;
  pod.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (!game.addBet(id)) return;
    holdTimer = window.setTimeout(() => {
      repeatTimer = window.setInterval(() => {
        if (!game.addBet(id)) window.clearInterval(repeatTimer);
      }, 110);
    }, 450);
  });
  const stop = () => {
    window.clearTimeout(holdTimer);
    window.clearInterval(repeatTimer);
  };
  pod.addEventListener("pointercancel", stop);
  pod.addEventListener("pointerup", stop);
  pod.addEventListener("pointerleave", stop);
  window.addEventListener("blur", stop);
  pod.addEventListener("click", e => {
    if (e.detail === 0) game.addBet(id);
  });
});

// 图片按钮的按下/松开声
for (const btn of Array.from(app.querySelectorAll<HTMLButtonElement>(".img-btn"))) {
  btn.addEventListener("pointerdown", () => audio.buttonDown());
}

document.getElementById("goBtn")!.addEventListener("click", () => void game.go());
document.getElementById("allBtn")!.addEventListener("click", () => game.allPlusOne());
document.getElementById("clearBtn")!.addEventListener("click", () => game.clearBets());
document.getElementById("rebetBtn")!.addEventListener("click", () => game.rebet());
document.getElementById("lowBtn")!.addEventListener("click", () => void game.gamble("low"));
document.getElementById("highBtn")!.addEventListener("click", () => void game.gamble("high"));
document.getElementById("creditBtn")!.addEventListener("click", () => game.addCredit(100));
document.getElementById("winBtn")!.addEventListener("click", () => game.collectWin(true));

// 音量循环:60% → 30% → 静音 → 100%
const soundBtn = document.getElementById("soundBtn")!;
const volumes = [0.3, 0, 1, 0.6];
let volIdx = -1;
soundBtn.addEventListener("click", () => {
  volIdx = (volIdx + 1) % volumes.length;
  audio.setVolume(volumes[volIdx]);
  soundBtn.textContent = volumes[volIdx] ? `音量 ${Math.round(volumes[volIdx]*100)}%` : "静音";
});

// 键盘:空格 GO,A 全押,C 退注,R 复押,1~8 押注,←→ 比倍
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") togglePanel(false);
  if (e.target instanceof HTMLInputElement || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.repeat) return;
  switch (e.key) {
    case " ":
      e.preventDefault();
      void game.go();
      break;
    case "a":
    case "A":
      game.allPlusOne();
      break;
    case "c":
    case "C":
      game.clearBets();
      break;
    case "r":
    case "R":
      game.rebet();
      break;
    case "ArrowLeft":
      void game.gamble("low");
      break;
    case "ArrowRight":
      void game.gamble("high");
      break;
    default: {
      const n = Number(e.key);
      if (n >= 1 && n <= 8) game.addBet(BETS[n - 1].id as SymbolId);
    }
  }
});

// 手机上只缩放棋盘，原来的水果键移到独立操作区，旋转时保留同一局。
const stage = document.getElementById("stage")!;
const playfield = document.getElementById("playfield")!;
const actions = document.querySelector(".touch-actions")!;
const mobile = matchMedia("(max-width: 700px), (max-height: 540px) and (max-width: 1100px), (pointer: coarse) and (max-width: 1024px)");
function layout() {
  app.classList.toggle("mobile", mobile.matches);
  if (mobile.matches) {
    actions.before(betRow);
    document.getElementById("touchHint")!.before(msgLine);
  } else {
    stage.append(betRow, msgLine);
  }
  fit();
}
function fit() {
  const {clientWidth: vw, clientHeight: vh} = playfield;
  if (!vw || !vh) return;
  if (mobile.matches) {
    const scale = Math.min(vw / 1100, vh / 634);
    stage.style.transform = `scale(${scale}) translate(-50%, -611px)`;
    return;
  }
  const narrow = window.matchMedia("(max-aspect-ratio: 8/5), (max-width: 1000px)").matches;
  const scale = Math.min((vw - 4) / MACHINE_W, (vh - (narrow ? 58 : 8)) / MACHINE_H);
  stage.style.transform = `scale(${scale}) translate(-50%, -50%)`;
}
mobile.addEventListener("change", layout);
new ResizeObserver(fit).observe(playfield);
layout();

// 开发调试:控制台可用 __game 直接操作
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__game = game;
}
