/**
 * Compass Abacus — Scoring, Bonus & Penalty System
 * Calculates base puzzle points, remaining-time speed bonuses,
 * consecutive first-try streak bonuses, mistake penalties, and star ratings.
 */
export class ScoringSystem {
  constructor() {
    this.sessionScore = 0;
    this.levelScore = 0;
    this.streak = 0;
    this.levelMistakes = 0;
    this.totalMistakes = 0;
    this.lastBreakdown = null;
  }

  resetLevel() {
    this.levelScore = 0;
    this.levelMistakes = 0;
    this.lastBreakdown = null;
  }

  recordMistake() {
    this.levelMistakes += 1;
    this.totalMistakes += 1;
    this.streak = 0;
    return -25;
  }

  /**
   * Computes earned points for solving a puzzle.
   * @param {{ attempts: number, timeRemaining: number, timeDuration: number }} params
   */
  recordSolve({ attempts = 1, timeRemaining = 0, timeDuration = 75 } = {}) {
    const base = 100;
    const mistakePenalty = Math.max(0, (attempts - 1) * 25);
    const timeBonus = Math.round(Math.max(0, (timeRemaining / Math.max(1, timeDuration)) * 50));

    if (attempts === 1) {
      this.streak += 1;
    } else {
      this.streak = 0;
    }
    const streakBonus = this.streak > 1 ? (this.streak - 1) * 25 : 0;

    const total = Math.max(40, base - mistakePenalty + timeBonus + streakBonus);
    this.sessionScore += total;
    this.levelScore += total;

    this.lastBreakdown = {
      base,
      timeBonus,
      streakBonus,
      mistakePenalty,
      total,
    };
    return this.lastBreakdown;
  }

  computeStars() {
    if (this.levelMistakes === 0) return 3;
    if (this.levelMistakes <= 2) return 2;
    return 1;
  }

  getSummary() {
    return {
      sessionScore: this.sessionScore,
      levelScore: this.levelScore,
      streak: this.streak,
      levelMistakes: this.levelMistakes,
      totalMistakes: this.totalMistakes,
      lastBreakdown: this.lastBreakdown,
    };
  }
}
