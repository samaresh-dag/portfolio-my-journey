/**
 * Synchronized 8x-speed reverse Replay audio cue sequencer.
 */
import { SFX } from './soundEngine.js';
import { GATE_XS, GATE5_X } from '../config/constants.js';
import { STAGES, WORLD_SKILLS } from '../config/portfolioData.js';

export function triggerReplay8xAudio(fromX, toX, frame) {
  if (toX >= fromX) return;
  const crossed = (wx) => fromX >= wx && toX < wx;

  // Continuous subtle 8x stride flutter
  if (frame % 3 === 0) SFX.replay8x('step');

  // Arsenal rapid reverse cascade
  if (toX >= 14620 && toX <= 15580 && frame % 2 === 0) {
    SFX.replay8x('arsenal', Math.floor((15580 - toX) / 140));
  }

  // Level banners (skip 11380 so Wells Fargo signature chord shines cleanly)
  for (let i = 1; i < STAGES.length; i++) {
    if (STAGES[i].banner && STAGES[i].x !== 11380 && crossed(STAGES[i].x)) {
      SFX.replay8x('banner');
    }
  }

  // Collectible skills
  for (let i = 0; i < WORLD_SKILLS.length; i++) {
    if (crossed(WORLD_SKILLS[i].x)) {
      SFX.replay8x('skill', i);
    }
  }

  // Wells Fargo entrance
  if (crossed(11380)) SFX.replay8x('wellsfargo');

  // Cloud Cost Optimizer bar
  if (crossed(10040)) SFX.replay8x('cloudOpt');

  // QA -> Data Engineer Portal
  if (crossed(8260)) SFX.replay8x('portal');

  // Selenium sanity script
  if (crossed(7650)) SFX.replay8x('selenium');

  // Sabre Gate 05 breakthrough
  if (crossed(GATE5_X)) SFX.replay8x('gate5');

  // Post-4th-rejection glitch zone
  if (toX >= GATE_XS[3] && toX < GATE5_X && frame % 2 === 0) {
    SFX.replay8x('glitch');
  }

  // 4 Rejection Gates
  for (let i = 0; i < GATE_XS.length; i++) {
    if (crossed(GATE_XS[i])) SFX.replay8x('reject', i);
  }

  // Year 4 graduation landing & NIE pedestal hops
  if (crossed(3934)) SFX.replay8x('gradLand');
  [3622, 3408, 3156, 2908, 2660].forEach((px, idx) => {
    if (crossed(px)) SFX.replay8x('jump', idx === 0);
  });

  // Timeline rewind ticks (2019 -> 2027 in reverse)
  if (toX >= 780 && toX <= 1680) {
    const step = Math.round(((1680 - toX) / 900) * 8);
    SFX.replay8x('rewindTick', step);
  }
}
