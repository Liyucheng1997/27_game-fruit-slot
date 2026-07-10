// 七段数码管 SVG 渲染器,还原街机 LED 记分屏

// 每位数字点亮的段:a(上) b(右上) c(右下) d(下) e(左下) f(左上) g(中)
const DIGIT_SEGS: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abged",
  "3": "abgcd",
  "4": "fgbc",
  "5": "afgcd",
  "6": "afgedc",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
  "-": "g",
  " ": "",
};

// 单位数字尺寸 44x80,段用斜切六边形
const SEG_SHAPES: Record<string, string> = {
  a: "8,2 36,2 42,8 36,14 8,14 2,8",
  b: "38,10 44,16 44,36 38,42 32,36 32,16",
  c: "38,42 44,48 44,68 38,74 32,68 32,48",
  d: "8,70 36,70 42,76 36,82 8,82 2,76",
  e: "6,42 12,48 12,68 6,74 0,68 0,48",
  f: "6,10 12,16 12,36 6,42 0,36 0,16",
  g: "8,36 36,36 42,42 36,48 8,48 2,42",
};

export interface SegOptions {
  digits: number;
  color?: string;
  dimColor?: string;
  skew?: number;
}

/**
 * 生成七段数码管显示。返回带 update(value) 方法的对象。
 */
export function createSegDisplay(host: HTMLElement, opts: SegOptions) {
  const color = opts.color ?? "#4df0cf";
  const dim = opts.dimColor ?? "rgba(255,255,255,0.06)";
  const skew = opts.skew ?? -6;
  const W = 52;
  const svgW = opts.digits * W + 8;

  const digitGroups: string[] = [];
  for (let i = 0; i < opts.digits; i++) {
    const segs = Object.entries(SEG_SHAPES)
      .map(
        ([k, pts]) =>
          `<polygon data-seg="${k}" points="${pts}" fill="${dim}"/>`,
      )
      .join("");
    digitGroups.push(
      `<g data-digit="${i}" transform="translate(${i * W + 6},4) skewX(${skew})">${segs}</g>`,
    );
  }
  host.innerHTML = `<svg viewBox="0 0 ${svgW} 90" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block">${digitGroups.join("")}</svg>`;

  const groups = Array.from(host.querySelectorAll<SVGGElement>("g[data-digit]"));

  function update(value: number | string) {
    let text = String(value);
    if (text.length > opts.digits) text = text.slice(-opts.digits);
    text = text.padStart(opts.digits, " ");
    for (let i = 0; i < opts.digits; i++) {
      const lit = DIGIT_SEGS[text[i]] ?? "";
      for (const poly of Array.from(groups[i].children) as SVGPolygonElement[]) {
        const seg = poly.dataset.seg!;
        const on = lit.includes(seg);
        poly.setAttribute("fill", on ? color : dim);
        poly.style.filter = on ? `drop-shadow(0 0 4px ${color})` : "";
      }
    }
  }

  update(0);
  return { update };
}
