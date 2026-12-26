import { CONFIG } from '../core/config.js';
import { clamp, damp } from '../core/animation.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Compass Abacus — Ocean Energy & Pressure Visual Effects Manager
 * Renders expanding energy pulse rings, zone-reactive rim vignettes
 * (SAFE / WARNING / DANGER), and subtle damped camera shake.
 */
export class EffectsManager {
  constructor() {
    this.waves = []; // expanding ocean energy rings
    this.shake = 0; // remaining shake amplitude in px
    this.zone = 'SAFE';
    this.energyAlpha = 0;
  }

  /**
   * Emits an expanding bioluminescent or golden energy ripple ring.
   */
  emitWave(x, y, { color = COLORS.goldGlow, maxRadius = 260, life = 0.85, lineWidth = 2.6 } = {}) {
    this.waves.push({
      x,
      y,
      color,
      maxRadius,
      life,
      age: 0,
      lineWidth,
    });
  }

  /**
   * Triggers a brief micro screen-shake (scaled down when reducedMotion is on).
   */
  triggerShake(amount = 6, reducedMotion = false) {
    this.shake = Math.max(this.shake, reducedMotion ? amount * 0.25 : amount);
  }

  /**
   * Updates active energy waves and shake decay.
   */
  update(dt, zone = 'SAFE') {
    this.zone = zone;
    const targetAlpha = zone === 'DANGER' ? 0.34 : zone === 'WARNING' ? 0.16 : 0;
    this.energyAlpha = damp(this.energyAlpha, targetAlpha, 4, dt);

    this.shake = damp(this.shake, 0, 12, dt);
    if (this.shake < 0.05) this.shake = 0;

    if (this.waves.length > 0) {
      const alive = [];
      for (const w of this.waves) {
        w.age += dt;
        if (w.age < w.life) alive.push(w);
      }
      this.waves = alive;
    }
  }

  /**
   * Returns current camera shake offset { x, y }.
   */
  getShakeOffset(elapsed) {
    if (this.shake <= 0) return { x: 0, y: 0 };
    return {
      x: Math.sin(elapsed * 58) * this.shake,
      y: Math.cos(elapsed * 47) * this.shake * 0.6,
    };
  }

  /**
   * Renders ocean energy waves and zone-reactive rim vignette.
   */
  render(ctx, elapsed) {
    // 1. Expanding ocean energy pulse waves
    if (this.waves.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const w of this.waves) {
        const t = clamp(w.age / w.life, 0, 1);
        const eased = 1 - (1 - t) ** 3;
        const r = 16 + w.maxRadius * eased;
        ctx.globalAlpha = (1 - t) * 0.55;
        ctx.strokeStyle = w.color;
        ctx.lineWidth = w.lineWidth * (1 - t * 0.65);
        ctx.beginPath();
        ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Pressure zone edge vignette warning glow
    if (this.energyAlpha > 0.01) {
      const pulse = 0.72 + 0.28 * Math.sin(elapsed * (this.zone === 'DANGER' ? 6.5 : 3.2));
      const rgb = this.zone === 'DANGER' ? '184, 74, 57' : '232, 193, 106';
      ctx.save();
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, 340, W * 0.5, H * 0.5, 760);
      grad.addColorStop(0, `rgba(${rgb}, 0)`);
      grad.addColorStop(1, `rgba(${rgb}, ${this.energyAlpha * pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}
