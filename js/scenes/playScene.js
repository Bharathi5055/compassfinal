import { CONFIG } from '../core/config.js';
import { SCREEN_MODES } from '../core/state.js';
import { getLevelById } from '../data/levels.js';
import { NauticalEnvironment } from '../systems/environment.js';
import { DeclinationStormSystem } from '../systems/stormSystem.js';
import { CalculationEngine } from '../systems/calculationEngine.js';
import { LedgerTimer } from '../systems/timerSystem.js';
import { ScoringSystem } from '../systems/scoringSystem.js';
import { EffectsManager } from '../systems/effectsManager.js';
import { Abacus } from '../entities/abacus.js';
import { NavigationCompass, getCardinalLabel } from '../entities/compass.js';
import { PressureGauge } from '../entities/pressureGauge.js';
import { TutorialOverlay } from '../ui/tutorialOverlay.js';

const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = CONFIG;

/**
 * Play Scene (Phase 09 — Interactive Abacus + 20-Puzzle Calculation System).
 */
export class PlayScene {
  constructor() {
    this.context = null;
    this.scenes = null;
    this.level = 1;
    this.puzzle = 1;
    this.levelData = getLevelById(1);
    this.environment = new NauticalEnvironment();
    this.storm = new DeclinationStormSystem();
    this.calc = new CalculationEngine();
    this.timer = new LedgerTimer(75);
    this.scoring = new ScoringSystem();
    this.effects = new EffectsManager();
    this.paused = false;
    this.tutorial = new TutorialOverlay();

    this.abacus = new Abacus({
      x: 82,
      y: 238,
      width: 560,
      height: 392,
      columns: 4,
      onChange: (value, meta) => this._handleAbacusChange(value, meta),
    });

    this.compass = new NavigationCompass({
      cx: 939,
      cy: 120,
      radius: 56,
    });

    this.pressureGauge = new PressureGauge({
      cx: 362,
      cy: 124,
      radius: 56,
    });

    this.feedbackMessage = '';
    this.feedbackColor = COLORS.tealMist;
    this.feedbackTimer = 0;
    this.solveFlash = 0;
    this.errorShake = 0;
    this.levelMistakes = 0;
    this.levelScore = 0;
    this.warningCooldown = 0;
    this.lastCompassBand = -1;

    this.backRect = { x: 42, y: 36, w: 120, h: 36 };
    this.chartRect = { x: 172, y: 36, w: 142, h: 36 };
    this.pauseRect = { x: 324, y: 36, w: 96, h: 36 };
    this.resumeRect = { x: W * 0.5 - 110, y: 332, w: 220, h: 46 };
    this.restartRect = { x: W * 0.5 - 110, y: 392, w: 220, h: 44 };
    this.checkBtnRect = { x: 704, y: 548, w: 300, h: 48 };
    this.hintBtnRect = { x: 1018, y: 548, w: 156, h: 48 };
    this.hovered = null;
  }

  setContext(context, scenes) {
    this.context = context;
    this.scenes = scenes;
  }

  onEnter(params = {}) {
    const saved = this.context.storage.getData();
    this.level = params.level ?? saved.currentLevel ?? 1;
    this.puzzle = params.puzzle ?? saved.currentPuzzle ?? 1;
    this.levelMistakes = 0;
    this.levelScore = 0;
    this.scoring.resetLevel();
    this.pressureGauge.reset(this.level >= 4 ? 22 : 14);
    this._loadCurrentPuzzle();

    this._onVisibility = () => {
      if (document.hidden && !this.paused && this.scenes.currentName === SCREEN_MODES.PLAYING) {
        this._togglePause();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  onExit() {
    if (this._onVisibility) {
      document.removeEventListener('visibilitychange', this._onVisibility);
      this._onVisibility = null;
    }
    if (this.context.viewport?.canvas) {
      this.context.viewport.canvas.style.cursor = 'default';
    }
  }

  _loadCurrentPuzzle() {
    this.levelData = getLevelById(this.level);
    const p = this.calc.loadPuzzle(this.level, this.puzzle);

    const stormStrength = this.levelData.hasStorms
      ? Math.min(1, 0.35 + (this.level - 3) * 0.32)
      : 0;
    this.environment.setMood({
      stormIntensity: stormStrength,
      accentColor: this.levelData.accent,
    });
    this.storm.configure({
      active: Boolean(this.levelData.hasStorms),
      intensity: stormStrength,
      baseDeclination: p.declination || 0,
    });

    this.abacus.setValue(p.startValue, true);
    this.timer.start(this.levelData.timePerPuzzle);
    this.paused = false;
    this.feedbackMessage = 'Set the beads to the target answer and press Check.';
    this.feedbackColor = 'rgba(138, 208, 216, 0.85)';
    this.feedbackTimer = 0;

    this.context.stateManager.patch({
      currentLevel: this.level,
      currentPuzzle: this.puzzle,
      abacusValue: p.startValue,
    });
  }

  _handleAbacusChange(value, meta) {
    const pitch = meta && typeof meta.rodIndex === 'number' ? 0.88 + meta.rodIndex * 0.08 : 1;
    this.context.audio.playBeadClack(pitch);
    if (this.level >= 2) {
      const band = Math.round(value / 10);
      if (band !== this.lastCompassBand) {
        this.lastCompassBand = band;
        this.context.audio.playCompassTick();
      }
    }
    this.context.stateManager.patch({ abacusValue: value });

    if (meta && typeof meta.x === 'number') {
      this.environment.particles.emitBurst(meta.x, meta.y, {
        count: 8,
        color: COLORS.goldGlow,
        speed: 65,
        life: 0.42,
      });
      this.effects.emitWave(meta.x, meta.y, {
        color: COLORS.tealMist,
        maxRadius: 68,
        life: 0.42,
        lineWidth: 1.8,
      });
    }
  }

  _submitAnswer() {
    const result = this.calc.checkAnswer(this.abacus.getValue());
    if (result.status === 'correct') {
      const breakdown = this.scoring.recordSolve({
        attempts: this.calc.attempts,
        timeRemaining: this.timer.remaining,
        timeDuration: this.timer.duration,
      });
      this.levelScore = this.scoring.levelScore;
      this.pressureGauge.relieve(16);
      this.context.audio.playCorrectChime();
      const bonusNote = breakdown.timeBonus > 0 ? ` (+${breakdown.timeBonus} time)` : '';
      const streakNote = breakdown.streakBonus > 0 ? ` · +${breakdown.streakBonus} streak` : '';
      this.feedbackMessage = `Exact ${result.expected}! +${breakdown.total} pts${bonusNote}${streakNote}.`;
      this.feedbackColor = COLORS.successSea;
      this.solveFlash = 1;
      this.environment.particles.emitBurst(940, 380, {
        count: 28,
        color: COLORS.goldGlow,
        speed: 155,
        life: 0.85,
      });
      this.effects.emitWave(940, 380, {
        color: COLORS.successSea,
        maxRadius: 340,
        life: 0.9,
        lineWidth: 3.2,
      });
      this.effects.emitWave(this.abacus.x + this.abacus.width * 0.5, this.abacus.y + this.abacus.height * 0.5, {
        color: COLORS.goldGlow,
        maxRadius: 280,
        life: 0.78,
        lineWidth: 2.5,
      });

      this.context.storage.recordPuzzleComplete(this.level, this.puzzle, breakdown.total);
      this.context.stateManager.patch({
        score: this.context.storage.getData().totalScore,
        streak: this.scoring.streak,
      });
      this.feedbackTimer = 1.3;
    } else if (result.status === 'low') {
      this.scoring.recordMistake();
      this.levelMistakes = this.scoring.levelMistakes;
      const spike = this.level === 5 ? 28 : 24;
      this.pressureGauge.addPressure(spike);
      this.context.audio.playWrongTone();
      this.effects.triggerShake(6, this.context.storage?.getSettings().reducedMotion);
      this.effects.emitWave(this.pressureGauge.cx, this.pressureGauge.cy, {
        color: COLORS.dangerStorm,
        maxRadius: 150,
        life: 0.58,
        lineWidth: 2.4,
      });
      this.feedbackMessage = `${result.submitted} is too low — pressure +${spike}%, -25 bonus.`;
      this.feedbackColor = COLORS.goldBright;
      this.errorShake = 0.28;
    } else {
      this.scoring.recordMistake();
      this.levelMistakes = this.scoring.levelMistakes;
      const spike = this.level === 5 ? 28 : 24;
      this.pressureGauge.addPressure(spike);
      this.context.audio.playWrongTone();
      this.effects.triggerShake(6, this.context.storage?.getSettings().reducedMotion);
      this.effects.emitWave(this.pressureGauge.cx, this.pressureGauge.cy, {
        color: COLORS.dangerStorm,
        maxRadius: 150,
        life: 0.58,
        lineWidth: 2.4,
      });
      this.feedbackMessage = `${result.submitted} is too high — pressure +${spike}%, -25 bonus.`;
      this.feedbackColor = '#e89687';
      this.errorShake = 0.28;
    }
  }

  _advancePuzzle() {
    if (this.puzzle < CONFIG.PUZZLES_PER_LEVEL) {
      this.puzzle += 1;
      this.context.storage.updateProgress({ currentLevel: this.level, currentPuzzle: this.puzzle });
      this._loadCurrentPuzzle();
    } else {
      const stars = this.scoring.computeStars();
      this.context.storage.recordLevelComplete(this.level, stars, this.scoring.levelScore);
      this.scoring.resetLevel();
      this.levelMistakes = 0;
      this.levelScore = 0;
      if (this.level < CONFIG.TOTAL_LEVELS) {
        this.level += 1;
        this.puzzle = 1;
        this.context.storage.updateProgress({ currentLevel: this.level, currentPuzzle: 1 });
        this._loadCurrentPuzzle();
      } else {
        this.scenes.switchTo(SCREEN_MODES.RESULTS, {}, { duration: 0.55 });
      }
    }
  }

  _togglePause() {
    this.paused = !this.paused;
    if (this.paused) this.timer.pause();
    else this.timer.resume();
    this.context.audio.playPauseToggle();
  }

  update(dt) {
    if (this.paused) return;

    const reduced = this.context.storage?.getSettings().reducedMotion;
    this.environment.update(dt * (reduced ? 0.18 : 1));
    this.storm.update(dt * (reduced ? 0.2 : 1));
    this.abacus.update(dt);

    if (this.feedbackTimer <= 0) {
      const justExpired = this.timer.update(dt);
      if (justExpired) {
        this.context.audio.playWrongTone();
        this.pressureGauge.addPressure(15);
        this.feedbackMessage = 'Ledger time expired — pressure +15%! Timer refreshed.';
        this.feedbackColor = '#f3c4bc';
        this.timer.start(this.levelData.timePerPuzzle);
      }
    }

    // Drive compass needle smoothly toward heading mapped from abacus error vs target bearing
    const p = this.calc.getActivePuzzle();
    const diff = this.abacus.getValue() - p.answer;
    const clampedOffset = Math.max(-140, Math.min(140, diff * 2.2));
    const liveDeclination = this.storm.active ? this.storm.getLiveDeclination() : (p.declination || 0);
    this.compass.setState({
      heading: (p.bearingTarget + clampedOffset + 360) % 360,
      bearingTarget: p.bearingTarget,
      declination: liveDeclination,
      aligned: diff === 0,
    });
    if (this.warningCooldown > 0) {
      this.warningCooldown = Math.max(0, this.warningCooldown - dt);
    }

    const inDanger =
      (this.level >= 2 && this.pressureGauge.getZone() === 'DANGER') ||
      this.timer.getStatus() === 'CRITICAL';
    if (inDanger && this.warningCooldown <= 0 && this.feedbackTimer <= 0) {
      this.context.audio.playWarningAlarm();
      this.warningCooldown = 4.2;
    }

    this.compass.update(dt);
    this.pressureGauge.update(dt);
    this.effects.update(dt, this.level === 1 ? 'SAFE' : this.pressureGauge.getZone());

    if (this.solveFlash > 0) {
      this.solveFlash = Math.max(0, this.solveFlash - dt * 1.4);
    }
    if (this.errorShake > 0) {
      this.errorShake = Math.max(0, this.errorShake - dt);
    }

    if (this.feedbackTimer > 0) {
      this.feedbackTimer -= dt;
      if (this.feedbackTimer <= 0) {
        this._advancePuzzle();
      }
    }
  }

  render(ctx, elapsed) {
    const reduced = this.context.storage?.getSettings().reducedMotion;
    const t = reduced ? elapsed * 0.2 : elapsed;

    const shake = this.effects.getShakeOffset(t);
    ctx.save();
    ctx.translate(shake.x, shake.y);

    this.environment.renderBackdrop(ctx, t);
    this.storm.render(ctx);
    this.abacus.render(ctx);
    this._drawPuzzleLedger(ctx);
    if (this.level !== 1) {
      this._drawCompassCluster(ctx, t);
      this._drawPressureCluster(ctx, t);
    }
    this._drawTopBar(ctx);
    this.tutorial.render(ctx, {
      level: this.level,
      puzzle: this.calc.getActivePuzzle(),
      abacus: this.abacus,
      checkBtnRect: this.checkBtnRect,
      elapsed: t,
    });

    this.effects.render(ctx, t);

    // Subtle green-gold celebration veil on correct bearing
    if (this.solveFlash > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(62, 163, 127, ${0.14 * this.solveFlash})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    ctx.restore();
    this.environment.renderFrame(ctx);

    if (this.paused) {
      this._drawPauseOverlay(ctx);
    }
  }

  _drawPauseOverlay(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 11, 20, 0.78)';
    ctx.fillRect(0, 0, W, H);

    const cardX = W * 0.5 - 200;
    const cardY = 232;
    const cardW = 400;
    const cardH = 248;
    ctx.fillStyle = 'rgba(12, 30, 48, 0.96)';
    ctx.strokeStyle = 'rgba(232, 193, 106, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.goldGlow;
    ctx.letterSpacing = '4px';
    ctx.fillText('VOYAGE PAUSED', W * 0.5, 282);

    ctx.font = '500 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.tealMist;
    ctx.letterSpacing = '2px';
    ctx.fillText(`TIMER FROZEN AT ${this.timer.format()}`, W * 0.5, 312);

    this._drawBtn(ctx, this.resumeRect, 'RESUME (P)', this.hovered === 'resume');
    this._drawBtn(ctx, this.restartRect, 'RESTART PUZZLE', this.hovered === 'restart');
    ctx.restore();
  }

  _drawPressureCluster(ctx, elapsed) {
    this.pressureGauge.render(ctx, elapsed);
    const zone = this.pressureGauge.getZone();

    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.font = '600 10px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.tealMist;
    ctx.letterSpacing = '2px';
    ctx.fillText('CENTRAL PRESSURE', this.pressureGauge.cx - 72, this.pressureGauge.cy - 10);

    ctx.font = '700 15px "Cinzel", Georgia, serif';
    ctx.fillStyle =
      zone === 'DANGER'
        ? '#f3c4bc'
        : zone === 'WARNING'
          ? COLORS.goldGlow
          : COLORS.successSea;
    ctx.fillText(zone, this.pressureGauge.cx - 72, this.pressureGauge.cy + 12);

    ctx.textAlign = 'left';
    ctx.font = '500 10px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(230, 215, 185, 0.72)';
    ctx.letterSpacing = '1.4px';
    ctx.fillText(this.level === 5 ? 'MISTAKES +28%' : 'MISTAKES +24%', this.pressureGauge.cx + 72, this.pressureGauge.cy - 8);
    ctx.fillStyle = 'rgba(138, 208, 216, 0.76)';
    ctx.fillText('SOLVED  -16%', this.pressureGauge.cx + 72, this.pressureGauge.cy + 12);
    ctx.restore();
  }

  _drawCompassCluster(ctx, elapsed) {
    const p = this.calc.getActivePuzzle();
    this.compass.render(ctx, elapsed);

    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.font = '600 10px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.tealMist;
    ctx.letterSpacing = '2px';

    // Target bearing & cardinal readout left of compass
    ctx.textAlign = 'right';
    ctx.fillText('TARGET BEARING', this.compass.cx - 76, this.compass.cy - 10);
    ctx.font = '700 16px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.goldGlow;
    ctx.fillText(
      `${String(p.bearingTarget).padStart(3, '0')}° ${getCardinalLabel(p.bearingTarget)}`,
      this.compass.cx - 76,
      this.compass.cy + 12
    );

    // Declination / magnetic drift readout right of compass
    ctx.textAlign = 'left';
    ctx.font = '600 10px "Inter", system-ui, sans-serif';
    ctx.fillStyle = p.declination !== 0 ? '#e89687' : 'rgba(138, 208, 216, 0.72)';
    ctx.fillText(p.declination !== 0 ? 'DECLINATION DRIFT' : 'COMPASS LOCK', this.compass.cx + 76, this.compass.cy - 10);
    ctx.font = '700 16px "Cinzel", Georgia, serif';
    ctx.fillStyle = p.declination !== 0 ? '#f3c4bc' : COLORS.successSea;
    const liveDecl = this.storm.active ? this.storm.getLiveDeclination() : (p.declination || 0);
    const declText =
      liveDecl === 0
        ? 'CLEAR'
        : `${liveDecl > 0 ? '+' : ''}${liveDecl}°`;
    ctx.fillText(declText, this.compass.cx + 76, this.compass.cy + 12);
    ctx.restore();
  }

  _drawTopBar(ctx) {
    this._drawBtn(ctx, this.backRect, '←  HOME', this.hovered === 'back');
    this._drawBtn(ctx, this.chartRect, 'VOYAGE CHART', this.hovered === 'chart');
    this._drawBtn(ctx, this.pauseRect, this.paused ? 'RESUME' : 'PAUSE (P)', this.hovered === 'pause');

    // Countdown ledger timer pill top-right (shifted left on Level 1 to clear GUIDE button)
    const timerX = this.level === 1 ? W - 302 : W - 166;
    const timerStatus = this.timer.getStatus();
    const timerColor =
      timerStatus === 'CRITICAL'
        ? '#f3c4bc'
        : timerStatus === 'WARNING'
          ? COLORS.goldGlow
          : COLORS.creamParchment;
    ctx.save();
    ctx.fillStyle =
      timerStatus === 'CRITICAL' ? 'rgba(120, 38, 28, 0.85)' : 'rgba(8, 20, 33, 0.84)';
    ctx.strokeStyle =
      timerStatus === 'CRITICAL'
        ? '#e89687'
        : timerStatus === 'WARNING'
          ? COLORS.goldBright
          : 'rgba(201, 151, 62, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.fillRect(timerX, 36, 124, 36);
    ctx.strokeRect(timerX, 36, 124, 36);

    ctx.font = '700 14px "Cinzel", Georgia, serif';
    ctx.fillStyle = timerColor;
    ctx.letterSpacing = '2px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.timer.format(), timerX + 62, 54);
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.goldBright;
    ctx.letterSpacing = '3px';
    const bannerX = this.level === 1 ? 698 : 748;
    ctx.fillText(
      `LEVEL ${this.level}  ·  ${this.levelData.name.toUpperCase()}  ·  PUZZLE ${this.puzzle}/4`,
      bannerX,
      54
    );

    ctx.font = '500 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(138, 208, 216, 0.78)';
    ctx.letterSpacing = '1.8px';
    ctx.fillText(
      'CLICK OR DRAG BEADS  ·  ENTER CHECK  ·  M MUTE  ·  P PAUSE  ·  F FULL',
      this.abacus.x + this.abacus.width * 0.5,
      this.abacus.y + this.abacus.height + 26
    );

    // Score, streak & puzzle progress readout under the ledger
    const totalScore = this.context.storage.getData().totalScore;
    ctx.fillStyle = COLORS.goldBright;
    ctx.letterSpacing = '2px';
    ctx.fillText(
      `SCORE: ${totalScore}   ·   STREAK: ${this.scoring.streak}   ·   PROGRESS: ${Math.min(20, this.context.storage.getData().completedPuzzles.length)}/20`,
      939,
      656
    );
    ctx.restore();
  }

  _drawPuzzleLedger(ctx) {
    const p = this.calc.getActivePuzzle();
    const shakeX = this.errorShake > 0 ? Math.sin(this.errorShake * 46) * 6 * (this.errorShake / 0.28) : 0;
    const x = 678 + shakeX;
    const y = 194;
    const w = 522;
    const h = 436;

    ctx.save();
    // Ledger panel
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(14, 34, 56, 0.90)');
    grad.addColorStop(1, 'rgba(6, 16, 28, 0.94)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(201, 151, 62, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(201, 151, 62, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);

    const cx = x + w * 0.5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Eyebrow & title
    ctx.font = '600 10.5px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.tealMist;
    ctx.letterSpacing = '2.4px';
    ctx.fillText(`PUZZLE ${p.id}  ·  CALCULATION LEDGER`, cx, y + 32);

    // 4-puzzle progress pips
    for (let i = 1; i <= 4; i += 1) {
      const px = cx + (i - 2.5) * 24;
      const py = y + 50;
      const done = i < this.puzzle || (i === this.puzzle && this.solveFlash > 0.2);
      const current = i === this.puzzle;
      ctx.fillStyle = done ? COLORS.successSea : current ? COLORS.goldBright : 'rgba(138, 208, 216, 0.22)';
      ctx.beginPath();
      ctx.arc(px, py, current ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '700 26px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '2px';
    ctx.fillText(p.title.toUpperCase(), cx, y + 78);

    // Target calculation brass box
    ctx.fillStyle = 'rgba(5, 13, 23, 0.78)';
    ctx.strokeStyle = 'rgba(232, 193, 106, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.fillRect(x + 36, y + 104, w - 72, 76);
    ctx.strokeRect(x + 36, y + 104, w - 72, 76);

    ctx.font = '700 34px "Cinzel", Georgia, serif';
    ctx.fillStyle = COLORS.goldGlow;
    ctx.letterSpacing = '3px';
    ctx.fillText(`${p.expression} = ?`, cx, y + 143);

    // Prompt instruction (wrapped cleanly)
    ctx.font = 'italic 500 20px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(230, 215, 185, 0.9)';
    this._wrapText(ctx, p.prompt, cx, y + 218, w - 76, 26);

    // Live comparison strip with change delta from starting value
    const currentVal = this.abacus.getValue();
    const change = currentVal - p.startValue;
    const changeText = change > 0 ? `+${change}` : String(change);
    const opTag = p.operationType ? `  ·  ${p.operationType}` : '';
    ctx.font = '600 11px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(138, 208, 216, 0.84)';
    ctx.letterSpacing = '1.6px';
    ctx.fillText(
      `START: ${p.startValue}  ·  DELTA: ${changeText}  ·  ABACUS: ${currentVal}${opTag}`,
      cx,
      y + 278
    );

    // Feedback / Hint line
    ctx.font = '600 12.5px "Inter", system-ui, sans-serif';
    ctx.fillStyle = this.calc.hintShown ? COLORS.goldBright : this.feedbackColor;
    ctx.letterSpacing = '0.4px';
    const msg = this.calc.hintShown ? `Hint: ${p.hint}` : this.feedbackMessage;
    this._wrapText(ctx, msg, cx, y + 318, w - 72, 18);

    // Check Bearing primary button
    const cb = this.checkBtnRect;
    const checkGrad = ctx.createLinearGradient(cb.x, cb.y, cb.x, cb.y + cb.h);
    checkGrad.addColorStop(0, this.hovered === 'check' ? '#e8be66' : '#d7a64d');
    checkGrad.addColorStop(1, this.hovered === 'check' ? '#b98532' : '#9f7026');
    ctx.fillStyle = checkGrad;
    ctx.strokeStyle = COLORS.goldGlow;
    ctx.lineWidth = 1.6;
    ctx.fillRect(cb.x, cb.y, cb.w, cb.h);
    ctx.strokeRect(cb.x, cb.y, cb.w, cb.h);

    ctx.font = '700 13px "Cinzel", Georgia, serif';
    ctx.fillStyle = '#12100b';
    ctx.letterSpacing = '2.2px';
    ctx.fillText('CHECK BEARING', cb.x + cb.w * 0.5, cb.y + cb.h * 0.5 + 1);

    // Hint button
    const hb = this.hintBtnRect;
    ctx.fillStyle = this.hovered === 'hint' ? 'rgba(20, 46, 72, 0.92)' : 'rgba(8, 20, 33, 0.8)';
    ctx.strokeStyle = this.hovered === 'hint' ? COLORS.goldGlow : 'rgba(138, 208, 216, 0.42)';
    ctx.lineWidth = 1.3;
    ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
    ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);

    ctx.font = '600 11.5px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '2px';
    ctx.fillText('HINT (H)', hb.x + hb.w * 0.5, hb.y + hb.h * 0.5 + 1);

    ctx.restore();
  }

  _wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
    const words = String(text).split(' ');
    let line = '';
    const lines = [];
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    lines.forEach((l, i) => {
      ctx.fillText(l, cx, y + i * lineHeight);
    });
  }

  _drawBtn(ctx, rect, label, active) {
    ctx.save();
    ctx.fillStyle = active ? 'rgba(20, 46, 72, 0.92)' : 'rgba(8, 20, 33, 0.8)';
    ctx.strokeStyle = active ? COLORS.goldGlow : 'rgba(201, 151, 62, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    ctx.font = '600 10.5px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.creamParchment;
    ctx.letterSpacing = '1.8px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2);
    ctx.restore();
  }

  _inRect(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  onPointerMove(point) {
    if (this.paused) {
      if (this._inRect(point, this.resumeRect)) this.hovered = 'resume';
      else if (this._inRect(point, this.restartRect)) this.hovered = 'restart';
      else this.hovered = null;
      if (this.context.viewport?.canvas) {
        this.context.viewport.canvas.style.cursor = this.hovered ? 'pointer' : 'default';
      }
      return;
    }

    this.abacus.onPointerMove(point);
    const tutHover = this.level === 1 && this.tutorial.onPointerMove(point);

    const prev = this.hovered;
    if (tutHover) this.hovered = 'guide';
    else if (this._inRect(point, this.backRect)) this.hovered = 'back';
    else if (this._inRect(point, this.chartRect)) this.hovered = 'chart';
    else if (this._inRect(point, this.pauseRect)) this.hovered = 'pause';
    else if (this._inRect(point, this.checkBtnRect)) this.hovered = 'check';
    else if (this._inRect(point, this.hintBtnRect)) this.hovered = 'hint';
    else this.hovered = null;

    if (this.context.viewport?.canvas) {
      const abacusCursor = this.abacus.getCursor();
      this.context.viewport.canvas.style.cursor =
        abacusCursor !== 'default' ? abacusCursor : this.hovered ? 'pointer' : 'default';
    }

    if (this.hovered && this.hovered !== prev) {
      this.context.audio.playHover();
    }
  }

  onPointerDown(point) {
    if (this.paused) {
      if (this._inRect(point, this.resumeRect)) {
        this._togglePause();
      } else if (this._inRect(point, this.restartRect)) {
        this.context.audio.playClick();
        this._loadCurrentPuzzle();
      }
      return;
    }

    if (this._inRect(point, this.pauseRect)) {
      this._togglePause();
      return;
    }

    if (this.level === 1 && this.tutorial.onPointerDown(point)) {
      this.context.audio.playClick();
      return;
    }

    if (this.abacus.onPointerDown(point)) {
      if (this.context.viewport?.canvas) {
        this.context.viewport.canvas.style.cursor = this.abacus.getCursor();
      }
      return;
    }

    if (this._inRect(point, this.checkBtnRect) && this.feedbackTimer <= 0) {
      this._submitAnswer();
    } else if (this._inRect(point, this.hintBtnRect)) {
      this.context.audio.playClick();
      this.calc.revealHint();
    } else if (this._inRect(point, this.backRect)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.TITLE, {}, { duration: 0.3 });
    } else if (this._inRect(point, this.chartRect)) {
      this.context.audio.playClick();
      this.scenes.switchTo(SCREEN_MODES.LEVEL_SELECT, {}, { duration: 0.3 });
    }
  }

  onPointerUp(point) {
    if (this.abacus.onPointerUp(point)) {
      if (this.context.viewport?.canvas) {
        this.context.viewport.canvas.style.cursor = this.abacus.getCursor();
      }
    }
  }

  onKeyDown(e) {
    if (e.key === 'p' || e.key === 'P') {
      this._togglePause();
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      const next = !this.context.storage.getSettings().sfxEnabled;
      this.context.storage.updateSettings({ sfxEnabled: next });
      this.context.audio.setSfxEnabled(next);
      this.context.menuUI?.syncState();
      if (next) this.context.audio.playClick();
      return;
    }

    if (this.paused) {
      if (e.key === 'Escape') {
        this._togglePause();
      }
      return;
    }

    if ((e.key === 'r' || e.key === 'R') && e.shiftKey) {
      this.context.audio.playClick();
      this._loadCurrentPuzzle();
      return;
    }

    if (this.abacus.onKeyDown(e)) {
      e.preventDefault();
      return;
    }

    if (e.key === 'Enter' && this.feedbackTimer <= 0) {
      this._submitAnswer();
    } else if (e.key === 'h' || e.key === 'H') {
      this.context.audio.playClick();
      this.calc.revealHint();
    } else if (e.key === 'Escape') {
      this._togglePause();
    }
  }
}
