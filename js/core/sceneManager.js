import { CONFIG } from './config.js';
import { clamp, Easing } from './animation.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Manages named scenes, lifecycle hooks (onEnter/onExit/update/render),
 * input forwarding, and smooth navy-and-gold fade transitions.
 */
export class SceneManager {
  /**
   * @param {object} context Shared dependencies injected into every scene.
   */
  constructor(context = {}) {
    this.context = context;
    /** @type {Map<string, object>} */
    this.scenes = new Map();
    this.currentName = null;
    this.current = null;

    // Fade transition state
    this.transition = {
      active: false,
      phase: 'idle', // 'out' | 'in' | 'idle'
      timer: 0,
      duration: 0.35,
      targetName: null,
      targetParams: null,
      alpha: 0,
    };
  }

  /**
   * Registers a scene instance under a unique name.
   * @param {string} name
   * @param {object} scene
   */
  register(name, scene) {
    this.scenes.set(name, scene);
    if (typeof scene.setContext === 'function') {
      scene.setContext(this.context, this);
    }
    return this;
  }

  /**
   * Immediately switches to a scene or transitions via fade out/in.
   * @param {string} name
   * @param {object} [params={}]
   * @param {{ duration?: number, instant?: boolean }} [options={}]
   */
  switchTo(name, params = {}, { duration = 0.35, instant = false } = {}) {
    if (!this.scenes.has(name)) {
      throw new Error(`Scene "${name}" is not registered.`);
    }

    if (instant || !this.current) {
      this._activate(name, params);
      return;
    }

    if (this.transition.active) return;

    this.transition = {
      active: true,
      phase: 'out',
      timer: 0,
      duration: Math.max(0.05, duration),
      targetName: name,
      targetParams: params,
      alpha: 0,
    };
  }

  _activate(name, params) {
    if (this.current && typeof this.current.onExit === 'function') {
      this.current.onExit();
    }

    this.currentName = name;
    this.current = this.scenes.get(name);

    if (this.context.stateManager) {
      this.context.stateManager.patch({ screen: name });
    }

    if (typeof this.current.onEnter === 'function') {
      this.current.onEnter(params);
    }
  }

  /**
   * Updates the active scene and any running transition.
   */
  update(dt, elapsed) {
    if (this.transition.active) {
      this.transition.timer += dt;
      const t = clamp(this.transition.timer / this.transition.duration, 0, 1);

      if (this.transition.phase === 'out') {
        this.transition.alpha = Easing.easeInOutCubic(t);
        if (t >= 1) {
          this._activate(this.transition.targetName, this.transition.targetParams);
          this.transition.phase = 'in';
          this.transition.timer = 0;
        }
      } else if (this.transition.phase === 'in') {
        this.transition.alpha = 1 - Easing.easeInOutCubic(t);
        if (t >= 1) {
          this.transition.active = false;
          this.transition.phase = 'idle';
          this.transition.alpha = 0;
        }
      }
    }

    if (this.current && typeof this.current.update === 'function') {
      this.current.update(dt, elapsed);
    }
  }

  /**
   * Renders the active scene and transition veil.
   */
  render(ctx, elapsed) {
    if (this.current && typeof this.current.render === 'function') {
      this.current.render(ctx, elapsed);
    }

    if (this.transition.active && this.transition.alpha > 0.001) {
      ctx.save();
      ctx.fillStyle = COLORS.navyAbyss;
      ctx.globalAlpha = this.transition.alpha;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // Optional input forwarding hooks
  onPointerMove(point) {
    this.current?.onPointerMove?.(point);
  }

  onPointerDown(point) {
    this.current?.onPointerDown?.(point);
  }

  onPointerUp(point) {
    this.current?.onPointerUp?.(point);
  }

  onKeyDown(event) {
    this.current?.onKeyDown?.(event);
  }
}
