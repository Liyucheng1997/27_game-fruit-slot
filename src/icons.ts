// 全部图标用内联 SVG 手绘,渐变 + 高光,尽量贴近经典水果机美术

const VB = `viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"`;

function svg(defs: string, body: string): string {
  return `<svg ${VB}><defs>${defs}</defs>${body}</svg>`;
}

// ---------- 基础水果 ----------

function appleBody(x: number, y: number, s: number, idp: string): string {
  return `
  <g transform="translate(${x},${y}) scale(${s})">
    <path d="M50 30 C30 18 12 30 12 52 C12 74 30 90 42 90 C46 90 48 88 50 88 C52 88 54 90 58 90 C70 90 88 74 88 52 C88 30 70 18 50 30 Z" fill="url(#${idp}a)" stroke="#7c1518" stroke-width="2.5"/>
    <path d="M50 30 C50 20 52 14 58 10" fill="none" stroke="#7a4a1e" stroke-width="5" stroke-linecap="round"/>
    <path d="M58 12 C70 4 82 8 84 12 C78 22 64 24 56 18 Z" fill="url(#${idp}l)" stroke="#2e7d32" stroke-width="1.5"/>
    <ellipse cx="32" cy="46" rx="10" ry="14" fill="#ffffff" opacity="0.45" transform="rotate(-18 32 46)"/>
  </g>`;
}

const appleDefs = (idp: string) => `
  <radialGradient id="${idp}a" cx="0.35" cy="0.3" r="0.9">
    <stop offset="0" stop-color="#ff7b6e"/><stop offset="0.5" stop-color="#e8302e"/><stop offset="1" stop-color="#a01418"/>
  </radialGradient>
  <linearGradient id="${idp}l" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#8bd16b"/><stop offset="1" stop-color="#3f9c3a"/>
  </linearGradient>`;

export function apple(): string {
  return svg(appleDefs("ap"), appleBody(0, 2, 1, "ap"));
}

function orangeBody(x: number, y: number, s: number, idp: string): string {
  return `
  <g transform="translate(${x},${y}) scale(${s})">
    <circle cx="50" cy="55" r="38" fill="url(#${idp}o)" stroke="#a85400" stroke-width="2.5"/>
    <ellipse cx="36" cy="42" rx="12" ry="9" fill="#ffffff" opacity="0.5" transform="rotate(-20 36 42)"/>
    <circle cx="62" cy="70" r="1.6" fill="#c96a00" opacity="0.7"/>
    <circle cx="54" cy="78" r="1.6" fill="#c96a00" opacity="0.7"/>
    <circle cx="70" cy="60" r="1.6" fill="#c96a00" opacity="0.7"/>
    <path d="M50 18 C52 12 56 9 62 8" fill="none" stroke="#7a4a1e" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M52 14 C62 6 74 9 76 13 C70 21 58 22 52 17 Z" fill="#4caf50" stroke="#2e7d32" stroke-width="1.5"/>
  </g>`;
}

const orangeDefs = (idp: string) => `
  <radialGradient id="${idp}o" cx="0.35" cy="0.3" r="0.95">
    <stop offset="0" stop-color="#ffd873"/><stop offset="0.55" stop-color="#ffa022"/><stop offset="1" stop-color="#d96c00"/>
  </radialGradient>`;

export function orange(): string {
  return svg(orangeDefs("or"), orangeBody(0, 0, 1, "or"));
}

/** 橙子切片(x3 格用) */
function sliceBody(x: number, y: number, s: number, idp: string): string {
  const wedges: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a0 = (i * 45 + 3) * (Math.PI / 180);
    const a1 = ((i + 1) * 45 - 3) * (Math.PI / 180);
    const r = 26;
    wedges.push(
      `<path d="M50 50 L${50 + r * Math.cos(a0)} ${50 + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${50 + r * Math.cos(a1)} ${50 + r * Math.sin(a1)} Z" fill="#ffca4a" opacity="0.95"/>`,
    );
  }
  return `
  <g transform="translate(${x},${y}) scale(${s})">
    <circle cx="50" cy="50" r="36" fill="url(#${idp}s)" stroke="#c47a00" stroke-width="2.5"/>
    <circle cx="50" cy="50" r="30" fill="#fff3c2"/>
    ${wedges.join("")}
    <circle cx="50" cy="50" r="4" fill="#fff3c2"/>
  </g>`;
}

const sliceDefs = (idp: string) => `
  <radialGradient id="${idp}s" cx="0.4" cy="0.35" r="0.9">
    <stop offset="0" stop-color="#ffc253"/><stop offset="1" stop-color="#f08a00"/>
  </radialGradient>`;

export function orange3(): string {
  return svg(sliceDefs("sl"), sliceBody(14, -8, 0.62, "sl") + sliceBody(-14, 18, 0.62, "sl"));
}

function mangoBody(x: number, y: number, s: number, idp: string): string {
  return `
  <g transform="translate(${x},${y}) scale(${s})">
    <path d="M22 40 C20 24 34 16 46 20 C50 10 62 8 66 14 C64 18 60 20 58 24 C74 26 86 42 84 60 C82 80 62 90 44 86 C24 82 14 62 22 40 Z" fill="url(#${idp}m)" stroke="#b06a00" stroke-width="2.5"/>
    <ellipse cx="38" cy="42" rx="11" ry="8" fill="#ffffff" opacity="0.45" transform="rotate(-24 38 42)"/>
    <path d="M56 16 C64 10 72 11 75 14 C70 20 61 21 56 18 Z" fill="#4caf50" stroke="#2e7d32" stroke-width="1.2"/>
  </g>`;
}

const mangoDefs = (idp: string) => `
  <radialGradient id="${idp}m" cx="0.35" cy="0.3" r="1">
    <stop offset="0" stop-color="#ffe17a"/><stop offset="0.55" stop-color="#ffb63a"/><stop offset="1" stop-color="#e88400"/>
  </radialGradient>`;

export function mango(): string {
  return svg(mangoDefs("mg"), mangoBody(0, 0, 1, "mg"));
}

export function mango3(): string {
  return svg(mangoDefs("mg3"), mangoBody(12, -12, 0.66, "mg3") + mangoBody(-12, 22, 0.66, "mg3"));
}

/** 整只西瓜(深浅绿条纹) */
function melonBody(x: number, y: number, s: number, idp: string): string {
  const stripes: string[] = [];
  for (let i = -3; i <= 3; i++) {
    stripes.push(
      `<path d="M${50 + i * 12} 16 C${50 + i * 16} 40 ${50 + i * 16} 64 ${50 + i * 12} 88" stroke="#1e6b23" stroke-width="7" fill="none" stroke-linecap="round" opacity="0.85"/>`,
    );
  }
  return `
  <g transform="translate(${x},${y}) scale(${s})">
    <clipPath id="${idp}clip"><ellipse cx="50" cy="52" rx="40" ry="37"/></clipPath>
    <ellipse cx="50" cy="52" rx="40" ry="37" fill="url(#${idp}w)" stroke="#14501a" stroke-width="2.5"/>
    <g clip-path="url(#${idp}clip)">${stripes.join("")}</g>
    <ellipse cx="34" cy="38" rx="12" ry="8" fill="#ffffff" opacity="0.4" transform="rotate(-22 34 38)"/>
    <path d="M50 16 C51 11 54 8 58 7" fill="none" stroke="#5b3a17" stroke-width="4" stroke-linecap="round"/>
  </g>`;
}

const melonDefs = (idp: string) => `
  <radialGradient id="${idp}w" cx="0.38" cy="0.32" r="0.95">
    <stop offset="0" stop-color="#7fdc6a"/><stop offset="0.6" stop-color="#3fae3c"/><stop offset="1" stop-color="#1d7a24"/>
  </radialGradient>`;

export function melon(): string {
  return svg(melonDefs("wm"), melonBody(0, 0, 1, "wm"));
}

/** 西瓜切块(x3 格用) */
function wedgeBody(x: number, y: number, s: number, idp: string): string {
  return `
  <g transform="translate(${x},${y}) scale(${s})">
    <path d="M14 38 A44 44 0 0 1 86 38 L50 88 Z" fill="url(#${idp}f)" stroke="#14501a" stroke-width="0"/>
    <path d="M14 38 A44 44 0 0 1 86 38 L83 44 A40 40 0 0 0 17 44 Z" fill="#2f8f33"/>
    <path d="M20 46 A38 38 0 0 1 80 46 L50 84 Z" fill="url(#${idp}r)"/>
    <ellipse cx="42" cy="52" rx="2.6" ry="3.6" fill="#3a1408" transform="rotate(18 42 52)"/>
    <ellipse cx="58" cy="52" rx="2.6" ry="3.6" fill="#3a1408" transform="rotate(-18 58 52)"/>
    <ellipse cx="50" cy="66" rx="2.6" ry="3.6" fill="#3a1408"/>
  </g>`;
}

const wedgeDefs = (idp: string) => `
  <linearGradient id="${idp}f" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#59c353"/><stop offset="1" stop-color="#1d7a24"/>
  </linearGradient>
  <radialGradient id="${idp}r" cx="0.5" cy="0.25" r="1">
    <stop offset="0" stop-color="#ff8f7a"/><stop offset="0.5" stop-color="#f2503c"/><stop offset="1" stop-color="#c92a20"/>
  </radialGradient>`;

export function melon2(): string {
  return svg(wedgeDefs("wg"), wedgeBody(12, -10, 0.64, "wg") + wedgeBody(-12, 22, 0.64, "wg"));
}

// ---------- 铃铛 / 星星 ----------

function bellBody(x: number, y: number, s: number, idp: string): string {
  return `
  <g transform="translate(${x},${y}) scale(${s})">
    <path d="M50 12 C56 12 58 16 57 20 C72 26 78 42 78 58 L84 66 C86 70 84 74 79 74 L21 74 C16 74 14 70 16 66 L22 58 C22 42 28 26 43 20 C42 16 44 12 50 12 Z" fill="url(#${idp}b)" stroke="#8a5a00" stroke-width="2.5"/>
    <path d="M22 60 C22 60 34 66 50 66 C66 66 78 60 78 60 L84 66 C86 70 84 74 79 74 L21 74 C16 74 14 70 16 66 Z" fill="url(#${idp}rim)" stroke="#8a5a00" stroke-width="1.5"/>
    <circle cx="50" cy="82" r="7" fill="url(#${idp}b)" stroke="#8a5a00" stroke-width="2"/>
    <ellipse cx="38" cy="36" rx="7" ry="13" fill="#ffffff" opacity="0.55" transform="rotate(-14 38 36)"/>
  </g>`;
}

const bellDefs = (idp: string) => `
  <linearGradient id="${idp}b" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ffe98a"/><stop offset="0.5" stop-color="#f7c231"/><stop offset="1" stop-color="#c98a00"/>
  </linearGradient>
  <linearGradient id="${idp}rim" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffd75e"/><stop offset="1" stop-color="#a86e00"/>
  </linearGradient>`;

export function bell(): string {
  return svg(bellDefs("bl"), bellBody(0, 0, 1, "bl"));
}

export function bell2(): string {
  return svg(
    bellDefs("bl2"),
    `<g transform="rotate(-14 40 50)">${bellBody(-14, 4, 0.7, "bl2")}</g>` +
      `<g transform="rotate(12 62 50)">${bellBody(16, 8, 0.7, "bl2")}</g>`,
  );
}

function starPath(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = (i * 36 - 90) * (Math.PI / 180);
    pts.push(`${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`);
  }
  return pts.join(" ");
}

function starBody(x: number, y: number, s: number, idp: string): string {
  return `
  <g transform="translate(${x},${y}) scale(${s})">
    <polygon points="${starPath(50, 54, 42)}" fill="url(#${idp}st)" stroke="#b07800" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="${starPath(50, 54, 26)}" fill="#ffffff" opacity="0.25"/>
    <circle cx="38" cy="42" r="4" fill="#ffffff" opacity="0.8"/>
  </g>`;
}

const starDefs = (idp: string) => `
  <linearGradient id="${idp}st" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffe98a"/><stop offset="0.55" stop-color="#ffc93a"/><stop offset="1" stop-color="#e89400"/>
  </linearGradient>`;

export function star(): string {
  return svg(starDefs("s1"), starBody(0, -2, 1, "s1"));
}

export function star2(): string {
  return svg(starDefs("s2"), starBody(-14, -6, 0.68, "s2") + starBody(16, 16, 0.68, "s2"));
}

// ---------- 7 / 77 ----------

function sevenBody(x: number, y: number, s: number, idp: string): string {
  return `
  <g transform="translate(${x},${y}) scale(${s})">
    <path d="M22 14 L80 14 L84 30 L58 88 L36 88 L60 32 L26 32 Z"
      fill="url(#${idp}7)" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"
      paint-order="stroke fill"/>
    <path d="M22 14 L80 14 L84 30 L58 88 L36 88 L60 32 L26 32 Z"
      fill="none" stroke="#5a1a8a" stroke-width="1.5" stroke-linejoin="round"/>
  </g>`;
}

const sevenDefs = (idp: string) => `
  <linearGradient id="${idp}7" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#37e0d8"/><stop offset="0.45" stop-color="#2f9de0"/>
    <stop offset="0.55" stop-color="#ff9a2e"/><stop offset="1" stop-color="#ff5a2e"/>
  </linearGradient>`;

export function seven(): string {
  return svg(sevenDefs("sv"), sevenBody(4, 0, 0.95, "sv"));
}

export function seven77(): string {
  return svg(
    sevenDefs("sv7"),
    sevenBody(-8, -6, 0.62, "sv7") + sevenBody(24, 10, 0.62, "sv7"),
  );
}

// ---------- 三色 BAR 圆章 ----------

function barToken(color: [string, string, string], label: string, idp: string): string {
  const defs = `
  <radialGradient id="${idp}t" cx="0.38" cy="0.3" r="1">
    <stop offset="0" stop-color="${color[0]}"/><stop offset="0.6" stop-color="${color[1]}"/><stop offset="1" stop-color="${color[2]}"/>
  </radialGradient>`;
  const body = `
  <circle cx="50" cy="50" r="42" fill="url(#${idp}t)" stroke="#ffffff" stroke-width="3"/>
  <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(0,0,0,0.35)" stroke-width="1"/>
  <ellipse cx="38" cy="30" rx="16" ry="9" fill="#ffffff" opacity="0.35" transform="rotate(-18 38 30)"/>
  <rect x="14" y="34" width="72" height="22" rx="5" fill="#f5f0ff" stroke="rgba(0,0,0,0.3)" stroke-width="1.5"/>
  <text x="50" y="51.5" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="17" fill="#2a2438">BAR</text>
  <text x="50" y="76" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="19" fill="#ffffff" stroke="rgba(0,0,0,0.4)" stroke-width="0.8">${label}</text>`;
  return svg(defs, body);
}

export function bar25(): string {
  return barToken(["#7fe08a", "#2ea84a", "#146b2e"], "x25", "bg");
}
export function bar50(): string {
  return barToken(["#b9d4f0", "#5f86b8", "#2c4a78"], "x50", "bb");
}
export function bar120(): string {
  return barToken(["#ff8a7a", "#d0342c", "#8a1414"], "x120", "br");
}

// ---------- 送灯树 ----------

export function tree(): string {
  const defs = `
  <radialGradient id="trg" cx="0.4" cy="0.3" r="1">
    <stop offset="0" stop-color="#8fdc6a"/><stop offset="0.6" stop-color="#3f9e3c"/><stop offset="1" stop-color="#1d6b24"/>
  </radialGradient>
  <linearGradient id="trt" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#a06a34"/><stop offset="1" stop-color="#6b4218"/>
  </linearGradient>`;
  const body = `
  <path d="M46 68 L54 68 L56 90 L44 90 Z" fill="url(#trt)"/>
  <circle cx="50" cy="40" r="26" fill="url(#trg)"/>
  <circle cx="30" cy="52" r="18" fill="url(#trg)"/>
  <circle cx="70" cy="52" r="18" fill="url(#trg)"/>
  <circle cx="38" cy="38" r="5" fill="#e8302e" stroke="#8a1414" stroke-width="1"/>
  <circle cx="60" cy="30" r="5" fill="#e8302e" stroke="#8a1414" stroke-width="1"/>
  <circle cx="66" cy="52" r="5" fill="#e8302e" stroke="#8a1414" stroke-width="1"/>
  <circle cx="30" cy="56" r="5" fill="#e8302e" stroke="#8a1414" stroke-width="1"/>
  <circle cx="50" cy="52" r="5" fill="#ffd75e" stroke="#a86e00" stroke-width="1"/>
  <ellipse cx="40" cy="28" rx="8" ry="5" fill="#ffffff" opacity="0.35"/>`;
  return svg(defs, body);
}

// ---------- 图标注册表 ----------

export const ICONS: Record<string, () => string> = {
  apple,
  orange,
  orange3,
  mango,
  mango3,
  melon,
  melon2,
  bell,
  bell2,
  star,
  star2,
  seven,
  seven77,
  bar25,
  bar50,
  bar120,
  tree,
};

/** 押注区药丸里的小图标 */
export function pillIcon(id: string): string {
  switch (id) {
    case "bar":
      return `<svg ${VB}><rect x="8" y="30" width="84" height="40" rx="10" fill="#fff" opacity="0.92"/><text x="50" y="59" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="30" fill="#c22">BAR</text></svg>`;
    case "seven":
      return svg(sevenDefs("pv"), sevenBody(6, 2, 0.9, "pv"));
    case "star":
      return svg(starDefs("ps"), starBody(0, -4, 1, "ps"));
    case "melon":
      return svg(wedgeDefs("pw"), wedgeBody(0, -2, 1, "pw"));
    case "bell":
      return svg(bellDefs("pb"), bellBody(0, 0, 1, "pb"));
    case "mango":
      return svg(mangoDefs("pm"), mangoBody(0, 0, 1, "pm"));
    case "orange":
      return svg(sliceDefs("po"), sliceBody(0, 0, 1, "po"));
    case "apple":
      return svg(appleDefs("pa"), appleBody(0, 2, 1, "pa"));
    default:
      return "";
  }
}
