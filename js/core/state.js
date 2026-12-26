import { CONFIG } from './config.js';

/**
 * Central game state container for Compass Abacus.
 * Holds screen mode, timing, and placeholder slots for later phases.
 */
export const SCREEN_MODES = Object.freeze({
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_SELECT: 'level_select',
  RESULTS: 'results',
});

export function createInitialState() {
  return {
    screen: SCREEN_MODES.TITLE,
    elapsed: 0,
    currentLevel: 1,
    currentPuzzle: 1,
    unlockedLevel: 1,
    score: 0,
    streak: 0,
    abacusValue: 0,
    compassHeading: 0,
    pressure: 0,
    timerSeconds: 0,
    isMuted: false,
    meta: {
      totalLevels: CONFIG.TOTAL_LEVELS,
      puzzlesPerLevel: CONFIG.PUZZLES_PER_LEVEL,
      totalPuzzles: CONFIG.TOTAL_PUZZLES,
    },
  };
}
