import { CONFIG } from '../core/config.js';
import { SCREEN_MODES } from '../core/state.js';
import { ParticleSystem } from '../systems/particles.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Spectacular Master Navigator Victory Sequence.
 * Celebrates completion of all 5 seas and 20 puzzles with golden fireworks,
 * an illuminated rotating brass compass rose, total stars/score summary,
 * and return navigation to the Voyage Chart or Home Screen.
 */
export class VictoryScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.particles = new ParticleSystem();
    this.burstTimer = 0;
    this.hovered = null;

    this.chartRect = { x: W * 0.5 - 210, y: 540, w: 196, h: 48 };
    this.homeRect = { x: W * 0.5 + 14, y: 540, w: 196, h: 48 };
  }

  setContext(context, scenes) {
    this.context = context;
    this.scenes = scenes;
  }

  onEnter() {
    this.particles.seedAmbient(64);
    this.burstTimer = 0.2;
    this.hovered = null;
    this.context.audio.playVictoryFanfare();

    // Immediate opening celebration bursts
    this.particles.emitBurst(W * 0.5, 220, { count: 36, color: COLORS.goldGlow, speed: 210, life: 1.2 });
    this.particles.emitBurst(W * 0.28, 280, { count: 24, color: COLORS.tealMist, speed: 165, life: 1.0 });
    this.particles.emitBurst(W * 0.72, 280, { count: 24, color: COLORS.goldBright, speed: 165, life: 1.0 });
  }

  update(dt) {
    this.particles.update(dt);
    this.burstTimer -= dt;
    if (this.burstTimer <= 0) {
      this.burstTimer = 1.35 + Math.random() * 0.65;
      const bx = 220 + Math.random() * (W - 440);
      const by = 110 + Math.random() * 240;
      const color = Math.random() > 0.35 ? COLORS.goldGlow : COLORS.tealMist;
      this.particles.emitBurst(bx, by, { count: 26, color, speed: 175, life: 1.1 });
    }
  }

  render(ctx, elapsed) {
    const { renderer, storage } = this.context;
    const data = storage.getData();
    const totalStars = Object.values(data.levelStars || {}).reduce((a, b) => a + b, 0);

    renderer.drawOceanBackdrop(ctx, elapsed);

    // Radiant golden aura behind centerpiece
    const glow = ctx.createRadialGradient(W * 0.5, 270, 20, W * 0.5, 270, 380);
    glow.addColorStop(0, 'rgba(255, 223, 142, 0.24)');
    glow.addColorStop(0.55, 'rgba(54, 147, 163, 0.12)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    renderer.drawCompassRose(ctx, W * 0.5, 286, 220, elapsed * 0.12, 0.62);
    this.particles.render(ctx, elapsed, 0.95);
    renderer.drawWavesAndMist(ctx, elapsed, 32);
    renderer.drawBrassFrame(ctx);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 12px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.letterSpacing = '4px';
    ctx.fillText('ALL 5 SEAS CHARTED  ·  20 / 20 PUZZLES SOLVED', W * 0.5, 168);

    ctx.shadowColor = 'rgba(255, 223, 142, 0.45)';
    ctx.shadowBlur = 28;
    ctx.font = '700 54px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '6px';
    ctx.fillText('MASTER NAVIGATOR', W * 0.5, 232);
    ctx.shadowBlur = 0;

    ctx.font = 'italic 500 24px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(230, 215, 185, 0.9)';
    ctx.fillText('Through calm coves and declination storms, every bearing held true.', W * 0.5, 284);

    renderer.drawGoldRule(ctx, W * 0.5, 322, 280, 0.9);

    // Stats plaque
    const px = W * 0.5 - 300;
    const py = 356;
    const pw = 600;
    const ph = 132;
    ctx.fillStyle = 'rgba(8, 20, 33, 0.84)';
    ctx.strokeStyle = 'rgba(232, 193, 106, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeRect(px, py, pw, ph);

    const drawStat = (cx, label, value, color) => {
      ctx.font = '600 10.5px "Inter", system-ui, sans-serif';
      ctx.fillStyle = COLORS.tealMist;
      ctx.letterSpacing = '2.2px';
      ctx.fillText(label, cx, py + 42);

      ctx.font = '700 32px "Cinzel", Georgia, serif';
      ctx.fillStyle = color;
      ctx.letterSpacing = '2px';
      ctx.fillText(value, cx, py + 84);
    };

    drawStat(px + 112, 'STARS EARNED', `${totalStars} / 15`, COLORS.goldGlow);
    drawStat(px + 300, 'VOYAGE SCORE', String(data.totalScore), COLORS.creamParchment);
    drawStat(px + 488, 'SOLVED', `${Math.min(20, data.completedPuzzles.length)} / 20`, COLORS.successSea);

    // Action buttons
    this._drawBtn(ctx, this.chartRect, 'VOYAGE CHART', this.hovered === 'chart', true);
    this._drawBtn(ctx, this.homeRect, 'RETURN HOME', this.hovered === 'home', false);
    ctx.restore();
  }

  _drawBtn(ctx, rect, label, active, primary) {
    ctx.save();
    if (primary) {
      const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
      grad.addColorStop(0, active ? '#e8be66' : '#d7a64d');
      grad.addColorStop(1, active ? '#b98532' : '#9f7026');
      ctx.fillStyle = grad;
      ctx.strokeStyle = COLORS.goldGlow;
    } else {
      ctx.fillStyle = active ? 'rgba(20, 46, 72, 0.94)' : 'rgba(8, 20, 33, 0.82)';
      ctx.strokeStyle = active ? COLORS.goldGlow : 'rgba(201, 151, 62, 0.5)';
    }
    ctx.lineWidth = 1.6;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    ctx.font = '700 13px "Cinzel", Georgia, serif';
    ctx.fillStyle = primary ? '#12100b' : COLORS.creamParchment;
    ctx.letterSpacing = '2.2px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 1);
    ctx.restore();
  }

  _inRect(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  onPointerMove(point) {
    const prev = this.hovered;
    if (this._inRect(point, this.chartRect)) this.hovered = 'chart';
    else if (this._inRect(point, this.homeRect)) this.hovered = 'home';
    else this.hovered = null;

    if (this.context.viewport?.canvas) {
      this.context.viewport.canvas.style.cursor = this.hovered ? 'pointer' : 'default';
    }
    if (this.hovered && this.hovered !== prev) {
      this.context.audio.playHover();
    }
  }

  onPointerDown(point) {
    if (this._inRect(point, this.chartRect)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.LEVEL_SELECT, {}, { duration: 0.35 });
    } else if (this._inRect(point, this.homeRect)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.35 });
    }
  }

  onKeyDown(e) {
    if (e.key === 'Escape' || e.key === 'Enter') {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.LEVEL_SELECT, {}, { duration: 0.35 });
    }
  }
}
