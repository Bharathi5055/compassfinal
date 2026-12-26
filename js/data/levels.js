/**
 * Compass Abacus — Level Definitions (5 Levels × 4 Puzzles = 20 Puzzles)
 * Easy overall adventure difficulty with gentle progression across each sea.
 */
export const LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    name: 'Harbor of Dawn',
    region: 'Calm Cove · 24°N',
    difficulty: 'Calm',
    difficultyRating: 1,
    puzzleCount: 4,
    timePerPuzzle: 75,
    hasStorms: false,
    description: 'Set your first headings using simple addition on the brass abacus.',
    nodePos: { x: 185, y: 345 },
    accent: '#59b6c4',
  }),
  Object.freeze({
    id: 2,
    name: 'Siren Straits',
    region: 'Trade Winds · 19°N',
    difficulty: 'Easy',
    difficultyRating: 2,
    puzzleCount: 4,
    timePerPuzzle: 70,
    hasStorms: false,
    description: 'Balance sums and gentle differences to thread between reef markers.',
    nodePos: { x: 412, y: 245 },
    accent: '#4da3b8',
  }),
  Object.freeze({
    id: 3,
    name: 'Amber Archipelago',
    region: 'Sunlit Passage · 14°N',
    difficulty: 'Steady',
    difficultyRating: 3,
    puzzleCount: 4,
    timePerPuzzle: 68,
    hasStorms: true,
    description: 'Account for light magnetic drift as warm squalls sweep the chart.',
    nodePos: { x: 640, y: 350 },
    accent: '#d8a64e',
  }),
  Object.freeze({
    id: 4,
    name: 'Tempest Meridian',
    region: 'Outer Current · 09°N',
    difficulty: 'Brisk',
    difficultyRating: 4,
    puzzleCount: 4,
    timePerPuzzle: 65,
    hasStorms: true,
    description: 'Counter declination storms while steadying the central pressure gauge.',
    nodePos: { x: 868, y: 242 },
    accent: '#c98542',
  }),
  Object.freeze({
    id: 5,
    name: 'Kraken Deep',
    region: 'Master Abyss · 04°N',
    difficulty: 'Voyager',
    difficultyRating: 5,
    puzzleCount: 4,
    timePerPuzzle: 62,
    hasStorms: true,
    description: 'Master multi-step bearings through shifting storms to complete the chart.',
    nodePos: { x: 1095, y: 332 },
    accent: '#e8c16a',
  }),
]);

export function getLevelById(levelId) {
  return LEVELS.find((lvl) => lvl.id === levelId) || LEVELS[0];
}
