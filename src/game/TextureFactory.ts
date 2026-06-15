import * as THREE from "three";
import type { SymbolConfig, SymbolType } from "./types";
import { SYMBOL_MAP } from "./config";

export function makeCanvas(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create canvas context");
  return ctx;
}

export function textureFromCanvas(ctx: CanvasRenderingContext2D): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createSymbolTexture(symbol: SymbolType, size = 128, showPay = true): THREE.CanvasTexture {
  const config = SYMBOL_MAP[symbol];
  const ctx = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  const gradient = ctx.createRadialGradient(size * 0.38, size * 0.25, size * 0.1, size / 2, size / 2, size * 0.72);
  gradient.addColorStop(0, "#fff7b8");
  gradient.addColorStop(0.2, shade(config.color, 24));
  gradient.addColorStop(1, shade(config.color, -35));
  roundRect(ctx, 4, 4, size - 8, size - 8, 14);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = "#ffe76b";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.62)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawSymbol(ctx, config, size);

  if (showPay) {
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    roundRect(ctx, 20, size - 31, size - 40, 22, 8);
    ctx.fill();
    ctx.fillStyle = "#fff6a6";
    ctx.font = `900 ${Math.round(size * 0.13)}px "Microsoft YaHei", Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`X${config.pay}`, size / 2, size - 20);
  }

  return textureFromCanvas(ctx);
}

export function createButtonTexture(label: string, color: string, pressed = false): THREE.CanvasTexture {
  const ctx = makeCanvas(180, 80);
  const gradient = ctx.createLinearGradient(0, 0, 0, 80);
  gradient.addColorStop(0, pressed ? shade(color, -10) : shade(color, 24));
  gradient.addColorStop(0.48, color);
  gradient.addColorStop(1, shade(color, -28));
  roundRect(ctx, 6, 6, 168, 68, 24);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.62)";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#271407";
  ctx.font = '900 28px "Microsoft YaHei", Arial';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 90, 42);
  return textureFromCanvas(ctx);
}

export function createDigitalTexture(title: string, value: string, width = 320): THREE.CanvasTexture {
  const ctx = makeCanvas(width, 96);
  ctx.fillStyle = "#070709";
  roundRect(ctx, 4, 4, width - 8, 88, 10);
  ctx.fill();
  ctx.strokeStyle = "#55311b";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#d7b777";
  ctx.font = '800 18px "Microsoft YaHei", Arial';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 18, 18);

  drawSevenSegmentNumber(ctx, value.padStart(8, "0"), 30, 35, 25, 45, "#ff3a25");
  return textureFromCanvas(ctx);
}

export function createTextPanelTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const ctx = makeCanvas(512, 256);
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, "#1e5fb3");
  bg.addColorStop(0.58, "#12326c");
  bg.addColorStop(1, "#0b1432");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 80; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    ctx.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.55})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  for (let y = 0; y < 256; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#40124f";
  ctx.fillStyle = "#ffe56b";
  ctx.font = '900 54px "Microsoft YaHei", Arial';
  ctx.strokeText(title, 256, 102);
  ctx.fillText(title, 256, 102);
  ctx.fillStyle = "#9df3ff";
  ctx.font = '800 28px "Microsoft YaHei", Arial';
  ctx.fillText(subtitle, 256, 160);
  return textureFromCanvas(ctx);
}

function drawSymbol(ctx: CanvasRenderingContext2D, config: SymbolConfig, size: number): void {
  const cx = size / 2;
  const cy = size * 0.42;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255,255,255,0.65)";
  ctx.shadowBlur = size * 0.05;

  if (config.type === "apple") {
    ctx.strokeStyle = "#5d1114";
    ctx.lineWidth = 5;
    ctx.fillStyle = "#d8242e";
    ctx.beginPath();
    ctx.arc(cx - 15, cy + 7, size * 0.24, 0, Math.PI * 2);
    ctx.arc(cx + 15, cy + 7, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(cx - 29, cy, 58, 34);
    ctx.fillStyle = "#66340d";
    ctx.fillRect(cx - 3, cy - 39, 7, 28);
    ctx.fillStyle = "#68d15d";
    ctx.beginPath();
    ctx.ellipse(cx + 20, cy - 26, 18, 8, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (config.type === "orange") {
    ctx.fillStyle = "#ff9829";
    ctx.strokeStyle = "#8a3900";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, size * 0.32, size * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.36)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 21, cy);
    ctx.lineTo(cx + 21, cy);
    ctx.moveTo(cx, cy - 21);
    ctx.lineTo(cx, cy + 21);
    ctx.stroke();
  } else if (config.type === "banana") {
    ctx.strokeStyle = "#7a5300";
    ctx.lineWidth = 7;
    ctx.fillStyle = "#ffd75a";
    ctx.beginPath();
    ctx.moveTo(cx - 39, cy + 10);
    ctx.bezierCurveTo(cx - 12, cy + 50, cx + 38, cy + 38, cx + 45, cy - 16);
    ctx.bezierCurveTo(cx + 24, cy + 13, cx - 8, cy + 21, cx - 37, cy - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#5a3400";
    ctx.beginPath();
    ctx.arc(cx + 45, cy - 16, 5, 0, Math.PI * 2);
    ctx.arc(cx - 39, cy + 8, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (config.type === "watermelon") {
    ctx.strokeStyle = "#0b582a";
    ctx.lineWidth = 5;
    ctx.fillStyle = "#1aa84f";
    ctx.beginPath();
    ctx.arc(cx, cy + 9, size * 0.42, 0.13 * Math.PI, 0.87 * Math.PI);
    ctx.lineTo(cx, cy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff4c65";
    ctx.beginPath();
    ctx.arc(cx, cy + 9, size * 0.33, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.lineTo(cx, cy + 8);
    ctx.closePath();
    ctx.fill();
  } else if (config.type === "bell") {
    ctx.strokeStyle = "#7a4a09";
    ctx.lineWidth = 5;
    ctx.fillStyle = "#ffd34b";
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 25);
    ctx.quadraticCurveTo(cx - 26, cy - 32, cx, cy - 36);
    ctx.quadraticCurveTo(cx + 26, cy - 32, cx + 34, cy + 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(cx - 42, cy + 23, 84, 12);
    ctx.fillStyle = "#8a520f";
    ctx.beginPath();
    ctx.arc(cx, cy + 43, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (config.type === "star") {
    ctx.strokeStyle = "#936500";
    ctx.lineWidth = 6;
    ctx.fillStyle = "#ffd449";
    starPath(ctx, cx, cy + 4, 39, 18, 5);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.font = config.type === "bar" ? '900 38px Arial' : '900 48px Arial';
    ctx.lineWidth = 8;
    ctx.strokeStyle = "rgba(0,0,0,0.78)";
    ctx.fillStyle = config.type === "bar" ? "#ffffff" : config.type === "seven" ? "#ff2735" : "#69e9ff";
    ctx.strokeText(config.shortLabel, cx, cy + 5);
    ctx.fillText(config.shortLabel, cx, cy + 5);
  }
  ctx.restore();
}

function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number, points: number): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawSevenSegmentNumber(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  const map: Record<string, number[]> = {
    "0": [1, 1, 1, 1, 1, 1, 0],
    "1": [0, 1, 1, 0, 0, 0, 0],
    "2": [1, 1, 0, 1, 1, 0, 1],
    "3": [1, 1, 1, 1, 0, 0, 1],
    "4": [0, 1, 1, 0, 0, 1, 1],
    "5": [1, 0, 1, 1, 0, 1, 1],
    "6": [1, 0, 1, 1, 1, 1, 1],
    "7": [1, 1, 1, 0, 0, 0, 0],
    "8": [1, 1, 1, 1, 1, 1, 1],
    "9": [1, 1, 1, 1, 0, 1, 1],
  };
  [...value].forEach((digit, index) => {
    drawDigit(ctx, x + index * (w + 7), y, w, h, color, map[digit] ?? map["0"]);
  });
}

function drawDigit(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, segs: number[]): void {
  const t = 5;
  const segments = [
    [x + t, y, w - 2 * t, t],
    [x + w - t, y + t, t, h / 2 - t],
    [x + w - t, y + h / 2, t, h / 2 - t],
    [x + t, y + h - t, w - 2 * t, t],
    [x, y + h / 2, t, h / 2 - t],
    [x, y + t, t, h / 2 - t],
    [x + t, y + h / 2 - t / 2, w - 2 * t, t],
  ];
  segments.forEach((rect, index) => {
    ctx.fillStyle = segs[index] ? color : "rgba(255,40,20,0.08)";
    ctx.shadowColor = segs[index] ? color : "transparent";
    ctx.shadowBlur = segs[index] ? 10 : 0;
    roundRect(ctx, rect[0], rect[1], rect[2], rect[3], 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;
}

function shade(hex: string, amount: number): string {
  const color = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  hsl.l = Math.max(0, Math.min(1, hsl.l + amount / 100));
  color.setHSL(hsl.h, hsl.s, hsl.l);
  return `#${color.getHexString()}`;
}
