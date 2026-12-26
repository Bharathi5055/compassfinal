import { CONFIG } from '../core/config.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Reusable ambient & burst particle system for glowing sea sparks,
 * golden compass motes, bead-click ripples, and celebration bursts.
 */
export class ParticleSystem {
  constructor() {
    /** @type {Array<object>} */
    this.ambient = [];
    /** @type {Array<object>} */
    this.bursts = [];
  }

  /**
   * Seeds gently drifting bioluminescent & golden ambient particles.
   * @param {number} count
   */
  seedAmbient(count = 42) {
    this.ambient = [];
    for (let i = 0; i < count; i += 1) {
      const isGold = i % 3 === 0;
      this.ambient.push({
        x: Math.random() * W,
        y: Math.random() * H,
        radius: isGold ? 1.4 + Math.random() * 2.1 : 1.0 + Math.random() * 1.8,
        speedY: 10 + Math.random() * 18,
        speedX: (Math.random() - 0.5) * 6,
        swayAmp: 12 + Math.random() * 22,
        swayFreq: 0.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.18 + Math.random() * 0.42,
        color: isGold ? COLORS.goldGlow : COLORS.tealMist,
        glowColor: isGold ? 'rgba(255, 223, 142, 0.45)' : 'rgba(138, 208, 216, 0.38)',
      });
    }
  }

  /**
   * Emits a radial burst of glowing particles (e.g., on bead lock or puzzle solve).
   */
  emitBurst(x, y, { count = 18, color = COLORS.goldGlow, speed = 110, life = 0.7 } = {}) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const mag = speed * (0.45 + Math.random() * 0.75);
      this.bursts.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        radius: 1.5 + Math.random() * 2.5,
        age: 0,
        life: life * (0.7 + Math.random() * 0.5),
        color,
      });
    }
  }

  /**
   * Updates all ambient and burst particles.
   * @param {number} dt
   */
  update(dt) {
    for (const p of this.ambient) {
      p.y -= p.speedY * dt;
      p.x += p.speedX * dt;
      if (p.y < -16) {
        p.y = H + 12;
        p.x = Math.random() * W;
      }
      if (p.x < -16) p.x = W + 12;
      if (p.x > W + 16) p.x = -12;
    }

    if (this.bursts.length > 0) {
      const alive = [];
      for (const b of this.bursts) {
        b.age += dt;
        if (b.age >= b.life) continue;
        b.vx *= Math.pow(0.22, dt);
        b.vy *= Math.pow(0.22, dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        alive.push(b);
      }
      this.bursts = alive;
    }
  }

  /**
   * Renders glowing particles using soft radial halos.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   * @param {number} [globalAlpha=1]
   */
  render(ctx, elapsed, globalAlpha = 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of this.ambient) {
      const px = p.x + Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp;
      const py = p.y;
      const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 1.8 + p.phase);
      const a = p.alpha * twinkle * globalAlpha;
      const haloR = p.radius * 5.2;

      const grad = ctx.createRadialGradient(px, py, 0, px, py, haloR);
      grad.addColorStop(0, p.glowColor);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.globalAlpha = a;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of this.bursts) {
      const lifeT = 1 - b.age / b.life;
      ctx.globalAlpha = lifeT * globalAlpha;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * (0.4 + 0.6 * lifeT), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
