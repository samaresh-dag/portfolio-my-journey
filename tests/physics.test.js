/**
 * Unit tests for the pure progression & trajectory helpers.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPedestalMotion, getCurrentOutfit, getCurrentHearts } from '../src/engine/physics.js';
import { GATE_XS, GATE5_X } from '../src/config/constants.js';

test('mascot walks on the ground before and after the pedestals', () => {
  for (const x of [0, 2539, 4009, 10000]) {
    const m = getPedestalMotion(x);
    assert.equal(m.elev, 0, `elev at ${x}`);
    assert.equal(m.inAir, false, `inAir at ${x}`);
  }
});

test('mascot stands flush on each of the four pedestals', () => {
  const tops = [
    [2750, 62],
    [2998, 108],
    [3246, 154],
    [3500, 200],
  ];
  for (const [x, height] of tops) {
    const m = getPedestalMotion(x);
    assert.equal(m.elev, height, `elev at ${x}`);
    assert.equal(m.inAir, false, `inAir at ${x}`);
  }
});

test('elevation never teleports: at most 3px of height per 1px walked', () => {
  for (let x = 2500; x < 4100; x++) {
    const step = Math.abs(getPedestalMotion(x + 1).elev - getPedestalMotion(x).elev);
    assert.ok(step <= 3, `jump of ${step.toFixed(2)}px at x=${x}`);
  }
});

test('only the final leap is the graduation jump', () => {
  assert.equal(getPedestalMotion(2600).isGradJump, false);
  assert.equal(getPedestalMotion(3700).isGradJump, true);
  assert.equal(getPedestalMotion(3700).inAir, true);
});

test('one heart is lost per rejection gate and all return at gate 5', () => {
  assert.equal(getCurrentHearts(GATE_XS[0] - 1), 5);
  GATE_XS.forEach((gateX, i) => assert.equal(getCurrentHearts(gateX), 4 - i));
  assert.equal(getCurrentHearts(GATE5_X - 1), 1);
  assert.equal(getCurrentHearts(GATE5_X), 5);
});

test('outfit changes exactly at each career boundary', () => {
  const cases = [
    [0, 'corporate'],
    [1849, 'corporate'],
    [1850, 'student'],
    [GATE5_X - 1, 'student'],
    [GATE5_X, 'corporate'],
    [8260, 'architect'],
    [11379, 'architect'],
    [11380, 'wellsfargo'],
  ];
  for (const [x, outfit] of cases) assert.equal(getCurrentOutfit(x), outfit, `outfit at ${x}`);
});
