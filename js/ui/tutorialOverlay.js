import { CONFIG } from '../core/config.js';

const { VIRTUAL_WIDTH: W, COLORS } = CONFIG;

/**
 * Compass Abacus — Interactive Tutorial Coach Overlay (Level 1)
 * Renders an unobtrusive nautical coach banner, an animated golden guide arrow
 * pointing at the target abacus rod (or Check Bearing button once the right
 * value is set), and a toggleable GUIDE button.
 */
export class TutorialOverlay {
  constructor() {
    this.enabled = true;
    this.toggleRect = { x: W - 168, y: 36, w: 126, h: 36 };
    this.hovered = false;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  _inRect(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  onPointerMove(point) {
    this.hovered = this._inRect(point, this.toggleRect);
    return this.hovered;
  }

  onPointerDown(point) {
    if (this._inRect(point, this.toggleRect)) {
      this.toggle();
      return true;
    }
    return false;
  }

  /**
   * Renders the tutorial toggle button and, when active on Level 1,
   * the interactive coach banner and animated pointing chevron.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} options
   * @param {number} options.level
   * @param {object} options.puzzle
   * @param {import('../entities/abacus.js').Abacus} options.abacus
   * @param {object} options.checkBtnRect
   * @param {number} options.elapsed
   */
  render(ctx, { level, puzzle, abacus, checkBtnRect, elapsed }) {
    if (level !== 1) return;

    // Top-right toggle pill
    const r = this.toggleRect;
    ctx.save();
    ctx.fillStyle = this.hovered
      ? 'rgba(20, 46, 72, 0.94)'
      : this.enabled
        ? 'rgba(201, 151, 62, 0.22)'
        : 'rgba(8, 20, 33, 0.8)';
    ctx.strokeStyle = this.hovered || this.enabled ? COLORS.goldBright : 'rgba(138, 208, 216, 0.38)';
    ctx.lineWidth = 1.3;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeRect(r.x, r.y, r.w, r.h);

    ctx.font = '600 10.5px "Inter", system-ui, sans-serif';
    ctx.fillStyle = this.enabled ? COLORS.goldGlow : COLORS.creamParchment;
    ctx.letterSpacing = '1.8px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.enabled ? 'GUIDE: ON' : 'GUIDE: OFF', r.x + r.w / 2, r.y + r.h / 2);
    ctx.restore();

    if (!this.enabled) return;

    const matched = abacus.getValue() === puzzle.answer;
    const bob = Math.sin(elapsed * 4.5) * 6;

    // 1. Sleek horizontal coach banner beneath top bar
    const bx = 82;
    const by = 92;
    const bw = W - 164;
    const bh = 48;

    ctx.save();
    const bg = ctx.createLinearGradient(bx, by, bx + bw, by);
    bg.addColorStop(0, 'rgba(14, 34, 56, 0.88)');
    bg.addColorStop(0.5, 'rgba(20, 48, 72, 0.92)');
    bg.addColorStop(1, 'rgba(14, 34, 56, 0.88)');
    ctx.fillStyle = bg;
    ctx.strokeStyle = matched ? COLORS.successSea : 'rgba(232, 193, 106, 0.52)';
    ctx.lineWidth = 1.3;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 10px "Inter", system-ui, sans-serif';
    ctx.fillStyle = matched ? COLORS.successSea : COLORS.goldBright;
    ctx.letterSpacing = '2.2px';
    ctx.fillText(matched ? 'READY' : 'FIRST VOYAGE GUIDE', bx + 20, by + bh / 2);

    ctx.font = '500 13.5px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '0.3px';
    const message = matched
      ? `Target ${puzzle.answer} is set! Click CHECK BEARING (or press Enter) to lock your course.`
      : puzzle.tutorial || puzzle.hint;
    ctx.fillText(message, bx + 196, by + bh / 2);
    ctx.restore();

    // 2. Animated pointer arrow guiding the player's eyes
    if (!matched && typeof puzzle.targetRod === 'number') {
      const rod = abacus.rods[puzzle.targetRod];
      if (rod) {
        this._drawGuideArrow(ctx, rod.x, abacus.y - 12 + bob, COLORS.goldGlow);
      }
    } else if (matched) {
      this._drawGuideArrow(
        ctx,
        checkBtnRect.x + checkBtnRect.w * 0.5,
        checkBtnRect.y - 14 + bob,
        COLORS.successSea
      );
    }
  }

  _drawGuideArrow(ctx, cx, tipY, color) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, tipY);
    ctx.lineTo(cx - 11, tipY - 16);
    ctx.lineTo(cx - 4, tipY - 16);
    ctx.lineTo(cx - 4, tipY - 26);
    ctx.lineTo(cx + 4, tipY - 26);
    ctx.lineTo(cx + 4, tipY - 16);
    ctx.lineTo(cx + 11, tipY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
