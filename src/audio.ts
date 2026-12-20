// 音效引擎:播放《老虎机少女》街机模式的原版采样(public/arcade/sfx/*.wav)。
// 中奖后随机播放原版 46 首中奖歌曲(public/arcade/music/*.mp3,清单在 songs.json),
// 一直放到下一次 GO;若 public/music/ 下放了 ring1.mp3 / ring2.mp3 / ring3.mp3,也会加入随机池。

import type { SymbolId, SpecialKind } from "./config";

const SFX_DIR = "arcade/sfx/";
const MUSIC_DIR = "arcade/music/";

/** 所有采样名(对应 public/arcade/sfx/<name>.wav) */
const SFX = [
  "bet1", "bet2", "bet3", "bet4", "bet5", "bet6", "bet7", "bet8",
  "allbet", "deny", "tick", "spin_start", "spin_mid", "spin_end", "land",
  "score", "ding", "congrats", "tree",
  "win_apple", "win_orange", "win_mango", "win_melon", "win_bell", "win_star", "win_seven", "win_bar",
  "big_three", "grand_slam", "small_slam", "small_three", "train", "train_whistle", "train_music",
  "dice_roll", "gamble_win", "gamble_win2", "gamble_lose", "gamble_lose2",
  "btn_down", "btn_up", "start_music", "big_four", "flowers", "long_beep",
] as const;
type SfxName = (typeof SFX)[number];

const WIN_SFX: Record<SymbolId, SfxName> = {
  apple: "win_apple",
  orange: "win_orange",
  mango: "win_mango",
  melon: "win_melon",
  bell: "win_bell",
  star: "win_star",
  seven: "win_seven",
  bar: "win_bar",
};

interface Handle {
  stop(): void;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers = new Map<SfxName, AudioBuffer>();
  private loading = new Map<SfxName, Promise<AudioBuffer | null>>();
  private ringFiles: (HTMLAudioElement | null)[] = [];
  private songs: string[] = [];
  private lastSong = -1;
  private currentRing: HTMLAudioElement | null = null;
  private trainLoop: Handle | null = null;
  private spinLoop: Handle | null = null;
  private intro?: Handle;
  private spinIntro?: Handle;
  private lastTick = 0;
  volume = 0.6;

  constructor() {
    // 原版中奖歌曲清单
    fetch(`${MUSIC_DIR}songs.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list: unknown) => {
        if (Array.isArray(list)) this.songs = list.filter((x): x is string => typeof x === "string");
      })
      .catch(() => {});
    // 探测用户自备铃声
    for (let i = 1; i <= 3; i++) {
      const el = new Audio();
      el.preload = "auto";
      el.addEventListener("canplaythrough", () => {
        this.ringFiles[i - 1] = el;
      });
      el.addEventListener("error", () => {
        this.ringFiles[i - 1] = null;
      });
      el.src = `music/ring${i}.mp3`;
      this.ringFiles.push(null);
    }
  }

  /** 必须在用户手势里调用 */
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      // 预载全部采样
      for (const n of SFX) void this.load(n);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
    if (this.currentRing) this.currentRing.volume = this.songVolume();
  }

  private songVolume() {
    return Math.min(1, this.volume * 1.3);
  }

  private load(name: SfxName): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(name);
    if (cached) return Promise.resolve(cached);
    let p = this.loading.get(name);
    if (!p) {
      p = fetch(`${SFX_DIR}${name}.wav`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
        .then((ab) => this.ctx!.decodeAudioData(ab))
        .then((buf) => {
          this.buffers.set(name, buf);
          return buf;
        })
        .catch(() => null);
      this.loading.set(name, p);
    }
    return p;
  }

  /** 播放一个采样;已加载的立即播,未加载的加载完再播(delay 秒后开始) */
  private play(name: SfxName, gain = 1, loop = false, delay = 0): Handle {
    if (!this.ctx || !this.master) return { stop() {} };
    let src: AudioBufferSourceNode | null = null;
    let stopped = false;
    const start = (buf: AudioBuffer) => {
      if (stopped || !this.ctx || !this.master) return;
      src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = loop;
      const g = this.ctx.createGain();
      g.gain.value = gain;
      src.connect(g).connect(this.master);
      src.start(this.ctx.currentTime + delay);
    };
    const buf = this.buffers.get(name);
    if (buf) start(buf);
    else void this.load(name).then((b) => b && start(b));
    return {
      stop: () => {
        stopped = true;
        try {
          src?.stop();
        } catch {
          /* 已结束 */
        }
      },
    };
  }

  // ── 基础音效 ──

  /** 跑灯滴答(节流,避免过密) */
  tick() {
    const now = performance.now();
    if (now - this.lastTick < 35) return;
    this.lastTick = now;
    this.play("tick", 0.55);
  }

  /** 跑灯开始:"跑动_开始"(1.7s)接上循环的"跑动_中",直到落点 */
  spinStart() {
    this.intro?.stop();
    this.spinStop();
    this.spinIntro = this.play("spin_start", 0.8);
    this.spinLoop = this.play("spin_mid", 0.8, true, 1.65);
  }

  private tone(hz: number, endHz: number, duration: number, volume: number, delay = 0) {
    if (!this.ctx || !this.master) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(hz, start);
    osc.frequency.exponentialRampToValueAtTime(endHz, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + duration);
  }

  brake() {
    this.spinStop();
    this.tone(620, 65, 0.24, 0.35);
  }

  /** 轻触水果的五声音阶，整圈时回到高八度。 */
  chime(step: number, delay = 0) {
    const note = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][step % 11];
    const hz = 329.63 * 2 ** (note / 12);
    this.tone(hz, hz, 0.41, 0.22, delay);
    this.tone(2 * hz, 2 * hz, 0.12, 0.07, delay);
    this.tone(245, 72, 0.09, 0.17, delay);
  }

  flourish() {
    [0, 2, 3, 5, 7, 8, 10].forEach((note, i) => this.chime(note, i * 0.065));
  }

  spinStop() {
    this.spinIntro?.stop();
    if (this.spinLoop) {
      this.spinLoop.stop();
      this.spinLoop = null;
    }
  }

  /** 加注:8 个符号各有自己的音高 */
  bet(index = 0) {
    this.play(`bet${Math.min(8, Math.max(1, index + 1))}` as SfxName);
  }

  /** 全押 / 复押 */
  allBet() {
    this.play("allbet");
  }

  /** 无效操作 */
  deny() {
    this.play("deny", 0.8);
  }

  /** 落点定格 */
  land() {
    this.spinStop();
    this.tone(156, 42, 0.23, 0.48);
    this.play("land");
  }

  /** 计分进账(整段计分声,只在开始滚数时叫一次) */
  coin() {
    this.play("score", 0.6);
  }

  /** 上分 */
  credit() {
    this.play("ding");
  }

  /** 中奖:按符号播放原版中奖音 */
  winFanfare(sym?: SymbolId) {
    this.play(sym ? WIN_SFX[sym] : "congrats");
  }

  /** 特殊玩法宣告 */
  specialFanfare(kind: SpecialKind) {
    const map: Record<SpecialKind, SfxName> = {
      bigThree: "big_three",
      grandSlam: "grand_slam",
      train: "train",
      bigFour: "big_four",
      smallThree: "small_three",
      smallSlam: "small_slam",
    };
    this.play(map[kind]);
  }

  /** 吞灯:原版"吃灯"音 + "真可惜啊" */
  treeEat() {
    this.play("tree");
    this.play("gamble_lose2", 1, false, 0.9);
  }

  /** 送灯:撒铃 */
  treeGive() {
    this.play("allbet");
  }

  /** 比倍开始:高音滚动 */
  diceRoll() {
    this.play("dice_roll");
  }

  /** 骰子滚动声(一步) */
  diceTick() {
    this.tick();
  }

  /** 比倍赢 */
  gambleWin() {
    this.play(Math.random() < 0.5 ? "gamble_win" : "gamble_win2");
  }

  /** 比倍输 */
  gambleLose() {
    this.play(Math.random() < 0.5 ? "gamble_lose" : "gamble_lose2");
  }

  /** 开火车:汽笛 + 循环火车音乐 */
  trainWhistle() {
    this.play("train");
    this.play("train_whistle", 1, false, 0.8);
    this.trainStop();
    this.trainLoop = this.play("train_music", 0.6, true, 1.4);
  }

  trainStop() {
    if (this.trainLoop) {
      this.trainLoop.stop();
      this.trainLoop = null;
    }
  }

  /** 按钮按下 / 松开 */
  buttonDown() {
    this.play("btn_down");
  }
  buttonUp() {
    this.play("btn_up");
  }

  /** 进入街机时的开场音乐 */
  startMusic() {
    this.intro = this.play("start_music", 0.45);
  }

  // ── 中奖歌曲 ──

  /** 是否正在放歌 */
  get songPlaying(): boolean {
    return !!this.currentRing && !this.currentRing.paused;
  }

  /**
   * 中奖后放歌:从原版 46 首里随机挑一首(不与上一首重复),整曲播放,
   * 直到 stopRingtone()(下一次 GO / 比倍输光)。用户自备 ringN.mp3 也在随机池里。
   */
  playWinSong() {
    if (this.songPlaying) return;
    this.stopRingtone();
    const pool: (string | HTMLAudioElement)[] = [
      ...this.songs.map((n) => `${MUSIC_DIR}${n}.mp3`),
      ...this.ringFiles.filter((f): f is HTMLAudioElement => !!f),
    ];
    if (pool.length === 0) return;
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === this.lastSong) idx = (idx + 1) % pool.length;
    this.lastSong = idx;
    const pick = pool[idx];
    const el = typeof pick === "string" ? new Audio(pick) : pick;
    el.currentTime = 0;
    el.volume = this.songVolume();
    void el.play().catch(() => {});
    this.currentRing = el;
  }

  /** 落袋:原版"恭喜中奖"语音;若还没在放歌就开一首 */
  playRingtone() {
    this.play("congrats");
    this.playWinSong();
  }

  /** 停歌(0.6 秒淡出) */
  stopRingtone() {
    const el = this.currentRing;
    if (!el) return;
    this.currentRing = null;
    const step = () => {
      if (el.volume > 0.08) {
        el.volume = Math.max(0, el.volume - 0.12);
        window.setTimeout(step, 60);
      } else {
        el.pause();
      }
    };
    step();
  }
}
