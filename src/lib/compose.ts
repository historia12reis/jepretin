import { LAYOUTS, type FrameTheme, type LayoutDef } from "./frames";

export const PRINT_W = 1200;
export const PRINT_H = 1800;

type AnyImage = HTMLImageElement | HTMLCanvasElement;

function imgW(img: AnyImage): number {
  return img instanceof HTMLImageElement ? img.naturalWidth : img.width;
}
function imgH(img: AnyImage): number {
  return img instanceof HTMLImageElement ? img.naturalHeight : img.height;
}

/** RNG deterministik agar pola dekorasi konsisten di setiap render. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFromId(id: string): number {
  let s = 7;
  for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) >>> 0;
  return s;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Gambar satu foto dengan pola "cover" ke dalam kotak slot. */
function drawCover(
  ctx: CanvasRenderingContext2D,
  img: AnyImage,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const iw = imgW(img);
  const ih = imgH(img);
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Bintang kilau 4 sisi (sparkle). */
function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.18, cy - r * 0.18, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.18, cy + r * 0.18, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.18, cy + r * 0.18, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.18, cy - r * 0.18, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(cx - s * 1.6, cy, cx - s * 0.9, cy - s * 1.1, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.9, cy - s * 1.1, cx + s * 1.6, cy, cx, cy + s * 0.9);
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = Math.max(3, s * 0.14);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.55, cy - s * 0.35, s * 0.22, s * 0.34, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBalloon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.strokeStyle = "rgba(100,116,139,0.7)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 1.15);
  ctx.quadraticCurveTo(cx + r * 0.3, cy + r * 1.9, cx, cy + r * 2.5);
  ctx.stroke();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.85, r * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = Math.max(3, r * 0.11);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.3, cy - r * 0.35, r * 0.22, r * 0.38, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlower(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8, r * 0.55, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Pola titik halftone pop-art; ukuran titik membesar mengikuti posisi. */
function drawHalftone(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  alpha: number,
  step: number,
  maxR: number,
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  let row = 0;
  for (let y = step / 2; y < h; y += step, row++) {
    for (let x = step / 2 + (row % 2 ? step / 2 : 0); x < w; x += step) {
      const t = (Math.sin(x * 0.004) + Math.cos(y * 0.004)) / 2; // -1..1
      const r = maxR * (0.35 + 0.65 * ((t + 1) / 2));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Ledakan bintang ala komik, bergaya stiker: outline putih tebal + garis gelap + bayangan. */
function drawBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  text?: string,
  rot = -0.16,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowOffsetY = 7;
  ctx.beginPath();
  const spikes = 12;
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.68;
    const a = (Math.PI / spikes) * i - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 4;
  ctx.stroke();
  if (text) {
    ctx.fillStyle = "#111827";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${Math.round(r * 0.52)}px "Baloo 2", sans-serif`;
    ctx.fillText(text, 0, r * 0.04);
  }
  ctx.restore();
}

/** Balon kata komik kosong: putih, outline hitam tebal, ekor segitiga. */
function drawSpeechBalloon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tailDir: 1 | -1,
) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 7;
  ctx.stroke();
  // Ekor balon
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.25, cy + ry * 0.72);
  ctx.lineTo(cx + tailDir * rx * 0.55, cy + ry * 1.55);
  ctx.lineTo(cx + rx * 0.3, cy + ry * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.25, cy + ry * 0.72);
  ctx.lineTo(cx + tailDir * rx * 0.55, cy + ry * 1.55);
  ctx.lineTo(cx + rx * 0.3, cy + ry * 0.78);
  ctx.stroke();
  // Tiga titik elipsis kecil di dalam balon
  ctx.fillStyle = "#111827";
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * rx * 0.34, cy, rx * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Planet bercincin bergaya stiker. */
function drawPlanet(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, ring: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.32);
  ctx.strokeStyle = ring;
  ctx.lineWidth = r * 0.16;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.75, r * 0.5, 0, Math.PI * 0.08, Math.PI * 0.92);
  ctx.stroke();
  ctx.rotate(0.32);
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.25, r * 0.18, 0, Math.PI * 2);
  ctx.arc(r * 0.35, r * 0.3, r * 0.13, 0, Math.PI * 2);
  ctx.arc(r * 0.1, -r * 0.5, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(-0.32);
  ctx.strokeStyle = ring;
  ctx.lineWidth = r * 0.16;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.75, r * 0.5, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.restore();
}

/** Roket sederhana bergaya stiker. */
function drawRocket(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, rot: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowOffsetY = 6;
  // Api
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(-s * 0.22, s * 0.95);
  ctx.lineTo(0, s * 1.55);
  ctx.lineTo(s * 0.22, s * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, s * 0.95);
  ctx.lineTo(0, s * 1.3);
  ctx.lineTo(s * 0.12, s * 0.95);
  ctx.closePath();
  ctx.fill();
  // Sirip
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, s * 0.35);
  ctx.lineTo(-s * 0.78, s * 0.98);
  ctx.lineTo(-s * 0.3, s * 0.98);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(s * 0.34, s * 0.35);
  ctx.lineTo(s * 0.78, s * 0.98);
  ctx.lineTo(s * 0.3, s * 0.98);
  ctx.closePath();
  ctx.fill();
  // Badan
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.42, s * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.62, s * 0.42, s * 0.34, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Jendela
  ctx.fillStyle = "#22d3ee";
  ctx.beginPath();
  ctx.arc(0, -s * 0.12, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/** UFO sederhana bergaya stiker. */
function drawUFO(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#e879f9";
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.18, s, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "rgba(165,243,252,0.95)";
  ctx.beginPath();
  ctx.ellipse(cx, cy - s * 0.12, s * 0.48, s * 0.42, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.stroke();
  ctx.fillStyle = "#facc15";
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * s * 0.55, cy + s * 0.22, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Alien hijau kecil bergaya stiker: siluet putih di belakang + wajah sederhana. */
function drawAlien(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  const headPath = () => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, s * 0.78, s * 0.95, 0, 0, Math.PI * 2);
    ctx.moveTo(cx + s * 0.3, cy + s * 0.72);
    ctx.quadraticCurveTo(cx, cy + s * 1.3, cx - s * 0.3, cy + s * 0.72);
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowOffsetY = 6;
  // Siluet stiker putih (sedikit lebih besar)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.14, 1.1);
  ctx.translate(-cx, -cy);
  headPath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();
  ctx.shadowOffsetY = 0;
  // Antena
  ctx.strokeStyle = "#a3e635";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.9);
  ctx.lineTo(cx, cy - s * 1.3);
  ctx.stroke();
  ctx.fillStyle = "#a3e635";
  ctx.beginPath();
  ctx.arc(cx, cy - s * 1.38, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
  // Kepala
  headPath();
  ctx.fillStyle = "#84cc16";
  ctx.fill();
  ctx.strokeStyle = "#365314";
  ctx.lineWidth = 4;
  ctx.stroke();
  // Mata besar miring
  ctx.fillStyle = "#111827";
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + dir * s * 0.36, cy - s * 0.05);
    ctx.rotate(dir * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.16, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Senyum kecil
  ctx.strokeStyle = "#365314";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy + s * 0.42, s * 0.2, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();
}

function drawCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, alpha: number) {
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, s * 1.5, s * 0.62, 0, 0, Math.PI * 2);
  ctx.ellipse(cx - s * 0.7, cy + s * 0.12, s * 0.85, s * 0.45, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + s * 0.7, cy + s * 0.1, s * 0.95, s * 0.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + s * 0.1, cy - s * 0.32, s * 0.8, s * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPineTree(ctx: CanvasRenderingContext2D, cx: number, baseY: number, s: number, dark: string, light: string) {
  ctx.save();
  ctx.fillStyle = "#92400e";
  ctx.fillRect(cx - s * 0.09, baseY - s * 0.22, s * 0.18, s * 0.22);
  const tiers: Array<[number, number]> = [
    [0.95, 0.55],
    [0.75, 0.85],
    [0.52, 1.12],
  ];
  tiers.forEach(([halfW, top], i) => {
    ctx.fillStyle = i % 2 === 0 ? dark : light;
    ctx.beginPath();
    ctx.moveTo(cx - s * halfW, baseY - s * top + s * 0.55);
    ctx.lineTo(cx, baseY - s * top);
    ctx.lineTo(cx + s * halfW, baseY - s * top + s * 0.55);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
}

function drawOrnamentBall(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  len: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx, topY + len);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(cx, topY + len + r, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.32, topY + len + r * 0.62, r * 0.2, r * 0.32, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Deretan lampu rumbai melengkung; bisa di tepi atas maupun bawah. */
function drawLightStrand(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  sag: number,
  colors: string[],
  bulbR: number,
  count: number,
) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, baseY);
  ctx.quadraticCurveTo(w / 2, baseY + sag * 2, w + 10, baseY);
  ctx.stroke();
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = t * w;
    const y = baseY + 4 * sag * t * (1 - t) + bulbR * 0.9;
    const c = colors[i % colors.length];
    ctx.fillStyle = c;
    ctx.shadowColor = c;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(x, y, bulbR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLights(ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[]) {
  // Tiga baris lampu di atas + satu baris di tepi bawah
  drawLightStrand(ctx, w, 14, 26, colors, 10, 18);
  drawLightStrand(ctx, w, 52, 20, colors, 8, 15);
  drawLightStrand(ctx, w, 88, 15, colors, 7, 13);
  drawLightStrand(ctx, w, h - 118, 14, colors, 8, 16);
}

function drawBuntingRow(
  ctx: CanvasRenderingContext2D,
  w: number,
  y: number,
  colors: string[],
  flagH: number,
  n: number,
) {
  const seg = w / n;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.quadraticCurveTo(w / 2, y + 40, w, y);
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const x0 = i * seg;
    const x1 = (i + 1) * seg;
    const ym = y + 20 - Math.abs(i - n / 2) * 1.1;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(x0 + 2, ym - 13);
    ctx.lineTo(x1 - 2, ym - 13);
    ctx.lineTo((x0 + x1) / 2, ym - 13 + flagH);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.moveTo(x0 + 2, ym - 13);
    ctx.lineTo((x0 + x1) / 2, ym - 13 + flagH);
    ctx.lineTo(x0 + seg * 0.28, ym - 13);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBunting(ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[]) {
  drawBuntingRow(ctx, w, 128, colors, 46, 12);
  drawBuntingRow(ctx, w, h - 190, colors, 36, 14);
}

function drawConfetti(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: string[],
  seed: number,
  count: number,
  bandsOnly: boolean,
) {
  const rnd = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rnd() * w;
    let y = rnd() * h;
    if (bandsOnly) {
      // Hanya di pita header/footer & tepi kiri-kanan agar tengah tetap bersih
      const band = rnd();
      if (band < 0.42) y = rnd() * 200;
      else if (band < 0.84) y = h - rnd() * 125;
      else if (band < 0.92) {
        y = rnd() * h;
        // x dipaksa ke tepi oleh pemanggil lewat dua undian ulang sederhana
      }
    }
    const s = 7 + rnd() * 11;
    const rot = rnd() * Math.PI;
    const c = colors[Math.floor(rnd() * colors.length)];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = c;
    ctx.globalAlpha = 0.55 + rnd() * 0.45;
    if (rnd() < 0.35) {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-s / 2, -s / 4, s, s / 2);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawSnow(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rnd = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 3 + rnd() * 6;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFilmHoles(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  const step = 88;
  for (let y = 46; y < h - 60; y += step) {
    roundRect(ctx, 12, y, 38, 56, 9);
    ctx.fill();
    roundRect(ctx, w - 50, y, 38, 56, 9);
    ctx.fill();
  }
  ctx.restore();
}

function drawGrain(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rnd = mulberry32(seed);
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const y = rnd() * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rnd() < 0.5 ? "#ffffff" : "#000000";
    ctx.fillRect(rnd() * w, rnd() * h, 3, 3);
  }
  ctx.restore();
}

function drawNeonGrid(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string) {
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.13;
  ctx.lineWidth = 2;
  const step = 92;
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Pola latar khas tiap frame (digambar sebelum slot foto). */
function drawPattern(
  ctx: CanvasRenderingContext2D,
  frame: FrameTheme,
  w: number,
  h: number,
) {
  const seed = seedFromId(frame.id);
  const palette = [frame.accent, frame.accent2, "#38bdf8", "#4ade80", "#fb923c", "#f472b6"];
  ctx.save();
  switch (frame.id) {
    case "pasar-malam": {
      // Lapangan bintang kecil + confetti meriah di seluruh latar
      const rnd = mulberry32(seed);
      for (let i = 0; i < 70; i++) {
        drawStar(ctx, rnd() * w, rnd() * h, 4 + rnd() * 7, rnd() < 0.5 ? frame.accent : "#ffffff");
      }
      ctx.globalAlpha = 0.8;
      drawConfetti(ctx, w, h, palette, seed + 3, 60, false);
      ctx.globalAlpha = 1;
      drawHalftone(ctx, w, h, "#ffffff", 0.1, 64, 9);
      break;
    }
    case "balon-pastel": {
      // Polkadot pastel lembut
      const rnd = mulberry32(seed);
      const cols = ["#f9a8d4", "#93c5fd", "#fde68a", "#86efac", "#c4b5fd"];
      for (let y = 46; y < h; y += 92) {
        for (let x = 46; x < w; x += 92) {
          ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.arc(x + (rnd() - 0.5) * 18, y + (rnd() - 0.5) * 18, 11 + rnd() * 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      drawHalftone(ctx, w, h, "#ffffff", 0.35, 72, 8);
      break;
    }
    case "romans-mawar": {
      // Hati-hati kecil samar berserakan
      const rnd = mulberry32(seed);
      ctx.globalAlpha = 0.16;
      for (let i = 0; i < 42; i++) {
        drawHeart(ctx, rnd() * w, rnd() * h, 10 + rnd() * 12, frame.accent);
      }
      break;
    }
    case "wedding-emas": {
      // Polkadot emas sangat halus + kilau
      const rnd = mulberry32(seed);
      ctx.fillStyle = frame.accent2;
      for (let y = 52; y < h; y += 104) {
        for (let x = 52; x < w; x += 104) {
          ctx.globalAlpha = 0.14;
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 22; i++) {
        drawSparkle(ctx, rnd() * w, rnd() * h, 6 + rnd() * 8, frame.accent2);
      }
      break;
    }
    case "neon-night": {
      drawNeonGrid(ctx, w, h, frame.accent);
      drawHalftone(ctx, w, h, frame.accent, 0.14, 58, 8);
      const rnd = mulberry32(seed);
      for (let i = 0; i < 36; i++) {
        drawSparkle(ctx, rnd() * w, rnd() * h, 5 + rnd() * 8, rnd() < 0.5 ? frame.accent : frame.accent2);
      }
      break;
    }
    case "komik-pop": {
      // Sinar matahari pop-art dari sudut kiri atas + halftone kontras dua lapis
      ctx.save();
      ctx.translate(0, 0);
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.16;
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI / 2 / 12) * i;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 1500, Math.sin(a) * 1500);
        ctx.lineTo(Math.cos(a + 0.06) * 1500, Math.sin(a + 0.06) * 1500);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      drawHalftone(ctx, w, h, "#111827", 0.16, 46, 10);
      drawHalftone(ctx, w, h, "#ffffff", 0.2, 92, 7);
      break;
    }
    case "antariksa": {
      // Ladang bintang padat + planet-planet kecil jauh
      const rnd = mulberry32(seed);
      for (let i = 0; i < 150; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 1.6 + rnd() * 3.4;
        ctx.fillStyle = rnd() < 0.6 ? "#ffffff" : rnd() < 0.5 ? frame.accent : frame.accent2;
        ctx.globalAlpha = 0.35 + rnd() * 0.6;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 18; i++) {
        drawSparkle(ctx, rnd() * w, rnd() * h, 5 + rnd() * 9, rnd() < 0.5 ? "#ffffff" : frame.accent);
      }
      break;
    }
    case "retro-film": {
      // Garis diagonal samar ala kertas tua
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = 0.045;
      ctx.lineWidth = 10;
      for (let x = -h; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h, h);
        ctx.stroke();
      }
      break;
    }
    case "natal": {
      const rnd = mulberry32(seed);
      for (let i = 0; i < 26; i++) {
        drawStar(ctx, rnd() * w, rnd() * h, 5 + rnd() * 7, frame.accent);
      }
      break;
    }
    case "minimal-putih": {
      // Titik-titik sangat halus, tetap bersih
      ctx.fillStyle = frame.accent2;
      ctx.globalAlpha = 0.16;
      for (let y = 60; y < h; y += 130) {
        for (let x = 60; x < w; x += 130) {
          ctx.beginPath();
          ctx.arc(x, y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

/** Border ganda berkilau mengelilingi seluruh frame. */
function drawOuterBorder(ctx: CanvasRenderingContext2D, frame: FrameTheme, w: number, h: number) {
  if (frame.decor.includes("film")) return; // sisi film dipakai lubang sprocket
  ctx.save();
  if (frame.decor.includes("minimal")) {
    ctx.strokeStyle = frame.accent2;
    ctx.lineWidth = 3;
    roundRect(ctx, 26, 26, w - 52, h - 52, 28);
    ctx.stroke();
    ctx.strokeStyle = frame.accent;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 36, 36, w - 72, h - 72, 24);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const glow = frame.decor.includes("neon");
  ctx.strokeStyle = frame.accent;
  if (glow) {
    ctx.shadowColor = frame.accent;
    ctx.shadowBlur = 26;
  }
  ctx.lineWidth = 10;
  roundRect(ctx, 20, 20, w - 40, h - 40, 34);
  ctx.stroke();
  ctx.shadowBlur = glow ? 18 : 0;
  ctx.strokeStyle = frame.accent2;
  ctx.lineWidth = 4;
  roundRect(ctx, 38, 38, w - 76, h - 76, 28);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Kilau kecil di keempat sudut border
  const corners: Array<[number, number]> = [
    [20, 20],
    [w - 20, 20],
    [20, h - 20],
    [w - 20, h - 20],
  ];
  for (const [x, y] of corners) {
    drawSparkle(ctx, x, y, 17, frame.accent);
  }
  ctx.restore();
}

function drawDecor(
  ctx: CanvasRenderingContext2D,
  frame: FrameTheme,
  w: number,
  h: number,
  area: "back" | "front",
) {
  const palette = [frame.accent, frame.accent2, "#38bdf8", "#4ade80", "#fb923c", "#f472b6"];
  const seed = seedFromId(frame.id);
  for (const kind of frame.decor) {
    if (area === "back") {
      if (kind === "lights") drawLights(ctx, w, h, palette);
      if (kind === "bunting") drawBunting(ctx, w, h, palette);
      if (kind === "film") {
        drawFilmHoles(ctx, w, h);
        drawGrain(ctx, w, h, seed);
      }
      if (kind === "snow") drawSnow(ctx, w, h, seed);
      if (kind === "clouds") {
        drawCloud(ctx, 130, 120, 44, 0.85);
        drawCloud(ctx, w - 140, 108, 50, 0.85);
        drawCloud(ctx, w / 2, 66, 36, 0.6);
        drawCloud(ctx, 170, h - 90, 38, 0.7);
        drawCloud(ctx, w - 180, h - 96, 42, 0.7);
      }
      if (kind === "neon") {
        ctx.save();
        ctx.strokeStyle = frame.accent;
        ctx.shadowColor = frame.accent;
        ctx.shadowBlur = 30;
        ctx.lineWidth = 7;
        roundRect(ctx, 52, 52, w - 104, h - 104, 30);
        ctx.stroke();
        ctx.strokeStyle = frame.accent2;
        ctx.shadowColor = frame.accent2;
        ctx.shadowBlur = 22;
        ctx.lineWidth = 4;
        roundRect(ctx, 68, 68, w - 136, h - 136, 26);
        ctx.stroke();
        ctx.restore();
      }
      if (kind === "minimal") {
        ctx.save();
        ctx.strokeStyle = frame.accent2;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(60, 152);
        ctx.lineTo(w - 60, 152);
        ctx.moveTo(60, h - 132);
        ctx.lineTo(w - 60, h - 132);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Dekorasi depan: terkonsentrasi di header, footer & sudut agar slot foto aman
      if (kind === "confetti") {
        drawConfetti(ctx, w, h, palette, seed + 11, 46, true);
      }
      if (kind === "sparkles") {
        const gold = frame.id === "wedding-emas";
        const c1 = gold ? frame.accent2 : frame.accent;
        const c2 = gold ? frame.accent : frame.accent2;
        drawSparkle(ctx, 150, 66, 20, c1);
        drawSparkle(ctx, w - 150, 66, 20, c2);
        drawSparkle(ctx, 92, 150, 13, c2);
        drawSparkle(ctx, w - 92, 150, 13, c1);
        drawSparkle(ctx, 120, h - 66, 15, c2);
        drawSparkle(ctx, w - 120, h - 66, 15, c1);
        drawSparkle(ctx, w / 2 - 300, 60, 12, c1);
        drawSparkle(ctx, w / 2 + 300, 60, 12, c2);
      }
      if (kind === "balloons") {
        // Gugus balon besar di kedua sisi atas + sudut bawah
        drawBalloon(ctx, 84, 104, 56, frame.accent);
        drawBalloon(ctx, 168, 84, 42, frame.accent2);
        drawBalloon(ctx, 140, 168, 34, "#facc15");
        drawBalloon(ctx, w - 84, 104, 56, frame.accent2);
        drawBalloon(ctx, w - 168, 84, 42, "#38bdf8");
        drawBalloon(ctx, w - 140, 168, 34, "#4ade80");
        drawBalloon(ctx, 88, h - 108, 38, "#4ade80");
        drawBalloon(ctx, 158, h - 76, 27, frame.accent2);
        drawBalloon(ctx, w - 88, h - 108, 38, frame.accent);
        drawBalloon(ctx, w - 158, h - 76, 27, "#facc15");
      }
      if (kind === "hearts") {
        drawHeart(ctx, 96, 100, 42, frame.accent);
        drawHeart(ctx, 178, 74, 27, frame.accent2);
        drawHeart(ctx, 66, 176, 22, frame.accent2);
        drawHeart(ctx, w - 96, 100, 42, frame.accent2);
        drawHeart(ctx, w - 178, 74, 27, frame.accent);
        drawHeart(ctx, w - 66, 176, 22, frame.accent);
        drawHeart(ctx, 120, h - 84, 28, frame.accent2);
        drawHeart(ctx, 196, h - 62, 18, frame.accent);
        drawHeart(ctx, w - 120, h - 84, 28, frame.accent);
        drawHeart(ctx, w - 196, h - 62, 18, frame.accent2);
        drawHeart(ctx, w / 2 - 320, 92, 16, frame.accent2);
        drawHeart(ctx, w / 2 + 320, 92, 16, frame.accent);
      }
      if (kind === "flowers") {
        // Karangan bunga besar di sudut-sudut
        const main = frame.id === "wedding-emas" ? "#f59e0b" : frame.accent2;
        const alt = frame.id === "wedding-emas" ? frame.accent2 : frame.accent;
        drawFlower(ctx, 88, 92, 36, main);
        drawFlower(ctx, 152, 62, 24, alt);
        drawFlower(ctx, 62, 156, 22, alt);
        drawFlower(ctx, w - 88, 92, 36, main);
        drawFlower(ctx, w - 152, 62, 24, alt);
        drawFlower(ctx, w - 62, 156, 22, alt);
        drawFlower(ctx, 96, h - 80, 27, alt);
        drawFlower(ctx, 158, h - 58, 18, main);
        drawFlower(ctx, w - 96, h - 80, 27, alt);
        drawFlower(ctx, w - 158, h - 58, 18, main);
      }
      if (kind === "stars") {
        drawStar(ctx, 66, 196, 21, frame.accent);
        drawStar(ctx, w - 66, 196, 21, frame.accent2);
        drawStar(ctx, 128, 158, 14, frame.accent2);
        drawStar(ctx, w - 128, 158, 14, frame.accent);
        drawStar(ctx, w / 2 - 330, 66, 15, frame.accent2);
        drawStar(ctx, w / 2 + 330, 66, 15, frame.accent);
        drawStar(ctx, 84, h - 170, 15, frame.accent2);
        drawStar(ctx, w - 84, h - 170, 15, frame.accent);
      }
      if (kind === "trees") {
        // Pohon natal kecil di sudut bawah + bola ornamen menggantung di header
        drawPineTree(ctx, 104, h - 26, 92, "#14532d", "#16a34a");
        drawPineTree(ctx, w - 104, h - 26, 92, "#14532d", "#16a34a");
        drawPineTree(ctx, 196, h - 22, 56, "#166534", "#22c55e");
        drawPineTree(ctx, w - 196, h - 22, 56, "#166534", "#22c55e");
        drawStar(ctx, 104, h - 128, 13, frame.accent);
        drawStar(ctx, w - 104, h - 128, 13, frame.accent);
        drawOrnamentBall(ctx, 250, 0, 74, 21, "#ef4444");
        drawOrnamentBall(ctx, w - 250, 0, 58, 17, frame.accent);
        drawOrnamentBall(ctx, 330, 0, 44, 14, "#38bdf8");
        drawOrnamentBall(ctx, w - 330, 0, 88, 19, "#f472b6");
      }
      if (kind === "neon") {
        drawSparkle(ctx, 110, 120, 20, frame.accent);
        drawSparkle(ctx, w - 110, 120, 20, frame.accent2);
        drawSparkle(ctx, 110, h - 90, 16, frame.accent2);
        drawSparkle(ctx, w - 110, h - 90, 16, frame.accent);
      }
      if (kind === "starburst") {
        drawBurst(ctx, 148, 112, 88, "#ef4444", "POW!", -0.16);
        drawBurst(ctx, w - 150, h - 88, 80, "#facc15", "WOW!", 0.14);
        drawBurst(ctx, w - 120, 92, 42, "#38bdf8", undefined, 0.22);
      }
      if (kind === "speech") {
        drawSpeechBalloon(ctx, 252, 84, 58, 38, -1);
        drawSpeechBalloon(ctx, 168, h - 76, 66, 44, -1);
      }
      if (kind === "space") {
        drawPlanet(ctx, w - 158, 116, 52, "#a855f7", "#facc15");
        drawUFO(ctx, 138, 104, 58);
        drawRocket(ctx, 118, h - 96, 48, 0.45);
        drawAlien(ctx, w - 108, h - 92, 42);
        drawPlanet(ctx, 210, h - 66, 24, "#38bdf8", "#f472b6");
      }
    }
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Gambar strip lengkap ke canvas 1200x1800. Dipakai oleh composeStrip
 * (hasil akhir) maupun renderFramePreview (miniatur galeri).
 */
function composeCanvas(
  images: AnyImage[],
  frame: FrameTheme,
  layout: LayoutDef,
  dateLabel: string,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = PRINT_W;
  canvas.height = PRINT_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung di browser ini.");

  // Latar gradasi
  const grad = ctx.createLinearGradient(0, 0, 0, PRINT_H);
  grad.addColorStop(0, frame.bg[0]);
  grad.addColorStop(1, frame.bg[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PRINT_W, PRINT_H);

  drawPattern(ctx, frame, PRINT_W, PRINT_H);
  drawDecor(ctx, frame, PRINT_W, PRINT_H, "back");
  drawOuterBorder(ctx, frame, PRINT_W, PRINT_H);

  // Area slot foto
  const margin = frame.decor.includes("film") ? 84 : 60;
  const headerH = 210;
  const footerH = 130;
  const gap = 28;
  const areaX = margin;
  const areaY = headerH;
  const areaW = PRINT_W - margin * 2;
  const areaH = PRINT_H - headerH - footerH;

  const slotW = layout.cols === 1 ? areaW : (areaW - gap) / 2;
  const slotH =
    layout.rows === 1 ? areaH : (areaH - gap * (layout.rows - 1)) / layout.rows;

  /**
   * Kotak slot untuk pose ke-i. Layout 1x1 (Sekali Jepret): satu slot besar
   * terpusat mengikuti rasio foto pertama — sebesar mungkin di dalam area
   * slot tanpa memotong foto dan tanpa masuk ke wilayah header/footer,
   * sehingga dekorasi frame tidak menutupi foto.
   */
  const slotRect = (i: number): { x: number; y: number; w: number; h: number } => {
    if (layout.cols === 1 && layout.rows === 1 && images.length > 0) {
      const ar = imgW(images[0]) / imgH(images[0]);
      let w = areaW;
      let h = Math.round(w / ar);
      if (h > areaH) {
        h = areaH;
        w = Math.round(h * ar);
      }
      return {
        x: areaX + Math.round((areaW - w) / 2),
        y: areaY + Math.round((areaH - h) / 2),
        w,
        h,
      };
    }
    const col = layout.cols === 1 ? 0 : i % 2;
    const row = layout.cols === 1 ? i : Math.floor(i / 2);
    return {
      x: areaX + col * (slotW + gap),
      y: areaY + row * (slotH + gap),
      w: slotW,
      h: slotH,
    };
  };

  // Panel miring ala komik untuk Komik Pop: backing putih-hitam sedikit miring di balik slot
  if (frame.id === "komik-pop") {
    images.slice(0, layout.poses).forEach((_, i) => {
      const { x, y, w: slotW, h: slotH } = slotRect(i);
      ctx.save();
      ctx.translate(x + slotW / 2, y + slotH / 2);
      ctx.rotate(i % 2 === 0 ? -0.013 : 0.013);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-slotW / 2 - 15, -slotH / 2 - 15, slotW + 30, slotH + 30);
      ctx.fillStyle = "#111827";
      ctx.fillRect(-slotW / 2 - 7, -slotH / 2 - 7, slotW + 14, slotH + 14);
      ctx.restore();
    });
  }

  images.slice(0, layout.poses).forEach((img, i) => {
    const { x, y, w: slotW, h: slotH } = slotRect(i);
    ctx.save();
    roundRect(ctx, x, y, slotW, slotH, 22);
    ctx.clip();
    drawCover(ctx, img, x, y, slotW, slotH);
    ctx.restore();
    // Border slot berlapis: aksen luar + garis tema di dalam
    ctx.save();
    if (frame.id === "komik-pop") {
      // Outline hitam ekstra tebal ala panel komik
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 17;
      roundRect(ctx, x, y, slotW, slotH, 22);
      ctx.stroke();
    } else if (!frame.decor.includes("minimal")) {
      ctx.strokeStyle = frame.accent2;
      ctx.lineWidth = 13;
      roundRect(ctx, x, y, slotW, slotH, 22);
      ctx.stroke();
    }
    ctx.strokeStyle = frame.slotBorder;
    ctx.lineWidth = frame.decor.includes("minimal") ? 4 : 7;
    roundRect(ctx, x, y, slotW, slotH, 22);
    ctx.stroke();
    ctx.restore();
  });

  drawDecor(ctx, frame, PRINT_W, PRINT_H, "front");

  // Judul frame — besar, ber-outline & ber-shadow agar menonjol
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const titleSize = frame.title.length > 12 ? 88 : 108;
  ctx.font = `700 ${titleSize}px ${frame.titleFont}, "Baloo 2", sans-serif`;
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowOffsetY = 6;
  ctx.shadowBlur = 0;
  if (frame.decor.includes("neon")) {
    ctx.shadowColor = frame.accent;
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 0;
  }
  ctx.strokeStyle =
    frame.id === "minimal-putih" || frame.id === "komik-pop"
      ? "rgba(255,255,255,0.92)"
      : "rgba(0,0,0,0.32)";
  ctx.lineWidth = Math.max(6, titleSize / 11);
  ctx.strokeText(frame.title, PRINT_W / 2, 116);
  ctx.fillStyle = frame.textColor;
  ctx.fillText(frame.title, PRINT_W / 2, 116);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.font = `700 38px "Nunito", sans-serif`;
  ctx.globalAlpha = 0.95;
  ctx.fillText(frame.subtitle, PRINT_W / 2, 180);
  ctx.restore();

  // Kaki frame: tanggal + merek
  ctx.save();
  ctx.fillStyle = frame.textColor;
  ctx.textAlign = "center";
  ctx.globalAlpha = 0.95;
  ctx.font = `700 37px "Nunito", sans-serif`;
  ctx.fillText(dateLabel, PRINT_W / 2, PRINT_H - 80);
  ctx.font = `600 28px "Nunito", sans-serif`;
  ctx.globalAlpha = 0.75;
  ctx.fillText("dibuat dengan Jepretin — gratis, tanpa login", PRINT_W / 2, PRINT_H - 36);
  ctx.restore();

  return canvas;
}

/**
 * Komposit foto-foto hasil jepretan menjadi satu strip siap unduh/cetak
 * berukuran 1200 x 1800 px (4x6 inci @300dpi), lengkap dengan frame prosedural.
 */
export async function composeStrip(
  photoDataUrls: string[],
  frame: FrameTheme,
  layout: LayoutDef,
  dateLabel: string,
): Promise<string> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* abaikan */
    }
  }
  const images = await Promise.all(photoDataUrls.map(loadImage));
  return composeCanvas(images, frame, layout, dateLabel).toDataURL("image/png");
}

/** Foto dummy prosedural untuk isi slot pada miniatur galeri frame. */
function makeDummyPhoto(variant: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 800;
  c.height = 600;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const skies: Array<[string, string]> = [
    ["#fda4af", "#f59e0b"],
    ["#7dd3fc", "#6366f1"],
    ["#86efac", "#0ea5e9"],
  ];
  const [top, bottom] = skies[variant % skies.length];
  const grad = ctx.createLinearGradient(0, 0, 0, 600);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 800, 600);
  // Matahari / bulan
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.arc(640 - variant * 90, 120, 52, 0, Math.PI * 2);
  ctx.fill();
  // Bukit
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(180, 640, 420, 190, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(680, 660, 460, 210, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Siluet orang: kepala + bahu (dua orang, geser per varian)
  const people: Array<[number, number, number, string]> = [
    [330, 400, 1, "#1e1b4b"],
    [490, 415, 0.82, "#312e81"],
  ];
  people.forEach(([px, py, s, color], idx) => {
    if (variant === 1 && idx === 1) return; // varian tengah: satu orang saja
    const ox = (variant - 1) * 26;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px + ox, py - 95 * s, 62 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(px + ox, py + 95 * s, 118 * s, 105 * s, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  });
  // Bintang/confetti kecil penanda pose
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 14; i++) {
    const x = 40 + ((i * 173 + variant * 61) % 720);
    const y = 36 + ((i * 97 + variant * 43) % 220);
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

/**
 * Render miniatur strip asli (layout Strip 3) ke canvas target kecil,
 * memakai jalur compositing yang sama persis dengan hasil akhir.
 */
export async function renderFramePreview(
  target: HTMLCanvasElement,
  frame: FrameTheme,
): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* abaikan */
    }
  }
  const dummies = [makeDummyPhoto(0), makeDummyPhoto(1), makeDummyPhoto(2)];
  const full = composeCanvas(dummies, frame, LAYOUTS[0], "Contoh Hasil Jepretin");
  const ctx = target.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.drawImage(full, 0, 0, target.width, target.height);
}
