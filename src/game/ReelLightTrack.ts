import * as THREE from "three";
import { SYMBOL_MAP, TRACK_SYMBOLS } from "./config";
import { createSymbolTexture } from "./TextureFactory";
import type { InteractiveObject, SpinResult, SymbolType } from "./types";

interface TrackCell {
  group: THREE.Group;
  symbol: SymbolType;
  base: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
}

export class ReelLightTrack {
  readonly group = new THREE.Group();
  private readonly cells: TrackCell[] = [];
  private activeIndex = 0;
  private spinPromise: Promise<SpinResult> | null = null;

  constructor(private readonly register: (object: InteractiveObject) => void) {
    this.createTrack();
    this.setActive(0, false);
  }

  get currentIndex(): number {
    return this.activeIndex;
  }

  setActive(index: number, strong: boolean): void {
    this.activeIndex = ((index % this.cells.length) + this.cells.length) % this.cells.length;
    this.cells.forEach((cell, cellIndex) => {
      const active = cellIndex === this.activeIndex;
      const near = Math.abs(cellIndex - this.activeIndex) === 1 || Math.abs(cellIndex - this.activeIndex) === this.cells.length - 1;
      cell.glow.visible = active || near;
      cell.glow.material.opacity = active ? (strong ? 0.95 : 0.72) : 0.24;
      cell.base.scale.setScalar(active ? (strong ? 1.16 : 1.08) : near ? 1.04 : 1);
    });
  }

  flashSymbol(symbol: SymbolType, time: number): void {
    this.flashSymbols([symbol], time);
  }

  flashSymbols(symbols: SymbolType[], time: number): void {
    const phase = Math.sin(time * 24) > 0;
    const selected = new Set(symbols);
    this.cells.forEach((cell) => {
      if (selected.has(cell.symbol)) {
        cell.glow.visible = phase;
        cell.glow.material.opacity = phase ? 1 : 0.2;
        cell.base.scale.setScalar(phase ? 1.15 : 1.02);
      }
    });
  }

  spinTo(targetIndex: number, onStep: (index: number, progress: number) => void): Promise<SpinResult> {
    if (this.spinPromise) return this.spinPromise;
    const startIndex = this.activeIndex;
    const length = this.cells.length;
    const delta = (targetIndex - startIndex + length) % length;
    const loops = 4 + Math.floor(Math.random() * 3);
    const totalSteps = loops * length + delta;
    const duration = 2400 + Math.random() * 2100;
    const started = performance.now();
    let lastStep = 0;
    let finished = false;

    this.spinPromise = new Promise((resolve) => {
      const finish = () => {
        if (finished) return;
        finished = true;
        this.setActive(targetIndex, true);
        const result = { index: targetIndex, symbol: this.cells[targetIndex].symbol };
        this.spinPromise = null;
        resolve(result);
      };

      window.setTimeout(finish, duration + 450);

      const frame = (now: number) => {
        if (finished) return;
        const t = Math.min(1, (now - started) / duration);
        const eased = easeInOutArcade(t);
        const step = Math.min(totalSteps, Math.floor(eased * totalSteps));
        if (step !== lastStep) {
          const direction = step > lastStep ? 1 : 0;
          for (let i = lastStep + direction; i <= step; i += 1) {
            const next = (startIndex + i) % length;
            this.setActive(next, t > 0.82);
            onStep(next, t);
          }
          lastStep = step;
        }
        if (t < 1) {
          requestAnimationFrame(frame);
          return;
        }
        finish();
      };
      requestAnimationFrame(frame);
    });

    return this.spinPromise;
  }

  update(time: number): void {
    if (this.spinPromise) return;
    const shimmer = 0.2 + (Math.sin(time * 5) + 1) * 0.1;
    this.cells.forEach((cell, index) => {
      if (index !== this.activeIndex && !cell.glow.visible) cell.glow.material.opacity = shimmer;
    });
  }

  private createTrack(): void {
    const positions = trackPositions();
    TRACK_SYMBOLS.forEach((symbol, index) => {
      const config = SYMBOL_MAP[symbol];
      const cellGroup = new THREE.Group();
      cellGroup.position.set(positions[index].x, positions[index].y, 30);

      const baseMaterial = new THREE.MeshBasicMaterial({ map: createSymbolTexture(symbol, 128, true), transparent: true });
      const base = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), baseMaterial) as THREE.Mesh<
        THREE.PlaneGeometry,
        THREE.MeshBasicMaterial
      > &
        InteractiveObject;
      base.userData = { symbol, kind: "track", pressable: true };

      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(41, 41),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(config.color),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      glow.position.z = -1;
      glow.visible = false;

      cellGroup.add(glow, base);
      this.group.add(cellGroup);
      this.cells.push({ group: cellGroup, symbol, base, glow });
      this.register(base);
    });
  }
}

function trackPositions(): Array<{ x: number; y: number }> {
  const positions: Array<{ x: number; y: number }> = [];
  const left = -118;
  const right = 118;
  const top = 163;
  const bottom = -52;
  for (let i = 0; i < 8; i += 1) positions.push({ x: left + i * ((right - left) / 7), y: top });
  for (let i = 1; i <= 6; i += 1) positions.push({ x: right, y: top - i * ((top - bottom) / 7) });
  for (let i = 7; i >= 0; i -= 1) positions.push({ x: left + i * ((right - left) / 7), y: bottom });
  for (let i = 6; i >= 1; i -= 1) positions.push({ x: left, y: top - i * ((top - bottom) / 7) });
  return positions;
}

function easeInOutArcade(t: number): number {
  if (t < 0.18) return 0.18 * Math.pow(t / 0.18, 2.2);
  if (t < 0.68) return 0.18 + ((t - 0.18) / 0.5) * 0.55;
  const u = (t - 0.68) / 0.32;
  return 0.73 + (1 - Math.pow(1 - u, 3)) * 0.27;
}
