import { CONFIG } from '../core/config.js';
import { clamp, damp } from '../core/animation.js';

const { COLORS } = CONFIG;

/**
 * Compass Abacus — Interactive Nautical Soroban Abacus Entity
 *
 * Each column (rod) represents a base-10 place value:
 *  - 1 upper "heaven" bead worth 5 (slides down to the reckoning bar when active)
 *  - 4 lower "earth" beads worth 1 each (slide up toward the reckoning bar when active)
 *
 * Supports smooth mouse/touch dragging with rod restrictions & bead snapping,
 * single-click toggle, hover feedback, keyboard control (←/→, ↑/↓, 0-9, R),
 * and automatic column value updates.
 */
export class Abacus {
  /**
   * @param {object} [options]
   * @param {number} [options.x=185] Top-left X in virtual canvas coordinates
   * @param {number} [options.y=220] Top-left Y in virtual canvas coordinates
   * @param {number} [options.width=520] Outer frame width
   * @param {number} [options.height=360] Outer frame height
   * @param {number} [options.columns=4] Number of decimal rods
   * @param {(value: number, meta?: { x: number, y: number, rodIndex: number }) => void} [options.onChange]
   */
  constructor({
    x = 185,
    y = 220,
    width = 520,
    height = 360,
    columns = 4,
    onChange = null,
  } = {}) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.columns = columns;
    this.onChange = onChange;

    this.frameThickness = 22;
    this.barHeight = 20;
    this.labelAreaH = 54;
    this.innerX = x + this.frameThickness;
    this.innerY = y + this.frameThickness;
    this.innerW = width - this.frameThickness * 2;
    this.innerH = height - this.frameThickness * 2 - this.labelAreaH;

    // Reckoning divider bar splits upper (heaven) and lower (earth) decks
    this.barY = this.innerY + this.innerH * 0.3;
    this.rodSpacing = this.innerW / this.columns;

    this.beadW = Math.min(this.rodSpacing * 0.68, 76);
    this.beadH = 30;

    // Focused / hovered / drag tracking
    this.focusedCol = this.columns - 1; // Ones rod by default
    this.hoveredBead = null; // { col, type: 'upper'|'lower', index }
    this.dragState = null; // { col, type, index, startY, startAnim, currentAnim, moved }

    // Interaction animations (Phase 08 Commit 12 hooks ready)
    this.snapRipples = [];
    this.digitPops = [];

    // Create column states
    this.rods = [];
    for (let i = 0; i < this.columns; i += 1) {
      const placeValue = 10 ** (this.columns - 1 - i);
      const rodX = this.innerX + this.rodSpacing * (i + 0.5);
      this.rods.push({
        index: i,
        x: rodX,
        placeValue,
        upperActive: false,
        lowerActiveCount: 0,
        upperAnim: 0,
        lowerAnims: [0, 0, 0, 0],
        pulse: 0,
        digitFlash: 0,
        lastDigit: 0,
      });
    }

    this.resetBtnRect = {
      x: this.x + this.width - 96,
      y: this.y - 42,
      w: 96,
      h: 30,
    };
    this.hoveredReset = false;
  }

  getValue() {
    let total = 0;
    for (const rod of this.rods) {
      const digit = (rod.upperActive ? 5 : 0) + rod.lowerActiveCount;
      total += digit * rod.placeValue;
    }
    return total;
  }

  getDigit(colIndex) {
    const rod = this.rods[colIndex];
    if (!rod) return 0;
    return (rod.upperActive ? 5 : 0) + rod.lowerActiveCount;
  }

  setDigit(colIndex, digit, silent = false) {
    const rod = this.rods[colIndex];
    if (!rod) return;
    const clamped = clamp(Math.round(digit), 0, 9);
    const prevDigit = this.getDigit(colIndex);
    const nextUpper = clamped >= 5;
    const nextLower = clamped % 5;

    const changed = rod.upperActive !== nextUpper || rod.lowerActiveCount !== nextLower;
    rod.upperActive = nextUpper;
    rod.lowerActiveCount = nextLower;

    if (changed) {
      rod.pulse = 1;
      rod.digitFlash = 1;
      rod.lastDigit = clamped;
      if (!silent) {
        this._spawnSnapEffect(rod.x, this.barY + this.barHeight * 0.5);
        this._spawnDigitPop(rod.x, clamped - prevDigit);
        this._emitChange(colIndex, rod.x, this.barY + this.barHeight * 0.5);
      }
    }
  }

  setValue(value, silent = false) {
    const maxVal = 10 ** this.columns - 1;
    let remaining = clamp(Math.round(value), 0, maxVal);
    for (let i = this.columns - 1; i >= 0; i -= 1) {
      this.setDigit(i, remaining % 10, true);
      remaining = Math.floor(remaining / 10);
    }
    if (!silent && this.onChange) {
      this.onChange(this.getValue(), { x: this.x + this.width * 0.5, y: this.barY });
    }
  }

  reset(silent = false) {
    this.dragState = null;
    this.setValue(0, silent);
  }

  _spawnSnapEffect(x, y) {
    this.snapRipples.push({
      x,
      y,
      age: 0,
      life: 0.36,
      maxR: this.beadW * 0.72,
    });
  }

  _spawnDigitPop(x, delta) {
    if (!delta) return;
    this.digitPops.push({
      x,
      y: this.innerY + this.innerH + 4,
      text: delta > 0 ? `+${delta}` : `${delta}`,
      positive: delta > 0,
      age: 0,
      life: 0.65,
    });
  }

  _emitChange(rodIndex, x, y) {
    if (this.onChange) {
      this.onChange(this.getValue(), { x, y, rodIndex });
    }
  }

  update(dt) {
    for (const rod of this.rods) {
      const draggingUpper =
        this.dragState && this.dragState.col === rod.index && this.dragState.type === 'upper';
      if (!draggingUpper) {
        rod.upperAnim = damp(rod.upperAnim, rod.upperActive ? 1 : 0, 20, dt);
      }

      const draggingLower =
        this.dragState && this.dragState.col === rod.index && this.dragState.type === 'lower';
      if (!draggingLower) {
        for (let i = 0; i < 4; i += 1) {
          const active = i < rod.lowerActiveCount ? 1 : 0;
          rod.lowerAnims[i] = damp(rod.lowerAnims[i], active, 20, dt);
        }
      }

      if (rod.pulse > 0.001) {
        rod.pulse = damp(rod.pulse, 0, 6, dt);
      }
      if (rod.digitFlash > 0.001) {
        rod.digitFlash = damp(rod.digitFlash, 0, 5.5, dt);
      }
    }

    if (this.snapRipples.length > 0) {
      const alive = [];
      for (const r of this.snapRipples) {
        r.age += dt;
        if (r.age < r.life) alive.push(r);
      }
      this.snapRipples = alive;
    }

    if (this.digitPops.length > 0) {
      const alive = [];
      for (const p of this.digitPops) {
        p.age += dt;
        p.y -= 34 * dt;
        if (p.age < p.life) alive.push(p);
      }
      this.digitPops = alive;
    }
  }

  _getUpperBounds() {
    return {
      rest: this.innerY + this.beadH * 0.5 + 8,
      active: this.barY - this.beadH * 0.5 - 3,
    };
  }

  _getLowerBounds(index) {
    const earthTop = this.barY + this.barHeight + 4;
    const earthBottom = this.innerY + this.innerH - 6;
    const step = this.beadH + 3;
    return {
      rest: earthBottom - this.beadH * 0.5 - (3 - index) * step,
      active: earthTop + this.beadH * 0.5 + index * step,
    };
  }

  _getUpperBeadY(rod) {
    const { rest, active } = this._getUpperBounds();
    return rest + (active - rest) * rod.upperAnim;
  }

  _getLowerBeadY(rod, index) {
    const { rest, active } = this._getLowerBounds(index);
    return rest + (active - rest) * rod.lowerAnims[index];
  }

  _hitTestBead(point) {
    const halfW = this.beadW * 0.56;
    const halfH = this.beadH * 0.6;

    for (const rod of this.rods) {
      if (Math.abs(point.x - rod.x) > halfW) continue;

      const uy = this._getUpperBeadY(rod);
      if (Math.abs(point.y - uy) <= halfH) {
        return { col: rod.index, type: 'upper', index: 0, x: rod.x, y: uy };
      }

      for (let i = 0; i < 4; i += 1) {
        const ly = this._getLowerBeadY(rod, i);
        if (Math.abs(point.y - ly) <= halfH) {
          return { col: rod.index, type: 'lower', index: i, x: rod.x, y: ly };
        }
      }
    }
    return null;
  }

  _hitReset(point) {
    const r = this.resetBtnRect;
    return point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h;
  }

  getCursor() {
    if (this.dragState) return 'grabbing';
    if (this.hoveredBead) return 'grab';
    if (this.hoveredReset) return 'pointer';
    return 'default';
  }

  onPointerMove(point) {
    if (this.dragState) {
      this._updateDrag(point);
      return;
    }
    this.hoveredBead = this._hitTestBead(point);
    this.hoveredReset = this._hitReset(point);
  }

  _updateDrag(point) {
    const ds = this.dragState;
    const rod = this.rods[ds.col];
    const dy = point.y - ds.startY;
    if (Math.abs(dy) > 5) {
      ds.moved = true;
    }

    if (ds.type === 'upper') {
      const { rest, active } = this._getUpperBounds();
      const span = Math.max(1, active - rest);
      const nextAnim = clamp(ds.startAnim + dy / span, 0, 1);
      ds.currentAnim = nextAnim;
      rod.upperAnim = nextAnim;

      const shouldBeActive = nextAnim >= 0.5;
      if (rod.upperActive !== shouldBeActive) {
        const prevDigit = this.getDigit(rod.index);
        rod.upperActive = shouldBeActive;
        rod.pulse = 0.8;
        rod.digitFlash = 1;
        this._spawnSnapEffect(rod.x, this._getUpperBeadY(rod));
        this._spawnDigitPop(rod.x, this.getDigit(rod.index) - prevDigit);
        this._emitChange(rod.index, rod.x, this._getUpperBeadY(rod));
      }
    } else {
      const { rest, active } = this._getLowerBounds(ds.index);
      const span = Math.max(1, rest - active);
      const nextAnim = clamp(ds.startAnim + -dy / span, 0, 1);
      ds.currentAnim = nextAnim;

      // Enforce rod neighbor restrictions while dragging earth beads
      rod.lowerAnims[ds.index] = nextAnim;
      for (let i = 0; i < 4; i += 1) {
        if (i < ds.index && rod.lowerAnims[i] < nextAnim) {
          rod.lowerAnims[i] = nextAnim;
        } else if (i > ds.index && rod.lowerAnims[i] > nextAnim) {
          rod.lowerAnims[i] = nextAnim;
        }
      }

      const nextCount = this._computeDraggedLowerCount(ds.index, nextAnim, rod);
      if (rod.lowerActiveCount !== nextCount) {
        const prevDigit = this.getDigit(rod.index);
        rod.lowerActiveCount = nextCount;
        rod.pulse = 0.8;
        rod.digitFlash = 1;
        this._spawnSnapEffect(rod.x, this._getLowerBeadY(rod, ds.index));
        this._spawnDigitPop(rod.x, this.getDigit(rod.index) - prevDigit);
        this._emitChange(rod.index, rod.x, this._getLowerBeadY(rod, ds.index));
      }
    }
  }

  _computeDraggedLowerCount(index, anim, rod) {
    if (anim >= 0.5) {
      return Math.max(index + 1, rod.lowerActiveCount);
    }
    return Math.min(index, rod.lowerActiveCount);
  }

  onPointerDown(point) {
    if (this._hitReset(point)) {
      this.reset(false);
      return true;
    }

    const hit = this._hitTestBead(point);
    if (!hit) return false;

    const rod = this.rods[hit.col];
    this.focusedCol = hit.col;

    const startAnim = hit.type === 'upper' ? rod.upperAnim : rod.lowerAnims[hit.index];
    this.dragState = {
      col: hit.col,
      type: hit.type,
      index: hit.index,
      startY: point.y,
      startAnim,
      currentAnim: startAnim,
      moved: false,
    };
    this.hoveredBead = hit;
    return true;
  }

  onPointerUp() {
    if (!this.dragState) return false;

    const ds = this.dragState;
    const rod = this.rods[ds.col];
    this.dragState = null;

    if (!ds.moved) {
      const prevDigit = this.getDigit(rod.index);
      if (ds.type === 'upper') {
        rod.upperActive = !rod.upperActive;
      } else if (ds.index < rod.lowerActiveCount) {
        rod.lowerActiveCount = ds.index;
      } else {
        rod.lowerActiveCount = ds.index + 1;
      }
      rod.pulse = 1;
      rod.digitFlash = 1;
      const beadY =
        ds.type === 'upper' ? this._getUpperBeadY(rod) : this._getLowerBeadY(rod, ds.index);
      this._spawnSnapEffect(rod.x, beadY);
      this._spawnDigitPop(rod.x, this.getDigit(rod.index) - prevDigit);
      this._emitChange(rod.index, rod.x, beadY);
    } else {
      if (ds.type === 'upper') {
        rod.upperActive = ds.currentAnim >= 0.5;
      } else {
        rod.lowerActiveCount = this._computeDraggedLowerCount(ds.index, ds.currentAnim, rod);
      }
      rod.pulse = 1;
      const beadY =
        ds.type === 'upper' ? this._getUpperBeadY(rod) : this._getLowerBeadY(rod, ds.index);
      this._spawnSnapEffect(rod.x, beadY);
    }

    return true;
  }

  onKeyDown(event) {
    if (event.key === 'ArrowLeft') {
      this.focusedCol = (this.focusedCol - 1 + this.columns) % this.columns;
      return true;
    }
    if (event.key === 'ArrowRight') {
      this.focusedCol = (this.focusedCol + 1) % this.columns;
      return true;
    }
    if (event.key === 'ArrowUp') {
      this.setDigit(this.focusedCol, (this.getDigit(this.focusedCol) + 1) % 10);
      return true;
    }
    if (event.key === 'ArrowDown') {
      this.setDigit(this.focusedCol, (this.getDigit(this.focusedCol) + 9) % 10);
      return true;
    }
    if (/^[0-9]$/.test(event.key)) {
      this.setDigit(this.focusedCol, Number(event.key));
      return true;
    }
    if (event.key === 'r' || event.key === 'R') {
      this.reset(false);
      return true;
    }
    return false;
  }

  render(ctx) {
    ctx.save();

    this._drawHeader(ctx);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#0c1b29';
    this._roundRect(ctx, this.x, this.y, this.width, this.height, 14);
    ctx.fill();
    ctx.restore();

    const backGrad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
    backGrad.addColorStop(0, '#0a1a29');
    backGrad.addColorStop(0.5, '#0e2438');
    backGrad.addColorStop(1, '#07131f');
    ctx.fillStyle = backGrad;
    this._roundRect(ctx, this.innerX, this.innerY, this.innerW, this.innerH, 6);
    ctx.fill();

    const fRod = this.rods[this.focusedCol];
    if (fRod) {
      ctx.save();
      ctx.fillStyle = 'rgba(232, 193, 106, 0.05)';
      ctx.fillRect(
        fRod.x - this.rodSpacing * 0.48,
        this.innerY,
        this.rodSpacing * 0.96,
        this.innerH
      );
      ctx.restore();
    }

    for (const rod of this.rods) {
      this._drawRod(ctx, rod);
    }

    this._drawReckoningBar(ctx);
    this._drawOuterFrame(ctx);

    for (const rod of this.rods) {
      const upperHovered =
        this.hoveredBead &&
        this.hoveredBead.col === rod.index &&
        this.hoveredBead.type === 'upper';
      const upperDragging =
        this.dragState && this.dragState.col === rod.index && this.dragState.type === 'upper';
      this._drawBead(
        ctx,
        rod.x,
        this._getUpperBeadY(rod),
        rod.upperActive,
        true,
        upperHovered || upperDragging,
        rod.pulse
      );

      for (let i = 0; i < 4; i += 1) {
        const lowerActive = i < rod.lowerActiveCount;
        const lowerHovered =
          this.hoveredBead &&
          this.hoveredBead.col === rod.index &&
          this.hoveredBead.type === 'lower' &&
          this.hoveredBead.index === i;
        const lowerDragging =
          this.dragState &&
          this.dragState.col === rod.index &&
          this.dragState.type === 'lower' &&
          this.dragState.index === i;
        this._drawBead(
          ctx,
          rod.x,
          this._getLowerBeadY(rod, i),
          lowerActive,
          false,
          lowerHovered || lowerDragging,
          lowerActive ? rod.pulse : 0
        );
      }
    }

    this._drawPlaceValueIndicators(ctx);
    this._drawInteractionEffects(ctx);

    ctx.restore();
  }

  _drawInteractionEffects(ctx) {
    // 1. Expanding golden snap ripples on bead lock
    if (this.snapRipples.length > 0) {
      ctx.save();
      for (const r of this.snapRipples) {
        const t = r.age / r.life;
        const eased = 1 - (1 - t) ** 3;
        const radius = 12 + r.maxR * eased;
        ctx.globalAlpha = (1 - t) * 0.65;
        ctx.strokeStyle = COLORS.goldGlow;
        ctx.lineWidth = 2.2 * (1 - t * 0.6);
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, radius, radius * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Subtle glowing rail highlight on the rod currently being dragged
    if (this.dragState) {
      const rod = this.rods[this.dragState.col];
      if (rod) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(rod.x - 16, 0, rod.x + 16, 0);
        g.addColorStop(0, 'rgba(255, 223, 142, 0)');
        g.addColorStop(0.5, 'rgba(255, 223, 142, 0.22)');
        g.addColorStop(1, 'rgba(255, 223, 142, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(rod.x - 16, this.innerY, 32, this.innerH);
        ctx.restore();
      }
    }

    // 3. Floating +N / -N column delta indicators
    if (this.digitPops.length > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 14px "Inter", system-ui, sans-serif';
      for (const p of this.digitPops) {
        const t = p.age / p.life;
        ctx.globalAlpha = Math.max(0, 1 - t * t);
        ctx.fillStyle = p.positive ? COLORS.goldGlow : COLORS.tealMist;
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.restore();
    }
  }

  _drawHeader(ctx) {
    const val = this.getValue();

    ctx.save();
    ctx.fillStyle = 'rgba(8, 20, 33, 0.85)';
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.55)';
    ctx.lineWidth = 1.4;
    this._roundRect(ctx, this.x, this.y - 44, 214, 34, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 10px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.tealMist;
    ctx.letterSpacing = '2px';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('VALUE', this.x + 14, this.y - 27);

    ctx.font = '700 20px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.goldGlow;
    ctx.textAlign = 'right';
    ctx.letterSpacing = '2px';
    ctx.fillText(String(val).padStart(this.columns, '0'), this.x + 198, this.y - 26);

    const r = this.resetBtnRect;
    ctx.fillStyle = this.hoveredReset ? 'rgba(184, 74, 57, 0.34)' : 'rgba(8, 20, 33, 0.82)';
    ctx.strokeStyle = this.hoveredReset ? '#e89687' : 'rgba(201, 151, 62, 0.45)';
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, r.x, r.y, r.w, r.h, 5);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 10px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.textAlign = 'center';
    ctx.letterSpacing = '1.8px';
    ctx.fillText('CLEAR (R)', r.x + r.w / 2, r.y + r.h / 2 + 0.5);
    ctx.restore();
  }

  _drawRod(ctx, rod) {
    const rw = 8;
    const x = rod.x - rw / 2;
    const grad = ctx.createLinearGradient(x, 0, x + rw, 0);
    grad.addColorStop(0, '#5a3d14');
    grad.addColorStop(0.35, '#d4a64a');
    grad.addColorStop(0.65, '#f2d38a');
    grad.addColorStop(1, '#4c3210');

    ctx.fillStyle = grad;
    ctx.fillRect(x, this.innerY, rw, this.innerH);
  }

  _drawReckoningBar(ctx) {
    const y = this.barY;
    const h = this.barHeight;
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#6e4e1c');
    grad.addColorStop(0.25, '#c9973e');
    grad.addColorStop(0.55, '#f0ce7a');
    grad.addColorStop(1, '#4f350f');

    ctx.fillStyle = grad;
    ctx.fillRect(this.innerX - 4, y, this.innerW + 8, h);

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.innerX - 4, y, this.innerW + 8, h);

    for (const rod of this.rods) {
      const cy = y + h / 2;
      ctx.fillStyle = rod.index === this.focusedCol ? COLORS.creamParchment : '#1c2b3a';
      ctx.beginPath();
      ctx.moveTo(rod.x, cy - 4.5);
      ctx.lineTo(rod.x + 4.5, cy);
      ctx.lineTo(rod.x, cy + 4.5);
      ctx.lineTo(rod.x - 4.5, cy);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawOuterFrame(ctx) {
    const ft = this.frameThickness;
    const outerX = this.x;
    const outerY = this.y;
    const outerW = this.width;
    const outerH = this.height;

    ctx.save();
    ctx.strokeStyle = '#3c2918';
    ctx.lineWidth = ft;
    this._roundRect(ctx, outerX + ft / 2, outerY + ft / 2, outerW - ft, outerH - ft, 10);
    ctx.stroke();

    ctx.strokeStyle = COLORS.goldBrass;
    ctx.lineWidth = 2;
    this._roundRect(ctx, outerX + 1, outerY + 1, outerW - 2, outerH - 2, 12);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(232, 193, 106, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(this.innerX, this.innerY, this.innerW, this.innerH);

    const caps = [
      [outerX + 11, outerY + 11],
      [outerX + outerW - 11, outerY + 11],
      [outerX + 11, outerY + outerH - 11],
      [outerX + outerW - 11, outerY + outerH - 11],
    ];
    for (const [cx, cy] of caps) {
      const rg = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 6);
      rg.addColorStop(0, COLORS.goldGlow);
      rg.addColorStop(0.65, COLORS.goldBrass);
      rg.addColorStop(1, '#5a3d14');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBead(ctx, cx, cy, active, isUpper, hovered, pulse) {
    const hw = this.beadW * 0.5;
    const hh = this.beadH * 0.5;

    ctx.save();
    ctx.translate(cx, cy);

    if (hovered || pulse > 0.05) {
      const haloR = hw * 1.18;
      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, haloR);
      halo.addColorStop(
        0,
        hovered ? 'rgba(255, 223, 142, 0.34)' : `rgba(255, 223, 142, ${0.35 * pulse})`
      );
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(0, 0, haloR, hh * 1.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 3, hw - 1, hh - 1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-hw, 0);
    ctx.quadraticCurveTo(-hw * 0.58, -hh, 0, -hh);
    ctx.quadraticCurveTo(hw * 0.58, -hh, hw, 0);
    ctx.quadraticCurveTo(hw * 0.58, hh, 0, hh);
    ctx.quadraticCurveTo(-hw * 0.58, hh, -hw, 0);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -hh, 0, hh);
    if (isUpper) {
      grad.addColorStop(0, active ? '#ffeaad' : '#d8b062');
      grad.addColorStop(0.5, active ? '#d49a3a' : '#9c6e26');
      grad.addColorStop(1, '#5a3b0e');
    } else {
      grad.addColorStop(0, active ? '#fff6df' : '#d4e6ea');
      grad.addColorStop(0.52, active ? '#e2c794' : '#7ba4b0');
      grad.addColorStop(1, active ? '#8f6b32' : '#2a4d5c');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = hovered
      ? COLORS.goldGlow
      : active
        ? 'rgba(255, 223, 142, 0.85)'
        : 'rgba(15, 34, 52, 0.55)';
    ctx.lineWidth = hovered ? 1.8 : 1.1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, -hh * 0.42, hw * 0.45, hh * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isUpper ? 'rgba(90, 59, 14, 0.55)' : 'rgba(201, 151, 62, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-hw + 8, 0);
    ctx.lineTo(hw - 8, 0);
    ctx.stroke();

    ctx.restore();
  }

  _drawPlaceValueIndicators(ctx) {
    const stripY = this.innerY + this.innerH + 8;
    const stripH = this.labelAreaH - 12;

    ctx.fillStyle = 'rgba(5, 13, 23, 0.86)';
    ctx.fillRect(this.innerX, stripY, this.innerW, stripH);
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.innerX, stripY, this.innerW, stripH);

    for (const rod of this.rods) {
      const digit = this.getDigit(rod.index);
      const isFocused = rod.index === this.focusedCol;

      if (isFocused) {
        ctx.fillStyle = 'rgba(232, 193, 106, 0.14)';
        ctx.fillRect(rod.x - this.rodSpacing * 0.45, stripY + 1, this.rodSpacing * 0.9, stripH - 2);
      }

      if (rod.digitFlash > 0.02) {
        ctx.fillStyle = `rgba(255, 223, 142, ${0.22 * rod.digitFlash})`;
        ctx.fillRect(rod.x - this.rodSpacing * 0.45, stripY + 1, this.rodSpacing * 0.9, stripH - 2);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '700 20px "Cinzel", Georgia, serif';
      ctx.fillStyle = digit > 0 ? COLORS.goldGlow : 'rgba(138, 208, 216, 0.46)';
      ctx.fillText(String(digit), rod.x, stripY + stripH * 0.38);

      ctx.font = '600 9.5px "Inter", system-ui, sans-serif';
      ctx.fillStyle = isFocused ? COLORS.goldBright : 'rgba(230, 215, 185, 0.56)';
      ctx.letterSpacing = '1.2px';
      ctx.fillText(String(rod.placeValue), rod.x, stripY + stripH * 0.78);
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
