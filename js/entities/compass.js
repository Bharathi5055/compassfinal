import { CONFIG } from '../core/config.js';
import { damp } from '../core/animation.js';

const { COLORS } = CONFIG;

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/**
 * Returns a compass cardinal label (N, NE, E, ..., NW) for a degree heading.
 * @param {number} degrees
 */
export function getCardinalLabel(degrees) {
  const norm = ((degrees % 360) + 360) % 360;
  return CARDINALS[Math.round(norm / 45) % 8];
}

/**
 * Compass Abacus — Interactive Brass Navigation Compass Instrument
 * Displays the live nautical heading, target bearing beacon, optional magnetic
 * declination arc, and an articulated gold/teal damped magnetic needle.
 */
export class NavigationCompass {
  /**
   * @param {object} [options]
   * @param {number} [options.cx=939]
   * @param {number} [options.cy=124]
   * @param {number} [options.radius=68]
   */
  constructor({ cx = 939, cy = 124, radius = 68 } = {}) {
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;

    this.heading = 0; // actual animated degrees
    this.targetHeading = 0; // desired needle degrees
    this.bearingTarget = 0; // puzzle solution bearing beacon
    this.declination = 0; // magnetic drift offset in degrees
    this.aligned = false;
    this.stormJitter = 0;
  }

  setState({ heading, bearingTarget, declination = 0, aligned = false, stormJitter = 0 }) {
    if (typeof heading === 'number') this.targetHeading = heading;
    if (typeof bearingTarget === 'number') this.bearingTarget = bearingTarget;
    this.declination = declination;
    this.aligned = Boolean(aligned);
    this.stormJitter = stormJitter;
  }

  update(dt) {
    // Shortest-angle damped needle interpolation
    let delta = ((this.targetHeading - this.heading + 540) % 360) - 180;
    this.heading = (this.heading + delta * (1 - Math.exp(-7 * dt)) + 360) % 360;
    this.stormJitter = damp(this.stormJitter, 0, 1.5, dt);
  }

  render(ctx, elapsed) {
    const r = this.radius;
    const jitter =
      Math.abs(this.declination) > 0
        ? Math.sin(elapsed * 5.2) * (Math.min(Math.abs(this.declination), 15) * 0.25)
        : 0;
    const drawAngle = ((this.heading + jitter) * Math.PI) / 180;
    const targetAngle = (this.bearingTarget * Math.PI) / 180;

    ctx.save();
    ctx.translate(this.cx, this.cy);

    // Subtle atmospheric glow behind instrument
    const halo = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.45);
    halo.addColorStop(
      0,
      this.aligned ? 'rgba(62, 163, 127, 0.36)' : 'rgba(27, 107, 122, 0.24)'
    );
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Recessed dial face
    const face = ctx.createRadialGradient(0, -10, 4, 0, 0, r);
    face.addColorStop(0, '#163854');
    face.addColorStop(0.75, '#0b1e31');
    face.addColorStop(1, '#06111c');
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Outer engraved brass bezel
    ctx.strokeStyle = this.aligned ? COLORS.successSea : COLORS.goldBrass;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(232, 193, 106, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick marks
    for (let i = 0; i < 36; i += 1) {
      const a = (i * Math.PI * 2) / 36 - Math.PI / 2;
      const isMajor = i % 9 === 0;
      const isMid = i % 3 === 0;
      const rIn = r - (isMajor ? 13 : isMid ? 9 : 6);
      ctx.strokeStyle = isMajor ? COLORS.goldBright : 'rgba(138, 208, 216, 0.35)';
      ctx.lineWidth = isMajor ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      ctx.lineTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
      ctx.stroke();
    }

    // Magnetic declination drift arc (when active in Levels 3–5)
    if (this.declination !== 0) {
      const declRad = (this.declination * Math.PI) / 180;
      const start = -Math.PI / 2 + targetAngle;
      ctx.save();
      ctx.strokeStyle = 'rgba(184, 74, 57, 0.78)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r - 11, start, start + declRad, declRad < 0);
      ctx.stroke();
      ctx.restore();
    }

    // Target bearing golden diamond marker on outer bezel
    ctx.save();
    ctx.rotate(targetAngle);
    ctx.fillStyle = this.aligned ? COLORS.successSea : COLORS.goldGlow;
    ctx.beginPath();
    ctx.moveTo(0, -r - 3);
    ctx.lineTo(5.5, -r + 5);
    ctx.lineTo(0, -r + 10);
    ctx.lineTo(-5.5, -r + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Cardinal letters
    ctx.font = '700 10px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lr = r - 20;
    ctx.fillText('N', 0, -lr);
    ctx.fillText('S', 0, lr);
    ctx.fillText('E', lr, 0);
    ctx.fillText('W', -lr, 0);

    // Articulated magnetic needle
    ctx.save();
    ctx.rotate(drawAngle);
    const nLen = r - 18;
    // North pointer
    ctx.fillStyle = this.aligned ? COLORS.successSea : COLORS.goldBright;
    ctx.beginPath();
    ctx.moveTo(0, -nLen);
    ctx.lineTo(6.5, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = this.aligned ? '#2c795e' : COLORS.goldDark;
    ctx.beginPath();
    ctx.moveTo(0, -nLen);
    ctx.lineTo(-6.5, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();

    // South pointer
    ctx.fillStyle = COLORS.tealCrest;
    ctx.beginPath();
    ctx.moveTo(0, nLen * 0.78);
    ctx.lineTo(5.5, 0);
    ctx.lineTo(0, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.tealDark;
    ctx.beginPath();
    ctx.moveTo(0, nLen * 0.78);
    ctx.lineTo(-5.5, 0);
    ctx.lineTo(0, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Brass center cap
    ctx.fillStyle = COLORS.goldBright;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.navyAbyss;
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
