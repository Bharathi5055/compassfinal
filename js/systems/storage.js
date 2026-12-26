import { CONFIG } from '../core/config.js';

const DEFAULT_SAVE = Object.freeze({
  hasProgress: false,
  unlockedLevel: 1,
  currentLevel: 1,
  currentPuzzle: 1,
  totalScore: 0,
  completedPuzzles: [], // array of "level-puzzle", e.g. "1-1"
  levelStars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  levelBestScores: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  settings: {
    sfxEnabled: true,
    ambientEnabled: true,
    reducedMotion: false,
  },
});

/**
 * LocalStorage persistence manager for Compass Abacus.
 * Tracks progressive level unlocking, per-level stars, puzzle completions, and settings.
 */
export class StorageManager {
  constructor(key = CONFIG.STORAGE_KEY) {
    this.key = key;
    this.data = this._load();
  }

  _cloneDefault() {
    return {
      ...DEFAULT_SAVE,
      completedPuzzles: [],
      levelStars: { ...DEFAULT_SAVE.levelStars },
      levelBestScores: { ...DEFAULT_SAVE.levelBestScores },
      settings: { ...DEFAULT_SAVE.settings },
    };
  }

  _load() {
    try {
      const raw = window.localStorage.getItem(this.key);
      if (!raw) return this._cloneDefault();
      const parsed = JSON.parse(raw);
      return {
        ...this._cloneDefault(),
        ...parsed,
        completedPuzzles: Array.isArray(parsed.completedPuzzles) ? parsed.completedPuzzles : [],
        levelStars: {
          ...DEFAULT_SAVE.levelStars,
          ...(parsed.levelStars || {}),
        },
        levelBestScores: {
          ...DEFAULT_SAVE.levelBestScores,
          ...(parsed.levelBestScores || {}),
        },
        settings: {
          ...DEFAULT_SAVE.settings,
          ...(parsed.settings || {}),
        },
      };
    } catch {
      return this._cloneDefault();
    }
  }

  _persist() {
    try {
      window.localStorage.setItem(this.key, JSON.stringify(this.data));
    } catch {
      // Ignore quota / privacy mode errors
    }
  }

  getData() {
    return this.data;
  }

  getSettings() {
    return this.data.settings;
  }

  hasProgress() {
    return Boolean(this.data.hasProgress);
  }

  /**
   * Returns progress summary for a given level id (1..5).
   * @param {number} levelId
   */
  getLevelProgress(levelId) {
    const prefix = `${levelId}-`;
    const completedCount = this.data.completedPuzzles.filter((k) => k.startsWith(prefix)).length;
    const stars = this.data.levelStars[levelId] || 0;
    const bestScore = this.data.levelBestScores[levelId] || 0;
    const unlocked = levelId <= this.data.unlockedLevel;
    const completed = completedCount >= CONFIG.PUZZLES_PER_LEVEL;

    return {
      levelId,
      unlocked,
      completed,
      completedCount,
      totalPuzzles: CONFIG.PUZZLES_PER_LEVEL,
      stars,
      bestScore,
    };
  }

  /**
   * Marks a single puzzle complete and progressively unlocks the next level
   * once all 4 puzzles of the current level are solved.
   */
  recordPuzzleComplete(levelId, puzzleId, pointsEarned = 0) {
    const key = `${levelId}-${puzzleId}`;
    if (!this.data.completedPuzzles.includes(key)) {
      this.data.completedPuzzles.push(key);
    }

    this.data.totalScore += Math.max(0, pointsEarned);
    this.data.hasProgress = true;

    const progress = this.getLevelProgress(levelId);
    if (progress.completed && levelId < CONFIG.TOTAL_LEVELS) {
      this.data.unlockedLevel = Math.max(this.data.unlockedLevel, levelId + 1);
    }

    this._persist();
    return progress;
  }

  /**
   * Saves star rating (0–3) and best score for a level, ensuring progressive unlock.
   */
  recordLevelComplete(levelId, stars = 1, levelScore = 0) {
    const clampedStars = Math.max(0, Math.min(3, Math.round(stars)));
    this.data.levelStars[levelId] = Math.max(this.data.levelStars[levelId] || 0, clampedStars);
    this.data.levelBestScores[levelId] = Math.max(
      this.data.levelBestScores[levelId] || 0,
      Math.max(0, levelScore)
    );

    if (levelId < CONFIG.TOTAL_LEVELS) {
      this.data.unlockedLevel = Math.max(this.data.unlockedLevel, levelId + 1);
    }

    this.data.hasProgress = true;
    this._persist();
  }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    this._persist();
    return this.data.settings;
  }

  updateProgress(partial) {
    this.data = {
      ...this.data,
      ...partial,
      hasProgress: true,
    };
    this._persist();
    return this.data;
  }

  resetProgress() {
    const keepSettings = { ...this.data.settings };
    this.data = this._cloneDefault();
    this.data.settings = keepSettings;
    this._persist();
    return this.data;
  }
}
