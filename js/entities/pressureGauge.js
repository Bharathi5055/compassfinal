import { CONFIG } from '../core/config.js';
import { clamp, damp } from '../core/animation.js';

const { COLORS } = CONFIG;

/**
 * Compass Abacus — Animated Brass Central Pressure Gauge
 * Displays hull/barometer pressure across three color-coded arc zones:
 *  - SAFE    (0–44%):   sea-green
 *  - WARNING (45–74%):  amber gold
 *  - DANGER  (75–100%): storm crimson
 *
 * Increases on mistakes, relieves on exact bearings, and subtly trembles in danger.
 */
export class PressureGauge {
  /**
   * @param {object} [options]
   * @param {number} [options.cx=362]
   * @param {number} [options.cy=124]
   * @param {number} [options.radius=58]
   */
  constructor({ cx = 362, cy = 124, radius = 58 } = {}) {
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;

    this.value = 18; // target pressure 0..100
    this.displayValue = 18; // animated needle value
    this.flash = 0; // crimson spike pulse on mistake
  }

  getValue() {
    return this.value;
  }

  getZone() {
    if (this.value >= 75) return 'DANGER';
    if (this.value >= 45) return 'WARNING';
    return 'SAFE';
  }

  addPressure(amount) {
    this.value = clamp(this.value + amount, 0, 100);
    this.flash = 1;
  }

  relieve(amount) {
    this.value = clamp(this.value - amount, 0, 100);
  }

  reset(initial = 18) {
    this.value = clamp(initial, 0, 100);
    this.displayValue = this.value;
    this.flash = 0;
  }

  update(dt) {
    this.displayValue = damp(this.displayValue, this.value, 6.5, dt);
    if (this.flash > 0.001) {
      this.flash = damp(this.flash, 0, 4, dt);
    }
  }

  render(ctx, elapsed) {
    const r = this.radius;
    const zone = this.getZone();
    const zoneColor =
      zone === 'DANGER'
        ? COLORS.dangerStorm
        : zone === 'WARNING'
          ? COLORS.goldBright
          : COLORS.successSea;

    // Sweep angle maps 0..100 -> -210deg .. +30deg (240deg arc)
    const startAngle = (-210 * Math.PI) / 180;
    const sweep = (240 * Math.PI) / 180;
    const pct = clamp(this.displayValue / 100, 0, 1);
    const tremor =
      zone === 'DANGER'
        ? Math.sin(elapsed * 28) * 0.045
        : zone === 'WARNING'
          ? Math.sin(elapsed * 16) * 0.015
          : 0;
    const needleAngle = startAngle + sweep * pct + tremor;

    ctx.save();
    ctx.translate(this.cx, this.cy);

    // Subtle zone glow halo
    if (zone !== 'SAFE' || this.flash > 0.05) {
      const glow = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.45);
      glow.addColorStop(
        0,
        zone === 'DANGER' || this.flash > 0.1
          ? `rgba(184, 74, 57, ${0.28 + 0.25 * this.flash})`
          : 'rgba(232, 193, 106, 0.2)'
      );
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dial backing plate
    const face = ctx.createRadialGradient(0, -8, 4, 0, 0, r);
    face.addColorStop(0, '#14334d');
    face.addColorStop(0.75, '#0b1e31');
    face.addColorStop(1, '#06111c');
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Brass bezel ring
    ctx.strokeStyle = this.flash > 0.2 ? '#e89687' : COLORS.goldBrass;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Three color-coded pressure arc zones
    const arcR = r - 10;
    const drawZone = (fromPct, toPct, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(0, 0, arcR, startAngle + sweep * fromPct, startAngle + sweep * toPct);
      ctx.stroke();
    };
    drawZone(0, 0.45, 'rgba(62, 163, 127, 0.85)'); // SAFE
    drawZone(0.45, 0.75, 'rgba(232, 193, 106, 0.85)'); // WARNING
    drawZone(0.75, 1.0, 'rgba(184, 74, 57, 0.92)'); // DANGER

    // Minor scale ticks inside arc
    for (let i = 0; i <= 10; i += 1) {
      const a = startAngle + (sweep * i) / 10;
      const isMajor = i % 5 === 0;
      ctx.strokeStyle = 'rgba(245, 234, 210, 0.65)';
      ctx.lineWidth = isMajor ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (arcR - 5), Math.sin(a) * (arcR - 5));
      ctx.lineTo(Math.cos(a) * (arcR - (isMajor ? 12 : 9)), Math.sin(a) * (arcR - (isMajor ? 12 : 9)));
      ctx.stroke();
    }

    // Articulated pressure needle
    ctx.save();
    ctx.rotate(needleAngle);
    ctx.fillStyle = zone === 'DANGER' ? '#f3c4bc' : COLORS.creamParchment;
    ctx.beginPath();
    ctx.moveTo(r - 16, 0);
    ctx.lineTo(-8, -3.5);
    ctx.lineTo(-8, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Brass center pivot cap
    ctx.fillStyle = COLORS.goldBright;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.navyAbyss;
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();

    // Readout label nestled in bottom open wedge
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.fillText(`${Math.round(this.displayValue)}%`, 0, r * 0.44);

    ctx.font = '700 8.5px "Inter", system-ui, sans-serif';
    ctx.fillStyle = zoneColor;
    ctx.letterSpacing = '1.4px';
    ctx.fillText(zone, 0, r * 0.7);

    ctx.restore();
  }
}
