import { CONFIG } from './core/config.js';
import { ResponsiveCanvas } from './core/canvas.js';
import { GameEngine } from './core/engine.js';
import { createInitialState } from './core/state.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Draws the Phase 01 foundation nautical canvas scene:
 * deep ocean gradient, faint nautical chart grid, rhumb lines,
 * rotating compass rose watermark, animated ocean waves, sea mist,
 * brass border frame, and title emblem.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} elapsed
 */
function renderFoundationScene(ctx, elapsed) {
  // 1. Deep ocean background gradient
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 60, W * 0.5, H * 0.5, W * 0.72);
  bg.addColorStop(0, '#12314d');
  bg.addColorStop(0.45, COLORS.navyMid);
  bg.addColorStop(0.85, COLORS.navyDeep);
  bg.addColorStop(1, COLORS.navyAbyss);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle nautical chart latitude/longitude grid
  ctx.save();
  ctx.strokeStyle = 'rgba(138, 208, 216, 0.06)';
  ctx.lineWidth = 1;
  const gridStep = 64;
  ctx.beginPath();
  for (let x = gridStep; x < W; x += gridStep) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = gridStep; y < H; y += gridStep) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();

  // 3. Faint rhumb lines radiating from compass center
  const cx = W * 0.5;
  const cy = H * 0.46;
  ctx.strokeStyle = 'rgba(201, 151, 62, 0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const angle = (i * Math.PI) / 8;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * 760, cy + Math.sin(angle) * 760);
  }
  ctx.stroke();
  ctx.restore();

  // 4. Watermark compass rose
  drawCompassRose(ctx, cx, cy, 210, elapsed * 0.04);

  // 5. Layered animated ocean waves along the bottom horizon
  drawWaveLayer(ctx, 565, 16, 0.0085, elapsed * 0.65, 'rgba(15, 76, 92, 0.55)');
  drawWaveLayer(ctx, 600, 12, 0.011, -elapsed * 0.85, 'rgba(27, 107, 122, 0.48)');
  drawWaveLayer(ctx, 638, 9, 0.014, elapsed * 1.15, 'rgba(14, 34, 56, 0.72)');

  // 6. Soft atmospheric sea mist band
  const mist = ctx.createLinearGradient(0, 480, 0, H);
  mist.addColorStop(0, 'rgba(138, 208, 216, 0)');
  mist.addColorStop(0.55, 'rgba(138, 208, 216, 0.06)');
  mist.addColorStop(1, 'rgba(8, 20, 33, 0.35)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 480, W, H - 480);

  // 7. Decorative brass chart border frame
  drawBrassFrame(ctx);

  // 8. Title emblem
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '700 13px "Inter", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(232, 193, 106, 0.78)';
  ctx.letterSpacing = '4px';
  ctx.fillText('PHASE 01  ·  PROJECT FOUNDATION', cx, cy - 82);

  ctx.shadowColor = 'rgba(232, 193, 106, 0.25)';
  ctx.shadowBlur = 24;
  ctx.font = '700 58px "Cinzel", Georgia, serif';
  ctx.fillStyle = COLORS.creamParchment;
  ctx.letterSpacing = '6px';
  ctx.fillText(CONFIG.TITLE, cx, cy - 16);

  ctx.shadowBlur = 0;
  ctx.font = 'italic 500 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = 'rgba(230, 215, 185, 0.85)';
  ctx.letterSpacing = '1.5px';
  ctx.fillText(CONFIG.SUBTITLE, cx, cy + 36);

  // Golden divider rule
  const ruleW = 240;
  const grad = ctx.createLinearGradient(cx - ruleW / 2, 0, cx + ruleW / 2, 0);
  grad.addColorStop(0, 'rgba(201, 151, 62, 0)');
  grad.addColorStop(0.5, 'rgba(232, 193, 106, 0.85)');
  grad.addColorStop(1, 'rgba(201, 151, 62, 0)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - ruleW / 2, cy + 68);
  ctx.lineTo(cx + ruleW / 2, cy + 68);
  ctx.stroke();

  ctx.font = '500 12px "Inter", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(138, 208, 216, 0.72)';
  ctx.letterSpacing = '2.5px';
  ctx.fillText('1280 × 720  ·  5 LEVELS  ·  20 PUZZLES  ·  READY', cx, cy + 98);
  ctx.restore();
}

function drawCompassRose(ctx, cx, cy, radius, rotation) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer degree rings
  ctx.strokeStyle = 'rgba(201, 151, 62, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(138, 208, 216, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 14, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating degree ticks
  ctx.save();
  ctx.rotate(rotation);
  for (let i = 0; i < 36; i += 1) {
    const a = (i * Math.PI * 2) / 36;
    const isMajor = i % 3 === 0;
    const rInner = radius - (isMajor ? 14 : 7);
    ctx.strokeStyle = isMajor ? 'rgba(232, 193, 106, 0.35)' : 'rgba(138, 208, 216, 0.2)';
    ctx.lineWidth = isMajor ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rInner, Math.sin(a) * rInner);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }

  // 4-point subtle star
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = 'rgba(201, 151, 62, 0.11)';
    ctx.beginPath();
    ctx.moveTo(0, -(radius - 26));
    ctx.lineTo(14, 0);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(138, 208, 216, 0.06)';
    ctx.beginPath();
    ctx.moveTo(0, -(radius - 26));
    ctx.lineTo(-14, 0);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  ctx.restore();
}

function drawWaveLayer(ctx, baseY, amplitude, frequency, phase, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 24) {
    const y = baseY + Math.sin(x * frequency + phase) * amplitude;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBrassFrame(ctx) {
  const pad = 22;
  ctx.save();
  ctx.strokeStyle = 'rgba(201, 151, 62, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

  ctx.strokeStyle = 'rgba(201, 151, 62, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + 6, pad + 6, W - (pad + 6) * 2, H - (pad + 6) * 2);

  // Corner diamonds
  const corners = [
    [pad, pad],
    [W - pad, pad],
    [pad, H - pad],
    [W - pad, H - pad],
  ];
  ctx.fillStyle = COLORS.goldBrass;
  for (const [x, y] of corners) {
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 5, y);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x - 5, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Could not find #game-canvas element.');
  }

  const state = createInitialState();
  const viewport = new ResponsiveCanvas(canvas);

  const engine = new GameEngine({
    viewport,
    onUpdate: (dt, elapsed) => {
      state.elapsed = elapsed;
      state.compassHeading = (state.compassHeading + dt * 2.5) % 360;
    },
    onRender: (ctx, elapsed) => {
      renderFoundationScene(ctx, elapsed);
    },
  });

  engine.start();

  // Expose minimal handle for debugging during early phases
  window.__COMPASS_ABACUS__ = { state, viewport, engine };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
