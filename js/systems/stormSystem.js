import { CONFIG } from '../core/config.js';
import { clamp } from '../core/animation.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H } = CONFIG;

/**
 * Compass Abacus — Declination Storm System
 * Renders moving squall clouds, slanted rain streaks, subtle lightning flashes,
 * live magnetic declination gust offsets, and clear visual warning indicators
 * on stormy levels (Levels 3–5, intensifying in Levels 4 & 5).
 */
export class DeclinationStormSystem {
  constructor() {
    this.active = false;
    this.intensity = 0; // 0 = calm, 0.35 = light drift, 0.7 = gale, 1 = tempest
    this.baseDeclination = 0;
    this.currentOffset = 0;
    this.gustPhase = 0;
    this.lightningAlpha = 0;
    this.nextLightningIn = 4.5;

    this.raindrops = this._createRain(56);
    this.clouds = this._createClouds(5);
  }

  _createRain(count) {
    const drops = [];
    for (let i = 0; i < count; i += 1) {
      drops.push({
        x: Math.random() * W,
        y: Math.random() * H,
        len: 14 + Math.random() * 18,
        speed: 420 + Math.random() * 220,
        alpha: 0.1 + Math.random() * 0.18,
      });
    }
    return drops;
  }

  _createClouds(count) {
    const clouds = [];
    for (let i = 0; i < count; i += 1) {
      clouds.push({
        x: (i / count) * (W + 300) - 150,
        y: 120 + (i % 3) * 145,
        rx: 170 + Math.random() * 90,
        ry: 58 + Math.random() * 28,
        speed: 22 + Math.random() * 20,
        alpha: 0.1 + Math.random() * 0.08,
      });
    }
    return clouds;
  }

  /**
   * Configures storm intensity and base declination for the current level/puzzle.
   */
  configure({ active, intensity = 0, baseDeclination = 0 }) {
    this.active = Boolean(active);
    this.intensity = clamp(intensity, 0, 1);
    this.baseDeclination = baseDeclination;
    this.currentOffset = baseDeclination;
    this.lightningAlpha = 0;
    this.nextLightningIn = 3.5 + Math.random() * 4;
  }

  /**
   * Returns the live storm-adjusted declination in degrees.
   */
  getLiveDeclination() {
    return this.currentOffset;
  }

  /**
   * True when a gust peak is actively shifting the compass.
   */
  isGustPeak() {
    return this.active && this.intensity >= 0.45 && Math.abs(Math.sin(this.gustPhase)) > 0.72;
  }

  update(dt) {
    if (!this.active) return;

    this.gustPhase += dt * (0.65 + this.intensity * 0.9);
    const gustWave = Math.sin(this.gustPhase) * (3 + this.intensity * 6);
    this.currentOffset = Math.round(this.baseDeclination + gustWave);

    // Move storm clouds across the deck
    const cloudSpeedMult = 0.7 + this.intensity * 1.1;
    for (const c of this.clouds) {
      c.x += c.speed * cloudSpeedMult * dt;
      if (c.x - c.rx > W + 80) {
        c.x = -c.rx - 80;
      }
    }

    // Slanted rain streaks
    const rainMult = 0.75 + this.intensity * 0.7;
    for (const d of this.raindrops) {
      d.x -= 110 * rainMult * dt;
      d.y += d.speed * rainMult * dt;
      if (d.y > H + 20 || d.x < -20) {
        d.x = Math.random() * (W + 180);
        d.y = -24 - Math.random() * 120;
      }
    }

    // Occasional distant lightning flash in strong storms
    if (this.intensity >= 0.55) {
      this.nextLightningIn -= dt;
      if (this.nextLightningIn <= 0) {
        this.lightningAlpha = 0.16 + this.intensity * 0.12;
        this.nextLightningIn = 4.2 + Math.random() * 4.5;
      }
    }

    if (this.lightningAlpha > 0) {
      this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 0.75);
    }
  }

  /**
   * Renders atmospheric moving storm clouds, rain, lightning veil,
   * and a crisp warning pill during active gust peaks.
   */
  render(ctx) {
    if (!this.active) return;

    ctx.save();

    // 1. Moving dark teal-slate squall cloud banks
    for (const c of this.clouds) {
      const grad = ctx.createRadialGradient(c.x, c.y, 12, c.x, c.y, c.rx);
      grad.addColorStop(0, `rgba(12, 24, 38, ${c.alpha * (0.7 + this.intensity)})`);
      grad.addColorStop(1, 'rgba(12, 24, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Diagonal rain streaks
    const activeDrops = Math.floor(this.raindrops.length * (0.35 + this.intensity * 0.65));
    ctx.strokeStyle = 'rgba(138, 208, 216, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < activeDrops; i += 1) {
      const d = this.raindrops[i];
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.28, d.y + d.len);
    }
    ctx.stroke();

    // 3. Soft distant lightning veil
    if (this.lightningAlpha > 0.005) {
      ctx.fillStyle = `rgba(210, 236, 245, ${this.lightningAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 4. Clear visual warning badge during declination gusts
    if (this.isGustPeak()) {
      const bx = W * 0.5 - 122;
      const by = 68;
      const bw = 244;
      const bh = 26;

      ctx.fillStyle = 'rgba(120, 38, 28, 0.88)';
      ctx.strokeStyle = '#f3c4bc';
      ctx.lineWidth = 1.2;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);

      ctx.font = '700 10px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#fff1ed';
      ctx.letterSpacing = '2px';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sign = this.currentOffset > 0 ? '+' : '';
      ctx.fillText(`STORM GUST · DRIFT ${sign}${this.currentOffset}°`, W * 0.5, by + bh * 0.5 + 0.5);
    }

    ctx.restore();
  }
}
