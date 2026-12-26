import { CONFIG } from '../core/config.js';
import { SCREEN_MODES } from '../core/state.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

const LEVEL_TITLES = [
  'Harbor of Dawn',
  'Siren Straits',
  'Amber Archipelago',
  'Tempest Meridian',
  'Kraken Deep',
];

/**
 * Voyage Chart / Level Select Scene.
 * Displays all 5 levels with progressive unlocking and clickable navigation.
 */
export class LevelSelectScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.hoveredLevel = null;
    this.hoveredBack = false;
    this.nodes = [];
    this.backRect = { x: 46, y: 40, w: 140, h: 38 };
  }

  setContext(context, scenes) {
    this.context = context;
    this.scenes = scenes;
  }

  onEnter() {
    this.hoveredLevel = null;
    this.hoveredBack = false;
    this.nodes = [
      { level: 1, x: 205, y: 410 },
      { level: 2, x: 415, y: 315 },
      { level: 3, x: 640, y: 405 },
      { level: 4, x: 865, y: 295 },
      { level: 5, x: 1075, y: 365 },
    ];
  }

  update() {}

  render(ctx, elapsed) {
    const { renderer, storage } = this.context;
    const unlocked = storage.getData().unlockedLevel;

    renderer.drawOceanBackdrop(ctx, elapsed);
    renderer.drawWavesAndMist(ctx, elapsed, 46);
    renderer.drawBrassFrame(ctx);

    // Header
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.letterSpacing = '3.5px';
    ctx.fillText('VOYAGE CHART', W * 0.5, 92);

    ctx.font = '700 38px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '5px';
    ctx.fillText('SELECT YOUR SEA', W * 0.5, 134);
    ctx.restore();

    // Dotted route connecting the 5 levels
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 193, 106, 0.36)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -elapsed * 16;
    ctx.beginPath();
    this.nodes.forEach((n, i) => {
      if (i === 0) ctx.moveTo(n.x, n.y);
      else ctx.lineTo(n.x, n.y);
    });
    ctx.stroke();
    ctx.restore();

    // Level nodes
    for (const node of this.nodes) {
      const isUnlocked = node.level <= unlocked;
      const isHovered = this.hoveredLevel === node.level && isUnlocked;
      const r = isHovered ? 44 : 38;

      ctx.save();
      ctx.translate(node.x, node.y);

      if (isUnlocked) {
        const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.9);
        glow.addColorStop(0, isHovered ? 'rgba(255, 223, 142, 0.35)' : 'rgba(54, 147, 163, 0.22)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isUnlocked ? '#12314d' : 'rgba(8, 20, 33, 0.85)';
      ctx.strokeStyle = isUnlocked
        ? isHovered
          ? COLORS.goldGlow
          : COLORS.goldBrass
        : 'rgba(138, 208, 216, 0.22)';
      ctx.lineWidth = isHovered ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 22px "Cinzel", Georgia, serif';
      ctx.fillStyle = isUnlocked ? COLORS.creamParchment : 'rgba(138, 208, 216, 0.35)';
      ctx.fillText(String(node.level), 0, -1);

      ctx.font = '600 12px "Cinzel", Georgia, serif';
      ctx.fillStyle = isUnlocked ? COLORS.goldBright : 'rgba(138, 208, 216, 0.4)';
      ctx.fillText(LEVEL_TITLES[node.level - 1], 0, r + 24);

      ctx.font = '500 10px "Inter", system-ui, sans-serif';
      ctx.fillStyle = isUnlocked ? 'rgba(138, 208, 216, 0.82)' : 'rgba(138, 208, 216, 0.3)';
      ctx.letterSpacing = '1.8px';
      ctx.fillText(isUnlocked ? '4 PUZZLES' : 'LOCKED', 0, r + 42);

      ctx.restore();
    }

    // Back button
    this._drawBackButton(ctx);
  }

  _drawBackButton(ctx) {
    const { x, y, w, h } = this.backRect;
    ctx.save();
    ctx.fillStyle = this.hoveredBack ? 'rgba(20, 46, 72, 0.92)' : 'rgba(8, 20, 33, 0.78)';
    ctx.strokeStyle = this.hoveredBack ? COLORS.goldGlow : 'rgba(201, 151, 62, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    ctx.font = '600 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '2px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('←  HOME', x + w / 2, y + h / 2);
    ctx.restore();
  }

  _hitBack(p) {
    const b = this.backRect;
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }

  _hitLevel(p) {
    for (const node of this.nodes) {
      const dx = p.x - node.x;
      const dy = p.y - node.y;
      if (dx * dx + dy * dy <= 44 * 44) return node.level;
    }
    return null;
  }

  onPointerMove(point) {
    const prevLevel = this.hoveredLevel;
    const prevBack = this.hoveredBack;
    this.hoveredBack = this._hitBack(point);
    this.hoveredLevel = this._hitLevel(point);

    const unlocked = this.context.storage.getData().unlockedLevel;
    const changed =
      (this.hoveredBack && !prevBack) ||
      (this.hoveredLevel && this.hoveredLevel !== prevLevel && this.hoveredLevel <= unlocked);

    if (changed) {
      this.context.audio.playHover();
    }
  }

  onPointerDown(point) {
    if (this._hitBack(point)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.3 });
      return;
    }

    const level = this._hitLevel(point);
    if (level && level <= this.context.storage.getData().unlockedLevel) {
      this.context.audio.playClick();
      this.context.storage.updateProgress({ currentLevel: level, currentPuzzle: 1 });
      this.scenes.switchTo(SCREEN_MODES.PLAYING, { level, puzzle: 1 }, { duration: 0.35 });
    }
  }

  onKeyDown(e) {
    if (e.key === 'Escape') {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.3 });
    }
  }
}
