/**
 * Compass Abacus — Asynchronous Asset & Font Loader
 * Tracks loading progress across images, fonts, and custom async tasks.
 */
export class AssetLoader {
  constructor() {
    this.progress = 0;
    this.loaded = 0;
    this.total = 0;
    this.errors = [];
    this.assets = new Map();
    this._listeners = new Set();
  }

  /**
   * Subscribes to progress updates: ({ progress, loaded, total }).
   * @param {(status: { progress: number, loaded: number, total: number }) => void} fn
   */
  onProgress(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _emit() {
    const status = {
      progress: this.progress,
      loaded: this.loaded,
      total: this.total,
    };
    for (const fn of this._listeners) {
      fn(status);
    }
  }

  /**
   * Loads a single image safely.
   * @param {string} key
   * @param {string} src
   * @returns {Promise<HTMLImageElement|null>}
   */
  loadImage(key, src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.assets.set(key, img);
        resolve(img);
      };
      img.onerror = () => {
        this.errors.push(`Failed to load image: ${src}`);
        resolve(null);
      };
      img.src = src;
    });
  }

  /**
   * Waits for document web fonts to become ready (with a safe timeout).
   * @param {number} [timeoutMs=2500]
   */
  async loadFonts(timeoutMs = 2500) {
    if (!document.fonts || !document.fonts.ready) return;
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  }

  /**
   * Runs a list of asset tasks and reports smooth combined progress.
   * @param {Array<() => Promise<unknown>>} tasks
   * @param {{ minDurationMs?: number }} [options]
   */
  async run(tasks = [], { minDurationMs = 700 } = {}) {
    const startTime = performance.now();
    this.loaded = 0;
    this.total = Math.max(1, tasks.length);
    this.progress = 0;
    this.errors = [];
    this._emit();

    const runners = tasks.map((task) =>
      Promise.resolve()
        .then(task)
        .catch((err) => {
          this.errors.push(err?.message || String(err));
        })
        .finally(() => {
          this.loaded += 1;
          this.progress = Math.min(1, this.loaded / this.total);
          this._emit();
        })
    );

    await Promise.all(runners);

    // Ensure the nautical loading animation displays gracefully
    const elapsedMs = performance.now() - startTime;
    if (elapsedMs < minDurationMs) {
      await new Promise((resolve) => setTimeout(resolve, minDurationMs - elapsedMs));
    }

    this.progress = 1;
    this._emit();
    return this.assets;
  }

  get(key) {
    return this.assets.get(key) ?? null;
  }
}
