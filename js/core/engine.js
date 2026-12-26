import { CONFIG } from './config.js';
import { clamp } from './animation.js';

/**
 * RequestAnimationFrame-driven game engine with clamped delta-time updates,
 * optional fixed-timestep accumulation, pause/resume, time scaling, and FPS tracking.
 */
export class GameEngine {
  /**
   * @param {object} options
   * @param {import('./canvas.js').ResponsiveCanvas} options.viewport
   * @param {(dt: number, elapsed: number) => void} options.onUpdate
   * @param {(ctx: CanvasRenderingContext2D, elapsed: number, engine: GameEngine) => void} options.onRender
   * @param {(fixedDt: number) => void} [options.onFixedUpdate]
   * @param {number} [options.fixedStep=1/60]
   */
  constructor({ viewport, onUpdate, onRender, onFixedUpdate = null, fixedStep = 1 / 60 }) {
    this.viewport = viewport;
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.onFixedUpdate = onFixedUpdate;
    this.fixedStep = fixedStep;

    this.rafId = null;
    this.running = false;
    this.paused = false;
    this.timeScale = 1;

    this.lastTime = 0;
    this.elapsed = 0;
    this.deltaTime = 0;
    this.accumulator = 0;
    this.frameCount = 0;

    // Smoothed FPS telemetry
    this.fps = 60;
    this._fpsSamples = 0;
    this._fpsTimer = 0;

    this._tick = this.tick.bind(this);
    this._onVisibilityChange = this._handleVisibilityChange.bind(this);
  }

  _handleVisibilityChange() {
    // Reset timestamp after tab switch to prevent large dt jumps
    if (!document.hidden) {
      this.lastTime = performance.now();
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.paused = false;
    this.lastTime = performance.now();
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    this.rafId = window.requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  pause() {
    this.paused = true;
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.lastTime = performance.now();
  }

  setTimeScale(scale) {
    this.timeScale = clamp(scale, 0, 3);
  }

  /**
   * Main RAF callback.
   * @param {number} now
   */
  tick(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    // Clamp delta time to keep physics & animations stable
    const clampedDt = clamp(rawDt, 0, CONFIG.MAX_DELTA_SECONDS);
    const dt = this.paused ? 0 : clampedDt * this.timeScale;

    this.deltaTime = dt;
    this.elapsed += dt;
    this.frameCount += 1;

    // FPS tracking
    this._fpsSamples += 1;
    this._fpsTimer += clampedDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._fpsSamples / this._fpsTimer);
      this._fpsSamples = 0;
      this._fpsTimer = 0;
    }

    // Optional fixed-timestep updates
    if (this.onFixedUpdate && !this.paused) {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= this.fixedStep && steps < 5) {
        this.onFixedUpdate(this.fixedStep);
        this.accumulator -= this.fixedStep;
        steps += 1;
      }
    }

    this.onUpdate(dt, this.elapsed);

    this.viewport.clear();
    this.onRender(this.viewport.ctx, this.elapsed, this);

    this.rafId = window.requestAnimationFrame(this._tick);
  }
}
