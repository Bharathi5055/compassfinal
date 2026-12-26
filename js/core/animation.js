/**
 * Compass Abacus — Animation & Math Utilities
 * Provides easing curves, interpolation helpers, damping, and a lightweight TweenManager.
 */

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const lerp = (a, b, t) => a + (b - a) * t;

export const inverseLerp = (a, b, value) => (a === b ? 0 : clamp((value - a) / (b - a), 0, 1));

export const remap = (inMin, inMax, outMin, outMax, value) =>
  lerp(outMin, outMax, inverseLerp(inMin, inMax, value));

/**
 * Frame-rate independent exponential smoothing.
 * @param {number} current
 * @param {number} target
 * @param {number} lambda Higher = snappier
 * @param {number} dt Delta time in seconds
 */
export const damp = (current, target, lambda, dt) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/**
 * Common easing functions accepting normalized t in [0, 1].
 */
export const Easing = Object.freeze({
  linear: (t) => t,
  easeInQuad: (t) => t * t,
  easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
  easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  easeInCubic: (t) => t * t * t,
  easeOutCubic: (t) => 1 - (1 - t) ** 3,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  easeOutQuart: (t) => 1 - (1 - t) ** 4,
  easeOutExpo: (t) => (t === 1 ? 1 : 1 - 2 ** (-10 * t)),
  easeOutBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  },
  easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
});

/**
 * Manages active property tweens updated by the central game loop.
 */
export class TweenManager {
  constructor() {
    /** @type {Array<object>} */
    this.tweens = [];
  }

  /**
   * Starts a new tween from `from` to `to` over `duration` seconds.
   * @param {object} options
   * @param {number} options.from
   * @param {number} options.to
   * @param {number} options.duration
   * @param {number} [options.delay=0]
   * @param {(t: number) => number} [options.ease=Easing.easeOutCubic]
   * @param {(value: number, progress: number) => void} options.onUpdate
   * @param {() => void} [options.onComplete]
   */
  to({ from, to, duration, delay = 0, ease = Easing.easeOutCubic, onUpdate, onComplete }) {
    const tween = {
      from,
      to,
      duration: Math.max(0.0001, duration),
      delay: Math.max(0, delay),
      elapsed: 0,
      ease,
      onUpdate,
      onComplete,
      cancelled: false,
    };
    this.tweens.push(tween);
    return {
      cancel: () => {
        tween.cancelled = true;
      },
    };
  }

  /**
   * Advances all active tweens.
   * @param {number} dt Delta time in seconds
   */
  update(dt) {
    if (this.tweens.length === 0) return;

    const remaining = [];
    for (const tween of this.tweens) {
      if (tween.cancelled) continue;

      if (tween.delay > 0) {
        tween.delay -= dt;
        remaining.push(tween);
        continue;
      }

      tween.elapsed += dt;
      const rawT = clamp(tween.elapsed / tween.duration, 0, 1);
      const easedT = tween.ease(rawT);
      const value = lerp(tween.from, tween.to, easedT);

      if (tween.onUpdate) {
        tween.onUpdate(value, rawT);
      }

      if (rawT >= 1) {
        if (tween.onComplete) tween.onComplete();
      } else {
        remaining.push(tween);
      }
    }

    this.tweens = remaining;
  }

  clear() {
    this.tweens = [];
  }

  get activeCount() {
    return this.tweens.length;
  }
}
