import { CONFIG } from '../core/config.js';
import { SCREEN_MODES } from '../core/state.js';
import { getLevelById } from '../data/levels.js';
import { NauticalEnvironment } from '../systems/environment.js';
import { Abacus } from '../entities/abacus.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Play Scene (Phase 07 — Interactive Abacus integrated).
 * Houses the NauticalEnvironment and the interactive 4-column brass & teak Abacus.
 */
export class PlayScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.level = 1;
    this.puzzle = 1;
    this.levelData = getLevelById(1);
    this.environment = new NauticalEnvironment();

    this.abacus = new Abacus({
      x: 112,
      y: 238,
      width: 560,
      height: 392,
      columns: 4,
      onChange: (value, meta) => this._handleAbacusChange(value, meta),
    });

    this.backRect = { x: 42, y: 36, w: 126, h: 36 };
    this.chartRect = { x: 180, y: 36, w: 146, h: 36 };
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

    this.abacus.reset(true);
    this.context.stateManager.patch({
      currentLevel: this.level,
      currentPuzzle: this.puzzle,
      abacusValue: 0,
    });
  }

  _handleAbacusChange(value, meta) {
    const pitch = meta && typeof meta.rodIndex === 'number' ? 0.88 + meta.rodIndex * 0.08 : 1;
    this.context.audio.playBeadClack(pitch);
    this.context.stateManager.patch({ abacusValue: value });

    if (meta && typeof meta.x === 'number') {
      this.environment.particles.emitBurst(meta.x, meta.y, {
        count: 8,
        color: COLORS.goldGlow,
        speed: 65,
        life: 0.42,
      });
    }
  }

  update(dt) {
    const reduced = this.context.storage?.getSettings().reducedMotion;
    this.environment.update(dt * (reduced ? 0.18 : 1));
    this.abacus.update(dt);
  }

  render(ctx, elapsed) {
    const reduced = this.context.storage?.getSettings().reducedMotion;
    const t = reduced ? elapsed * 0.2 : elapsed;

    // 1. Rich nautical environment backdrop
    this.environment.renderBackdrop(ctx, t);

    // 2. Interactive brass & teak Abacus
    this.abacus.render(ctx);

    // 3. Right-side instrument reserve bay (Compass, Pressure Gauge & Puzzle Ledger arrive in next phases)
    this._drawInstrumentBayPlaceholder(ctx);

    // 4. Top header buttons & level banner
    this._drawTopBar(ctx);

    // 5. Outer riveted brass frame
    this.environment.renderFrame(ctx);
  }

  _drawTopBar(ctx) {
    this._drawBtn(ctx, this.backRect, '←  HOME', this.hovered === 'back');
    this._drawBtn(ctx, this.chartRect, 'VOYAGE CHART', this.hovered === 'chart');

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.letterSpacing = '3px';
    ctx.fillText(
      `LEVEL ${this.level}  ·  ${this.levelData.name.toUpperCase()}  ·  PUZZLE ${this.puzzle}/4`,
      W * 0.56,
      54
    );

    ctx.font = '500 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(138, 208, 216, 0.78)';
    ctx.letterSpacing = '1.8px';
    ctx.fillText(
      'CLICK OR DRAG BEADS  ·  ARROW KEYS & 0–9  ·  R TO CLEAR',
      this.abacus.x + this.abacus.width * 0.5,
      this.abacus.y + this.abacus.height + 26
    );
    ctx.restore();
  }

  _drawInstrumentBayPlaceholder(ctx) {
    const x = 724;
    const y = 194;
    const w = 446;
    const h = 436;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 20, 33, 0.62)';
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(138, 208, 216, 0.14)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + 172, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 10.5px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(138, 208, 216, 0.62)';
    ctx.letterSpacing = '2.4px';
    ctx.fillText('NAVIGATION BAY', x + w * 0.5, y + 158);

    ctx.font = '700 28px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.goldGlow;
    ctx.fillText(String(this.abacus.getValue()).padStart(4, '0'), x + w * 0.5, y + 194);

    ctx.font = 'italic 500 19px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(230, 215, 185, 0.72)';
    ctx.fillText('Compass, Pressure Gauge & Ledger arrive next.', x + w * 0.5, y + 365);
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
    this.abacus.onPointerMove(point);

    const prev = this.hovered;
    if (this._inRect(point, this.backRect)) this.hovered = 'back';
    else if (this._inRect(point, this.chartRect)) this.hovered = 'chart';
    else this.hovered = null;

    if (this.context.viewport?.canvas) {
      const abacusCursor = this.abacus.getCursor();
      this.context.viewport.canvas.style.cursor =
        abacusCursor !== 'default' ? abacusCursor : this.hovered ? 'pointer' : 'default';
    }

    if (this.hovered && this.hovered !== prev) {
      this.context.audio.playHover();
    }
  }

  onPointerDown(point) {
    if (this.abacus.onPointerDown(point)) {
      if (this.context.viewport?.canvas) {
        this.context.viewport.canvas.style.cursor = this.abacus.getCursor();
      }
      return;
    }

    if (this._inRect(point, this.backRect)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.3 });
    } else if (this._inRect(point, this.chartRect)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.LEVEL_SELECT, {}, { duration: 0.3 });
    }
  }

  onPointerUp(point) {
    if (this.abacus.onPointerUp(point)) {
      if (this.context.viewport?.canvas) {
        this.context.viewport.canvas.style.cursor = this.abacus.getCursor();
      }
    }
  }

  onKeyDown(e) {
    if (this.abacus.onKeyDown(e)) {
      e.preventDefault();
      return;
    }

    if (e.key === 'Escape') {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.3 });
    }
  }
}
