/**
 * Data tests for the portfolio content: uniqueness, ordering, coverage
 * and referential integrity between the world skills and the Arsenal.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGES,
  DIALOGUE_BEATS,
  WORLD_SKILLS,
  ARSENAL_FLAT,
  TOTAL_SKILLS,
} from '../src/config/portfolioData.js';
import { WORLD_END } from '../src/config/constants.js';

const duplicates = (list) => list.filter((v, i) => list.indexOf(v) !== i);

test('stages are numbered 0..n and strictly ordered inside the world', () => {
  STAGES.forEach((s, i) => {
    assert.equal(s.idx, i);
    assert.ok(s.x >= 0 && s.x < WORLD_END, `stage ${i} is outside the world`);
    if (i > 0) assert.ok(s.x > STAGES[i - 1].x, `stage ${i} is out of order`);
  });
});

test('dialogue beats have text and leave no gap or overlap', () => {
  DIALOGUE_BEATS.forEach((b, i) => {
    assert.ok(b.text.trim().length > 0, `beat ${i} has no text`);
    assert.ok(b.maxX > b.minX, `beat ${i} has an empty range`);
    if (i > 0) assert.equal(b.minX, DIALOGUE_BEATS[i - 1].maxX, `gap or overlap before beat ${i}`);
  });
  assert.ok(DIALOGUE_BEATS.at(-1).maxX > WORLD_END, 'the last beat must reach the end of the world');
});

test('skill ids are unique in the world and in the Arsenal', () => {
  assert.deepEqual(duplicates(WORLD_SKILLS.map((s) => s.id)), []);
  assert.deepEqual(duplicates(ARSENAL_FLAT), []);
});

test('every collectible skill is on the Arsenal board, and the reverse', () => {
  const world = WORLD_SKILLS.map((s) => s.id).sort();
  assert.deepEqual(world, [...ARSENAL_FLAT].sort());
  assert.equal(TOTAL_SKILLS, world.length);
});

test('every skill is reachable and starts uncollected', () => {
  for (const s of WORLD_SKILLS) {
    assert.ok(s.x > 0 && s.x < WORLD_END, `${s.id} is outside the world`);
    assert.equal(s.collected, false, `${s.id} starts collected`);
  }
});
