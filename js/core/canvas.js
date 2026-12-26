import { CONFIG } from './config.js';

/**
 * Manages the HTML5 Canvas element, crisp devicePixelRatio scaling,
 * and letterboxed responsive fitting to the 16:9 virtual coordinate space.
 */
export class ResponsiveCanvas {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    if (!canvas) {
      throw new Error('ResponsiveCanvas requires a valid <canvas> element.');
    }

    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    if (!this.ctx) {
      throw new Error('Unable to acquire 2D canvas rendering context.');
    }

    this.virtualWidth = CONFIG.VIRTUAL_WIDTH;
    this.virtualHeight = CONFIG.VIRTUAL_HEIGHT;
    this.aspectRatio = this.virtualWidth / this.virtualHeight;

    this.displayWidth = this.virtualWidth;
    this.displayHeight = this.virtualHeight;
    this.dpr = 1;
    this.scale = 1;

    this._onResize = this.resize.bind(this);
    this.resize();
    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('orientationchange', this._onResize, { passive: true });
  }

  /**
   * Recomputes CSS size and backing-store resolution on resize/DPR change.
   */
  resize() {
    const parent = this.canvas.parentElement;
    const availW = parent ? parent.clientWidth : window.innerWidth;
    const availH = parent ? parent.clientHeight : window.innerHeight;

    let targetW = availW;
    let targetH = targetW / this.aspectRatio;

    if (targetH > availH) {
      targetH = availH;
      targetW = targetH * this.aspectRatio;
    }

    this.displayWidth = Math.max(1, Math.floor(targetW));
    this.displayHeight = Math.max(1, Math.floor(targetH));
    this.dpr = Math.min(window.devicePixelRatio || 1, CONFIG.MAX_DPR);

    this.canvas.style.width = `${this.displayWidth}px`;
    this.canvas.style.height = `${this.displayHeight}px`;

    const backingW = Math.round(this.displayWidth * this.dpr);
    const backingH = Math.round(this.displayHeight * this.dpr);

    if (this.canvas.width !== backingW || this.canvas.height !== backingH) {
      this.canvas.width = backingW;
      this.canvas.height = backingH;
    }

    this.scale = this.displayWidth / this.virtualWidth;
    this.applyTransform();
  }

  /**
   * Applies the virtual-to-backing transform before each frame render.
   */
  applyTransform() {
    const totalScale = this.scale * this.dpr;
    this.ctx.setTransform(totalScale, 0, 0, totalScale, 0, 0);
  }

  /**
   * Converts client (pointer/touch) coordinates into virtual canvas coordinates.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number }}
   */
  toVirtualPoint(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / (rect.width / this.virtualWidth),
      y: (clientY - rect.top) / (rect.height / this.virtualHeight),
    };
  }

  /**
   * Clears the virtual viewport with the deep navy base color.
   */
  clear() {
    this.applyTransform();
    this.ctx.fillStyle = CONFIG.COLORS.navyDeep;
    this.ctx.fillRect(0, 0, this.virtualWidth, this.virtualHeight);
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onResize);
  }
}
