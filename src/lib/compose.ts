import type { FrameTheme, LayoutDef } from "./frames";

export const PRINT_W = 1200;
export const PRINT_H = 1800;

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
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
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

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(cx - s * 1.6, cy, cx - s * 0.9, cy - s * 1.1, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.9, cy - s * 1.1, cx + s * 1.6, cy, cx, cy + s * 0.9);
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
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.85, r * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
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

function drawLights(ctx: CanvasRenderingContext2D, w: number, colors: string[]) {
  // Dua baris lampu rumbai di bagian atas frame
  for (let row = 0; row < 2; row++) {
    const baseY = 18 + row * 34;
    const sag = 26 - row * 8;
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(w / 2, baseY + sag * 2, w, baseY);
    ctx.stroke();
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = t * w;
      const y = baseY + 2 * sag * t * (1 - t) * 2 + 8;
      const c = colors[i % colors.length];
      ctx.fillStyle = c;
      ctx.shadowColor = c;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawBunting(ctx: CanvasRenderingContext2D, w: number, y: number, colors: string[]) {
  const n = 12;
  const seg = w / n;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.quadraticCurveTo(w / 2, y + 44, w, y);
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const x0 = i * seg;
    const x1 = (i + 1) * seg;
    const ym = y + 22 - Math.abs(i - n / 2) * 1.2;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(x0 + 3, ym - 14);
    ctx.lineTo(x1 - 3, ym - 14);
    ctx.lineTo((x0 + x1) / 2, ym + 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSnow(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  const pts: Array<[number, number, number]> = [
    [70, 130, 7], [180, 70, 5], [330, 120, 6], [520, 60, 5], [760, 110, 7],
    [950, 70, 5], [1090, 140, 6], [90, 1620, 6], [260, 1700, 5], [1080, 1650, 7],
    [880, 1720, 5], [620, 1680, 6], [440, 1740, 5],
  ];
  for (const [x, y, r] of pts) {
    ctx.beginPath();
    ctx.arc(x % w, y % h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFilmHoles(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  const step = 92;
  for (let y = 60; y < h - 40; y += step) {
    roundRect(ctx, 14, y, 30, 48, 8);
    ctx.fill();
    roundRect(ctx, w - 44, y, 30, 48, 8);
    ctx.fill();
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
  const palette = [frame.accent, frame.accent2, "#38bdf8", "#4ade80", "#fb923c"];
  for (const kind of frame.decor) {
    if (area === "back") {
      if (kind === "lights") drawLights(ctx, w, palette);
      if (kind === "bunting") drawBunting(ctx, w, 96, palette);
      if (kind === "film") drawFilmHoles(ctx, w, h);
      if (kind === "snow") drawSnow(ctx, w, h);
      if (kind === "neon") {
        ctx.save();
        ctx.strokeStyle = frame.accent;
        ctx.shadowColor = frame.accent;
        ctx.shadowBlur = 28;
        ctx.lineWidth = 6;
        roundRect(ctx, 22, 22, w - 44, h - 44, 36);
        ctx.stroke();
        ctx.restore();
      }
      if (kind === "minimal") {
        ctx.save();
        ctx.strokeStyle = frame.accent2;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(60, 150);
        ctx.lineTo(w - 60, 150);
        ctx.moveTo(60, h - 130);
        ctx.lineTo(w - 60, h - 130);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Dekorasi depan: hanya di sudut header & footer agar tidak menutupi wajah
      if (kind === "balloons") {
        drawBalloon(ctx, 92, 96, 44, frame.accent);
        drawBalloon(ctx, 168, 128, 32, frame.accent2);
        drawBalloon(ctx, w - 92, 96, 44, frame.accent2);
        drawBalloon(ctx, w - 168, 128, 32, "#38bdf8");
        drawBalloon(ctx, 96, h - 92, 30, "#4ade80");
        drawBalloon(ctx, w - 96, h - 92, 30, frame.accent);
      }
      if (kind === "hearts") {
        drawHeart(ctx, 92, 92, 30, frame.accent);
        drawHeart(ctx, w - 92, 92, 30, frame.accent2);
        drawHeart(ctx, 128, h - 78, 20, frame.accent2);
        drawHeart(ctx, w - 128, h - 78, 20, frame.accent);
      }
      if (kind === "flowers") {
        drawFlower(ctx, 84, 88, 26, frame.accent2);
        drawFlower(ctx, w - 84, 88, 26, frame.accent2);
        drawFlower(ctx, 96, h - 76, 20, frame.accent);
        drawFlower(ctx, w - 96, h - 76, 20, frame.accent);
      }
      if (kind === "stars") {
        drawStar(ctx, 70, 190, 16, frame.accent);
        drawStar(ctx, w - 70, 190, 16, frame.accent2);
        drawStar(ctx, w / 2 - 190, 84, 13, frame.accent2);
        drawStar(ctx, w / 2 + 190, 84, 13, frame.accent);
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

  drawDecor(ctx, frame, PRINT_W, PRINT_H, "back");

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

  images.slice(0, layout.poses).forEach((img, i) => {
    const col = layout.cols === 1 ? 0 : i % 2;
    const row = layout.cols === 1 ? i : Math.floor(i / 2);
    const x = areaX + col * (slotW + gap);
    const y = areaY + row * (slotH + gap);
    ctx.save();
    roundRect(ctx, x, y, slotW, slotH, 22);
    ctx.clip();
    drawCover(ctx, img, x, y, slotW, slotH);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = frame.slotBorder;
    ctx.lineWidth = 8;
    roundRect(ctx, x, y, slotW, slotH, 22);
    ctx.stroke();
    ctx.restore();
  });

  drawDecor(ctx, frame, PRINT_W, PRINT_H, "front");

  // Judul frame
  ctx.save();
  ctx.fillStyle = frame.textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const titleSize = frame.title.length > 12 ? 74 : 92;
  ctx.font = `700 ${titleSize}px ${frame.titleFont}, "Baloo 2", sans-serif`;
  if (frame.decor.includes("neon")) {
    ctx.shadowColor = frame.accent;
    ctx.shadowBlur = 30;
  }
  ctx.fillText(frame.title, PRINT_W / 2, 118);
  ctx.shadowBlur = 0;
  ctx.font = `600 34px "Nunito", sans-serif`;
  ctx.globalAlpha = 0.9;
  ctx.fillText(frame.subtitle, PRINT_W / 2, 178);
  ctx.restore();

  // Kaki frame: tanggal + merek
  ctx.save();
  ctx.fillStyle = frame.textColor;
  ctx.textAlign = "center";
  ctx.globalAlpha = 0.95;
  ctx.font = `700 36px "Nunito", sans-serif`;
  ctx.fillText(dateLabel, PRINT_W / 2, PRINT_H - 82);
  ctx.font = `600 28px "Nunito", sans-serif`;
  ctx.globalAlpha = 0.75;
  ctx.fillText("dibuat dengan Jepretin — gratis, tanpa login", PRINT_W / 2, PRINT_H - 38);
  ctx.restore();

  return canvas.toDataURL("image/png");
}
