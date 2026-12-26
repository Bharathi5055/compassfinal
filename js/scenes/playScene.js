import { CONFIG } from '../core/config.js';
import { SCREEN_MODES } from '../core/state.js';
import { getLevelById } from '../data/levels.js';
import { NauticalEnvironment } from '../systems/environment.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Play Scene (Phase 06 foundation).
 * Renders the rich NauticalEnvironment scaled to the selected level's mood.
 */
export class PlayScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.level = 1;
    this.puzzle = 1;
    this.levelData = getLevelById(1);
    this.environment = new NauticalEnvironment();

    this.backRect = { x: 42, y: 36, w: 132, h: 36 };
    this.chartRect = { x: 186, y: 36, w: 146, h: 36 };
    this.hovered = null;
  }

  setContext(context, scenes) {
    this.context = context;
    this.scenes = scenes;
  }

  onEnter(params = {}) {
    const saved = this.context.storage.getData();
    this.level = params.level ?? saved.currentLevel ?? 1;
    this.puzzle = params.puzzle ?? saved.currentPuzzle ?? 1;
    this.levelData = getLevelById(this.level);

    this.environment.setMood({
      stormIntensity: this.levelData.hasStorms ? (this.level - 2) * 0.28 : 0,
      accentColor: this.levelData.accent,
    });

    this.context.stateManager.patch({
      currentLevel: this.level,
      currentPuzzle: this.puzzle,
    });
  }

  update(dt) {
    const reduced = this.context.storage?.getSettings().reducedMotion;
    this.environment.update(dt * (reduced ? 0.18 : 1));
  }

  render(ctx, elapsed) {
    const { renderer } = this.context;
    const reduced = this.context.storage?.getSettings().reducedMotion;
    const t = reduced ? elapsed * 0.2 : elapsed;

    this.environment.renderBackdrop(ctx, t);
    renderer.drawCompassRose(ctx, W * 0.5, H * 0.5, 172, t * 0.06, 0.46);
    this.environment.renderFrame(ctx);

    this._drawBtn(ctx, this.backRect, '←  HOME', this.hovered === 'back');
    this._drawBtn(ctx, this.chartRect, 'VOYAGE CHART', this.hovered === 'chart');

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.letterSpacing = '3.5px';
    ctx.fillText(
      `LEVEL ${this.level}  ·  ${this.levelData.name.toUpperCase()}  ·  PUZZLE ${this.puzzle}/4`,
      W * 0.5,
      H * 0.42
    );

    ctx.font = '700 40px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '4px';
    ctx.fillText('DECK PREPARED', W * 0.5, H * 0.5);

    renderer.drawGoldRule(ctx, W * 0.5, H * 0.56, 220, 0.78);

    ctx.font = 'italic 500 22px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(230, 215, 185, 0.86)';
    ctx.fillText(
      'Interactive Abacus, Compass & Pressure Gauge arrive next.',
      W * 0.5,
      H * 0.62
    );
    ctx.restore();
  }

  _drawBtn(ctx, rect, label, active) {
    ctx.save();
    ctx.fillStyle = active ? 'rgba(20, 46, 72, 0.92)' : 'rgba(8, 20, 33, 0.8)';
    ctx.strokeStyle = active ? COLORS.goldGlow : 'rgba(201, 151, 62, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    ctx.font = '600 10.5px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '1.8px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2);
    ctx.restore();
  }

  _inRect(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  onPointerMove(point) {
    const prev = this.hovered;
    if (this._inRect(point, this.backRect)) this.hovered = 'back';
    else if (this._inRect(point, this.chartRect)) this.hovered = 'chart';
    else this.hovered = null;

    if (this.hovered && this.hovered !== prev) {
      this.context.audio.playHover();
    }
  }

  onPointerDown(point) {
    if (this._inRect(point, this.backRect)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.3 });
    } else if (this._inRect(point, this.chartRect)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.LEVEL_SELECT, {}, { duration: 0.3 });
    }
  }

  onKeyDown(e) {
    if (e.key === 'Escape') {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.3 });
    }
  }
}
