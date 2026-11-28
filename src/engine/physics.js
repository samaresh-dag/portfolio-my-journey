/**
 * Pure progression & trajectory helpers:
 * NIE pedestal jump arcs, career outfit selection, and resilience hearts.
 */
import { clamp01 } from '../utils/math.js';
import { GATE_XS, GATE5_X } from '../config/constants.js';

export function getPedestalMotion(wx) {
  const peds = [
    { x: 2660, w: 180, h: 62 },
    { x: 2908, w: 180, h: 108 },
    { x: 3156, w: 180, h: 154 },
    { x: 3408, w: 220, h: 200 },
  ];

  // Parabolic hop up from street onto YR 1 pedestal
  if (wx >= 2540 && wx < 2672) {
    const t = clamp01((wx - 2540) / (2672 - 2540));
    const elev = peds[0].h * t + Math.sin(t * Math.PI) * 54;
    const jumpVel = peds[0].h + Math.cos(t * Math.PI) * 54 * Math.PI;
    const surface = wx >= peds[0].x ? peds[0].h : 0;
    return { elev, surfaceElev: surface, inAir: true, jumpVel, landSquash: 0, crouchAmt: 0, isGradJump: false };
  }

  // Standing/walking flush on pedestals OR tight parabolic hop between consecutive pedestals
  for (let i = 0; i < peds.length; i++) {
    const p = peds[i];
    const landStart = p.x + 12;
    const landEnd = i === peds.length - 1 ? p.x + p.w - 34 : p.x + p.w - 12;
    if (wx >= landStart && wx <= landEnd) {
      return { elev: p.h, surfaceElev: p.h, inAir: false, jumpVel: 0, landSquash: 0, crouchAmt: 0, isGradJump: false };
    }
    if (i < peds.length - 1) {
      const next = peds[i + 1];
      const hopStart = landEnd;
      const hopEnd = next.x + 12;
      if (wx > hopStart && wx < hopEnd) {
        const t = clamp01((wx - hopStart) / (hopEnd - hopStart));
        const chord = p.h + (next.h - p.h) * t;
        const elev = chord + Math.sin(t * Math.PI) * 52;
        const jumpVel = (next.h - p.h) + Math.cos(t * Math.PI) * 52 * Math.PI;
        const surface = wx <= p.x + p.w ? p.h : wx >= next.x ? next.h : 0;
        return { elev, surfaceElev: surface, inAir: true, jumpVel, landSquash: 0, crouchAmt: 0, isGradJump: false };
      }
    }
  }

  // Brief takeoff anticipation crouch right at the YR 4 pedestal edge
  const last = peds[peds.length - 1];
  const crouchStart = last.x + last.w - 34; // 3594
  const dropStart = last.x + last.w - 6;    // 3622
  if (wx > crouchStart && wx <= dropStart) {
    const ct = clamp01((wx - crouchStart) / (dropStart - crouchStart));
    const crouchAmt = Math.sin(ct * Math.PI);
    return { elev: last.h, surfaceElev: last.h, inAir: false, jumpVel: 0, landSquash: 0, crouchAmt, isGradJump: false };
  }

  // Celebratory high parabolic graduation leap from YR 4 pedestal
  const dropEnd = dropStart + 318; // 3940
  if (wx > dropStart && wx <= dropEnd) {
    const t = clamp01((wx - dropStart) / (dropEnd - dropStart));
    const elev = Math.max(0, last.h + 520 * t - 720 * t * t);
    const jumpVel = 520 - 1440 * t;
    const surface = wx <= last.x + last.w ? last.h : 0;
    return { elev, surfaceElev: surface, inAir: true, jumpVel, landSquash: 0, crouchAmt: 0, isGradJump: true };
  }

  // Smooth cushioned knee-bend landing absorption immediately after YR 4 touchdown
  if (wx > dropEnd && wx <= dropEnd + 68) {
    const lt = clamp01((wx - dropEnd) / 68);
    const landSquash = Math.sin(lt * Math.PI);
    return { elev: 0, surfaceElev: 0, inAir: false, jumpVel: 0, landSquash, crouchAmt: 0, isGradJump: false };
  }

  return { elev: 0, surfaceElev: 0, inAir: false, jumpVel: 0, landSquash: 0, crouchAmt: 0, isGradJump: false };
}

export function getCurrentOutfit(scrollX) {
  if (scrollX < 1850) return 'corporate';
  if (scrollX < GATE5_X) return 'student'; // Student hoodie held through Gate 04
  if (scrollX < 8260) return 'corporate';  // Sabre QA blazer
  if (scrollX < 11380) return 'architect'; // Sabre Data Engineer tech jacket
  return 'wellsfargo';                     // Wells Fargo executive blazer
}

export function getCurrentHearts(scrollX) {
  if (scrollX < GATE_XS[0]) return 5;
  if (scrollX >= GATE5_X) return 5;
  let lost = 0;
  GATE_XS.forEach((gx) => {
    if (scrollX >= gx) lost++;
  });
  return Math.max(1, 5 - lost);
}
