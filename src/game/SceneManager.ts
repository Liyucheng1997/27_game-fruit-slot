import * as THREE from "three";
import { BOARD_HEIGHT, BOARD_WIDTH, HALF_HEIGHT, HALF_WIDTH } from "./config";
import type { InteractiveObject } from "./types";

export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-HALF_WIDTH, HALF_WIDTH, HALF_HEIGHT, -HALF_HEIGHT, 0.1, 1000);
  readonly renderer: THREE.WebGLRenderer;
  readonly root = new THREE.Group();

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly interactives: InteractiveObject[] = [];
  private onHit: ((object: InteractiveObject) => void) | null = null;
  private renderCount = 0;
  private holdDelay: number | null = null;
  private holdInterval: number | null = null;
  private heldObject: InteractiveObject | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setClearColor(0x050507, 1);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this.camera.position.set(0, 0, 500);
    this.camera.lookAt(0, 0, 0);
    this.scene.add(this.root);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1));

    canvas.addEventListener("pointerdown", (event) => this.handlePointer(event));
    canvas.addEventListener("pointerup", () => this.clearHold());
    canvas.addEventListener("pointerleave", () => this.clearHold());
    canvas.addEventListener("pointercancel", () => this.clearHold());
    window.addEventListener("resize", () => this.resize());
    this.resize();
  }

  setHitHandler(handler: (object: InteractiveObject) => void): void {
    this.onHit = handler;
  }

  registerInteractive(object: InteractiveObject): void {
    this.interactives.push(object);
    document.documentElement.dataset.interactiveCount = this.interactives.length.toString();
  }

  resize(): void {
    const width = Math.max(1, this.canvas.clientWidth);
    const height = Math.max(1, this.canvas.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.left = -BOARD_WIDTH / 2;
    this.camera.right = BOARD_WIDTH / 2;
    this.camera.top = BOARD_HEIGHT / 2;
    this.camera.bottom = -BOARD_HEIGHT / 2;
    this.camera.updateProjectionMatrix();
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
    this.renderCount += 1;
    if (this.renderCount % 30 === 0) this.writeCanvasDebugData();
  }

  private handlePointer(event: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    this.pointer.x = (localX / rect.width) * 2 - 1;
    this.pointer.y = -((localY / rect.height) * 2 - 1);
    document.documentElement.dataset.pointer = `${Math.round(localX)},${Math.round(localY)}`;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    this.scene.updateMatrixWorld(true);
    const hits = this.raycaster.intersectObjects(this.interactives, true);
    document.documentElement.dataset.hitCount = hits.length.toString();
    document.documentElement.dataset.interactiveCount = this.interactives.length.toString();
    const hit = hits.find((item) => item.object.userData.action || item.object.userData.symbol);
    document.documentElement.dataset.lastHit = hit
      ? hit.object.userData.action ?? hit.object.userData.symbol ?? "unknown"
      : "none";
    if (hit) {
      const object = hit.object as InteractiveObject;
      this.onHit?.(object);
      this.startHold(object);
    }
  }

  private startHold(object: InteractiveObject): void {
    this.clearHold();
    if (!object.userData.symbol) return;
    this.heldObject = object;
    this.holdDelay = window.setTimeout(() => {
      this.holdInterval = window.setInterval(() => {
        if (this.heldObject) this.onHit?.(this.heldObject);
      }, 95);
    }, 330);
  }

  private clearHold(): void {
    if (this.holdDelay !== null) window.clearTimeout(this.holdDelay);
    if (this.holdInterval !== null) window.clearInterval(this.holdInterval);
    this.holdDelay = null;
    this.holdInterval = null;
    this.heldObject = null;
  }

  private writeCanvasDebugData(): void {
    const gl = this.renderer.getContext();
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    const points = [
      [Math.floor(w * 0.5), Math.floor(h * 0.5)],
      [Math.floor(w * 0.25), Math.floor(h * 0.55)],
      [Math.floor(w * 0.75), Math.floor(h * 0.55)],
      [Math.floor(w * 0.5), Math.floor(h * 0.25)],
      [Math.floor(w * 0.5), Math.floor(h * 0.85)],
    ];
    const pixels = points.map(([x, y]) => {
      const data = new Uint8Array(4);
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);
      return Array.from(data).join(",");
    });
    document.documentElement.dataset.canvasPixelsUnique = new Set(pixels).size.toString();
    document.documentElement.dataset.canvasBuffer = `${w}x${h}`;
  }
}
