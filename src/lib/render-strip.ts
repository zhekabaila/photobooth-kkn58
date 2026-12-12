import {
  ADDRESSES,
  CANVAS,
  DOT_PATTERN,
  FOOTER,
  PHOTO_BORDER,
  SLOT,
  SLOT_Y,
  STICKERS,
  STICKER_STYLE,
  TITLE_BAR,
  WINDOW,
} from "@/config/frame";
import { EVENT } from "@/config/event";
import { THEMES, TOKENS, type ThemeId } from "@/config/themes";
import { FONT_FAMILY } from "@/lib/fonts";

export type Shot = CanvasImageSource | null;

export type StripAssets = {
  logo: HTMLImageElement | null;
  /** Nama font canvas untuk judul dan stiker. */
  display: string;
  /** Nama font canvas untuk isi. */
  body: string;
};

type Sticker = (typeof STICKERS)[number];

function font(weight: number, size: number, family: string) {
  return `${weight} ${size}px ${family}`;
}

async function loadLogo(): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return null;
  const image = new Image();
  image.src = "/logo-kkn58.png";
  try {
    await image.decode();
    // jangan pakai gambar tanpa ukuran: skala jadi Infinity dan drawImage gagal
    return image.naturalWidth > 0 && image.naturalHeight > 0 ? image : null;
  } catch {
    return null;
  }
}

async function buildStripAssets(): Promise<StripAssets> {
  const display = FONT_FAMILY.display;
  const body = FONT_FAMILY.body;

  if (typeof document !== "undefined" && document.fonts) {
    await Promise.allSettled([
      document.fonts.load(font(800, 100, display)),
      document.fonts.load(font(700, 100, body)),
      document.fonts.load(font(500, 100, body)),
    ]);
    await document.fonts.ready;
  }

  return { logo: await loadLogo(), display, body };
}

let assetsPromise: Promise<StripAssets> | null = null;

/**
 * Muat font dan logo sebelum menggambar strip.
 * Hasilnya di-cache: font dan logo tidak diunduh ulang tiap masuk layar result.
 */
export function loadStripAssets(): Promise<StripAssets> {
  assetsPromise ??= buildStripAssets().catch((error: unknown) => {
    assetsPromise = null;
    throw error;
  });
  return assetsPromise;
}

/** Kecilkan font sampai teks muat, jangan terpotong. */
function fitSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  family: string,
  maxSize: number,
  minSize: number,
  maxWidth: number,
) {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = font(weight, size, family);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = font(weight, size, family);
  return size;
}

function drawBackground(ctx: CanvasRenderingContext2D, bg: string) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

  const { spacing, radius, alpha } = DOT_PATTERN;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = TOKENS.leaf;
  for (let row = 0; row * spacing < CANVAS.height; row += 1) {
    const y = row * spacing + spacing / 2;
    const offset = row % 2 === 0 ? 0 : spacing / 2;
    for (let x = spacing / 2 + offset; x < CANVAS.width; x += spacing) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWindowBodies(ctx: CanvasRenderingContext2D) {
  for (const slotY of SLOT_Y) {
    const y = slotY + WINDOW.offsetY;
    ctx.fillStyle = TOKENS.ink;
    ctx.fillRect(
      WINDOW.x + WINDOW.shadow,
      y + WINDOW.shadow,
      WINDOW.width,
      WINDOW.height,
    );
    ctx.fillStyle = TOKENS.paper;
    ctx.fillRect(WINDOW.x, y, WINDOW.width, WINDOW.height);
  }
}

function drawEmptySlot(
  ctx: CanvasRenderingContext2D,
  slotY: number,
  index: number,
  assets: StripAssets,
) {
  ctx.fillStyle = TOKENS.paper;
  ctx.fillRect(SLOT.x, slotY, SLOT.width, SLOT.height);

  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = TOKENS.ink;
  ctx.font = font(800, 120, assets.display);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `Foto ${index + 1}`,
    SLOT.x + SLOT.width / 2,
    slotY + SLOT.height / 2,
  );
  ctx.restore();
}

function drawPhotos(
  ctx: CanvasRenderingContext2D,
  shots: Shot[],
  assets: StripAssets,
) {
  SLOT_Y.forEach((slotY, index) => {
    const shot = shots[index] ?? null;
    if (shot) {
      ctx.drawImage(shot, SLOT.x, slotY, SLOT.width, SLOT.height);
    } else {
      drawEmptySlot(ctx, slotY, index, assets);
    }

    const half = PHOTO_BORDER / 2;
    ctx.strokeStyle = TOKENS.ink;
    ctx.lineWidth = PHOTO_BORDER;
    ctx.strokeRect(
      SLOT.x - half,
      slotY - half,
      SLOT.width + PHOTO_BORDER,
      SLOT.height + PHOTO_BORDER,
    );
  });
}

function drawTitleBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  address: string,
  assets: StripAssets,
) {
  const centerY = y + TITLE_BAR / 2;

  // garis pemisah title bar, tepat di atas foto
  ctx.fillStyle = TOKENS.ink;
  ctx.fillRect(
    x + WINDOW.border,
    y + TITLE_BAR - 6,
    WINDOW.width - WINDOW.border * 2,
    6,
  );

  // 3 bulatan: coral, sun, leaf
  const bulatan = [TOKENS.coral, TOKENS.sun, TOKENS.leaf];
  bulatan.forEach((color, index) => {
    const cx = x + WINDOW.border + 44 + index * 56;
    ctx.beginPath();
    ctx.arc(cx, centerY, 26, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = TOKENS.ink;
    ctx.stroke();
  });

  // address bar
  const barX = x + WINDOW.border + 240;
  const barRight = x + WINDOW.width - WINDOW.border - 36;
  const barHeight = 96;
  const barY = centerY - barHeight / 2;

  ctx.beginPath();
  ctx.roundRect(barX, barY, barRight - barX, barHeight, barHeight / 2);
  ctx.fillStyle = TOKENS.paper;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = TOKENS.ink;
  ctx.stroke();

  ctx.fillStyle = TOKENS.ink;
  ctx.font = font(700, 44, assets.body);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(address, barX + 36, barY + barHeight / 2 + 2);
  ctx.textBaseline = "alphabetic";
}

function drawWindowFrames(
  ctx: CanvasRenderingContext2D,
  assets: StripAssets,
) {
  SLOT_Y.forEach((slotY, index) => {
    const x = WINDOW.x;
    const y = slotY + WINDOW.offsetY;

    ctx.strokeStyle = TOKENS.ink;
    ctx.lineWidth = WINDOW.border;
    ctx.strokeRect(
      x + WINDOW.border / 2,
      y + WINDOW.border / 2,
      WINDOW.width - WINDOW.border,
      WINDOW.height - WINDOW.border,
    );

    drawTitleBar(ctx, x, y, ADDRESSES[index], assets);
  });
}

function drawSticker(
  ctx: CanvasRenderingContext2D,
  sticker: Sticker,
  assets: StripAssets,
) {
  const { size, paddingX, paddingY } = STICKER_STYLE;

  ctx.save();
  ctx.translate(sticker.x, sticker.y);
  ctx.rotate((sticker.rotate * Math.PI) / 180);

  ctx.font = font(800, size, assets.display);
  const width = ctx.measureText(sticker.text).width + paddingX * 2;
  const height = size + paddingY * 2;
  const x = -width / 2;
  const y = -height / 2;
  const radius = height / 2;

  ctx.beginPath();
  ctx.roundRect(x + 6, y + 6, width, height, radius);
  ctx.fillStyle = TOKENS.ink;
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = TOKENS[sticker.tone];
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = TOKENS.ink;
  ctx.stroke();

  ctx.fillStyle = TOKENS.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(sticker.text, 0, 2);

  ctx.restore();
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  themeId: ThemeId,
  assets: StripAssets,
) {
  const theme = THEMES[themeId];
  const { x, y, size } = FOOTER.logo;

  if (assets.logo) {
    const scale = Math.min(
      size / assets.logo.width,
      size / assets.logo.height,
    );
    const width = assets.logo.width * scale;
    const height = assets.logo.height * scale;
    ctx.drawImage(
      assets.logo,
      x + (size - width) / 2,
      y + (size - height) / 2,
      width,
      height,
    );
  } else {
    // placeholder bila logo gagal dimuat
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = TOKENS.paper;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = TOKENS.ink;
    ctx.stroke();

    ctx.fillStyle = TOKENS.ink;
    ctx.font = font(800, 96, assets.display);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(EVENT.short, x + size / 2, y + size / 2);
  }

  const textX = FOOTER.textX;
  const maxWidth = FOOTER.textMaxWidth;
  ctx.fillStyle = theme.onBg;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  fitSize(
    ctx,
    EVENT.short,
    800,
    assets.display,
    FOOTER.short.size,
    90,
    maxWidth,
  );
  ctx.fillText(EVENT.short, textX, FOOTER.short.y);

  fitSize(
    ctx,
    EVENT.village,
    700,
    assets.body,
    FOOTER.village.size,
    48,
    maxWidth,
  );
  ctx.fillText(EVENT.village, textX, FOOTER.village.y);

  fitSize(
    ctx,
    EVENT.university,
    500,
    assets.body,
    FOOTER.university.size,
    40,
    maxWidth,
  );
  ctx.fillText(EVENT.university, textX, FOOTER.university.y);

  const meta = `${EVENT.school} · ${EVENT.date}`;
  fitSize(
    ctx,
    meta,
    700,
    assets.body,
    FOOTER.meta.size,
    36,
    CANVAS.width - 260,
  );
  ctx.textAlign = "center";
  ctx.fillText(meta, CANVAS.width / 2, FOOTER.meta.y);
}

/**
 * Gambar strip penuh. Urutan: background + pola → badan jendela → foto →
 * bingkai dan title bar → stiker → footer.
 */
export async function renderStrip(
  ctx: CanvasRenderingContext2D,
  shots: Shot[],
  themeId: ThemeId,
  assets: StripAssets,
) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  drawBackground(ctx, THEMES[themeId].bg);
  drawWindowBodies(ctx);
  drawPhotos(ctx, shots, assets);
  drawWindowFrames(ctx, assets);

  for (const sticker of STICKERS) {
    drawSticker(ctx, sticker, assets);
  }

  drawFooter(ctx, themeId, assets);
  ctx.restore();
}

/** Kanvas kosong berukuran strip. */
export function createStripCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS.width;
  canvas.height = CANVAS.height;
  return canvas;
}
