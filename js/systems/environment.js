import { CONFIG } from '../core/config.js';
import { ParticleSystem } from './particles.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Compass Abacus — Rich Nautical Environment Layer
 * Renders detailed ocean depth backgrounds, engraved navigation charts,
 * bathymetric contours, animated volumetric lights, drifting sea mist,
 * glowing floating particles, wave crest highlights, and brass machinery.
 */
export class NauticalEnvironment {
  constructor() {
    this.stormIntensity = 0; // 0 = calm, 1 = tempest
    this.accentColor = COLORS.tealCrest;
    this.particles = new ParticleSystem();
    this.particles.seedAmbient(38);
  }

  /**
   * Adjusts environment mood for the active level.
   * @param {{ stormIntensity?: number, accentColor?: string }} options
   */
  setMood({ stormIntensity = 0, accentColor = COLORS.tealCrest } = {}) {
    this.stormIntensity = Math.max(0, Math.min(1, stormIntensity));
    this.accentColor = accentColor;
  }

  /**
   * Advances animated environment particles.
   * @param {number} dt
   */
  update(dt) {
    this.particles.update(dt);
  }

  /**
   * Renders the full environment stack behind gameplay instruments.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  renderBackdrop(ctx, elapsed) {
    this._drawOceanDepth(ctx, elapsed);
    this._drawNavigationChart(ctx, elapsed);
    this._drawBathymetricContours(ctx, elapsed);
    this._drawVolumetricLightShafts(ctx, elapsed);
    this._drawLighthouseBeam(ctx, elapsed);
    this._drawDecorativeMachinery(ctx, elapsed);
    this._drawBeaconLights(ctx, elapsed);
    this.particles.render(ctx, elapsed, 0.72);
    this._drawOceanWaves(ctx, elapsed);
    this._drawSeaMist(ctx, elapsed);
  }

  /**
   * Renders foreground brass framing and corner rivets over the scene edges.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderFrame(ctx) {
    const pad = 18;
    ctx.save();

    // Outer deep vignette edge
    const edge = ctx.createRadialGradient(W * 0.5, H * 0.5, 360, W * 0.5, H * 0.5, 760);
    edge.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edge.addColorStop(1, 'rgba(3, 8, 16, 0.52)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);

    // Double brass chart frame
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

    ctx.strokeStyle = 'rgba(201, 151, 62, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad + 6, pad + 6, W - (pad + 6) * 2, H - (pad + 6) * 2);

    // Riveted brass corner plates
    const corners = [
      { x: pad, y: pad, sx: 1, sy: 1 },
      { x: W - pad, y: pad, sx: -1, sy: 1 },
      { x: pad, y: H - pad, sx: 1, sy: -1 },
      { x: W - pad, y: H - pad, sx: -1, sy: -1 },
    ];

    for (const c of corners) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.sx, c.sy);

      ctx.fillStyle = 'rgba(18, 28, 38, 0.9)';
      ctx.strokeStyle = 'rgba(201, 151, 62, 0.65)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(34, 0);
      ctx.lineTo(34, 8);
      ctx.lineTo(8, 8);
      ctx.lineTo(8, 34);
      ctx.lineTo(0, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Corner brass rivet
      ctx.fillStyle = COLORS.goldBright;
      ctx.beginPath();
      ctx.arc(5, 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  _drawOceanDepth(ctx, elapsed) {
    const storm = this.stormIntensity;
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.38, 50, W * 0.5, H * 0.5, W * 0.78);
    bg.addColorStop(0, storm > 0.4 ? '#113044' : '#143c57');
    bg.addColorStop(0.45, storm > 0.4 ? '#0a1e30' : '#0d263d');
    bg.addColorStop(0.85, '#071422');
    bg.addColorStop(1, '#040b14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle deep current ribbons
    ctx.save();
    ctx.strokeStyle = 'rgba(138, 208, 216, 0.04)';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i += 1) {
      const baseY = 140 + i * 135;
      const shift = Math.sin(elapsed * 0.25 + i * 1.6) * 28;
      ctx.beginPath();
      ctx.moveTo(-40, baseY + shift);
      ctx.bezierCurveTo(W * 0.32, baseY - 36 + shift, W * 0.68, baseY + 38 - shift, W + 40, baseY - shift);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawNavigationChart(ctx, elapsed) {
    ctx.save();

    // Fine latitude/longitude grid
    ctx.strokeStyle = 'rgba(138, 208, 216, 0.055)';
    ctx.lineWidth = 1;
    const step = 64;
    ctx.beginPath();
    for (let x = step; x < W; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = step; y < H; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    // Rhumb lines radiating from top-center navigation point
    const rx = W * 0.5;
    const ry = H * 0.44;
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const a = (i * Math.PI) / 8;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + Math.cos(a) * 820, ry + Math.sin(a) * 820);
    }
    ctx.stroke();

    // Subtle animated dotted chart routes
    ctx.strokeStyle = 'rgba(232, 193, 106, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 9]);
    ctx.lineDashOffset = -elapsed * 10;
    ctx.beginPath();
    ctx.moveTo(60, 210);
    ctx.quadraticCurveTo(380, 120, 640, 260);
    ctx.quadraticCurveTo(900, 400, 1220, 230);
    ctx.stroke();
    ctx.setLineDash([]);

    // Degree markings along top & left margins
    ctx.font = '500 9px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(138, 208, 216, 0.28)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const longs = ['064°W', '060°W', '056°W', '052°W', '048°W'];
    longs.forEach((lbl, i) => {
      ctx.fillText(lbl, 160 + i * 240, 26);
    });

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const lats = ['26°N', '20°N', '14°N', '08°N'];
    lats.forEach((lbl, i) => {
      ctx.fillText(lbl, 28, 150 + i * 140);
    });

    ctx.restore();
  }

  _drawBathymetricContours(ctx, elapsed) {
    ctx.save();
    ctx.globalAlpha = 0.52;
    this._drawContourSet(ctx, 130, 520, 1.05, elapsed * 0.12);
    this._drawContourSet(ctx, 1145, 220, 0.85, -elapsed * 0.1);
    this._drawContourSet(ctx, 1090, 555, 0.9, elapsed * 0.08);
    ctx.restore();
  }

  _drawContourSet(ctx, cx, cy, scale, phase) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    for (let ring = 3; ring >= 1; ring -= 1) {
      const rx = 50 + ring * 26;
      const ry = 28 + ring * 16;
      ctx.strokeStyle = ring === 1 ? 'rgba(54, 147, 163, 0.2)' : 'rgba(54, 147, 163, 0.09)';
      ctx.lineWidth = ring === 1 ? 1.1 : 0.9;
      ctx.beginPath();
      for (let i = 0; i <= 36; i += 1) {
        const a = (i / 36) * Math.PI * 2;
        const w = Math.sin(a * 3 + phase) * 7 + Math.cos(a * 5 - phase) * 3;
        const x = Math.cos(a) * (rx + w);
        const y = Math.sin(a) * (ry + w * 0.55);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawDecorativeMachinery(ctx, elapsed) {
    ctx.save();
    // Bottom-left interlocking brass gears
    ctx.globalAlpha = 0.24;
    this._drawGear(ctx, 92, H - 82, 58, 12, elapsed * 0.14);
    this._drawGear(ctx, 166, H - 46, 34, 8, -elapsed * 0.21 + 0.2);

    // Top-right astrolabe & counter-rotating gear
    ctx.globalAlpha = 0.2;
    this._drawGear(ctx, W - 82, 86, 52, 10, -elapsed * 0.12);
    this._drawGear(ctx, W - 142, 48, 28, 7, elapsed * 0.2 + 0.3);

    // Faint sextant scale arc near bottom center-right
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = COLORS.goldBrass;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(W * 0.5, H + 210, 320, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.stroke();

    for (let i = -12; i <= 12; i += 1) {
      const a = -Math.PI * 0.5 + i * 0.032;
      const r1 = 314;
      const r2 = i % 3 === 0 ? 328 : 322;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + Math.cos(a) * r1, H + 210 + Math.sin(a) * r1);
      ctx.lineTo(W * 0.5 + Math.cos(a) * r2, H + 210 + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawGear(ctx, cx, cy, outerR, teeth, rotation) {
    const innerR = outerR * 0.82;
    const hubR = outerR * 0.32;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    ctx.fillStyle = 'rgba(201, 151, 62, 0.22)';
    ctx.strokeStyle = COLORS.goldBrass;
    ctx.lineWidth = 1.4;

    ctx.beginPath();
    for (let i = 0; i < teeth; i += 1) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.22) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.72) / teeth) * Math.PI * 2;

      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cutout ring & spokes
    ctx.fillStyle = COLORS.navyDeep;
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * hubR, Math.sin(a) * hubR);
      ctx.lineTo(Math.cos(a) * (outerR * 0.62), Math.sin(a) * (outerR * 0.62));
      ctx.stroke();
    }

    ctx.fillStyle = COLORS.goldDark;
    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawVolumetricLightShafts(ctx, elapsed) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sway = Math.sin(elapsed * 0.28) * 38;
    const shafts = [
      { x: 260 + sway, w: 150, alpha: 0.045 },
      { x: 640 - sway * 0.7, w: 220, alpha: 0.055 },
      { x: 990 + sway * 0.5, w: 130, alpha: 0.04 },
    ];

    for (const s of shafts) {
      const grad = ctx.createLinearGradient(s.x, 0, s.x - 140, H * 0.85);
      grad.addColorStop(0, `rgba(232, 193, 106, ${s.alpha * (1 - this.stormIntensity * 0.45)})`);
      grad.addColorStop(0.55, `rgba(138, 208, 216, ${s.alpha * 0.55})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(s.x - s.w * 0.4, 0);
      ctx.lineTo(s.x + s.w * 0.4, 0);
      ctx.lineTo(s.x - 80 + s.w * 0.9, H * 0.88);
      ctx.lineTo(s.x - 220, H * 0.88);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawLighthouseBeam(ctx, elapsed) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const originX = 114;
    const originY = 580;
    const sweepAngle = -0.52 + Math.sin(elapsed * 0.36) * 0.26;
    const len = 760;
    const spread = 0.14;

    const grad = ctx.createRadialGradient(originX, originY, 6, originX, originY, len);
    grad.addColorStop(0, 'rgba(255, 223, 142, 0.20)');
    grad.addColorStop(0.4, 'rgba(232, 193, 106, 0.06)');
    grad.addColorStop(1, 'rgba(232, 193, 106, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(originX + Math.cos(sweepAngle - spread) * len, originY + Math.sin(sweepAngle - spread) * len);
    ctx.lineTo(originX + Math.cos(sweepAngle + spread) * len, originY + Math.sin(sweepAngle + spread) * len);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawBeaconLights(ctx, elapsed) {
    const beacons = [
      { x: 92, y: H - 82, color: 'rgba(255, 223, 142,', phase: 0 },
      { x: W - 82, y: 86, color: 'rgba(138, 208, 216,', phase: 2.1 },
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of beacons) {
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 1.9 + b.phase));
      const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, 34);
      g.addColorStop(0, `${b.color} ${0.42 * pulse})`);
      g.addColorStop(1, `${b.color} 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `${b.color} ${0.85 * pulse})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawOceanWaves(ctx, elapsed) {
    const speedBoost = 1 + this.stormIntensity * 0.9;
    this._drawWave(ctx, 590, 14 + this.stormIntensity * 7, 0.008, elapsed * 0.65 * speedBoost, 'rgba(15, 76, 92, 0.44)', true);
    this._drawWave(ctx, 624, 11 + this.stormIntensity * 5, 0.011, -elapsed * 0.85 * speedBoost, 'rgba(27, 107, 122, 0.42)', true);
    this._drawWave(ctx, 660, 8 + this.stormIntensity * 4, 0.014, elapsed * 1.1 * speedBoost, 'rgba(10, 26, 44, 0.72)', false);
  }

  _drawWave(ctx, baseY, amp, freq, phase, color, withCrest = false) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 24) {
      ctx.lineTo(x, baseY + Math.sin(x * freq + phase) * amp);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    if (withCrest) {
      ctx.strokeStyle = 'rgba(138, 208, 216, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) {
        const y = baseY + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSeaMist(ctx, elapsed) {
    ctx.save();
    const mist = ctx.createLinearGradient(0, 490, 0, H);
    mist.addColorStop(0, 'rgba(138, 208, 216, 0)');
    mist.addColorStop(0.58, 'rgba(138, 208, 216, 0.08)');
    mist.addColorStop(1, 'rgba(8, 20, 33, 0.36)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 490, W, H - 490);

    // Parallax drifting mist plumes
    const driftA = Math.sin(elapsed * 0.18) * 70;
    const plumeA = ctx.createRadialGradient(W * 0.28 + driftA, 595, 20, W * 0.28 + driftA, 595, 290);
    plumeA.addColorStop(0, 'rgba(138, 208, 216, 0.09)');
    plumeA.addColorStop(1, 'rgba(138, 208, 216, 0)');
    ctx.fillStyle = plumeA;
    ctx.fillRect(0, 440, W, 280);

    const driftB = Math.cos(elapsed * 0.14) * 84;
    const plumeB = ctx.createRadialGradient(W * 0.74 + driftB, 610, 20, W * 0.74 + driftB, 610, 320);
    plumeB.addColorStop(0, 'rgba(201, 151, 62, 0.055)');
    plumeB.addColorStop(1, 'rgba(201, 151, 62, 0)');
    ctx.fillStyle = plumeB;
    ctx.fillRect(0, 440, W, 280);
    ctx.restore();
  }
}
