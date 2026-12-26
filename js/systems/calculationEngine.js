import { getPuzzle, getPuzzlesForLevel, PUZZLES } from '../data/puzzles.js';

/**
 * Compass Abacus — Calculation & Puzzle Validation Engine
 * Manages the active puzzle, validates abacus submissions, provides directional
 * feedback (too low / too high / exact match), and tracks attempts & hints.
 */
export class CalculationEngine {
  constructor() {
    this.activePuzzle = PUZZLES[0];
    this.attempts = 0;
    this.hintShown = false;
    this.lastResult = null; // { status: 'correct'|'low'|'high', diff, submitted, expected }
  }

  /**
   * Loads a specific puzzle by level (1..5) and puzzle index (1..4).
   */
  loadPuzzle(levelId, puzzleIndex) {
    this.activePuzzle = getPuzzle(levelId, puzzleIndex);
    this.attempts = 0;
    this.hintShown = false;
    this.lastResult = null;
    return this.activePuzzle;
  }

  getActivePuzzle() {
    return this.activePuzzle;
  }

  getLevelPuzzles(levelId) {
    return getPuzzlesForLevel(levelId);
  }

  revealHint() {
    this.hintShown = true;
    return this.activePuzzle.hint;
  }

  /**
   * Evaluates the player's current abacus value against the active puzzle answer.
   * @param {number} value
   */
  checkAnswer(value) {
    const expected = this.activePuzzle.answer;
    const submitted = Math.round(value);
    const diff = submitted - expected;
    this.attempts += 1;

    if (diff === 0) {
      this.lastResult = { status: 'correct', diff: 0, submitted, expected };
    } else if (diff < 0) {
      this.lastResult = { status: 'low', diff, submitted, expected };
    } else {
      this.lastResult = { status: 'high', diff, submitted, expected };
    }

    return this.lastResult;
  }

  getTotalPuzzleCount() {
    return PUZZLES.length;
  }
}
