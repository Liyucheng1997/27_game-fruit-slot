import "./styles.css";
import { BETS, CELLS, ODDS_STRIP, type SymbolId } from "./config";
import { ICONS, pillIcon } from "./icons";
import { createSegDisplay } from "./sevenseg";
import { AudioEngine } from "./audio";
import { Game, type Phase } from "./game";

const app = document.getElementById("app")!;

// ── 棋盘格位 → CSS Grid 坐标(顺时针 24 格) ──
function cellPos(i: number): { row: number; col: number } {
  if (i <= 8) return { row: 1, col: i + 1 };
  if (i <= 11) return { row: i - 7, col: 9 };
  if (i <= 20) return { row: 5, col: 9 - (i - 12) };
  return { row: 4 - (i - 21), col: 1 };
}

// ── 中央屏幕的装饰画(SVG,若 public/center.jpg 存在则显示图片) ──
const screenArt = `
<svg viewBox="0 0 700 430" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2b2350"/><stop offset="0.6" stop-color="#4a3a78"/><stop offset="1" stop-color="#1e1838"/>
    </linearGradient>
    <radialGradient id="moon" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fff7d8"/><stop offset="0.7" stop-color="#f0dc9a"/><stop offset="1" stop-color="rgba(240,220,154,0)"/>
    </radialGradient>
    <linearGradient id="snake" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#e8e0f5"/><stop offset="1" stop-color="#9a86c8"/>
    </linearGradient>
  </defs>
  <rect width="700" height="430" fill="url(#sky)"/>
  <circle cx="560" cy="80" r="70" fill="url(#moon)" opacity="0.8"/>
  <g fill="#241d44">
    <ellipse cx="90" cy="120" rx="70" ry="90"/><rect x="82" y="150" width="16" height="160"/>
    <ellipse cx="230" cy="90" rx="60" ry="80"/><rect x="222" y="120" width="16" height="200"/>
    <ellipse cx="480" cy="110" rx="65" ry="85"/><rect x="472" y="140" width="16" height="180"/>
    <ellipse cx="630" cy="140" rx="55" ry="75"/><rect x="622" y="170" width="16" height="150"/>
  </g>
  <path d="M-20 330 C120 300 260 350 380 320 C500 292 620 340 720 315 L720 430 L-20 430 Z" fill="#191338"/>
  <path d="M60 300 C180 180 360 150 470 210 C560 258 540 330 430 330 C330 330 300 260 380 240 C440 226 500 260 470 300"
    fill="none" stroke="url(#snake)" stroke-width="34" stroke-linecap="round" opacity="0.9"/>
  <circle cx="72" cy="296" r="24" fill="url(#snake)"/>
  <circle cx="64" cy="290" r="4" fill="#3a2a5a"/>
  <circle cx="250" cy="345" r="18" fill="#e8302e" stroke="#8a1414" stroke-width="2"/>
  <path d="M250 328 C251 322 254 319 258 318" stroke="#5b3a17" stroke-width="3" fill="none"/>
  <g fill="#fff">
    <circle cx="140" cy="60" r="2"/><circle cx="320" cy="40" r="2.5"/><circle cx="420" cy="70" r="2"/>
    <circle cx="620" cy="40" r="2"/><circle cx="60" cy="200" r="2"/><circle cx="660" cy="230" r="2"/>
  </g>
</svg>`;

// ── DOM 结构 ──
app.innerHTML = `
<div id="stage">
  <div id="machine">
    <div class="crown">
      <div class="crown-fin left"></div>
      <div class="crown-inset"></div>
      <div class="crown-fin right"></div>
      <button class="sound-btn" id="soundBtn" title="音量">🔊</button>
    </div>

    <div class="score-row">
      <div class="score-group">
        <button class="score-label" id="winBtn">WIN</button>
        <div class="led-frame pink"><div class="led-window" id="winSeg"></div></div>
      </div>
      <div class="score-group">
        <div class="led-frame teal"><div class="led-window" id="creditSeg"></div></div>
        <button class="score-label" id="creditBtn">CREDIT</button>
      </div>
    </div>

    <div class="neon-strip"></div>

    <div class="board-frame">
      <div class="board" id="board">
        <div class="screen">
          <div class="screen-art">${screenArt}</div>
          <img class="screen-img" src="center.jpg" alt="">
          <div class="jp-badge">JP</div>
          <div class="msg-line" id="msgLine"></div>
          <div class="counter-frame"><div class="counter" id="counterSeg"></div></div>
          <div class="announce" id="announce"></div>
        </div>
      </div>
    </div>

    <div class="odds-row" id="oddsRow"></div>

    <div class="bet-row" id="betRow"></div>

    <div class="deck">
      <div class="deck-left">
        <button class="arrow-btn" id="clearBtn" title="退注(清空押注)">
          <svg viewBox="0 0 100 100"><defs><linearGradient id="agl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ef0dc"/><stop offset="1" stop-color="#1fa98c"/></linearGradient></defs><path d="M78 15 L38 50 L78 85 L62 85 L22 50 L62 15 Z" fill="url(#agl)"/></svg>
        </button>
        <button class="arrow-btn" id="rebetBtn" title="复押上一局">
          <svg viewBox="0 0 100 100"><defs><linearGradient id="agr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ef0dc"/><stop offset="1" stop-color="#1fa98c"/></linearGradient></defs><path d="M22 15 L62 50 L22 85 L38 85 L78 50 L38 15 Z" fill="url(#agr)"/></svg>
        </button>
      </div>
      <button class="go-btn" id="goBtn">GO</button>
      <div class="deck-right">
        <div class="guess-col">
          <button class="guess-btn" id="lowBtn">1~6</button>
          <button class="guess-btn" id="highBtn">8~13</button>
        </div>
        <button class="all-btn" id="allBtn">ALL<br>+1</button>
      </div>
    </div>

    <div class="spark s1"></div><div class="spark s2"></div><div class="spark s3"></div>
    <div class="spark s4"></div><div class="spark s5"></div><div class="spark s6"></div>
  </div>
</div>`;

// 自定义中央图:加载失败就隐藏,露出 SVG 装饰画
const screenImg = app.querySelector<HTMLImageElement>(".screen-img")!;
screenImg.addEventListener("error", () => screenImg.remove());

// ── 生成 24 格 ──
const board = document.getElementById("board")!;
const cellEls: HTMLElement[] = [];
CELLS.forEach((cell, i) => {
  const { row, col } = cellPos(i);
  const el = document.createElement("div");
  el.className = "cell" + (cell.icon === "tree" ? " cell-tree" : "");
  el.style.gridRow = String(row);
  el.style.gridColumn = String(col);
  el.innerHTML = `<div class="cell-icon">${ICONS[cell.icon]()}</div>${
    cell.tag ? `<div class="cell-tag">${cell.tag}</div>` : ""
  }`;
  board.appendChild(el);
  cellEls.push(el);
});

// ── 赔率横条 ──
const oddsRow = document.getElementById("oddsRow")!;
ODDS_STRIP.forEach((v, i) => {
  const el = document.createElement("div");
  el.className = "odds-tile" + (i === 0 || i === ODDS_STRIP.length - 1 ? " big" : "");
  el.textContent = String(v);
  oddsRow.appendChild(el);
});

// ── 押注区 ──
const betRow = document.getElementById("betRow")!;
const betSegs: { update(v: number | string): void }[] = [];
const podEls: HTMLElement[] = [];
BETS.forEach((b) => {
  const pod = document.createElement("button");
  pod.className = "bet-pod";
  pod.innerHTML = `
    <div class="bet-led"><div class="bet-seg"></div></div>
    <div class="bet-pill" style="background:${b.pill}"><div class="bet-pill-icon">${pillIcon(b.id)}</div></div>`;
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
const counterSeg = createSegDisplay(document.getElementById("counterSeg")!, {
  digits: 2,
  color: "#ffb63a",
  dimColor: "rgba(255,180,60,0.08)",
});

// ── 游戏实例 ──
const audio = new AudioEngine();
const msgLine = document.getElementById("msgLine")!;
const announce = document.getElementById("announce")!;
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
  onCellWin(index) {
    const el = cellEls[index];
    el.classList.remove("win-flash");
    void el.offsetWidth; // 重启动画
    el.classList.add("win-flash");
  },
  onCredit(v) {
    creditSeg.update(v);
  },
  onWin(v) {
    winSeg.update(v);
  },
  onBets(bets) {
    BETS.forEach((b, i) => {
      betSegs[i].update(bets[b.id]);
      podEls[i].classList.toggle("has-bet", bets[b.id] > 0);
    });
  },
  onCenter(v) {
    counterSeg.update(v);
  },
  onMessage(text, big) {
    if (big) {
      announce.textContent = text;
      announce.classList.remove("show");
      void announce.offsetWidth;
      announce.classList.add("show");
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
    document.getElementById("goBtn")!.classList.toggle("glow", phase === "settle");
    const gambleOn = phase === "settle";
    document.getElementById("lowBtn")!.classList.toggle("glow", gambleOn);
    document.getElementById("highBtn")!.classList.toggle("glow", gambleOn);
  },
});

creditSeg.update(game.credit);
counterSeg.update("00");

// ── 交互 ──
function unlock() {
  audio.unlock();
}
document.addEventListener("pointerdown", unlock, { once: true });
document.addEventListener("keydown", unlock, { once: true });

// 押注:点按 +1,长按连加
podEls.forEach((pod, i) => {
  let holdTimer = 0;
  let repeatTimer = 0;
  const id = BETS[i].id as SymbolId;
  pod.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    game.addBet(id);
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
  pod.addEventListener("pointerup", stop);
  pod.addEventListener("pointerleave", stop);
});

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
  soundBtn.textContent = volumes[volIdx] === 0 ? "🔇" : volumes[volIdx] < 0.5 ? "🔉" : "🔊";
});

// 键盘:空格 GO,A 全押,C 退注,R 复押,1~8 押注,←→ 比倍
document.addEventListener("keydown", (e) => {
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

// ── 自适应缩放 ──
const stage = document.getElementById("stage")!;
function fit() {
  const w = 990;
  const h = 1130;
  const vw = Math.max(window.innerWidth, document.documentElement.clientWidth || 0);
  const vh = Math.max(window.innerHeight, document.documentElement.clientHeight || 0);
  if (vw === 0 || vh === 0) {
    window.setTimeout(fit, 120);
    return;
  }
  stage.style.transform = `scale(${Math.min(vw / w, vh / h)})`;
}
window.addEventListener("resize", fit);
window.addEventListener("load", fit);
fit();

// 开发调试:控制台可用 __game 直接操作
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__game = game;
}
