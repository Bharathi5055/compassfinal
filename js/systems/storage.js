import { CONFIG } from '../core/config.js';

const DEFAULT_SAVE = Object.freeze({
  hasProgress: false,
  unlockedLevel: 1,
  currentLevel: 1,
  currentPuzzle: 1,
  totalScore: 0,
  completedPuzzles: [],
  settings: {
    sfxEnabled: true,
    ambientEnabled: true,
    reducedMotion: false,
  },
});

/**
 * LocalStorage persistence manager for Compass Abacus.
 * Fails gracefully in restricted or private browsing environments.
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
