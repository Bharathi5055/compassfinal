import { CONFIG } from '../core/config.js';
import { SCREEN_MODES } from '../core/state.js';
import { LEVELS, getLevelById } from '../data/levels.js';
import { ParticleSystem } from '../systems/particles.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Interactive Voyage Chart / Level Selection Scene.
 * Displays 5 progressively unlocked levels with difficulty indicators,
 * completion progress, vector star ratings, lock states, and a detail dock.
 */
export class LevelSelectScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.selectedLevel = 1;
    this.hoveredLevel = null;
    this.hoveredBack = false;
    this.hoveredPlay = false;

    this.backRect = { x: 46, y: 38, w: 136, h: 38 };
    this.playBtnRect = { x: W * 0.5 + 240, y: 556, w: 196, h: 48 };
    this.particles = new ParticleSystem();
  }

  setContext(context, scenes) {
    this.context = context;
    this.scenes = scenes;
  }

  onEnter() {
    const saved = this.context.storage.getData();
    this.selectedLevel = Math.min(saved.currentLevel || 1, saved.unlockedLevel || 1);
    this.hoveredLevel = null;
    this.hoveredBack = false;
    this.hoveredPlay = false;
    this.particles.seedAmbient(28);
  }

  update(dt) {
    const reduced = this.context.storage?.getSettings().reducedMotion;
    this.particles.update(dt * (reduced ? 0.15 : 1));
  }

  render(ctx, elapsed) {
    const { renderer, storage } = this.context;
    const data = storage.getData();

    renderer.drawOceanBackdrop(ctx, elapsed);
    this.particles.render(ctx, elapsed, 0.55);
    renderer.drawWavesAndMist(ctx, elapsed, 58);

    // Header
    this._drawHeader(ctx, data);

    // Route lines connecting all 5 seas
    this._drawVoyageRoute(ctx, elapsed, data.unlockedLevel);

    // Draw the 5 level island nodes
    for (const lvl of LEVELS) {
      const progress = storage.getLevelProgress(lvl.id);
      this._drawLevelNode(ctx, lvl, progress, elapsed);
    }

    // Bottom detail dock for the active/selected level
    this._drawDetailDock(ctx, getLevelById(this.selectedLevel), storage.getLevelProgress(this.selectedLevel));

    // Top-left back button
    this._drawBackButton(ctx);

    // Outer brass frame
    renderer.drawBrassFrame(ctx);
  }

  _drawHeader(ctx, data) {
    const totalStars = Object.values(data.levelStars || {}).reduce((a, b) => a + b, 0);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.letterSpacing = '3.5px';
    ctx.fillText('VOYAGE CHART  ·  5 SEAS', W * 0.5, 68);

    ctx.font = '700 36px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '4.5px';
    ctx.fillText('SELECT YOUR SEA', W * 0.5, 108);

    // Top-right aggregate star counter
    const pillX = W - 216;
    const pillY = 38;
    ctx.fillStyle = 'rgba(8, 20, 33, 0.78)';
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(pillX, pillY, 170, 38);
    ctx.strokeRect(pillX, pillY, 170, 38);

    this._drawStar(ctx, pillX + 24, pillY + 19, 8, true);
    ctx.textAlign = 'left';
    ctx.font = '600 12px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '1.6px';
    ctx.fillText(`${totalStars} / 15 STARS`, pillX + 42, pillY + 20);
    ctx.restore();
  }

  _drawVoyageRoute(ctx, elapsed, unlockedLevel) {
    ctx.save();
    for (let i = 0; i < LEVELS.length - 1; i += 1) {
      const a = LEVELS[i].nodePos;
      const b = LEVELS[i + 1].nodePos;
      const segmentUnlocked = LEVELS[i + 1].id <= unlockedLevel;

      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5 + (i % 2 === 0 ? -38 : 38);

      ctx.strokeStyle = segmentUnlocked
        ? 'rgba(232, 193, 106, 0.58)'
        : 'rgba(138, 208, 216, 0.18)';
      ctx.lineWidth = segmentUnlocked ? 2.2 : 1.5;
      ctx.setLineDash([7, 8]);
      ctx.lineDashOffset = segmentUnlocked ? -elapsed * 18 : 0;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(midX, midY, b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawLevelNode(ctx, lvl, progress, elapsed) {
    const { x, y } = lvl.nodePos;
    const isSelected = this.selectedLevel === lvl.id;
    const isHovered = this.hoveredLevel === lvl.id;
    const isUnlocked = progress.unlocked;

    const baseR = isSelected ? 42 : isHovered ? 40 : 36;

    ctx.save();
    ctx.translate(x, y);

    // Subtle bathymetric island contour ring behind node
    ctx.strokeStyle = isUnlocked ? 'rgba(54, 147, 163, 0.22)' : 'rgba(54, 147, 163, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 4, 72, 42, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing aura for selected or unlocked hovered nodes
    if (isUnlocked && (isSelected || isHovered)) {
      const pulse = 1 + 0.06 * Math.sin(elapsed * 3.2);
      const glow = ctx.createRadialGradient(0, 0, baseR * 0.4, 0, 0, baseR * 1.95 * pulse);
      glow.addColorStop(0, isSelected ? 'rgba(255, 223, 142, 0.36)' : 'rgba(138, 208, 216, 0.24)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.95 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main circular brass/navy medallion
    const fillGrad = ctx.createRadialGradient(-8, -10, 4, 0, 0, baseR);
    if (isUnlocked) {
      fillGrad.addColorStop(0, progress.completed ? '#204e61' : '#163c5e');
      fillGrad.addColorStop(1, '#081828');
    } else {
      fillGrad.addColorStop(0, '#0d1d2d');
      fillGrad.addColorStop(1, '#060f19');
    }

    ctx.fillStyle = fillGrad;
    ctx.strokeStyle = isSelected
      ? COLORS.goldGlow
      : isUnlocked
        ? progress.completed
          ? COLORS.successSea
          : COLORS.goldBrass
        : 'rgba(138, 208, 216, 0.2)';
    ctx.lineWidth = isSelected ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Progress arc showing X / 4 puzzles completed
    if (isUnlocked && progress.completedCount > 0) {
      const frac = progress.completedCount / progress.totalPuzzles;
      ctx.strokeStyle = progress.completed ? COLORS.successSea : COLORS.goldBright;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, baseR + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    }

    // Node interior: Roman/numeric level number OR vector padlock
    if (isUnlocked) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 24px "Cinzel", Georgia, serif';
      ctx.fillStyle = isSelected ? COLORS.goldGlow : COLORS.creamParchment;
      ctx.fillText(String(lvl.id), 0, 1);
    } else {
      this._drawPadlock(ctx, 0, 1);
    }

    // Stars row above node (3 vector stars)
    const starY = -baseR - 22;
    for (let s = 0; s < 3; s += 1) {
      const sx = (s - 1) * 20;
      const earned = s < progress.stars;
      this._drawStar(ctx, sx, starY + (s === 1 ? -4 : 0), 7.5, earned, !isUnlocked);
    }

    // Level name & compact status below node
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px "Cinzel", Georgia, serif';
    ctx.fillStyle = isUnlocked
      ? isSelected
        ? COLORS.goldGlow
        : COLORS.creamParchment
      : 'rgba(138, 208, 216, 0.42)';
    ctx.fillText(lvl.name, 0, baseR + 24);

    ctx.font = '600 10px "Inter", system-ui, sans-serif';
    ctx.letterSpacing = '1.6px';
    const statusText = !isUnlocked
      ? 'LOCKED'
      : progress.completed
        ? 'MASTERED · 4/4'
        : `${progress.completedCount}/4 SOLVED`;
    ctx.fillStyle = !isUnlocked
      ? 'rgba(138, 208, 216, 0.32)'
      : progress.completed
        ? COLORS.successSea
        : 'rgba(138, 208, 216, 0.85)';
    ctx.fillText(statusText, 0, baseR + 42);

    ctx.restore();
  }

  _drawDetailDock(ctx, lvl, progress) {
    const dockX = 110;
    const dockY = 496;
    const dockW = W - 220;
    const dockH = 166;

    ctx.save();
    // Navy glass panel
    const grad = ctx.createLinearGradient(dockX, dockY, dockX, dockY + dockH);
    grad.addColorStop(0, 'rgba(14, 34, 56, 0.90)');
    grad.addColorStop(1, 'rgba(6, 16, 28, 0.95)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(dockX, dockY, dockW, dockH);
    ctx.strokeRect(dockX, dockY, dockW, dockH);

    // Subtle inner rule
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(dockX + 6, dockY + 6, dockW - 12, dockH - 12);

    // Left info column
    const tx = dockX + 34;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    ctx.font = '600 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.tealMist;
    ctx.letterSpacing = '2.4px';
    ctx.fillText(`LEVEL ${lvl.id}  ·  ${lvl.region.toUpperCase()}`, tx, dockY + 34);

    ctx.font = '700 28px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '2.5px';
    ctx.fillText(lvl.name, tx, dockY + 68);

    ctx.font = 'italic 500 18px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(230, 215, 185, 0.86)';
    ctx.fillText(lvl.description, tx, dockY + 102);

    // Difficulty pips + metadata row
    ctx.font = '600 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232, 193, 106, 0.86)';
    ctx.letterSpacing = '1.8px';
    ctx.fillText(`DIFFICULTY: ${lvl.difficulty.toUpperCase()}`, tx, dockY + 136);

    const pipStartX = tx + 178;
    for (let i = 0; i < 5; i += 1) {
      const filled = i < lvl.difficultyRating;
      ctx.fillStyle = filled ? COLORS.goldBright : 'rgba(138, 208, 216, 0.18)';
      ctx.fillRect(pipStartX + i * 18, dockY + 131, 12, 8);
    }

    ctx.fillStyle = 'rgba(138, 208, 216, 0.82)';
    ctx.fillText(
      lvl.hasStorms ? 'STORMS: ACTIVE' : 'STORMS: NONE',
      pipStartX + 114,
      dockY + 136
    );

    ctx.fillStyle = 'rgba(230, 215, 185, 0.78)';
    ctx.fillText(
      `TIMER: ${lvl.timePerPuzzle}s / PUZZLE`,
      pipStartX + 260,
      dockY + 136
    );

    // Right column: completion status + action button
    const btn = this.playBtnRect;
    btn.x = dockX + dockW - 232;
    btn.y = dockY + 74;
    btn.w = 196;
    btn.h = 48;

    ctx.textAlign = 'right';
    ctx.font = '600 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = progress.unlocked
      ? progress.completed
        ? COLORS.successSea
        : COLORS.goldBright
      : 'rgba(138, 208, 216, 0.45)';
    ctx.letterSpacing = '2px';
    const labelStatus = !progress.unlocked
      ? `UNLOCKS AFTER LEVEL ${lvl.id - 1}`
      : progress.completed
        ? `COMPLETED · BEST ${progress.bestScore}`
        : `PROGRESS: ${progress.completedCount} / ${progress.totalPuzzles}`;
    ctx.fillText(labelStatus, btn.x + btn.w, dockY + 46);

    // Set Sail / Locked Button
    if (progress.unlocked) {
      const btnGrad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
      btnGrad.addColorStop(0, this.hoveredPlay ? '#e8be66' : '#d7a64d');
      btnGrad.addColorStop(1, this.hoveredPlay ? '#b98532' : '#9f7026');
      ctx.fillStyle = btnGrad;
      ctx.strokeStyle = COLORS.goldGlow;
      ctx.lineWidth = 1.6;
    } else {
      ctx.fillStyle = 'rgba(8, 20, 33, 0.72)';
      ctx.strokeStyle = 'rgba(138, 208, 216, 0.25)';
      ctx.lineWidth = 1.2;
    }

    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 14px "Cinzel", Georgia, serif';
    ctx.letterSpacing = '2.4px';
    ctx.fillStyle = progress.unlocked ? '#12100b' : 'rgba(138, 208, 216, 0.45)';
    ctx.fillText(
      !progress.unlocked ? 'LOCKED' : progress.completed ? 'REPLAY SEA' : 'SET SAIL',
      btn.x + btn.w / 2,
      btn.y + btn.h / 2 + 1
    );

    ctx.restore();
  }

  _drawStar(ctx, cx, cy, outerR, filled, muted = false) {
    const innerR = outerR * 0.44;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();

    if (filled) {
      ctx.fillStyle = COLORS.goldBright;
      ctx.strokeStyle = COLORS.goldGlow;
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = muted ? 'rgba(138, 208, 216, 0.08)' : 'rgba(8, 20, 33, 0.72)';
      ctx.strokeStyle = muted ? 'rgba(138, 208, 216, 0.22)' : 'rgba(201, 151, 62, 0.45)';
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPadlock(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(138, 208, 216, 0.45)';
    ctx.fillStyle = 'rgba(138, 208, 216, 0.25)';
    ctx.lineWidth = 2.2;

    // Shackle
    ctx.beginPath();
    ctx.arc(0, -5, 6, Math.PI, 0);
    ctx.stroke();

    // Body
    ctx.fillRect(-9, -4, 18, 14);
    ctx.strokeRect(-9, -4, 18, 14);

    // Keyhole
    ctx.fillStyle = COLORS.navyAbyss;
    ctx.beginPath();
    ctx.arc(0, 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawBackButton(ctx) {
    const { x, y, w, h } = this.backRect;
    ctx.save();
    ctx.fillStyle = this.hoveredBack ? 'rgba(20, 46, 72, 0.92)' : 'rgba(8, 20, 33, 0.78)';
    ctx.strokeStyle = this.hoveredBack ? COLORS.goldGlow : 'rgba(201, 151, 62, 0.5)';
    ctx.lineWidth = 1.4;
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

  _inRect(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  _hitLevel(p) {
    for (const lvl of LEVELS) {
      const dx = p.x - lvl.nodePos.x;
      const dy = p.y - lvl.nodePos.y;
      if (dx * dx + dy * dy <= 48 * 48) return lvl.id;
    }
    return null;
  }

  _launchLevel(levelId) {
    const progress = this.context.storage.getLevelProgress(levelId);
    if (!progress.unlocked) return;

    this.context.audio.playClick();
    const startPuzzle = progress.completed ? 1 : Math.min(progress.completedCount + 1, 4);
    this.context.storage.updateProgress({ currentLevel: levelId, currentPuzzle: startPuzzle });
    this.scenes.switchTo(
      SCREEN_MODES.PLAYING,
      { level: levelId, puzzle: startPuzzle },
      { duration: 0.35 }
    );
  }

  onPointerMove(point) {
    const prevLevel = this.hoveredLevel;
    const prevBack = this.hoveredBack;
    const prevPlay = this.hoveredPlay;

    this.hoveredBack = this._inRect(point, this.backRect);
    this.hoveredPlay = this._inRect(point, this.playBtnRect);
    this.hoveredLevel = this._hitLevel(point);

    if (
      (this.hoveredBack && !prevBack) ||
      (this.hoveredPlay && !prevPlay && this.context.storage.getLevelProgress(this.selectedLevel).unlocked) ||
      (this.hoveredLevel && this.hoveredLevel !== prevLevel)
    ) {
      this.context.audio.playHover();
    }
  }

  onPointerDown(point) {
    if (this._inRect(point, this.backRect)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.3 });
      return;
    }

    if (this._inRect(point, this.playBtnRect)) {
      this._launchLevel(this.selectedLevel);
      return;
    }

    const hitId = this._hitLevel(point);
    if (hitId) {
      if (this.selectedLevel === hitId && this.context.storage.getLevelProgress(hitId).unlocked) {
        this._launchLevel(hitId);
      } else {
        this.selectedLevel = hitId;
        this.context.audio.playClick();
      }
    }
  }

  onKeyDown(e) {
    if (e.key === 'Escape') {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.3 });
    } else if (e.key === 'ArrowRight') {
      this.selectedLevel = Math.min(LEVELS.length, this.selectedLevel + 1);
      this.context.audio.playHover();
    } else if (e.key === 'ArrowLeft') {
      this.selectedLevel = Math.max(1, this.selectedLevel - 1);
      this.context.audio.playHover();
    } else if (e.key === 'Enter' || e.key === ' ') {
      this._launchLevel(this.selectedLevel);
    }
  }
}
