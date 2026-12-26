import { CONFIG } from './config.js';

/**
 * RequestAnimationFrame-driven game loop with clamped delta time.
 */
export class GameEngine {
  /**
   * @param {object} options
   * @param {import('./canvas.js').ResponsiveCanvas} options.viewport
   * @param {(dt: number, elapsed: number) => void} options.onUpdate
   * @param {(ctx: CanvasRenderingContext2D, elapsed: number) => void} options.onRender
   */
  constructor({ viewport, onUpdate, onRender }) {
    this.viewport = viewport;
    this.onUpdate = onUpdate;
    this.onRender = onRender;

    this.rafId = null;
    this.running = false;
    this.lastTime = 0;
    this.elapsed = 0;

    this._tick = this.tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = window.requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * @param {number} now
   */
  tick(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DELTA_SECONDS);
    this.elapsed += dt;

    this.onUpdate(dt, this.elapsed);

    this.viewport.clear();
    this.onRender(this.viewport.ctx, this.elapsed);

    this.rafId = window.requestAnimationFrame(this._tick);
  }
}
