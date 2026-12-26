/**
 * Compass Abacus — Countdown Ledger Timer
 * Supports smooth delta-time countdown, pause/resume, time bonus readout,
 * warning/critical thresholds, and MM:SS formatting.
 */
export class LedgerTimer {
  constructor(initialSeconds = 75) {
    this.duration = initialSeconds;
    this.remaining = initialSeconds;
    this.paused = false;
    this.expired = false;
  }

  start(seconds = this.duration) {
    this.duration = Math.max(10, seconds);
    this.remaining = this.duration;
    this.paused = false;
    this.expired = false;
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  togglePause() {
    this.paused = !this.paused;
    return this.paused;
  }

  /**
   * Advances timer when unpaused. Returns true on the frame it hits zero.
   * @param {number} dt
   */
  update(dt) {
    if (this.paused || this.expired) return false;
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining <= 0) {
      this.expired = true;
      return true;
    }
    return false;
  }

  getRemaining() {
    return Math.ceil(this.remaining);
  }

  getFraction() {
    return this.duration > 0 ? this.remaining / this.duration : 0;
  }

  getStatus() {
    if (this.remaining <= 8) return 'CRITICAL';
    if (this.remaining <= 15) return 'WARNING';
    return 'NORMAL';
  }

  format() {
    const total = Math.ceil(this.remaining);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
}
