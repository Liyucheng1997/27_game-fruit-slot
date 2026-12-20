import type { AudioEngine } from "./audio";
import { BETS, CELLS, ODDS, type SymbolId } from "./config";
import type { Game, Phase } from "./game";

// 中屏的线框山脉和透视网格，随整机一起缩放。
export const screen = `
  <svg class="horizon" viewBox="0 0 820 348" aria-hidden="true">
    <defs>
      <linearGradient id="sunset" x2="0" y2="1">
        <stop stop-color="#ffb033"/><stop offset="1" stop-color="#ed208a"/>
      </linearGradient>
      <pattern id="stars" width="137" height="91" patternUnits="userSpaceOnUse">
        <path fill="#f3d9ff" d="M25 14h3v3h-3zM106 65h2v2h-2zM58 44h2v2h-2zM14 75h4v4h-4z"/>
      </pattern>
      <g id="peaks" stroke-linejoin="round">
        <path fill="#21135c" stroke="#ab53ff" stroke-width="3" d="M-5 149L43 113 99 173 136 153 212 213 254 192 333 238H-5Z"/>
        <path fill="#0d0a39" stroke="#5d73ed" stroke-width="2" d="M-5 213L43 113 61 203 136 153 97 238 212 213 173 238H-5Z"/>
        <path fill="none" stroke="#6b3ec9" stroke-width="2" d="M-5 149L61 203 97 238M43 113L97 238M136 153L173 238M254 192L275 238"/>
      </g>
    </defs>
    <path fill="url(#stars)" d="M0 0H820V230H0Z"/>
    <circle cx="410" cy="214" r="167" fill="url(#sunset)" opacity=".34"/>
    <path stroke="#30114d" stroke-width="7" d="M245 132h330M245 159h330M245 184h330M245 206h330M245 225h330"/>
    <use href="#peaks"/><use href="#peaks" transform="translate(820 0) scale(-1 1)"/>
    <rect y="238" width="820" height="110" fill="#100c37"/>
    <path stroke="#623ad0" stroke-width="2" d="M0 249H820M0 267H820M0 295H820M0 336H820
    ${Array.from({ length: 25 }, (_, i) => `M${410+(i-12)*34} 238 L${410+(i-12)*100} 348`).join(" ")}"/>
    <path stroke="#f682ff" stroke-width="4" d="M0 238H820"/>
  </svg>
  <div id="kicker"></div>
  <div id="headline"></div>
  <div id="hint"></div>
  <div id="meter"><span>划亮外圈</span><div>${"<i></i>".repeat(24)}</div><b></b></div>
`;

const colors = ["#54fff3", "#ffe571", "#ff72ce", "#ad97ff"];
const $ = (id: string) => document.getElementById(id)!;

export class Arcade {
  private lit = new Set<number>();
  private bars = Array.from($("meter").querySelectorAll("i"));
  private resultTimer = 0;
  private special = "";
  private hits = 0;
  private dice = "00";
  private countFrom = 0;
  private previous: Phase = "idle";
  private reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private game: Game, private audio: AudioEngine, private cells: HTMLElement[], private pods: HTMLElement[]) {
    const motion = $("motionBtn");
    const setMotion = (reduced: boolean) => {
      this.reduced = reduced;
      $("app").classList.toggle("calm", reduced);
      motion.textContent = reduced ? "轻动效" : "全动效";
      motion.setAttribute("aria-pressed", String(!reduced));
      if (reduced) $("effects").replaceChildren();
    };
    setMotion(this.reduced);
    $("stage").dataset.phase = "idle";
    motion.onclick = () => setMotion(!this.reduced);
    $("touchGo").onclick = () => void game.go();
    $("touchLeft").onclick = () => game.phase === "settle" ? void game.gamble("low") : game.clearBets();
    $("touchRight").onclick = () => game.phase === "settle" ? void game.gamble("high") : game.allPlusOne();
    this.touchKeys("idle");
    cells.forEach((cell, i) => cell.style.setProperty("--neon", colors[i % colors.length]));
    this.bindSwipe();
    this.idle();
  }

  private touchKeys(phase: Phase) {
    const settle = phase === "settle";
    const busy = phase === "gamble" || phase === "special";
    $("touchGo").textContent = settle ? "领取" : phase === "spinning" ? "急停" : busy ? "开奖中" : "GO";
    $("touchGo").toggleAttribute("disabled", busy);
    $("touchLeft").textContent = settle ? "1 ~ 6" : "退注";
    $("touchRight").textContent = settle ? "8 ~ 13" : "全押 +1";
    for (const id of ["touchLeft", "touchRight"]) {
      $(id).toggleAttribute("disabled", !settle && phase !== "idle");
    }
  }

  private show(top: string, value: string, hint: string, meter = false) {
    clearTimeout(this.resultTimer);
    $("kicker").textContent = top;
    $("headline").textContent = value;
    $("headline").classList.toggle("compact", value.length > 6);
    $("hint").textContent = hint;
    $("touchHint").textContent = meter && value === "READY" ? "点按水果 +1，长按连加" : hint;
    $("screenOverlay").classList.toggle("meter-on", meter);
    if (meter) {
      this.bars.forEach((bar, i) => bar.classList.toggle("full", i < this.lit.size));
      $("meter").querySelector("b")!.textContent = `${this.lit.size}/24`;
    }
  }

  private idle() {
    const stake = Object.values(this.game.bets).reduce((a,b) => a+b, 0);
    this.show(stake ? `已押 ${stake} 分` : "水果街机", "READY",
      stake ? "按 GO 开始  ·  可退注" : "点下方水果押分  ·  按 GO 开始", true);
  }

  private briefly(top: string, value: string, sub: string) {
    this.show(top, value, sub);
    this.resultTimer = window.setTimeout(() => this.idle(), 1600);
  }

  bets(bets: Record<SymbolId, number>) {
    if (this.game.phase !== "idle") return;
    this.idle();
    BETS.forEach((b, i) => {
      const pod = this.pods[i];
      if (bets[b.id] > Number(pod.dataset.bet || 0)) {
        this.pop(pod.querySelector("img")!);
        const rect = pod.getBoundingClientRect();
        const stage = $("stage").getBoundingClientRect();
        const scale = stage.width / $("stage").offsetWidth;
        this.burst((rect.left + rect.width / 2 - stage.left) / scale,
          (rect.top + rect.height * 0.65 - stage.top) / scale, 5);
      }
      pod.dataset.bet = String(bets[b.id]);
    });
  }

  roll(value: string) {
    this.dice = value;
    $("headline").textContent = value;
  }

  count(win: number) {
    if (win > this.countFrom && (this.game.phase === "spinning" || this.game.phase === "special")) {
      $("headline").textContent = String(win - this.countFrom);
    }
  }

  phase(phase: Phase) {
    const last = this.previous;
    this.previous = phase;
    this.touchKeys(phase);
    $("stage").dataset.phase = phase;
    if (phase === "spinning" || phase === "idle") {
      this.cells.forEach(c => {
        c.getAnimations().forEach(animation => animation.cancel());
        c.classList.remove("lit", "hit-cell", "trail-1", "trail-2", "trail-3");
      });
    }
    if (phase === "spinning") {
      this.special = "";
      this.hits = 0;
      this.pods.forEach(p => p.dataset.bet = "0");
      this.show(`本局 ${this.game.stake} 分`, "GO!", "再按 GO 或空格急停");
      $("touchHint").textContent = "点击急停可以提前停下";
      this.pop($("headline"));
    } else if (phase === "gamble") {
      this.show("比倍", "00", "1 ~ 6  /  8 ~ 13");
    } else if (phase === "settle") {
      const net = this.game.win - this.game.stake;
      const title = last === "gamble" ? `${this.dice} 猜中翻倍` : this.hits > 1 ? `${this.hits} 格命中` : "本局返还";
      this.show(`${title}  ·  净得 ${net > 0 ? "+" : ""}${net}`, String(this.game.win), "GO 领取  ·  选 1~6 或 8~13 比倍");
      $("touchHint").textContent = "领取积分，或选两侧数字比倍";
      this.pop($("headline"));
      if (net > 0) this.celebrate(net >= 30 || this.hits > 2);
    } else if (phase === "idle") {
      if (last === "settle") this.idle();
      else if (last === "gamble") this.briefly(this.dice === "07" ? "7 通吃" : "未猜中", this.dice, "本局奖金归零");
      else this.briefly(this.special || "本局结束", "未命中", "可以随手划亮外圈");
    }
  }

  message(text: string) {
    if (this.game.phase === "special") {
      this.special = text.replace("!", "");
      this.show("特殊玩法", this.special, this.special === "吞灯" ? "本次没有奖励" : "跑灯继续");
      this.pop($("headline"));
    }
  }

  brake() {
    this.show("急停", "STOP!", "落点已锁定");
    $("touchGo").toggleAttribute("disabled", true);
    this.pop($("goBtn"));
  }

  collect(amount: number) {
    this.briefly("已入账", String(amount), `当前积分  ${this.game.credit}`);
    const mobile = $("app").classList.contains("mobile");
    this.pop($(mobile ? "mobileCredit" : "creditSeg"));
    if (amount > this.game.stake) this.burst(mobile ? 390 : 535, mobile ? 320 : 180, 16, true);
  }

  land(index: number, prize: number, hits: number) {
    $("touchGo").toggleAttribute("disabled", true);
    $("touchGo").textContent = "开奖中";
    const cell = this.cells[index];
    const def = CELLS[index];
    this.hits = hits;
    this.countFrom = this.game.win;
    this.pop(cell);
    if (def.sym === "tree") {
      this.show(this.special || "奖励树", "★", "特殊格");
      return;
    }
    const fruit = BETS.find(b => b.id === def.sym)!;
    const mult = (def.odds ?? ODDS[def.sym]) * def.mult;
    const label = `${fruit.name} ×${mult}`;
    this.show(this.special ? `${this.special}  ·  ${label}` : label,
      prize ? "0" : "未押中", this.special ? `命中 ${hits} 格  ·  累计 ${this.game.win + prize} 分` : prize ? "本格返还" : "本格未押分");
    if (!prize) return;
    cell.classList.add("hit-cell");
    this.pop($("headline"));
    this.pop(this.pods[BETS.indexOf(fruit)].querySelector("img")!);
    this.burst(cell.offsetLeft + 57, cell.offsetTop + 57, 14);
  }

  private pop(el: HTMLElement) {
    if (this.reduced) return;
    el.animate([{scale: "0.91"}, {scale: "1.1", offset: 0.38}, {scale: "1"}], { duration: 245, easing: "ease-out" });
  }

  private burst(x: number, y: number, count: number, coins = false, fireworks = false) {
    if (this.reduced) return;
    const host = $("effects");
    for (let i = 0; i < count && host.childElementCount < 110; i++) {
      const el = document.createElement("i");
      el.className = coins ? "coin" : "spark";
      el.style.cssText = `left:${x}px;top:${y}px;background-color:${colors[i % 4]}`;
      host.appendChild(el);
      const angle = (i + Math.random()) * Math.PI * 2 / count;
      const distance = (fireworks ? 400 : coins ? 310 : 140) * (0.45 + Math.random() * 0.55);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance - (coins ? 190 : 35);
      const frames = Array.from({length: 9}, (_, j) => {
        const t = j / 8;
        const fall = (coins ? 710 : 85) * t * t;
        return {
          transform: `translate(${dx*t}px,${dy*t+fall}px) rotate(${t*450}deg) scaleX(${coins ? 0.35 + 0.65*Math.abs(Math.cos(t*10+i)) : 1-t})`,
          opacity: Math.min(1, (1-t)*3)
        };
      });
      el.animate(frames, { duration: (coins || fireworks ? 920 : 360) + Math.random()*220 }).onfinish = () => el.remove();
    }
  }

  private celebrate(big: boolean, coins = true) {
    $("effects").replaceChildren();
    this.burst(380, 540, big ? 30 : 9, coins, !coins);
    this.burst(1117, 540, big ? 30 : 9, coins, !coins);
    if (!big || this.reduced) return;
    this.cells.forEach((cell, i) => cell.animate(
      [{background: "var(--neon)", opacity: .8}, {background: "transparent", opacity: 1}],
      {duration: 380, delay: Math.min(i, 24-i)*32}
    ));
  }

  private touch(index: number) {
    if (this.game.phase !== "idle" || this.lit.has(index)) return;
    const cell = this.cells[index];
    this.audio.chime(this.lit.size);
    this.lit.add(index);
    cell.classList.add("touched");
    this.pop(cell);
    this.burst(cell.offsetLeft + 57, cell.offsetTop + 57, 7);
    this.show("指尖奏乐", String(this.lit.size).padStart(2, "0"), "滑过还没亮的水果  ·  不扣分", true);
    if (this.lit.size !== this.cells.length) return;
    this.lit.clear();
    this.cells.forEach(c => c.classList.remove("touched"));
    this.audio.flourish();
    this.briefly("24 格全亮", "PERFECT", "随时再划一圈");
    this.celebrate(true, false);
  }

  private bindSwipe() {
    const host = $("cells");
    let pointer = -1;
    let x = 0, y = 0;
    const trace = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      const rect = host.getBoundingClientRect();
      const scale = rect.width / host.offsetWidth;
      const dx = e.clientX - x, dy = e.clientY - y;
      // 快速划过时补采样，防止一次跨过几格。
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (48 * scale)));
      for (let i = 1; i <= steps; i++) {
        const px = (x + dx*i/steps - rect.left) / scale;
        const py = (y + dy*i/steps - rect.top) / scale;
        const index = this.cells.findIndex(c => Math.abs(c.offsetLeft+57-px) <= 59 && Math.abs(c.offsetTop+57-py) <= 59);
        if (index >= 0) this.touch(index);
        if (!this.lit.size) { pointer = -1; break; }
      }
      x = e.clientX;
      y = e.clientY;
    };
    host.onpointerdown = e => {
      if (pointer !== -1 || e.button !== 0 || this.game.phase !== "idle") return;
      pointer = e.pointerId;
      host.setPointerCapture(pointer);
      x = e.clientX;
      y = e.clientY;
      trace(e);
    };
    host.onpointermove = trace;
    host.onlostpointercapture = e => { if (pointer === e.pointerId) pointer = -1; };
  }
}
