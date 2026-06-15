import * as THREE from "three";
import { BOARD_HEIGHT, BOARD_WIDTH, SYMBOLS } from "./config";
import { createDigitalTexture, createSymbolTexture, createTextPanelTexture } from "./TextureFactory";
import type { ButtonAction, InteractiveObject, SymbolType } from "./types";

interface ButtonDef {
  action: ButtonAction;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: number;
}

export class SlotBoard {
  readonly group = new THREE.Group();
  readonly centralPlane: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly prizePlane: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly creditPlane: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly betMeshes = new Map<SymbolType, THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>();
  readonly buttonMeshes = new Map<ButtonAction, THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>();

  private readonly neonLeft: THREE.Mesh;
  private readonly neonRight: THREE.Mesh;
  private readonly topLamp: THREE.Mesh;
  private readonly scanline: THREE.Mesh;
  private readonly centralMaterial: THREE.MeshBasicMaterial;
  private readonly prizeMaterial: THREE.MeshBasicMaterial;
  private readonly creditMaterial: THREE.MeshBasicMaterial;
  private centralTexture = createTextPanelTexture("请选择押注", "点击底部图标下注");

  constructor(private readonly register: (object: InteractiveObject) => void) {
    this.group.position.z = 0;

    this.addCabinet();
    this.addTopLamps();

    this.centralMaterial = new THREE.MeshBasicMaterial({ map: this.centralTexture });
    this.centralPlane = new THREE.Mesh(new THREE.PlaneGeometry(178, 128), this.centralMaterial);
    this.centralPlane.position.set(0, 52, 8);
    this.group.add(this.centralPlane);

    this.prizeMaterial = new THREE.MeshBasicMaterial({ map: createDigitalTexture("获奖", "00000000", 330) });
    this.creditMaterial = new THREE.MeshBasicMaterial({ map: createDigitalTexture("金币", "00000000", 330) });
    this.prizePlane = new THREE.Mesh(new THREE.PlaneGeometry(128, 37), this.prizeMaterial);
    this.creditPlane = new THREE.Mesh(new THREE.PlaneGeometry(128, 37), this.creditMaterial);
    this.prizePlane.position.set(-70, 205, 26);
    this.creditPlane.position.set(70, 205, 26);
    this.group.add(this.prizePlane, this.creditPlane);

    this.neonLeft = this.addNeonPillar(-148);
    this.neonRight = this.addNeonPillar(148);
    this.topLamp = this.addRect(0, 231, 218, 10, 0xff2d27, 16, 0.9);
    this.scanline = this.addScanlines();

    this.addButtons();
    this.addPayLine();
  }

  setCentralMessage(title: string, subtitle: string): void {
    this.centralTexture.dispose();
    this.centralTexture = createTextPanelTexture(title, subtitle);
    this.centralMaterial.map = this.centralTexture;
    this.centralMaterial.needsUpdate = true;
  }

  setPrize(value: number): void {
    this.prizeMaterial.map?.dispose();
    this.prizeMaterial.map = createDigitalTexture("获奖", Math.max(0, Math.floor(value)).toString(), 330);
    this.prizeMaterial.needsUpdate = true;
  }

  setCredits(value: number): void {
    this.creditMaterial.map?.dispose();
    this.creditMaterial.map = createDigitalTexture("金币", Math.max(0, Math.floor(value)).toString(), 330);
    this.creditMaterial.needsUpdate = true;
  }

  setBet(symbol: SymbolType, amount: number): void {
    const mesh = this.betMeshes.get(symbol);
    if (!mesh) return;
    mesh.material.map?.dispose();
    mesh.material.map = this.createBetTexture(symbol, amount);
    mesh.material.needsUpdate = true;
  }

  pulseBet(symbol: SymbolType, active: boolean): void {
    const mesh = this.betMeshes.get(symbol);
    if (!mesh) return;
    mesh.scale.setScalar(active ? 1.12 : 1);
  }

  press(action: ButtonAction): void {
    const mesh = this.buttonMeshes.get(action);
    if (!mesh) return;
    mesh.scale.set(0.92, 0.92, 1);
  }

  setButtonLabel(action: ButtonAction, label: string, color = 0x8ba4ff): void {
    const mesh = this.buttonMeshes.get(action);
    if (!mesh) return;
    mesh.material.map?.dispose();
    mesh.material.map = this.createButtonTexture(label, color);
    mesh.material.needsUpdate = true;
  }

  releaseButtons(): void {
    this.buttonMeshes.forEach((mesh) => mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.35));
  }

  update(time: number): void {
    const pulse = 0.55 + Math.sin(time * 5.5) * 0.45;
    (this.neonLeft.material as THREE.MeshBasicMaterial).opacity = 0.42 + pulse * 0.5;
    (this.neonRight.material as THREE.MeshBasicMaterial).opacity = 0.42 + (1 - pulse) * 0.5;
    (this.topLamp.material as THREE.MeshBasicMaterial).opacity = 0.42 + pulse * 0.58;
    this.scanline.position.y = ((time * 32) % BOARD_HEIGHT) - BOARD_HEIGHT / 2;
    this.releaseButtons();
  }

  private addCabinet(): void {
    this.addRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT, 0x130b13, 0, 1);
    this.addRect(0, 0, 296, 454, 0x2b181c, 0, 1);
    this.addRect(0, 40, 276, 332, 0x10131d, 0, 1);
    this.addRect(0, -176, 292, 114, 0x18472d, 0, 1);
    this.addRect(0, 162, 270, 28, 0x08090e, 0, 1);
  }

  private addTopLamps(): void {
    for (let i = 0; i < 14; i += 1) {
      const lamp = this.addRect(-117 + i * 18, 229, 9, 9, i % 2 ? 0xffcc40 : 0xff3328, 10, 0.75);
      lamp.position.z = 13;
    }
  }

  private addButtons(): void {
    const buttons: ButtonDef[] = [
      { action: "coin", label: "投币", x: -105, y: -151, w: 58, h: 31, color: 0x31d69b },
      { action: "start", label: "开始", x: -28, y: -151, w: 72, h: 36, color: 0xffb52f },
      { action: "cashOut", label: "退币", x: 49, y: -151, w: 52, h: 31, color: 0xff6738 },
      { action: "double", label: "比倍", x: 107, y: -151, w: 48, h: 31, color: 0xbfe650 },
      { action: "volume", label: "音4", x: 148, y: -151, w: 26, h: 26, color: 0x8ba4ff },
    ];
    buttons.forEach((button) => {
      const material = new THREE.MeshBasicMaterial({ map: this.createButtonTexture(button.label, button.color), transparent: true });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(button.w, button.h), material) as InteractiveObject;
      mesh.position.set(button.x, button.y, 25);
      mesh.userData = { action: button.action, kind: "button", pressable: true };
      this.group.add(mesh);
      this.buttonMeshes.set(button.action, mesh as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>);
      this.register(mesh);
    });
  }

  private addPayLine(): void {
    const startX = -119;
    const gap = 34;
    const payLineSymbols = [...SYMBOLS].reverse();
    payLineSymbols.forEach((symbol, index) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(32, 51), new THREE.MeshBasicMaterial({ map: this.createBetTexture(symbol.type, 0), transparent: true })) as InteractiveObject;
      mesh.position.set(startX + index * gap, -208, 24);
      mesh.userData = { symbol: symbol.type, kind: "bet", pressable: true };
      this.group.add(mesh);
      this.betMeshes.set(symbol.type, mesh as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>);
      this.register(mesh);
    });
  }

  private createBetTexture(symbol: SymbolType, amount: number): THREE.CanvasTexture {
    const base = document.createElement("canvas");
    base.width = 120;
    base.height = 180;
    const ctx = base.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    const symbolTexture = createSymbolTexture(symbol, 108, false);
    const image = symbolTexture.image as HTMLCanvasElement;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, 120, 180);
    ctx.drawImage(image, 6, 2, 108, 108);
    ctx.fillStyle = "#fff2a0";
    ctx.font = '900 22px "Microsoft YaHei", Arial';
    ctx.textAlign = "center";
    ctx.fillText(`X${SYMBOLS.find((item) => item.type === symbol)?.pay ?? 0}`, 60, 130);
    ctx.fillStyle = amount > 0 ? "#48ff8f" : "#ff5c45";
    ctx.font = "900 30px Consolas, monospace";
    ctx.fillText(amount.toString(), 60, 162);
    const texture = new THREE.CanvasTexture(base);
    texture.colorSpace = THREE.SRGBColorSpace;
    symbolTexture.dispose();
    return texture;
  }

  private createButtonTexture(label: string, color: number): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 180;
    canvas.height = 90;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    const hex = `#${color.toString(16).padStart(6, "0")}`;
    const gradient = ctx.createLinearGradient(0, 0, 0, 90);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.18, hex);
    gradient.addColorStop(1, "#1d120c");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(8, 8, 164, 74, 26);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.62)";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#211006";
    ctx.font = '900 34px "Microsoft YaHei", Arial';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 90, 47);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private addNeonPillar(x: number): THREE.Mesh {
    const pillar = this.addRect(x, 43, 12, 312, 0xff2d32, 15, 0.88);
    pillar.position.z = 20;
    return pillar;
  }

  private addScanlines(): THREE.Mesh {
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_WIDTH, 2), material);
    line.position.z = 78;
    this.group.add(line);
    return line;
  }

  private addRect(x: number, y: number, w: number, h: number, color: number, glow = 0, opacity = 1): THREE.Mesh {
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1 || glow > 0,
      opacity,
      blending: glow > 0 ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, glow > 0 ? 12 : 0);
    this.group.add(mesh);
    return mesh;
  }
}
