export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume = 1.4;
  private hum: OscillatorNode | null = null;
  private humGain: GainNode | null = null;

  async init(): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.ensureOutput();
    }
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    this.ensureHum();
  }

  setMuted(muted: boolean): void {
    this.setVolume(muted ? 0 : 1);
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(2.2, volume));
    if (!this.ctx) return;
    this.ensureOutput();
    this.masterGain?.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
  }

  getVolume(): number {
    return this.volume;
  }

  playButton(): void {
    this.sequence([260, 420], 0.035, "square", 0.05);
  }

  playBet(): void {
    this.sequence([660, 990], 0.045, "triangle", 0.06);
  }

  playSpinStart(): void {
    this.sequence([150, 210, 300], 0.08, "sawtooth", 0.055);
  }

  playTick(speed: number): void {
    const freq = 460 + Math.min(1, speed) * 420;
    this.tone(freq, 0.025, "square", 0.032);
  }

  playSlowTick(): void {
    this.tone(220, 0.065, "square", 0.045);
  }

  playStop(): void {
    this.sequence([360, 180], 0.075, "triangle", 0.07);
  }

  playWin(amount: number): void {
    const notes = amount >= 500 ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 988];
    this.sequence(notes, 0.09, "triangle", 0.085);
  }

  playLose(): void {
    this.sequence([260, 190, 140], 0.11, "sawtooth", 0.045);
  }

  playJackpot(): void {
    this.sequence([392, 523, 659, 784, 1046, 1318, 1568], 0.09, "triangle", 0.1);
    this.noiseBurst(0.25, 0.055);
  }

  playBigThree(): void {
    this.sequence([330, 440, 550, 660, 825], 0.105, "square", 0.085);
    this.noiseBurst(0.16, 0.035);
  }

  playBigFour(): void {
    this.sequence([294, 392, 494, 659, 880, 1175], 0.095, "triangle", 0.095);
    this.noiseBurst(0.2, 0.045);
  }

  playTrain(): void {
    this.sequence([196, 262, 196, 262, 330, 392, 523], 0.085, "sawtooth", 0.075);
    this.noiseBurst(0.28, 0.05);
  }

  playInsertCoin(): void {
    this.sequence([920, 1220, 760], 0.05, "sine", 0.07);
  }

  private ensureHum(): void {
    if (!this.ctx || this.hum) return;
    this.ensureOutput();
    this.hum = this.ctx.createOscillator();
    this.humGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    this.hum.type = "sawtooth";
    this.hum.frequency.value = 58;
    filter.type = "lowpass";
    filter.frequency.value = 180;
    this.humGain.gain.value = 0.018;
    this.hum.connect(filter);
    filter.connect(this.humGain);
    this.humGain.connect(this.output);
    this.hum.start();
  }

  private sequence(notes: number[], duration: number, wave: OscillatorType, volume: number): void {
    if (!this.ctx || this.volume <= 0) return;
    notes.forEach((note, index) => this.tone(note, duration, wave, volume, index * duration * 0.75));
  }

  private tone(freq: number, duration: number, wave: OscillatorType, volume: number, offset = 0): void {
    if (!this.ctx || this.volume <= 0) return;
    this.ensureOutput();
    const now = this.ctx.currentTime + offset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.output);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private noiseBurst(duration: number, volume: number): void {
    if (!this.ctx || this.volume <= 0) return;
    this.ensureOutput();
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * duration, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    gain.gain.value = volume;
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.output);
    source.start();
  }

  private ensureOutput(): void {
    if (!this.ctx || this.masterGain) return;
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);
  }

  private get output(): GainNode {
    if (!this.masterGain) throw new Error("Audio output is not initialized");
    return this.masterGain;
  }
}
