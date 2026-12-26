import { CONFIG } from './config.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Compass Abacus — Layered Canvas Rendering System
 * Encapsulates reusable nautical environment drawing primitives
 * and coordinates background, scene, frame, and debug overlays.
 */
export class Renderer {
  constructor() {
    this.showDebug = false;
  }

  toggleDebug() {
    this.showDebug = !this.showDebug;
  }

  /**
   * Renders the shared nautical chart backdrop (ocean gradient, grid, rhumb lines).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  drawOceanBackdrop(ctx, elapsed) {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 60, W * 0.5, H * 0.5, W * 0.72);
    bg.addColorStop(0, '#12314d');
    bg.addColorStop(0.45, COLORS.navyMid);
    bg.addColorStop(0.85, COLORS.navyDeep);
    bg.addColorStop(1, COLORS.navyAbyss);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle animated light sheen drifting gently across the chart
    const sheenX = W * 0.5 + Math.sin(elapsed * 0.22) * 140;
    const sheenY = H * 0.36 + Math.cos(elapsed * 0.17) * 45;
    const sheen = ctx.createRadialGradient(sheenX, sheenY, 10, sheenX, sheenY, 340);
    sheen.addColorStop(0, 'rgba(54, 147, 163, 0.10)');
    sheen.addColorStop(1, 'rgba(54, 147, 163, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);

    // Latitude / longitude chart grid
    ctx.save();
    ctx.strokeStyle = 'rgba(138, 208, 216, 0.055)';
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

    // Rhumb lines radiating from chart center
    const cx = W * 0.5;
    const cy = H * 0.46;
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const angle = (i * Math.PI) / 8;
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * 780, cy + Math.sin(angle) * 780);
    }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Renders a delicate watermark compass rose.
   */
  drawCompassRose(ctx, cx, cy, radius, rotation = 0, alpha = 1) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, cy);

    ctx.strokeStyle = 'rgba(201, 151, 62, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(138, 208, 216, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(rotation);
    for (let i = 0; i < 36; i += 1) {
      const a = (i * Math.PI * 2) / 36;
      const isMajor = i % 3 === 0;
      const rInner = radius - (isMajor ? 14 : 7);
      ctx.strokeStyle = isMajor ? 'rgba(232, 193, 106, 0.36)' : 'rgba(138, 208, 216, 0.2)';
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rInner, Math.sin(a) * rInner);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();
    }

    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.fillStyle = 'rgba(201, 151, 62, 0.12)';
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

  /**
   * Renders layered animated ocean waves and atmospheric sea mist.
   */
  drawWavesAndMist(ctx, elapsed, offsetY = 0) {
    this.drawWaveLayer(ctx, 565 + offsetY, 16, 0.0085, elapsed * 0.65, 'rgba(15, 76, 92, 0.55)');
    this.drawWaveLayer(ctx, 600 + offsetY, 12, 0.011, -elapsed * 0.85, 'rgba(27, 107, 122, 0.48)');
    this.drawWaveLayer(ctx, 638 + offsetY, 9, 0.014, elapsed * 1.15, 'rgba(14, 34, 56, 0.72)');

    const mistTop = 480 + offsetY;
    const mist = ctx.createLinearGradient(0, mistTop, 0, H);
    mist.addColorStop(0, 'rgba(138, 208, 216, 0)');
    mist.addColorStop(0.55, 'rgba(138, 208, 216, 0.06)');
    mist.addColorStop(1, 'rgba(8, 20, 33, 0.35)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, mistTop, W, H - mistTop);
  }

  drawWaveLayer(ctx, baseY, amplitude, frequency, phase, color) {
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

  /**
   * Renders the decorative brass chart border with corner diamonds.
   */
  drawBrassFrame(ctx) {
    const pad = 22;
    ctx.save();
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

    ctx.strokeStyle = 'rgba(201, 151, 62, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad + 6, pad + 6, W - (pad + 6) * 2, H - (pad + 6) * 2);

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

  /**
   * Draws a subtle golden divider line.
   */
  drawGoldRule(ctx, cx, y, width = 240, alpha = 0.85) {
    ctx.save();
    const grad = ctx.createLinearGradient(cx - width / 2, 0, cx + width / 2, 0);
    grad.addColorStop(0, 'rgba(201, 151, 62, 0)');
    grad.addColorStop(0.5, `rgba(232, 193, 106, ${alpha})`);
    grad.addColorStop(1, 'rgba(201, 151, 62, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - width / 2, y);
    ctx.lineTo(cx + width / 2, y);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Renders lightweight FPS / scene telemetry when debug overlay is toggled.
   */
  drawDebugOverlay(ctx, engine, sceneName) {
    if (!this.showDebug) return;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 13, 23, 0.72)';
    ctx.fillRect(34, 34, 210, 56);
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(34, 34, 210, 56);

    ctx.font = '500 11px "Inter", monospace';
    ctx.fillStyle = COLORS.goldBright;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`FPS: ${engine.fps}   dt: ${(engine.deltaTime * 1000).toFixed(1)}ms`, 46, 44);
    ctx.fillStyle = COLORS.tealMist;
    ctx.fillText(`Scene: ${sceneName || 'none'}`, 46, 64);
    ctx.restore();
  }
}
