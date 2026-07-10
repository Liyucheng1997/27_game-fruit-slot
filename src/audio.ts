// Web Audio 合成:街机音效 + 结算时的原创怀旧“和弦铃声”旋律。
// 如果 public/music/ 下放了 ring1.mp3 / ring2.mp3 / ring3.mp3,会优先播放你自己的歌。

type Note = [midi: number, beats: number]; // midi 0 = 休止

function mtof(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// ── 三段原创小旋律,慢板伤感调式,模仿 2000 年代和弦铃声的味道 ──
// (原创写就,不是任何已有歌曲的旋律)

// 《旧街灯》 A 小调,缓慢下行的叹息句
const MELODY_A: Note[] = [
  [76, 1], [79, 1], [81, 1.5], [79, 0.5], [76, 1], [74, 1],
  [72, 2], [0, 0.5], [72, 0.5], [74, 1], [76, 1.5], [74, 0.5],
  [72, 1], [69, 1], [67, 2.5], [0, 0.5],
  [64, 1], [67, 1], [69, 1.5], [72, 0.5], [69, 1], [67, 1], [69, 3],
];

// 《晚风》 D 小调五声,起伏摇曳
const MELODY_B: Note[] = [
  [69, 1], [72, 1], [74, 2], [74, 1], [77, 1], [74, 1], [72, 1],
  [69, 2], [0, 0.5], [67, 0.5], [69, 1], [72, 1], [69, 1], [65, 1],
  [62, 2.5], [0, 0.5], [65, 1], [67, 1], [69, 1], [72, 1], [74, 1], [72, 1], [74, 3],
];

// 《夏夜游戏厅》 C 大调,亮一点的收尾句
const MELODY_C: Note[] = [
  [72, 0.5], [76, 0.5], [79, 1], [76, 1], [79, 1], [81, 2],
  [79, 1], [76, 1], [74, 1], [72, 2], [0, 0.5],
  [69, 0.5], [72, 0.5], [74, 1], [76, 1], [74, 1], [72, 1], [67, 1], [72, 3],
];

const MELODIES = [MELODY_A, MELODY_B, MELODY_C];

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ringFiles: (HTMLAudioElement | null)[] = [];
  private currentRing: HTMLAudioElement | null = null;
  volume = 0.6;

  constructor() {
    // 探测用户自备铃声
    for (let i = 1; i <= 3; i++) {
      const el = new Audio();
      el.preload = "auto";
      let ok: HTMLAudioElement | null = null;
      el.addEventListener("canplaythrough", () => {
        this.ringFiles[i - 1] = el;
      });
      el.addEventListener("error", () => {
        this.ringFiles[i - 1] = null;
      });
      el.src = `music/ring${i}.mp3`;
      this.ringFiles.push(ok);
    }
  }

  /** 必须在用户手势里调用 */
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
  }

  private tone(
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType = "square",
    gain = 0.15,
    slide = 0,
  ) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // ── 基础音效 ──

  /** 跑灯滴答 */
  tick() {
    this.tone(1400, 0, 0.045, "square", 0.07);
  }

  /** 加注 */
  bet() {
    this.tone(760, 0, 0.07, "square", 0.11);
    this.tone(1140, 0.05, 0.06, "square", 0.08);
  }

  /** 全押 */
  allBet() {
    for (let i = 0; i < 4; i++) this.tone(600 + i * 160, i * 0.045, 0.06, "square", 0.09);
  }

  /** 无效操作 */
  deny() {
    this.tone(180, 0, 0.15, "square", 0.12, -60);
  }

  /** 落点定格 */
  land() {
    this.tone(880, 0, 0.1, "square", 0.14);
    this.tone(1320, 0.08, 0.16, "square", 0.12);
  }

  /** 计分进账(逐声金币) */
  coin(i = 0) {
    this.tone(1568, i * 0.001, 0.09, "square", 0.09);
    this.tone(2093, 0.045, 0.12, "sine", 0.1);
  }

  /** 中奖小号角 */
  winFanfare() {
    const seq = [523, 659, 784, 1047];
    seq.forEach((f, i) => this.tone(f, i * 0.09, 0.14, "square", 0.13));
    this.tone(1047, 0.36, 0.4, "triangle", 0.12);
  }

  /** 特殊玩法宣告(大三元/开火车/大满贯) */
  specialFanfare() {
    const seq = [392, 523, 659, 784, 1047, 1319];
    seq.forEach((f, i) => {
      this.tone(f, i * 0.08, 0.16, "square", 0.14);
      this.tone(f / 2, i * 0.08, 0.16, "triangle", 0.1);
    });
    this.tone(1568, 0.5, 0.5, "square", 0.12);
  }

  /** 送灯 */
  treeBonus() {
    for (let i = 0; i < 6; i++) this.tone(880 + i * 130, i * 0.06, 0.09, "triangle", 0.12);
  }

  /** 骰子滚动声(一步) */
  diceTick() {
    this.tone(500 + Math.random() * 900, 0, 0.04, "square", 0.07);
  }

  /** 比倍赢 */
  gambleWin() {
    [659, 831, 988, 1319].forEach((f, i) => this.tone(f, i * 0.07, 0.12, "square", 0.13));
  }

  /** 比倍输 */
  gambleLose() {
    this.tone(330, 0, 0.25, "sawtooth", 0.12, -120);
    this.tone(165, 0.2, 0.4, "sawtooth", 0.12, -60);
  }

  /** 开火车汽笛 */
  trainWhistle() {
    this.tone(622, 0, 0.5, "square", 0.1);
    this.tone(740, 0, 0.5, "square", 0.1);
    this.tone(622, 0.6, 0.8, "square", 0.1);
    this.tone(740, 0.6, 0.8, "square", 0.1);
  }

  // ── 结算铃声 ──

  /**
   * 每轮结束的怀旧铃声。优先播用户放在 public/music/ringN.mp3 的歌,
   * 否则播放内置原创和弦铃声旋律。
   */
  playRingtone() {
    this.stopRingtone();
    const files = this.ringFiles.filter((f): f is HTMLAudioElement => !!f);
    if (files.length > 0) {
      const el = files[Math.floor(Math.random() * files.length)];
      el.currentTime = 0;
      el.volume = Math.min(1, this.volume + 0.2);
      void el.play();
      this.currentRing = el;
      // 只放 12 秒片段
      window.setTimeout(() => {
        if (this.currentRing === el) this.fadeOutRing();
      }, 12000);
      return;
    }
    if (!this.ctx) return;
    const melody = MELODIES[Math.floor(Math.random() * MELODIES.length)];
    const beat = 0.32; // 慢板
    let t = 0.05;
    for (const [midi, beats] of melody) {
      const dur = beats * beat;
      if (midi > 0) {
        const f = mtof(midi);
        // 主旋律:三角波(和弦铃声主音色)
        this.tone(f, t, dur * 0.92, "triangle", 0.16);
        // 高八度轻微方波泛音,像老式蜂鸣器
        this.tone(f * 2, t, dur * 0.8, "square", 0.03);
        // 低八度铺底
        this.tone(f / 2, t, dur * 0.95, "sine", 0.07);
      }
      t += dur;
    }
  }

  stopRingtone() {
    if (this.currentRing) {
      this.currentRing.pause();
      this.currentRing = null;
    }
  }

  private fadeOutRing() {
    const el = this.currentRing;
    if (!el) return;
    const step = () => {
      if (el.volume > 0.05) {
        el.volume = Math.max(0, el.volume - 0.08);
        window.setTimeout(step, 100);
      } else {
        el.pause();
        if (this.currentRing === el) this.currentRing = null;
      }
    };
    step();
  }
}
