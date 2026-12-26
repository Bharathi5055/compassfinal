import { CONFIG } from './config.js';

/**
 * Central game state constants & reactive StateManager for Compass Abacus.
 */
export const SCREEN_MODES = Object.freeze({
  LOADING: 'loading',
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_SELECT: 'level_select',
  RESULTS: 'results',
});

export function createInitialState() {
  return {
    screen: SCREEN_MODES.LOADING,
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

/**
 * Reactive state store with listener subscriptions.
 */
export class StateManager {
  constructor(initialState = createInitialState()) {
    this._state = { ...initialState, meta: { ...initialState.meta } };
    this._listeners = new Set();
  }

  /**
   * Returns the current state snapshot.
   */
  getState() {
    return this._state;
  }

  /**
   * Reads a single top-level key.
   * @param {string} key
   */
  get(key) {
    return this._state[key];
  }

  /**
   * Shallowly patches state and notifies subscribers when any key changes.
   * @param {Record<string, unknown>} partial
   */
  patch(partial) {
    let changed = false;
    const prev = this._state;
    const next = { ...prev };

    for (const [key, value] of Object.entries(partial)) {
      if (next[key] !== value) {
        next[key] = value;
        changed = true;
      }
    }

    if (!changed) return;
    this._state = next;
    for (const listener of this._listeners) {
      listener(this._state, prev);
    }
  }

  /**
   * Replaces state with a fresh initial snapshot (optionally preserving overrides).
   * @param {Record<string, unknown>} [overrides={}]
   */
  reset(overrides = {}) {
    const prev = this._state;
    const fresh = createInitialState();
    this._state = { ...fresh, ...overrides, meta: { ...fresh.meta } };
    for (const listener of this._listeners) {
      listener(this._state, prev);
    }
  }

  /**
   * Subscribes to state updates. Returns an unsubscribe function.
   * @param {(next: object, prev: object) => void} listener
   */
  subscribe(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }
}
