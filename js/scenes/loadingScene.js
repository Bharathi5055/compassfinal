import { CONFIG } from '../core/config.js';
import { damp } from '../core/animation.js';
import { SCREEN_MODES } from '../core/state.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Animated nautical loading scene.
 * Runs the AssetLoader queue and smoothly transitions to the title scene.
 */
export class LoadingScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.targetProgress = 0;
    this.displayProgress = 0;
    this.statusLabel = 'CHARTING WATERS';
    this.completed = false;
  }

  setContext(context, scenes) {
    this.context = context;
    this.scenes = scenes;
  }

  onEnter() {
    this.targetProgress = 0;
    this.displayProgress = 0;
    this.completed = false;
    this.statusLabel = 'CHARTING WATERS';

    const { loader } = this.context;
    const unsubscribe = loader.onProgress(({ progress }) => {
      this.targetProgress = progress;
      if (progress < 0.5) {
        this.statusLabel = 'CALIBRATING COMPASS';
      } else if (progress < 1) {
        this.statusLabel = 'PREPARING ABACUS';
      } else {
        this.statusLabel = 'READY TO SAIL';
      }
    });

    const tasks = [
      () => loader.loadFonts(2000),
      () => new Promise((r) => setTimeout(r, 260)),
      () => new Promise((r) => setTimeout(r, 420)),
    ];

    loader.run(tasks, { minDurationMs: 850 }).then(() => {
      unsubscribe();
      this.targetProgress = 1;
      this.completed = true;
      setTimeout(() => {
        if (this.scenes.currentName === SCREEN_MODES.LOADING) {
          this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.45 });
        }
      }, 280);
    });
  }

  update(dt) {
    this.displayProgress = damp(this.displayProgress, this.targetProgress, 7, dt);
  }

  render(ctx, elapsed) {
    const { renderer } = this.context;
    const cx = W * 0.5;
    const cy = H * 0.48;

    renderer.drawOceanBackdrop(ctx, elapsed);
    renderer.drawWavesAndMist(ctx, elapsed, 28);
    renderer.drawCompassRose(ctx, cx, cy, 132, elapsed * 0.28, 0.85);

    // Outer progress ring track
    const radius = 104;
    ctx.save();
    ctx.strokeStyle = 'rgba(138, 208, 216, 0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Animated brass progress arc
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * Math.max(0.02, this.displayProgress);
    const arcGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    arcGrad.addColorStop(0, COLORS.goldDark);
    arcGrad.addColorStop(0.5, COLORS.goldBright);
    arcGrad.addColorStop(1, COLORS.goldGlow);

    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(232, 193, 106, 0.45)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.stroke();
    ctx.restore();

    // Center percentage readout
    const pct = Math.round(this.displayProgress * 100);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 30px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.fillText(`${pct}%`, cx, cy - 2);

    ctx.font = '600 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.letterSpacing = '3px';
    ctx.fillText(this.statusLabel, cx, cy + 168);

    ctx.font = '700 14px "Cinzel", Georgia, serif';
    ctx.fillStyle = 'rgba(245, 234, 210, 0.72)';
    ctx.letterSpacing = '5px';
    ctx.fillText(CONFIG.TITLE, cx, cy - 166);
    ctx.restore();

    renderer.drawBrassFrame(ctx);
  }
}
