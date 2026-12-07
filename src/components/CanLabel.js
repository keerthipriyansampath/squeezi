import * as THREE from 'three';
import { BRAND, FLAVOURS } from '../config/theme';

const labelCanvasCache = new Map();
const labelCache = new Map();
const fruitTextureCache = new Map();
let cachedRoughnessCanvas = null;
let cachedRoughnessMap = null;

/**
 * Generates and caches the raw 1024x512 brushed aluminium roughness 2D canvas
 * so multiple WebGL contexts can each bind their own safe CanvasTexture without redrawing.
 */
export function getBrushedRoughnessCanvas() {
  if (cachedRoughnessCanvas) return cachedRoughnessCanvas;

  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Base neutral roughness tone (~0.85 multiplier so material roughness param stays faithful)
  ctx.fillStyle = '#d8d8d8';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal brushed aluminium micro-scratches
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 650; i++) {
    const y = rand() * h;
    const x = rand() * w;
    const len = 60 + rand() * 320;
    const alpha = 0.03 + rand() * 0.065;
    const bright = rand() > 0.5 ? 255 : 155;
    ctx.strokeStyle = `rgba(${bright}, ${bright}, ${bright}, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 0.7 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 1.4);
    ctx.stroke();
  }

  // Tiny subtle grain noise + faint condensation roughness variation
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rand() - 0.5) * 18;
    const v = Math.max(145, Math.min(255, data[i] + n));
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
  }
  ctx.putImageData(imgData, 0, 0);

  // Subtle glossy micro water-droplet spots (lower roughness = darker value)
  for (let i = 0; i < 90; i++) {
    const dx = rand() * w;
    const dy = 40 + rand() * (h - 80);
    const r = 2 + rand() * 5.5;
    const grad = ctx.createRadialGradient(dx, dy, 0, dx, dy, r);
    grad.addColorStop(0, 'rgba(65, 65, 65, 0.55)');
    grad.addColorStop(0.7, 'rgba(110, 110, 110, 0.25)');
    grad.addColorStop(1, 'rgba(216, 216, 216, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedRoughnessCanvas = canvas;
  return canvas;
}

export function createBrushedRoughnessTexture() {
  const tex = new THREE.CanvasTexture(getBrushedRoughnessCanvas());
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function getBrushedRoughnessMap() {
  if (cachedRoughnessMap) return cachedRoughnessMap;
  cachedRoughnessMap = createBrushedRoughnessTexture();
  return cachedRoughnessMap;
}

/**
 * Draws custom original fruit illustration on the 2048x1024 can wrap canvas.
 */
function drawFlavourFruit(ctx, flavourId, cx, cy, r, canPalette) {
  ctx.save();
  ctx.translate(cx, cy);

  if (flavourId === 'mango') {
    // Soft offset shadow
    ctx.save();
    ctx.rotate(-0.28);
    ctx.beginPath();
    ctx.ellipse(10, 12, r * 0.78, r * 0.98, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 16, 28, 0.28)';
    ctx.fill();

    // Tropical blush skin
    const skinGrad = ctx.createLinearGradient(-r, -r, r, r);
    skinGrad.addColorStop(0, '#FF4D1A');
    skinGrad.addColorStop(0.55, '#FF8F1A');
    skinGrad.addColorStop(1, '#FFD21F');
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.78, r * 0.98, 0, 0, Math.PI * 2);
    ctx.fillStyle = skinGrad;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#14101C';
    ctx.stroke();

    // Smooth golden mango flesh (soft radial gradient, no grid lines or hatching)
    const fleshGrad = ctx.createRadialGradient(
      -r * 0.12,
      -r * 0.16,
      r * 0.08,
      0,
      0,
      r * 0.86
    );
    fleshGrad.addColorStop(0, '#FFF4A3');
    fleshGrad.addColorStop(0.55, '#FFD026');
    fleshGrad.addColorStop(1, '#FF8C00');
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.64, r * 0.84, 0, 0, Math.PI * 2);
    ctx.fillStyle = fleshGrad;
    ctx.fill();

    // Soft glossy highlight
    const gleamGrad = ctx.createRadialGradient(
      -r * 0.22,
      -r * 0.34,
      r * 0.02,
      -r * 0.22,
      -r * 0.34,
      r * 0.28
    );
    gleamGrad.addColorStop(0, 'rgba(255, 253, 232, 0.58)');
    gleamGrad.addColorStop(1, 'rgba(255, 253, 232, 0)');
    ctx.beginPath();
    ctx.ellipse(-r * 0.22, -r * 0.34, r * 0.18, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fillStyle = gleamGrad;
    ctx.fill();
    ctx.restore();

    // Crisp green leaf at top right
    ctx.beginPath();
    ctx.moveTo(r * 0.28, -r * 0.78);
    ctx.quadraticCurveTo(r * 0.82, -r * 1.24, r * 0.98, -r * 0.66);
    ctx.quadraticCurveTo(r * 0.58, -r * 0.48, r * 0.28, -r * 0.78);
    ctx.closePath();
    ctx.fillStyle = canPalette.leaf;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#14101C';
    ctx.stroke();
  } else if (flavourId === 'watermelon-mint') {
    // Drop shadow
    ctx.save();
    ctx.translate(10, 12);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(r * 0.95, r * 0.55);
    ctx.quadraticCurveTo(0, r * 1.02, -r * 0.95, r * 0.55);
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 16, 28, 0.28)';
    ctx.fill();
    ctx.restore();

    // Deep green watermelon rind
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(r * 0.95, r * 0.55);
    ctx.quadraticCurveTo(0, r * 1.02, -r * 0.95, r * 0.55);
    ctx.closePath();
    ctx.fillStyle = '#1E9146';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#14101C';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Cream pith band
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.81);
    ctx.lineTo(r * 0.82, r * 0.46);
    ctx.quadraticCurveTo(0, r * 0.84, -r * 0.82, r * 0.46);
    ctx.closePath();
    ctx.fillStyle = '#F4FFE8';
    ctx.fill();

    // Vibrant ruby-pink flesh
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.74);
    ctx.lineTo(r * 0.72, r * 0.37);
    ctx.quadraticCurveTo(0, r * 0.71, -r * 0.72, r * 0.37);
    ctx.closePath();
    ctx.fillStyle = '#FF3864';
    ctx.fill();

    // Glossy teardrop seeds
    const seeds = [
      [0, -0.14, 0],
      [-0.28, 0.14, 0.3],
      [0.28, 0.14, -0.3],
      [0, 0.32, 0],
      [-0.45, 0.34, 0.45],
      [0.45, 0.34, -0.45],
    ];
    ctx.fillStyle = '#14101C';
    seeds.forEach(([sx, sy, rot]) => {
      ctx.save();
      ctx.translate(sx * r, sy * r);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.048, r * 0.088, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Fresh garden mint leaf
    ctx.beginPath();
    ctx.moveTo(r * 0.25, -r * 0.65);
    ctx.quadraticCurveTo(r * 0.84, -r * 1.12, r * 0.96, -r * 0.48);
    ctx.quadraticCurveTo(r * 0.56, -r * 0.36, r * 0.25, -r * 0.65);
    ctx.closePath();
    ctx.fillStyle = '#47E089';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#14101C';
    ctx.stroke();
  } else {
    // Citrus wheel for Orange Zing & Lime Kick
    const isLime = flavourId === 'lime-kick';
    const outer = isLime ? '#2E991F' : '#FF5E00';
    const pith = isLime ? '#F4FFE0' : '#FFF4E0';
    const flesh = isLime ? '#A4FA1E' : '#FF8819';
    const core = isLime ? '#E5FFAB' : '#FFD699';
    const seedCol = isLime ? '#1F6B14' : '#B83D00';

    ctx.beginPath();
    ctx.arc(8, 10, r * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 16, 28, 0.28)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = outer;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#14101C';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = pith;
    ctx.fill();

    for (let i = 0; i < 8; i++) {
      const a0 = (i * 45 + 5) * (Math.PI / 180);
      const a1 = ((i + 1) * 45 - 5) * (Math.PI / 180);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.7, a0, a1, false);
      ctx.arc(0, 0, r * 0.13, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = flesh;
      ctx.fill();

      if (i % 2 === 0) {
        const mid = (a0 + a1) / 2;
        ctx.save();
        ctx.translate(Math.cos(mid) * r * 0.34, Math.sin(mid) * r * 0.34);
        ctx.rotate(mid + Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.036, r * 0.068, 0, 0, Math.PI * 2);
        ctx.fillStyle = seedCol;
        ctx.globalAlpha = 0.75;
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
    ctx.fillStyle = core;
    ctx.fill();

    // Citrus leaf
    ctx.beginPath();
    ctx.moveTo(r * 0.36, -r * 0.74);
    ctx.quadraticCurveTo(r * 0.88, -r * 1.15, r * 1.0, -r * 0.56);
    ctx.quadraticCurveTo(r * 0.62, -r * 0.42, r * 0.36, -r * 0.74);
    ctx.closePath();
    ctx.fillStyle = '#1E9E52';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#14101C';
    ctx.stroke();
  }

  ctx.restore();
}

function drawStarburstSeal(ctx, cx, cy, r, bg, fg, line1, line2) {
  ctx.save();
  const pts = 16;
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const a = (i * Math.PI) / pts;
    const rad = i % 2 === 0 ? r : r * 0.85;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#14101C';
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 30px "Unbounded", "Arial Black", sans-serif';
  ctx.fillText(line1, cx, cy - 12);
  ctx.font = '700 13px "Space Mono", monospace';
  ctx.fillText(line2, cx, cy + 20);
  ctx.restore();
}

/**
 * Generates and caches the 2048x1024 HTML5 Canvas for a flavour's slim can label.
 * Can be wrapped in independent THREE.CanvasTexture instances per WebGL context.
 */
export function getCanLabelCanvas(flavourId) {
  if (labelCanvasCache.has(flavourId)) {
    return labelCanvasCache.get(flavourId);
  }

  const flavour = FLAVOURS.find((f) => f.id === flavourId) || FLAVOURS[0];
  const c = flavour.can;

  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Vibrant base metallic print wrap
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, c.bodyLight);
  bgGrad.addColorStop(0.25, c.body);
  bgGrad.addColorStop(0.82, c.body);
  bgGrad.addColorStop(1, c.bodyDark);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle geometric background sunburst halo behind front artwork
  ctx.save();
  ctx.translate(1150, 390);
  ctx.fillStyle = 'rgba(255, 246, 224, 0.055)';
  for (let i = 0; i < 16; i++) {
    const a0 = (i * 22.5 * Math.PI) / 180;
    const a1 = ((i * 22.5 + 10) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 560, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle decorative bubbles across wrap
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.26)';
  ctx.lineWidth = 3.5;
  [
    [620, 170, 18], [1390, 150, 22], [1460, 590, 15], [880, 120, 12],
    [1680, 180, 16], [240, 160, 14], [480, 580, 12], [1260, 740, 16],
  ].forEach(([bx, by, br]) => {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // Top crisp micro ribbon
  ctx.fillStyle = 'rgba(255, 246, 224, 0.14)';
  ctx.fillRect(0, 0, width, 54);
  ctx.fillStyle = '#FFF6E0';
  ctx.font = '700 18px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `FRESH-PRESSED JUICE  ·  100% REAL FRUIT  ·  NO. ${flavour.number} ${flavour.shortName}  ·  CANNED COLD`,
    1024,
    28
  );
  ctx.fillText('SQUEEZI DRINKS LTD  ·  SMALL BATCH', 260, 28);
  ctx.fillText('330 ML  ·  SERVE ICE COLD', 1788, 28);

  // Wavy organic lower cream ribbon across entire 360° circumference (wraps seamlessly!)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 868);
  for (let x = 0; x <= width; x += 64) {
    const y = 868 + Math.sin((x / width) * Math.PI * 6) * 20;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = c.waveAccent;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 892);
  for (let x = 0; x <= width; x += 64) {
    const y = 892 + Math.sin((x / width) * Math.PI * 6) * 20;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = '#FFF6E0';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#14101C';
  ctx.stroke();

  ctx.fillStyle = '#14101C';
  ctx.font = '900 32px "Unbounded", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FRESH-PRESSED JUICE', 1024, 948);
  ctx.font = '700 18px "Space Mono", monospace';
  ctx.fillText('330 ML  ·  100% REAL FRUIT  ·  ZERO SYRUP', 1024, 988);

  ctx.font = '700 18px "Space Mono", monospace';
  ctx.fillText('COLD PRESSED · RECYCLE ME', 260, 962);
  ctx.fillText('SQUEEZI.DRINK · STAY LOUD', 1788, 962);
  ctx.restore();

  // =========================================================================
  // FRONT PANEL (centered at x = 1024, spanning x = 570..1480)
  // =========================================================================
  // Giant vertical SQUEEZI wordmark vertically centred along the left edge of front
  ctx.save();
  ctx.translate(752, 456);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#FFF6E0';
  ctx.font = '900 124px "Unbounded", "Arial Black", sans-serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-3px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(BRAND.name, 0, 0, 730);
  ctx.restore();

  // Bespoke bold fruit illustration on upper-right of front
  drawFlavourFruit(ctx, flavour.id, 1175, 345, 195, c);

  // Flavour number pill
  ctx.save();
  ctx.fillStyle = c.highlight;
  ctx.strokeStyle = '#14101C';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(940, 588, 148, 48, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#14101C';
  ctx.font = '700 22px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`NO. ${flavour.number}`, 1014, 613);

  // Big bold two-line flavour name
  ctx.fillStyle = '#FFF6E0';
  ctx.textAlign = 'left';
  ctx.font = '900 58px "Unbounded", "Arial Black", sans-serif';
  ctx.fillText(flavour.canLines[0], 940, 694, 515);
  ctx.font = '900 54px "Unbounded", "Arial Black", sans-serif';
  ctx.fillText(flavour.canLines[1], 940, 760, 515);

  // Accent bar + flavour tagline
  ctx.fillStyle = c.highlight;
  ctx.fillRect(940, 796, 470, 6);
  ctx.font = '700 19px "Space Mono", monospace';
  ctx.fillText(flavour.tagline, 940, 828, 495);
  ctx.restore();

  // =========================================================================
  // LEFT SIDE SEAM STRIPE (x: 420..565)
  // =========================================================================
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.28)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(432, 70);
  ctx.lineTo(432, 845);
  ctx.moveTo(564, 70);
  ctx.lineTo(564, 845);
  ctx.stroke();

  ctx.translate(498, 430);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = c.highlight;
  ctx.font = '700 28px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FRESH-PRESSED · SQUEEZED LOUD', 0, 0);
  ctx.restore();

  drawStarburstSeal(ctx, 498, 720, 74, c.highlight, '#14101C', '100%', 'REAL FRUIT');

  // =========================================================================
  // BACK PANEL LEFT HALF (x: 40..400): Giant Flavour Number + Tasting Notes
  // =========================================================================
  ctx.save();
  ctx.font = '900 180px "Unbounded", "Arial Black", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#FFF6E0';
  ctx.strokeText(flavour.number, 46, 108);

  ctx.fillStyle = c.highlight;
  ctx.font = '700 20px "Space Mono", monospace';
  ctx.fillText('FLAVOUR PROFILE', 52, 320);

  ctx.fillStyle = '#FFF6E0';
  ctx.font = '900 32px "Unbounded", "Arial Black", sans-serif';
  flavour.tagline.split(' · ').forEach((word, i) => {
    ctx.fillText(word, 52, 364 + i * 50, 340);
  });

  ctx.fillStyle = 'rgba(255, 246, 224, 0.88)';
  ctx.font = '700 18px "Space Mono", monospace';
  ctx.fillText('INGREDIENTS:', 52, 560);
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillText('Cold mountain spring water,', 52, 598);
  ctx.fillText(`fresh-pressed ${flavour.name.toLowerCase()},`, 52, 628);
  ctx.fillText('pressed peel oil & sea salt.', 52, 658);
  ctx.fillText('Zero syrup. Zero sweeteners.', 52, 696);
  ctx.restore();

  // =========================================================================
  // BACK PANEL RIGHT HALF (x: 1540..1995): Nutrition Box + Crisp Barcode
  // =========================================================================
  ctx.save();
  const boxX = 1548;
  const boxY = 104;
  const boxW = 436;
  const boxH = 446;

  ctx.fillStyle = 'rgba(20, 16, 28, 0.28)';
  ctx.strokeStyle = '#FFF6E0';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFF6E0';
  ctx.font = '900 28px "Unbounded", "Arial Black", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NUTRITION', boxX + 26, boxY + 52);
  ctx.fillStyle = c.highlight;
  ctx.font = '700 16px "Space Mono", monospace';
  ctx.fillText('PER 330 ML SLIM CAN', boxX + 26, boxY + 84);

  const nutritionRows = [
    ['ENERGY', '14 KCAL'],
    ['ADDED SUGAR', '0 G'],
    ['REAL FRUIT', '100% PRESSED'],
    ['FAT', '0 G'],
    ['SEA SALT', '0.08 G'],
    ['SWEETENERS', 'NONE'],
  ];

  nutritionRows.forEach(([label, val], idx) => {
    const ry = boxY + 132 + idx * 50;
    ctx.fillStyle = 'rgba(255, 246, 224, 0.26)';
    ctx.fillRect(boxX + 26, ry - 26, boxW - 52, 2);

    ctx.fillStyle = 'rgba(255, 246, 224, 0.88)';
    ctx.font = '700 18px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(label, boxX + 26, ry + 6);

    ctx.fillStyle = '#FFF6E0';
    ctx.font = '700 19px "Space Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(val, boxX + boxW - 26, ry + 6);
  });

  // Crisp Barcode Box
  const barX = 1574;
  const barY = 594;
  const barW = 384;
  const barH = 204;
  ctx.fillStyle = '#FFF6E0';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 16);
  ctx.fill();
  ctx.strokeStyle = '#14101C';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#14101C';
  const bars = [
    4, 2, 6, 3, 2, 5, 2, 4, 7, 2, 3, 5, 2, 2, 6, 4, 3, 2, 5, 2, 4, 3, 6, 2, 4,
    3, 5, 2, 4, 3,
  ];
  let cursor = barX + 30;
  bars.forEach((bw, idx) => {
    if (idx % 2 === 0) {
      ctx.fillRect(cursor, barY + 26, bw * 2.3, barH - 72);
    }
    cursor += bw * 2.3 + 3.5;
  });

  ctx.fillStyle = '#14101C';
  ctx.font = '700 19px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`5 060942 8800${flavour.number}`, barX + barW / 2, barY + barH - 20);
  ctx.restore();

  labelCanvasCache.set(flavourId, canvas);
  return canvas;
}

/**
 * Creates a fresh THREE.CanvasTexture bound to the caller's WebGL context from the cached 2D canvas.
 */
export function createCanLabelTexture(flavourId, maxAnisotropy = 16) {
  const texture = new THREE.CanvasTexture(getCanLabelCanvas(flavourId));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Cached THREE.CanvasTexture for the main shared 3D Scene.
 */
export function getCanLabelTexture(flavourId, maxAnisotropy = 16) {
  if (labelCache.has(flavourId)) {
    const existing = labelCache.get(flavourId);
    existing.anisotropy = Math.max(existing.anisotropy, maxAnisotropy);
    return existing;
  }

  const texture = createCanLabelTexture(flavourId, maxAnisotropy);
  labelCache.set(flavourId, texture);
  return texture;
}

/**
 * Generates a crisp 512x512 SRGB segmented fruit slice texture for the 3D orbiting fruit discs.
 */
export function getFruitSliceTexture(flavourId, maxAnisotropy = 8) {
  if (fruitTextureCache.has(flavourId)) {
    return fruitTextureCache.get(flavourId);
  }

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  // Full disc radius (256 = half of 512) so zero transparent outer margin bleeds black onto opaque caps;
  // the uniform cartoon outline is rendered by the 3D BackSide hull in FloatingFruit.jsx.
  const r = size / 2;

  if (flavourId === 'mango') {
    // Pre-fill full square canvas with outer rind colour to eliminate black mipmap fringe at UV edge
    ctx.fillStyle = '#E84A00';
    ctx.fillRect(0, 0, size, size);

    // Warm orange rind ring extending cleanly to the cap perimeter
    const rindGrad = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r);
    rindGrad.addColorStop(0, '#FF8C1A');
    rindGrad.addColorStop(1, '#E84A00');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = rindGrad;
    ctx.fill();

    // Smooth radial mango flesh: light yellow centre -> rich golden -> warm orange edge (zero lines/grid)
    const fleshGrad = ctx.createRadialGradient(cx - 12, cy - 12, 16, cx, cy, r * 0.89);
    fleshGrad.addColorStop(0, '#FFF6AD');
    fleshGrad.addColorStop(0.45, '#FFD93B');
    fleshGrad.addColorStop(0.82, '#FFA600');
    fleshGrad.addColorStop(1, '#FF7D00');
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.89, 0, Math.PI * 2);
    ctx.fillStyle = fleshGrad;
    ctx.fill();

    // Small soft luminous highlight
    const softHighlight = ctx.createRadialGradient(
      cx - 64,
      cy - 68,
      6,
      cx - 64,
      cy - 68,
      78
    );
    softHighlight.addColorStop(0, 'rgba(255, 254, 238, 0.62)');
    softHighlight.addColorStop(0.6, 'rgba(255, 252, 224, 0.22)');
    softHighlight.addColorStop(1, 'rgba(255, 252, 224, 0)');
    ctx.beginPath();
    ctx.arc(cx - 64, cy - 68, 78, 0, Math.PI * 2);
    ctx.fillStyle = softHighlight;
    ctx.fill();
  } else if (flavourId === 'watermelon-mint') {
    // Crisp watermelon wheel: green rind -> pale cream pith -> ruby seeded flesh (full-bleed to r = 256)
    ctx.fillStyle = '#1B8A43';
    ctx.fillRect(0, 0, size, size);

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = '#F2FFE5';
    ctx.fill();

    const flesh = ctx.createRadialGradient(cx, cy, 18, cx, cy, r * 0.8);
    flesh.addColorStop(0, '#FF5C85');
    flesh.addColorStop(0.65, '#FF2E5E');
    flesh.addColorStop(1, '#D91B49');
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
    ctx.fillStyle = flesh;
    ctx.fill();

    // Radial juicy swirls + dark glossy seeds
    for (let i = 0; i < 10; i++) {
      const a = (i * 36 * Math.PI) / 180;
      const sx = cx + Math.cos(a) * 122;
      const sy = cy + Math.sin(a) * 122;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#14101C';
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Orange Zing & Lime Kick segmented citrus cross-section (full-bleed to r = 256)
    const isLime = flavourId === 'lime-kick';
    const rind = isLime ? '#2B991C' : '#FF5A00';
    const pith = isLime ? '#F4FFE0' : '#FFF4E0';
    const flesh = isLime ? '#A4FA1E' : '#FF8419';
    const fleshHi = isLime ? '#D4FF7A' : '#FFB55E';
    const seedCol = isLime ? '#1E6E12' : '#B53B00';

    ctx.fillStyle = rind;
    ctx.fillRect(0, 0, size, size);

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = pith;
    ctx.fill();

    const segs = 10;
    for (let i = 0; i < segs; i++) {
      const a0 = ((i * 360) / segs + 4) * (Math.PI / 180);
      const a1 = (((i + 1) * 360) / segs - 4) * (Math.PI / 180);

      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.8, a0, a1, false);
      ctx.arc(cx, cy, r * 0.13, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = flesh;
      ctx.fill();

      // Juicy cell highlight
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.68, a0 + 0.06, a1 - 0.1, false);
      ctx.arc(cx, cy, r * 0.24, a1 - 0.1, a0 + 0.06, true);
      ctx.closePath();
      ctx.fillStyle = fleshHi;
      ctx.globalAlpha = 0.35;
      ctx.fill();
      ctx.globalAlpha = 1;

      if (i % 2 === 0) {
        const mid = (a0 + a1) / 2;
        ctx.save();
        ctx.translate(cx + Math.cos(mid) * 90, cy + Math.sin(mid) * 90);
        ctx.rotate(mid + Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = seedCol;
        ctx.globalAlpha = 0.72;
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 25, 0, Math.PI * 2);
    ctx.fillStyle = pith;
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;

  fruitTextureCache.set(flavourId, tex);
  return tex;
}

/**
 * Pre-generates all 4 flavour textures so mid-spin texture swaps are zero-jank.
 */
export function prewarmCanLabels(maxAnisotropy = 16) {
  FLAVOURS.forEach((f) => {
    getCanLabelTexture(f.id, maxAnisotropy);
    getFruitSliceTexture(f.id, Math.min(8, maxAnisotropy));
  });
  getBrushedRoughnessMap();
}
