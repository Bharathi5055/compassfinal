import { CONFIG } from '../core/config.js';
import { Easing } from '../core/animation.js';
import { ParticleSystem } from '../systems/particles.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Home Screen (Title) Canvas Scene.
 * Renders an animated nautical brass compass centerpiece, drifting sea mist,
 * glowing bioluminescent particles, layered waves, and chart framing behind
 * the interactive MenuUI overlay.
 */
export class TitleScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.reveal = 0;
    this.particles = new ParticleSystem();
  }

  setContext(context, scenes) {
    this.context = context;
    this.scenes = scenes;
  }

  onEnter() {
    this.reveal = 0;
    this.particles.seedAmbient(44);

    this.context.tweens.to({
      from: 0,
      to: 1,
      duration: 0.75,
      ease: Easing.easeOutCubic,
      onUpdate: (value) => {
        this.reveal = value;
      },
    });

    this.context.menuUI?.show();
  }

  onExit() {
    this.context.menuUI?.hide();
  }

  update(dt, elapsed) {
    const reduced = this.context.storage?.getSettings().reducedMotion;
    const motionScale = reduced ? 0.15 : 1;

    this.context.stateManager.patch({
      elapsed,
      compassHeading: (this.context.stateManager.get('compassHeading') + dt * 3.2 * motionScale) % 360,
    });

    this.particles.update(dt * motionScale);
  }

  render(ctx, elapsed) {
    const { renderer } = this.context;
    const reduced = this.context.storage?.getSettings().reducedMotion;
    const t = reduced ? elapsed * 0.2 : elapsed;
    const cx = W * 0.5;
    const cy = H * 0.45;

    renderer.drawOceanBackdrop(ctx, t);

    // Subtle decorative ocean chart rings flanking the main menu
    this._drawFlankingRings(ctx, cx, cy, t);

    // Large luminous brass compass spinning gracefully behind the logo
    this._drawHeroCompass(ctx, cx, cy, 248, t);

    // Soft glowing atmospheric particles
    this.particles.render(ctx, t, 0.78 * this.reveal);

    // Layered animated ocean waves & mist
    renderer.drawWavesAndMist(ctx, t, 14);

    // Decorative chart border
    renderer.drawBrassFrame(ctx);

    // Subtle radial vignette to guarantee high contrast for menu controls
    const vig = ctx.createRadialGradient(cx, cy, 120, cx, cy, 620);
    vig.addColorStop(0, 'rgba(6, 17, 29, 0.38)');
    vig.addColorStop(0.55, 'rgba(6, 17, 29, 0.12)');
    vig.addColorStop(1, 'rgba(4, 10, 18, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  _drawFlankingRings(ctx, cx, cy, elapsed) {
    ctx.save();
    ctx.globalAlpha = 0.22 * this.reveal;
    ctx.strokeStyle = COLORS.tealCrest;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 10]);
    ctx.lineDashOffset = elapsed * 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 320, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = COLORS.goldBrass;
    ctx.setLineDash([2, 14]);
    ctx.lineDashOffset = -elapsed * 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 376, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawHeroCompass(ctx, cx, cy, radius, elapsed) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = 0.56 * this.reveal;

    // Soft atmospheric glow behind compass
    const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, radius * 1.25);
    glow.addColorStop(0, 'rgba(27, 107, 122, 0.25)');
    glow.addColorStop(0.6, 'rgba(201, 151, 62, 0.08)');
    glow.addColorStop(1, 'rgba(8, 20, 33, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Outer engraved degree bezel
    ctx.save();
    ctx.rotate(elapsed * 0.045);
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(138, 208, 216, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 18, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 72; i += 1) {
      const a = (i * Math.PI * 2) / 72;
      const isMajor = i % 6 === 0;
      const rIn = radius - (isMajor ? 18 : 9);
      ctx.strokeStyle = isMajor ? 'rgba(232, 193, 106, 0.7)' : 'rgba(138, 208, 216, 0.24)';
      ctx.lineWidth = isMajor ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();
    }
    ctx.restore();

    // Counter-rotating 8-point compass star
    ctx.save();
    ctx.rotate(-elapsed * 0.06);
    const starR = radius - 34;
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      const isCardinal = i % 2 === 0;
      const len = isCardinal ? starR : starR * 0.65;
      const halfW = isCardinal ? 16 : 10;

      ctx.fillStyle = isCardinal ? 'rgba(232, 193, 106, 0.2)' : 'rgba(54, 147, 163, 0.14)';
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(halfW, 0);
      ctx.lineTo(0, -14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isCardinal ? 'rgba(140, 98, 35, 0.18)' : 'rgba(15, 76, 92, 0.15)';
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(-halfW, 0);
      ctx.lineTo(0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Gentle swaying needle
    const needleAngle = Math.sin(elapsed * 0.55) * 0.34;
    ctx.save();
    ctx.rotate(needleAngle);
    const nLen = radius - 52;
    ctx.fillStyle = 'rgba(232, 193, 106, 0.52)';
    ctx.beginPath();
    ctx.moveTo(0, -nLen);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(54, 147, 163, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, nLen * 0.85);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Upright cardinal labels
    ctx.font = '700 16px "Cinzel", Georgia, serif';
    ctx.fillStyle = 'rgba(232, 193, 106, 0.72)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lr = radius + 24;
    ctx.fillText('N', 0, -lr);
    ctx.fillText('S', 0, lr);
    ctx.fillText('E', lr, 0);
    ctx.fillText('W', -lr, 0);

    ctx.restore();
  }
}
