import { CONFIG } from '../core/config.js';
import { SCREEN_MODES } from '../core/state.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Play Scene navigation shell (Phase 04).
 * Receives the active level & puzzle from Play / Continue navigation and provides
 * return controls to the Voyage Chart or Home Screen. Gameplay mechanics arrive in Phase 05+.
 */
export class PlayScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.level = 1;
    this.puzzle = 1;
    this.backRect = { x: 46, y: 40, w: 146, h: 38 };
    this.chartRect = { x: 204, y: 40, w: 146, h: 38 };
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
    this.context.stateManager.patch({
      currentLevel: this.level,
      currentPuzzle: this.puzzle,
    });
  }

  update() {}

  render(ctx, elapsed) {
    const { renderer } = this.context;
    renderer.drawOceanBackdrop(ctx, elapsed);
    renderer.drawCompassRose(ctx, W * 0.5, H * 0.52, 165, elapsed * 0.08, 0.55);
    renderer.drawWavesAndMist(ctx, elapsed, 42);
    renderer.drawBrassFrame(ctx);

    this._drawBtn(ctx, this.backRect, '←  HOME', this.hovered === 'back');
    this._drawBtn(ctx, this.chartRect, 'VOYAGE CHART', this.hovered === 'chart');

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 12px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.letterSpacing = '3.5px';
    ctx.fillText(`LEVEL ${this.level}  ·  PUZZLE ${this.puzzle} OF 4`, W * 0.5, H * 0.42);

    ctx.font = '700 42px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '4px';
    ctx.fillText('DECK READY', W * 0.5, H * 0.5);

    renderer.drawGoldRule(ctx, W * 0.5, H * 0.56, 220, 0.75);

    ctx.font = 'italic 500 22px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(230, 215, 185, 0.85)';
    ctx.fillText('Interactive Abacus & Compass instruments arrive in upcoming phases.', W * 0.5, H * 0.62);
    ctx.restore();
  }

  _drawBtn(ctx, rect, label, active) {
    ctx.save();
    ctx.fillStyle = active ? 'rgba(20, 46, 72, 0.92)' : 'rgba(8, 20, 33, 0.78)';
    ctx.strokeStyle = active ? COLORS.goldGlow : 'rgba(201, 151, 62, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    ctx.font = '600 11px "Inter", system-ui, sans-serif';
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
