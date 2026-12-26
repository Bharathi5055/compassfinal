import { LEVELS } from '../js/data/levels.js';
import { PUZZLES } from '../js/data/puzzles.js';
import { CalculationEngine } from '../js/systems/calculationEngine.js';
import { ScoringSystem } from '../js/systems/scoringSystem.js';
import { LedgerTimer } from '../js/systems/timerSystem.js';

let errors = 0;
const assert = (cond, msg) => {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    errors += 1;
  }
};

assert(LEVELS.length === 5, `Expected 5 levels, found ${LEVELS.length}`);
assert(PUZZLES.length === 20, `Expected 20 puzzles, found ${PUZZLES.length}`);

for (const lvl of LEVELS) {
  const count = PUZZLES.filter((p) => p.level === lvl.id).length;
  assert(count === 4, `Level ${lvl.id} should have 4 puzzles, found ${count}`);
}

const calc = new CalculationEngine();
for (const p of PUZZLES) {
  const expr = p.expression.replace(/×/g, '*');
  const computed = Function(`return (${expr})`)();
  assert(computed === p.answer, `Puzzle ${p.id}: ${p.expression} = ${computed} (expected ${p.answer})`);

  calc.loadPuzzle(p.level, p.index);
  assert(calc.checkAnswer(p.answer).status === 'correct', `Puzzle ${p.id} exact answer check`);
  assert(calc.checkAnswer(p.answer - 1).status === 'low', `Puzzle ${p.id} low check`);
  assert(calc.checkAnswer(p.answer + 1).status === 'high', `Puzzle ${p.id} high check`);
}

const scoring = new ScoringSystem();
const solve1 = scoring.recordSolve({ attempts: 1, timeRemaining: 60, timeDuration: 75 });
assert(solve1.base === 100 && solve1.timeBonus === 40 && solve1.streakBonus === 0, 'First solve breakdown');
const solve2 = scoring.recordSolve({ attempts: 1, timeRemaining: 75, timeDuration: 75 });
assert(solve2.streakBonus === 25, 'Streak bonus on second consecutive solve');
scoring.recordMistake();
assert(scoring.streak === 0 && scoring.levelMistakes === 1, 'Mistake resets streak');
assert(scoring.computeStars() === 2, '1 mistake yields 2 stars');

const timer = new LedgerTimer(60);
timer.pause();
timer.update(15);
assert(timer.getRemaining() === 60, 'Timer must stay frozen while paused');
timer.resume();
timer.update(15);
assert(timer.getRemaining() === 45, 'Timer must resume cleanly');

if (errors > 0) {
  console.error(`\nVerification FAILED with ${errors} error(s).`);
  process.exit(1);
}

console.log('Compass Abacus Verification PASSED: 5 levels, 20 puzzles, scoring & timer verified.');
