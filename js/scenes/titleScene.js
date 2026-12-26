import { CONFIG } from '../core/config.js';
import { Easing } from '../core/animation.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Title scene showcasing the animated nautical environment and drifting light motes.
 * Gameplay/level selection triggers will connect in subsequent phases.
 */
export class TitleScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.reveal = 0;
    this.motes = this._createMotes(28);
  }

  _createMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i += 1) {
      motes.push({
        x: Math.random() * W,
        y: Math.random() * (H * 0.85),
        r: 1 + Math.random() * 2.2,
        speedY: 8 + Math.random() * 14,
        drift: 10 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.16 + Math.random() * 0.34,
      });
    }
    return motes;
  }

  setContext(context, scenes) {
    this.context = context;
    this.scenes = scenes;
  }

  onEnter() {
    this.reveal = 0;
    this.context.tweens.to({
      from: 0,
      to: 1,
      duration: 0.9,
      ease: Easing.easeOutCubic,
      onUpdate: (value) => {
        this.reveal = value;
      },
    });
  }

  update(dt, elapsed) {
    const state = this.context.stateManager;
    state.patch({
      elapsed,
      compassHeading: (state.get('compassHeading') + dt * 2.5) % 360,
    });

    for (const mote of this.motes) {
      mote.y -= mote.speedY * dt;
      if (mote.y < -12) {
        mote.y = H * 0.88;
        mote.x = Math.random() * W;
      }
    }
  }

  render(ctx, elapsed) {
    const { renderer } = this.context;
    const cx = W * 0.5;
    const cy = H * 0.46;

    renderer.drawOceanBackdrop(ctx, elapsed);
    renderer.drawCompassRose(ctx, cx, cy, 210, elapsed * 0.045, 0.9 * this.reveal);

    // Subtle drifting golden/teal atmospheric motes
    ctx.save();
    for (const mote of this.motes) {
      const mx = mote.x + Math.sin(elapsed * 0.6 + mote.phase) * mote.drift;
      const pulse = 0.75 + 0.25 * Math.sin(elapsed * 1.4 + mote.phase);
      ctx.fillStyle = mote.r > 2.2 ? COLORS.goldGlow : COLORS.tealMist;
      ctx.globalAlpha = mote.alpha * pulse * this.reveal;
      ctx.beginPath();
      ctx.arc(mx, mote.y, mote.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    renderer.drawWavesAndMist(ctx, elapsed);
    renderer.drawBrassFrame(ctx);

    // Animated title typography
    const lift = (1 - this.reveal) * 18;
    ctx.save();
    ctx.globalAlpha = this.reveal;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 12px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232, 193, 106, 0.82)';
    ctx.letterSpacing = '4px';
    ctx.fillText('PHASE 02  ·  ENGINE & SCENE MANAGER', cx, cy - 82 + lift);

    ctx.shadowColor = 'rgba(232, 193, 106, 0.28)';
    ctx.shadowBlur = 24;
    ctx.font = '700 60px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '6px';
    ctx.fillText(CONFIG.TITLE, cx, cy - 16 + lift);

    ctx.shadowBlur = 0;
    ctx.font = 'italic 500 25px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(230, 215, 185, 0.88)';
    ctx.letterSpacing = '1.5px';
    ctx.fillText(CONFIG.SUBTITLE, cx, cy + 36 + lift);

    renderer.drawGoldRule(ctx, cx, cy + 70 + lift, 260, 0.85);

    ctx.font = '500 12px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(138, 208, 216, 0.78)';
    ctx.letterSpacing = '2.5px';
    ctx.fillText('5 LEVELS  ·  20 PUZZLES  ·  PRESS ` FOR FPS TELEMETRY', cx, cy + 100 + lift);
    ctx.restore();
  }
}
