/**
 * Compass Abacus — Core Configuration & Design Constants
 */
export const CONFIG = Object.freeze({
  TITLE: 'COMPASS ABACUS',
  SUBTITLE: 'Nautical Mathematical Puzzle Adventure',
  VERSION: '0.1.0',

  // Logical reference coordinate system (16:9 widescreen)
  VIRTUAL_WIDTH: 1280,
  VIRTUAL_HEIGHT: 720,
  MAX_DPR: 2,

  // Timing
  MAX_DELTA_SECONDS: 0.05,

  // Game structure
  TOTAL_LEVELS: 5,
  PUZZLES_PER_LEVEL: 4,
  TOTAL_PUZZLES: 20,

  // Storage key for future progression persistence
  STORAGE_KEY: 'compass_abacus_save_v1',

  // Theme palette mirrored for Canvas 2D drawing
  COLORS: Object.freeze({
    navyAbyss: '#050d17',
    navyDeep: '#081421',
    navyMid: '#0e2238',
    navySlate: '#16324f',
    tealDark: '#0f4c5c',
    tealOcean: '#1b6b7a',
    tealCrest: '#3693a3',
    tealMist: '#8ad0d8',
    goldDark: '#8c6223',
    goldBrass: '#c9973e',
    goldBright: '#e8c16a',
    goldGlow: '#ffdf8e',
    creamParchment: '#f5ead2',
    creamSoft: '#e6d7b9',
    inkSepia: '#2c2013',
    dangerStorm: '#b84a39',
    successSea: '#3ea37f',
  }),
});
