import { CONFIG } from '../core/config.js';
import { damp, Easing, clamp } from '../core/animation.js';
import { SCREEN_MODES } from '../core/state.js';
import { ParticleSystem } from '../systems/particles.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Animated Nautical Opening / Loading Scene.
 * Features bathymetric ocean maps, dotted voyage routes, a multi-ring rotating
 * brass compass with articulated needle, glowing particles, title emblem, and
 * synchronized progress arc + engraved brass loading bar.
 */
export class LoadingScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.targetProgress = 0;
    this.displayProgress = 0;
    this.reveal = 0;
    this.statusLabel = 'CHARTING OCEAN MAPS';
    this.completed = false;
    this.particles = new ParticleSystem();
    this.unsubscribe = null;
  }

  setContext(context, scenes) {
    this.context = context;
    this.scenes = scenes;
  }

  onEnter() {
    this.targetProgress = 0;
    this.displayProgress = 0;
    this.reveal = 0;
    this.completed = false;
    this.statusLabel = 'CHARTING OCEAN MAPS';
    this.particles.seedAmbient(48);

    this.context.tweens.to({
      from: 0,
      to: 1,
      duration: 0.75,
      ease: Easing.easeOutCubic,
      onUpdate: (v) => {
        this.reveal = v;
      },
    });

    const { loader } = this.context;
    this.unsubscribe = loader.onProgress(({ progress }) => {
      this.targetProgress = progress;
      if (progress < 0.34) {
        this.statusLabel = 'CHARTING OCEAN MAPS';
      } else if (progress < 0.67) {
        this.statusLabel = 'CALIBRATING BRASS COMPASS';
      } else if (progress < 1) {
        this.statusLabel = 'ALIGNING ABACUS INSTRUMENTS';
      } else {
        this.statusLabel = 'VOYAGE READY';
      }
    });

    const tasks = [
      () => loader.loadFonts(2000),
      () => new Promise((r) => setTimeout(r, 450)),
      () => new Promise((r) => setTimeout(r, 850)),
      () => new Promise((r) => setTimeout(r, 1250)),
    ];

    loader.run(tasks, { minDurationMs: 1700 }).then(() => {
      if (this.unsubscribe) {
        this.unsubscribe();
        this.unsubscribe = null;
      }
      this.targetProgress = 1;
      this.completed = true;
      this.particles.emitBurst(W * 0.5, H * 0.44, {
        count: 26,
        color: COLORS.goldGlow,
        speed: 150,
        life: 0.85,
      });

      setTimeout(() => {
        if (this.scenes.currentName === SCREEN_MODES.LOADING) {
          this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.55 });
        }
      }, 520);
    });
  }

  onExit() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }

  update(dt) {
    this.displayProgress = damp(this.displayProgress, this.targetProgress, 5.2, dt);
    this.particles.update(dt);
  }

  render(ctx, elapsed) {
    const { renderer } = this.context;
    const cx = W * 0.5;
    const cy = H * 0.44;

    // 1. Deep ocean backdrop + chart grid
    renderer.drawOceanBackdrop(ctx, elapsed);

    // 2. Stylized bathymetric ocean map contours & archipelago silhouettes
    this._drawOceanMap(ctx, elapsed);

    // 3. Soft glowing ambient particles
    this.particles.render(ctx, elapsed, 0.88 * this.reveal);

    // 4. Layered animated waves & sea mist
    renderer.drawWavesAndMist(ctx, elapsed, 32);

    // 5. Rotating multi-ring brass compass with animated needle & progress arc
    this._drawRotatingCompass(ctx, cx, cy, 134, elapsed);

    // 6. Title emblem & poetic subtitle
    this._drawTitleBlock(ctx, cx, cy, elapsed);

    // 7. Bottom engraved brass loading progress bar
    this._drawProgressBar(ctx, cx, H - 102, 420, 8, elapsed);

    // 8. Chart border frame + latitude/longitude tick marks
    renderer.drawBrassFrame(ctx);
    this._drawChartTicks(ctx);
  }

  _drawOceanMap(ctx, elapsed) {
    ctx.save();
    ctx.globalAlpha = 0.72 * this.reveal;

    // Left archipelago contours (stylized smooth chart rings)
    this._drawIslandCluster(ctx, 210, 290, 1.0, elapsed * 0.3);
    this._drawIslandCluster(ctx, 1085, 250, 0.88, -elapsed * 0.25);
    this._drawIslandCluster(ctx, 1020, 470, 0.7, elapsed * 0.2);
    this._drawIslandCluster(ctx, 285, 485, 0.62, -elapsed * 0.22);

    // Dotted voyage route curving across the ocean map
    const routeProgress = clamp(this.displayProgress, 0.04, 1);
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 193, 106, 0.32)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -elapsed * 18;
    ctx.beginPath();
    ctx.moveTo(160, 355);
    ctx.bezierCurveTo(340, 210, 480, 460, 640, 317);
    ctx.bezierCurveTo(800, 175, 930, 430, 1125, 295);
    ctx.stroke();
    ctx.restore();

    // Animated golden waypoint dot gliding along route arc
    const t = routeProgress;
    const pt = this._sampleVoyagePoint(t);
    ctx.save();
    const glow = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 18);
    glow.addColorStop(0, 'rgba(255, 223, 142, 0.85)');
    glow.addColorStop(1, 'rgba(255, 223, 142, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.creamParchment;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle latitude labels
    ctx.font = '500 10px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(138, 208, 216, 0.28)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('24°N', 38, 185);
    ctx.fillText('18°N', 38, 325);
    ctx.fillText('12°N', 38, 465);

    ctx.textAlign = 'right';
    ctx.fillText('062°W', W - 38, 185);
    ctx.fillText('056°W', W - 38, 325);
    ctx.fillText('050°W', W - 38, 465);

    ctx.restore();
  }

  _drawIslandCluster(ctx, cx, cy, scale, phase) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Outer bathymetric depth rings
    for (let ring = 3; ring >= 1; ring -= 1) {
      const rx = 56 + ring * 28;
      const ry = 32 + ring * 18;
      ctx.strokeStyle =
        ring === 1 ? 'rgba(54, 147, 163, 0.22)' : 'rgba(54, 147, 163, 0.11)';
      ctx.lineWidth = ring === 1 ? 1.2 : 1;
      ctx.beginPath();
      for (let i = 0; i <= 40; i += 1) {
        const a = (i / 40) * Math.PI * 2;
        const wobble =
          Math.sin(a * 3 + phase) * 8 +
          Math.cos(a * 5 - phase * 0.7) * 4;
        const x = Math.cos(a) * (rx + wobble);
        const y = Math.sin(a) * (ry + wobble * 0.6);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Inner muted land silhouette
    ctx.fillStyle = 'rgba(201, 151, 62, 0.08)';
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.26)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i <= 32; i += 1) {
      const a = (i / 32) * Math.PI * 2;
      const wobble = Math.sin(a * 3 + phase) * 6 + Math.cos(a * 4) * 3;
      const x = Math.cos(a) * (36 + wobble);
      const y = Math.sin(a) * (20 + wobble * 0.6);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _sampleVoyagePoint(t) {
    // Smooth approximation along the dual-curve map route
    const x = 160 + (1125 - 160) * t;
    const y = 315 + Math.sin(t * Math.PI * 3.1 + 0.4) * 68;
    return { x, y };
  }

  _drawRotatingCompass(ctx, cx, cy, radius, elapsed) {
    ctx.save();
    ctx.translate(cx, cy);
    const scale = 0.92 + 0.08 * Easing.easeOutBack(this.reveal);
    ctx.scale(scale, scale);
    ctx.globalAlpha = this.reveal;

    // Soft ambient radial backlight behind compass
    const halo = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.45);
    halo.addColorStop(0, 'rgba(27, 107, 122, 0.28)');
    halo.addColorStop(0.6, 'rgba(201, 151, 62, 0.08)');
    halo.addColorStop(1, 'rgba(8, 20, 33, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Inner recessed dial face
    const face = ctx.createRadialGradient(0, -18, 8, 0, 0, radius - 14);
    face.addColorStop(0, '#143451');
    face.addColorStop(0.75, '#0b1e31');
    face.addColorStop(1, '#06111c');
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 14, 0, Math.PI * 2);
    ctx.fill();

    // Outer engraved brass ring (slowly rotating clockwise)
    ctx.save();
    ctx.rotate(elapsed * 0.14);
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.62)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 72; i += 1) {
      const a = (i * Math.PI * 2) / 72;
      const isMajor = i % 6 === 0;
      const isMid = i % 3 === 0;
      const rIn = radius - (isMajor ? 14 : isMid ? 9 : 5);
      ctx.strokeStyle = isMajor
        ? 'rgba(232, 193, 106, 0.85)'
        : 'rgba(138, 208, 216, 0.28)';
      ctx.lineWidth = isMajor ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      ctx.lineTo(Math.cos(a) * (radius - 1), Math.sin(a) * (radius - 1));
      ctx.stroke();
    }
    ctx.restore();

    // Counter-rotating inner ornate star ring
    ctx.save();
    ctx.rotate(-elapsed * 0.2);
    const starR = radius - 34;
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      const isCardinal = i % 2 === 0;
      const len = isCardinal ? starR : starR * 0.66;
      const halfW = isCardinal ? 11 : 7;

      ctx.fillStyle = isCardinal
        ? 'rgba(232, 193, 106, 0.24)'
        : 'rgba(54, 147, 163, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(halfW, 0);
      ctx.lineTo(0, -10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isCardinal
        ? 'rgba(140, 98, 35, 0.22)'
        : 'rgba(15, 76, 92, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(-halfW, 0);
      ctx.lineTo(0, -10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Luminous loading progress arc nested inside the bezel
    const arcR = radius - 14;
    ctx.strokeStyle = 'rgba(138, 208, 216, 0.16)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, arcR, 0, Math.PI * 2);
    ctx.stroke();

    const arcGrad = ctx.createLinearGradient(-arcR, -arcR, arcR, arcR);
    arcGrad.addColorStop(0, COLORS.tealCrest);
    arcGrad.addColorStop(0.5, COLORS.goldBright);
    arcGrad.addColorStop(1, COLORS.goldGlow);
    ctx.save();
    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(232, 193, 106, 0.55)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      arcR,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, this.displayProgress)
    );
    ctx.stroke();
    ctx.restore();

    // Cardinal letters (fixed upright around bezel)
    ctx.font = '700 13px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelR = radius + 19;
    ctx.fillText('N', 0, -labelR);
    ctx.fillText('S', 0, labelR);
    ctx.fillText('E', labelR, 0);
    ctx.fillText('W', -labelR, 0);

    // Magnetic articulated needle gently sweeping to North as loading finishes
    const settle = 1 - clamp(this.displayProgress, 0, 1);
    const needleAngle =
      Math.sin(elapsed * 2.1) * (0.35 + settle * 0.65) - (1 - this.displayProgress) * 0.45;
    ctx.save();
    ctx.rotate(needleAngle);

    const nLen = radius - 36;
    // North half (warm gold)
    ctx.fillStyle = COLORS.goldBright;
    ctx.beginPath();
    ctx.moveTo(0, -nLen);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = COLORS.goldDark;
    ctx.beginPath();
    ctx.moveTo(0, -nLen);
    ctx.lineTo(-10, 0);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();

    // South half (ocean teal)
    ctx.fillStyle = COLORS.tealCrest;
    ctx.beginPath();
    ctx.moveTo(0, nLen * 0.85);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = COLORS.tealDark;
    ctx.beginPath();
    ctx.moveTo(0, nLen * 0.85);
    ctx.lineTo(-9, 0);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Brass center pivot cap
    const capGrad = ctx.createRadialGradient(-3, -3, 1, 0, 0, 12);
    capGrad.addColorStop(0, COLORS.goldGlow);
    capGrad.addColorStop(0.6, COLORS.goldBrass);
    capGrad.addColorStop(1, COLORS.goldDark);
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.navyAbyss;
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawTitleBlock(ctx, cx, cy) {
    const lift = (1 - this.reveal) * 14;
    ctx.save();
    ctx.globalAlpha = this.reveal;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.shadowColor = 'rgba(232, 193, 106, 0.25)';
    ctx.shadowBlur = 20;
    ctx.font = '700 44px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '6px';
    ctx.fillText(CONFIG.TITLE, cx, cy + 196 + lift);

    ctx.shadowBlur = 0;
    ctx.font = 'italic 500 20px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(230, 215, 185, 0.86)';
    ctx.letterSpacing = '1.4px';
    ctx.fillText(CONFIG.SUBTITLE, cx, cy + 234 + lift);
    ctx.restore();
  }

  _drawProgressBar(ctx, cx, y, width, height, elapsed) {
    const x = cx - width / 2;
    const pct = clamp(this.displayProgress, 0, 1);

    ctx.save();
    ctx.globalAlpha = this.reveal;

    // Status label left & percentage right
    ctx.font = '600 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(138, 208, 216, 0.82)';
    ctx.letterSpacing = '2.4px';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(this.statusLabel, x, y - 10);

    ctx.fillStyle = COLORS.goldBright;
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(pct * 100)}%`, x + width, y - 10);

    // Track groove
    ctx.fillStyle = 'rgba(5, 13, 23, 0.78)';
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.42)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);

    // Animated brass fill
    const fillW = Math.max(0, (width - 4) * pct);
    if (fillW > 0) {
      const grad = ctx.createLinearGradient(x, y, x + width, y);
      grad.addColorStop(0, COLORS.tealOcean);
      grad.addColorStop(0.45, COLORS.goldBrass);
      grad.addColorStop(1, COLORS.goldGlow);
      ctx.fillStyle = grad;
      ctx.fillRect(x + 2, y + 2, fillW, height - 4);

      // Subtle traveling shimmer highlight
      const shimmerX = x + 2 + ((elapsed * 160) % Math.max(1, fillW));
      const shimmer = ctx.createRadialGradient(shimmerX, y + height / 2, 0, shimmerX, y + height / 2, 34);
      shimmer.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
      shimmer.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = shimmer;
      ctx.fillRect(x + 2, y + 2, fillW, height - 4);
    }

    ctx.restore();
  }

  _drawChartTicks(ctx) {
    const pad = 22;
    ctx.save();
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.28)';
    ctx.lineWidth = 1;

    for (let x = pad + 48; x < W - pad; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, pad);
      ctx.lineTo(x, pad + 6);
      ctx.moveTo(x, H - pad);
      ctx.lineTo(x, H - pad - 6);
      ctx.stroke();
    }

    for (let y = pad + 48; y < H - pad; y += 64) {
      ctx.beginPath();
      ctx.moveTo(pad, y);
      ctx.lineTo(pad + 6, y);
      ctx.moveTo(W - pad, y);
      ctx.lineTo(W - pad - 6, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
