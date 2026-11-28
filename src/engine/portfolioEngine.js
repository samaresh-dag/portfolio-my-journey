/**
 * SAMARESH.DAG — Main 2D Portfolio Canvas Engine & Loop
 * Coordinates world scenes, FX, HUD telemetry, input controls & 60fps loop
 * using modular config, math, audio, physics, mascot & UI modules.
 */
import { FONT_DISPLAY, FONT_MONO, WORLD_END, GATE_XS, GATE5_X } from '../config/constants.js';
import {
  STAGES,
  DIALOGUE_BEATS,
  WORLD_SKILLS,
  ARSENAL_CATEGORIES,
  ARSENAL_FLAT,
  TOTAL_SKILLS,
} from '../config/portfolioData.js';
import {
  SKY_STARS,
  DATA_CENTER_TOWERS,
  BINARY_PACKETS,
  STORM_RAIN,
} from '../config/scenery.js';
import { clamp01, smoothstep, lerpHex, rRect } from '../utils/math.js';
import { SFX, initAudio, toggleSfxState } from '../audio/soundEngine.js';
import { triggerReplay8xAudio } from '../audio/replayAudio.js';
import { getPedestalMotion, getCurrentOutfit, getCurrentHearts } from './physics.js';
import { drawPixelMascot } from '../renderers/mascot.js';
import { hydrateSocialLinks, copyEmail, copyPhone } from '../ui/socialLinksUi.js';
import { createBootAndHero } from '../ui/bootAndHero.js';

/* ---------------------------------------------------------
         1. CANVAS & VIEWPORT INITIALIZATION
         --------------------------------------------------------- */
      const canvas = document.getElementById('game-canvas');
      const ctx = canvas.getContext('2d');
      const bootMascotCanvas = document.getElementById('boot-mascot-canvas');
      const bootMCtx = bootMascotCanvas.getContext('2d');





      let W = window.innerWidth;
      let H = window.innerHeight;
      let GROUND_Y = Math.round(H * 0.8);

      function resize() {
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W;
        canvas.height = H;
        GROUND_Y = Math.max(360, Math.round(H * 0.8));
      }
      resize();
      window.addEventListener('resize', resize);

/* ---------------------------------------------------------
         3. GAME STATE, SCROLL ENGINE & ANIMATION QUEUES
         --------------------------------------------------------- */
      let scrollX = 0;
      let targetScrollX = 0;
      let prevScrollX = 0;
      let frame = 0;
      let facing = 1;
      let walkCycle = 0;
      let isReplaying = false;
      let bootDone = false;
      let heroRevealed = false;
      const keys = { left: false, right: false };

      // One-shot trigger flags
      let gate5BurstDone = false;
      let dePortalBurstDone = false;
      let seleniumRunStarted = false;
      let seleniumProgress = 0;
      let seleniumPassPlayed = false;
      let lastRewindYr = -1;
      let prevInAir = false;
      let lastStepHalfCycle = 0;
      let lastGlitchSfxFrame = -999;
      let lastArsenalSfxFrame = -999;
      let cloudOptTriggered = false;
      let prevCloudOptTriggered = false;
      let cloudOptProgress = 0;
      let wellsFargoEntered = false;
      let yr4LandingDustDone = false;
      const rejectedGatesDone = [false, false, false, false];
      const gateImpactTimers = [0, 0, 0, 0];

      // Offscreen buffers for crisp in-body mascot glitching
      const glitchCanvas = document.createElement('canvas');
      glitchCanvas.width = 276;
      glitchCanvas.height = 276;
      const glitchCtx = glitchCanvas.getContext('2d');
      const glitchTintCanvas = document.createElement('canvas');
      glitchTintCanvas.width = 276;
      glitchTintCanvas.height = 276;
      const glitchTintCtx = glitchTintCanvas.getContext('2d');
      let screenShake = 0;
      let hitRecoilTimer = 0;
      let gate5AnimTimer = 0;
      let dePortalAnimTimer = 0;
      let fireworksTimer = 0;
      let screenFlash = { alpha: 0, color: '#ffffff' };

      // Dynamic particle & FX queues
      const fxParticles = [];
      const shockwaves = [];
      const floatingPopups = [];
      const shatterShards = [];
      const portalDataMotes = [];
      const skillPickups = [];
      const flyingBadges = [];

      // Final Year (YR 4) Flash / Speed Force jump FX queues & offscreen afterimage buffer
      const flashAfterimages = [];
      const flashLightningArcs = [];
      const flashTrailPoints = [];
      const flashGhostCanvas = document.createElement('canvas');
      flashGhostCanvas.width = 276;
      flashGhostCanvas.height = 276;
      const flashGhostCtx = flashGhostCanvas.getContext('2d');
      let lastFlashGhostWx = -9999;

      function spawnFlashArc(wx, wy, spreadX, spreadY, col = '#facc15', count = 2, groundSkim = false) {
        for (let k = 0; k < count; k++) {
          const pts = [{ x: wx, y: wy }];
          let cx = wx;
          let cy = wy;
          const segs = 4 + Math.floor(Math.random() * 3);
          const dirX = groundSkim ? (k % 2 === 0 ? 1 : -1) : (Math.random() - 0.5) * 2;
          const dirY = groundSkim ? -0.15 : (Math.random() - 0.5) * 2;
          for (let s = 1; s <= segs; s++) {
            cx += dirX * (spreadX / segs) + (Math.random() - 0.5) * 20;
            cy += dirY * (spreadY / segs) + (Math.random() - 0.5) * (groundSkim ? 10 : 18);
            if (groundSkim) cy = Math.min(GROUND_Y - 2, cy);
            pts.push({ x: cx, y: cy });
          }
          flashLightningArcs.push({
            pts,
            col,
            life: 1.0,
            decay: 0.075 + Math.random() * 0.045,
            lw: 1.8 + Math.random() * 1.4,
          });
        }
      }

      // Post-3rd-rejection Thunderstorm state (Level 02)
      const lightningBolts = [];
      let thunderNextTimer = 0;
      let thunderSkyFlash = 0;

      function spawnLightningBolt(strong = false) {
        const startX = W * (0.12 + Math.random() * 0.76);
        const endY = GROUND_Y - 8 - Math.random() * (GROUND_Y * 0.24);
        const steps = strong ? 11 : 8;
        const pts = [{ x: startX, y: 0 }];
        let cx = startX;
        let cy = 0;
        for (let i = 1; i <= steps; i++) {
          cx += (Math.random() - 0.5) * (strong ? 58 : 44);
          cy = (i / steps) * endY;
          pts.push({ x: cx, y: cy });
        }

        // Secondary forked lightning branches
        const branches = [];
        const branchCount = strong ? 3 : 2;
        for (let b = 0; b < branchCount; b++) {
          const anchorIdx = 2 + Math.floor(Math.random() * Math.max(1, steps - 4));
          const anchor = pts[anchorIdx];
          const bPts = [{ x: anchor.x, y: anchor.y }];
          const dir = Math.random() > 0.5 ? 1 : -1;
          let bx = anchor.x;
          let by = anchor.y;
          const bSteps = 3 + Math.floor(Math.random() * 3);
          for (let k = 0; k < bSteps; k++) {
            bx += dir * (14 + Math.random() * 26);
            by += 18 + Math.random() * 24;
            bPts.push({ x: bx, y: Math.min(GROUND_Y - 12, by) });
          }
          branches.push(bPts);
        }

        lightningBolts.push({
          pts,
          branches,
          life: 1.0,
          decay: strong ? 0.032 : 0.044,
          width: strong ? 3.1 : 2.2,
          flickerSeed: Math.random() * 10,
        });

        thunderSkyFlash = Math.max(thunderSkyFlash, strong ? 0.44 : 0.28);
        screenShake = Math.max(screenShake, strong ? 7.2 : 4.0);
        SFX.thunder(strong ? 1.05 : 0.78);
      }

      // HUD & dialogue tracking state
      let activeStageIdx = -1;
      let activeDialogueKey = '';
      let dialogueFullText = '';
      let dialogueShownChars = 0;
      let dialogueTick = 0;
      let bannerTimeout = null;

const collectedSkills = new Set();
      const arsenalUnlocked = new Set();
      let arsenalUnlockRank = [];

      function shuffleArsenalOrder() {
        const indices = ARSENAL_FLAT.map((_, i) => i);
        for (let i = indices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = indices[i];
          indices[i] = indices[j];
          indices[j] = tmp;
        }
        arsenalUnlockRank = new Array(ARSENAL_FLAT.length);
        indices.forEach((itemIdx, rank) => {
          arsenalUnlockRank[itemIdx] = rank;
        });
      }
      shuffleArsenalOrder();

// Bind live animation state & default canvas context into the reusable mascot renderer
function drawMascot(cx, footY, pxSize, outfitKey = 'corporate', opts = {}, targetCtx = ctx) {
  drawPixelMascot(cx, footY, pxSize, outfitKey, { ...opts, curFrame: frame, curWalkCycle: walkCycle, curScrollX: scrollX }, targetCtx);
}

/* ---------------------------------------------------------
         7. SKY, DATA-CENTER SKYLINE, BINARY WIRES & RETRO GROUND
         --------------------------------------------------------- */
      function getSkyColors() {
        const stops = [
          { x: 0, top: '#050814', bot: '#0c162b' },
          { x: 2050, top: '#0a1830', bot: '#1a365d' },
          { x: 4550, top: '#090d16', bot: '#1e2433' },
          { x: 6460, top: '#061420', bot: '#0e293d' },
          { x: 8600, top: '#050c1b', bot: '#0c233a' },
          { x: 11260, top: '#140b12', bot: '#2e1a21' },
          { x: 12700, top: '#071122', bot: '#122940' },
          { x: 14500, top: '#060a18', bot: '#101d36' },
        ];
        let a = stops[0];
        let b = stops[stops.length - 1];
        for (let i = 0; i < stops.length - 1; i++) {
          if (scrollX >= stops[i].x && scrollX <= stops[i + 1].x) {
            a = stops[i];
            b = stops[i + 1];
            break;
          }
        }
        const t = clamp01((scrollX - a.x) / Math.max(1, b.x - a.x));
        return {
          top: lerpHex(a.top, b.top, t),
          bot: lerpHex(a.bot, b.bot, t),
        };
      }

      function drawSkyAndDataCenter(camX) {
        const sky = getSkyColors();
        const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
        grad.addColorStop(0, sky.top);
        grad.addColorStop(1, sky.bot);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, GROUND_Y);

        // Subtle starfield / data dust in upper sky
        const starVis = 1 - smoothstep(1850, 2250, scrollX) * 0.55 + smoothstep(4200, 4600, scrollX) * 0.45;
        SKY_STARS.forEach((st) => {
          const sx = ((st.x - camX * 0.06) % (W + 120) + (W + 120)) % (W + 120) - 60;
          const sy = (st.y / 420) * (GROUND_Y * 0.58);
          const tw = 0.35 + 0.65 * Math.sin(frame * 0.03 + st.ph);
          ctx.fillStyle = `rgba(186, 230, 253, ${clamp01(starVis) * tw * 0.45})`;
          ctx.fillRect(Math.round(sx), Math.round(sy), st.s, st.s);
        });

        // Subtle overhead data-center cable tray
        const trayY = GROUND_Y - 210;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, trayY);
        ctx.lineTo(W, trayY);
        ctx.moveTo(0, trayY + 8);
        ctx.lineTo(W, trayY + 8);
        ctx.stroke();

        // Post-3rd-rejection Thunderstorm Sky Layer (rolling dark thunderheads & forked lightning)
        const thunderSkyAmt =
          smoothstep(GATE_XS[2] - 40, GATE_XS[2] + 90, scrollX) *
          (1 - smoothstep(GATE5_X - 20, GATE5_X + 220, scrollX));
        if (thunderSkyAmt > 0.01 || lightningBolts.length > 0 || thunderSkyFlash > 0.01) {
          ctx.save();
          // Brief atmospheric lightning sky illumination
          if (thunderSkyFlash > 0.01) {
            const flashGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
            flashGrad.addColorStop(0, `rgba(186, 230, 253, ${thunderSkyFlash * 0.34})`);
            flashGrad.addColorStop(0.55, `rgba(147, 197, 253, ${thunderSkyFlash * 0.16})`);
            flashGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = flashGrad;
            ctx.fillRect(0, 0, W, GROUND_Y);
            thunderSkyFlash *= 0.86;
            if (thunderSkyFlash < 0.01) thunderSkyFlash = 0;
          }

          // Rolling dark storm thunderheads along upper sky
          if (thunderSkyAmt > 0.01) {
            const cloudDrift = (frame * 0.35 + camX * 0.12) % 260;
            for (let cx = -220; cx < W + 260; cx += 180) {
              const px = cx - cloudDrift;
              const py = 42 + Math.sin(cx * 0.02) * 14;
              const r = 95 + (Math.abs(cx) % 35);
              const cGrad = ctx.createRadialGradient(px, py, 14, px, py + 12, r);
              const rimAlpha = thunderSkyFlash > 0.05 ? 0.32 * thunderSkyFlash : 0;
              cGrad.addColorStop(0, `rgba(15, 23, 42, ${0.84 * thunderSkyAmt})`);
              cGrad.addColorStop(0.65, `rgba(30, 41, 59, ${0.55 * thunderSkyAmt + rimAlpha})`);
              cGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
              ctx.fillStyle = cGrad;
              ctx.beginPath();
              ctx.arc(px, py, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Jagged branching lightning bolts with realistic double-flicker
          for (let i = lightningBolts.length - 1; i >= 0; i--) {
            const bolt = lightningBolts[i];
            bolt.life -= bolt.decay;
            if (bolt.life <= 0) {
              lightningBolts.splice(i, 1);
              continue;
            }
            const flicker = bolt.life > 0.55 ? (Math.sin(frame * 1.9 + bolt.flickerSeed) > -0.35 ? 1 : 0.35) : bolt.life * 1.6;
            const alpha = clamp01(bolt.life * flicker);

            const strokePath = (path, lw, col) => {
              ctx.strokeStyle = col;
              ctx.lineWidth = lw;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.beginPath();
              ctx.moveTo(path[0].x, path[0].y);
              for (let k = 1; k < path.length; k++) ctx.lineTo(path[k].x, path[k].y);
              ctx.stroke();
            };

            // Outer electric cyan glow + bright white-blue plasma core
            strokePath(bolt.pts, bolt.width * 3.6, `rgba(56, 189, 248, ${alpha * 0.36})`);
            strokePath(bolt.pts, bolt.width * 1.7, `rgba(186, 230, 253, ${alpha * 0.78})`);
            strokePath(bolt.pts, Math.max(1.1, bolt.width * 0.72), `rgba(255, 255, 255, ${alpha})`);

            bolt.branches.forEach((br) => {
              strokePath(br, bolt.width * 1.9, `rgba(56, 189, 248, ${alpha * 0.28})`);
              strokePath(br, Math.max(0.9, bolt.width * 0.55), `rgba(224, 242, 254, ${alpha * 0.85})`);
            });
          }
          ctx.restore();
        }

        // Deterministic Zero-Flicker Data-Center Hardware Skyline
        const parallax = camX * 0.34;
        const stormDim = smoothstep(4450, 5200, scrollX) * (1 - smoothstep(6420, 6750, scrollX));
        const wfTint = smoothstep(11000, 11400, scrollX) * (1 - smoothstep(12550, 12900, scrollX));

        for (let i = 0; i < DATA_CENTER_TOWERS.length; i++) {
          const hw = DATA_CENTER_TOWERS[i];
          const sx = Math.round(hw.x - parallax);
          if (sx + hw.w < -40 || sx > W + 40) continue;
          const sy = GROUND_Y - hw.h;
          const bodyCol = wfTint > 0.3 ? '#1c141d' : stormDim > 0.3 ? '#0c101b' : '#0b1426';
          const borderCol = wfTint > 0.3 ? 'rgba(250,204,21,0.14)' : 'rgba(56,189,248,0.13)';

          // Main hardware chassis
          ctx.fillStyle = bodyCol;
          ctx.fillRect(sx, sy, hw.w, hw.h);
          ctx.strokeStyle = borderCol;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(sx + 0.5, sy + 0.5, hw.w - 1, hw.h - 1);

          if (hw.type === 'rack') {
            // Server Rack U-blades & calm deterministic LEDs
            for (let uy = sy + 10; uy < GROUND_Y - 12; uy += 16) {
              ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
              ctx.fillRect(sx + 6, uy, hw.w - 12, 10);
              ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
              ctx.fillRect(sx + 9, uy + 4, hw.w - 30, 2);
              const pulse = Math.sin(frame * 0.03 + hw.ledSeed + uy * 0.1) > 0.2;
              ctx.fillStyle = pulse ? hw.accent : 'rgba(56, 189, 248, 0.22)';
              ctx.fillRect(sx + hw.w - 14, uy + 3, 4, 4);
            }
          } else if (hw.type === 'disk') {
            // Cylindrical Database Disk Stack silhouette
            const cx = sx + hw.w / 2;
            for (let dy = sy + 12; dy < GROUND_Y - 14; dy += 22) {
              ctx.fillStyle = '#111e36';
              ctx.fillRect(sx + 5, dy, hw.w - 10, 15);
              ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
              ctx.beginPath();
              ctx.ellipse(cx, dy, (hw.w - 10) / 2, 4.5, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (hw.type === 'raid') {
            // SAN / RAID Drive Array bays
            const cols = 3;
            const bw = Math.floor((hw.w - 16) / cols);
            for (let ry = sy + 12; ry < GROUND_Y - 16; ry += 22) {
              for (let c = 0; c < cols; c++) {
                ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
                ctx.fillRect(sx + 6 + c * (bw + 2), ry, bw - 1, 14);
                if ((c + hw.ledSeed + ry) % 4 === 0) {
                  ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
                  ctx.fillRect(sx + 8 + c * (bw + 2), ry + 3, 3, 3);
                }
              }
            }
          } else {
            // Fiber Switch Tower with port matrix + subtle roof antenna
            ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
            ctx.fillRect(sx + hw.w / 2 - 1, sy - 16, 2, 16);
            ctx.fillStyle = hw.accent;
            ctx.fillRect(sx + hw.w / 2 - 2, sy - 18, 4, 3);
            for (let py = sy + 14; py < GROUND_Y - 14; py += 14) {
              for (let px = sx + 8; px < sx + hw.w - 10; px += 9) {
                ctx.fillStyle = (px + py + hw.ledSeed) % 5 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(30, 41, 59, 0.8)';
                ctx.fillRect(px, py, 5, 6);
              }
            }
          }
        }

        // Home Screen Fiber-Optic Conduits Streaming Glowing 0s & 1s (fades smoothly into Level 01)
        const wireAlpha = 1 - smoothstep(1350, 1950, scrollX);
        if (wireAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = wireAlpha;
          const wireYs = [GROUND_Y - 56, GROUND_Y - 36, GROUND_Y - 18];
          wireYs.forEach((wy, idx) => {
            ctx.strokeStyle = idx === 1 ? 'rgba(52, 211, 153, 0.24)' : 'rgba(56, 189, 248, 0.22)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, wy);
            ctx.lineTo(W, wy);
            ctx.stroke();
          });

          ctx.font = `600 11px ${FONT_MONO}`;
          ctx.textAlign = 'center';
          BINARY_PACKETS.forEach((pkt) => {
            pkt.x = (pkt.x + pkt.speed) % 2200;
            const px = ((pkt.x - camX * 0.55) % (W + 80) + (W + 80)) % (W + 80) - 40;
            const py = wireYs[pkt.wire];
            ctx.fillStyle = 'rgba(5, 8, 20, 0.85)';
            ctx.fillRect(px - 7, py - 8, 14, 14);
            ctx.fillStyle = pkt.col;
            ctx.fillText(pkt.bit, px, py + 3);
          });
          ctx.textAlign = 'left';
          ctx.restore();
        }
      }

      function drawGround(camX) {
        // Clean retro street ground with consistent color across all levels
        const tileW = 48;
        const start = Math.floor(camX / tileW);
        const count = Math.ceil(W / tileW) + 2;

        ctx.fillStyle = '#080e1d';
        ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

        for (let i = 0; i < count; i++) {
          const wx = (start + i) * tileW;
          const sx = wx - camX;
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(sx, GROUND_Y, tileW, 4);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(sx, GROUND_Y + 4, tileW, 20);
          ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
          ctx.fillRect(sx + tileW - 1, GROUND_Y + 4, 1, 20);
        }
      }

      /* ---------------------------------------------------------
         8. LEVEL 01 (NIE MYSORE) & LEVEL 02 (RETRY LOOP) HELPERS
         --------------------------------------------------------- */
      function drawFailureGate(wx, camX, idx, roundName, subLabel, pct, kind) {
        const gx = wx - camX;
        if (gx < -220 || gx > W + 220) return;
        const triggered = rejectedGatesDone[idx];
        const impact = gateImpactTimers[idx];
        const accent = kind === 'hr' ? '#f59e0b' : '#f43f5e';
        const glowRgba = kind === 'hr' ? 'rgba(245,158,11,' : 'rgba(244,63,94,';

        ctx.save();
        // Wet-pavement neon reflection below gantry
        const refl = ctx.createRadialGradient(gx, GROUND_Y + 4, 6, gx, GROUND_Y + 4, 72);
        refl.addColorStop(0, `${glowRgba}${impact > 0 ? 0.42 : 0.2})`);
        refl.addColorStop(1, `${glowRgba}0)`);
        ctx.fillStyle = refl;
        ctx.fillRect(gx - 72, GROUND_Y, 144, 24);

        // Sleek obsidian-steel security gantry frame
        const gw = 98;
        const gh = 178;
        ctx.fillStyle = '#0d1424';
        ctx.fillRect(gx - gw / 2, GROUND_Y - gh, 16, gh);
        ctx.fillRect(gx + gw / 2 - 16, GROUND_Y - gh, 16, gh);
        ctx.fillRect(gx - gw / 2 - 8, GROUND_Y - gh - 16, gw + 16, 20);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx - gw / 2, GROUND_Y - gh, 16, gh);
        ctx.strokeRect(gx + gw / 2 - 16, GROUND_Y - gh, 16, gh);

        // Recessed glowing vertical filaments on both pillars
        ctx.fillStyle = accent;
        ctx.fillRect(gx - gw / 2 + 6, GROUND_Y - gh + 14, 4, gh - 26);
        ctx.fillRect(gx + gw / 2 - 10, GROUND_Y - gh + 14, 4, gh - 26);

        // Interior security mechanism by gate type
        const innerX = gx - gw / 2 + 16;
        const innerW = gw - 32;
        if (kind === 'laser') {
          // Gate 01: Dual-core pulsed lasers
          for (let ly = GROUND_Y - gh + 22; ly < GROUND_Y - 12; ly += 24) {
            const p = 0.55 + 0.45 * Math.sin(frame * 0.2 + ly);
            ctx.fillStyle = `${glowRgba}${impact > 0 ? 0.95 : 0.35 * p})`;
            ctx.fillRect(innerX, ly - 2, innerW, 7);
            ctx.fillStyle = '#fecdd3';
            ctx.fillRect(innerX, ly, innerW, 2);
          }
        } else if (kind === 'vault') {
          // Gate 02: Interlocking carbon-steel vault doors
          ctx.fillStyle = '#141b2d';
          ctx.fillRect(innerX, GROUND_Y - gh + 8, innerW, gh - 10);
          ctx.strokeStyle = 'rgba(244,63,94,0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(gx, GROUND_Y - gh + 8);
          ctx.lineTo(gx, GROUND_Y);
          ctx.stroke();
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(gx - 10, GROUND_Y - 96, 20, 14);
          ctx.fillStyle = '#090d16';
          ctx.fillRect(gx - 4, GROUND_Y - 92, 8, 6);
        } else {
          // Gates 03 & 04: Volumetric HR scanner chamber + 10-segment progress bar
          ctx.fillStyle = 'rgba(245, 158, 11, 0.09)';
          ctx.fillRect(innerX, GROUND_Y - gh + 8, innerW, gh - 10);
          const scanY = GROUND_Y - 16 - ((Math.sin(frame * 0.08 + idx) + 1) * 0.5) * (gh - 36);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.fillRect(innerX, scanY, innerW, 3);
          // 10-segment progress indicator
          const segs = Math.round(pct / 10);
          for (let s = 0; s < 10; s++) {
            ctx.fillStyle = s < segs ? '#facc15' : '#1e293b';
            ctx.fillRect(innerX + 4 + s * 6, GROUND_Y - 26, 4, 8);
          }
        }

        // Twin-strut mounted holographic terminal signboard
        const bx = gx - 96;
        const by = GROUND_Y - gh - 96;
        ctx.fillStyle = '#334155';
        ctx.fillRect(gx - 38, GROUND_Y - gh - 28, 4, 14);
        ctx.fillRect(gx + 34, GROUND_Y - gh - 28, 4, 14);

        rRect(ctx, bx, by, 192, 68, 7);
        ctx.fillStyle = 'rgba(7, 11, 22, 0.94)';
        ctx.fill();
        ctx.strokeStyle = impact > 0 ? '#ffffff' : accent;
        ctx.lineWidth = impact > 0 ? 3 : 2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = accent;
        ctx.font = `700 10px ${FONT_MONO}`;
        ctx.fillText(`ATTEMPT 0${idx + 1} · ${pct}%`, gx, by + 20);
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 12px ${FONT_DISPLAY}`;
        ctx.fillText(roundName, gx, by + 39);
        ctx.fillStyle = '#94a3b8';
        ctx.font = `600 9px ${FONT_MONO}`;
        ctx.fillText(subLabel, gx, by + 56);

        // Slamming tilted REJECTED stamp when passed or impacted
        if (triggered || impact > 0) {
          const stampScale = impact > 0 ? 1 + (impact / 28) * 0.45 : 1;
          ctx.save();
          ctx.translate(gx, GROUND_Y - 94);
          ctx.rotate(-0.22);
          ctx.scale(stampScale, stampScale);
          rRect(ctx, -56, -15, 112, 30, 4);
          ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#fee2e2';
          ctx.font = `800 12px ${FONT_DISPLAY}`;
          ctx.fillText('REJECTED', 0, 5);
          ctx.restore();
        }

        ctx.textAlign = 'left';
        ctx.restore();
      }

      /* ---------------------------------------------------------
         9. WORLD SCENES (REWIND + LEVELS 01 – 06)
         --------------------------------------------------------- */
      function drawWorldScenes(camX) {
        /* ---------- A. ANIMATED << REWIND (2027 -> 2019) ---------- */
        const rwVis = smoothstep(540, 820, scrollX) * (1 - smoothstep(1680, 1940, scrollX));
        if (rwVis > 0.01) {
          const rwProg = clamp01((scrollX - 780) / (1680 - 780));
          const yearFloat = 2027 - rwProg * 8;
          const yrTop = Math.ceil(yearFloat);
          const yrBot = Math.max(2019, yrTop - 1);
          const frac = yrTop - yearFloat; // 0 -> 1 as it rolls down
          if (!isReplaying && yrTop !== lastRewindYr) {
            if (lastRewindYr !== -1) SFX.rewindYear(yrTop);
            lastRewindYr = yrTop;
          }
          const cx = W * 0.5;
          const cy = Math.round(H * 0.41);

          ctx.save();
          ctx.globalAlpha = rwVis;
          // Sequentially pulsing right-to-left <<< REWIND chevrons (dynamically spaced so text never overlaps)
          const headerY = cy - 68;
          ctx.font = `700 18px ${FONT_DISPLAY}`;
          const labelText = 'REWINDING TIMELINE';
          const labelW = ctx.measureText(labelText).width;
          const chevStep = 14;
          const chevBlockW = 2 * chevStep + 14;
          const headerGap = 12;
          const headerStartX = cx - (chevBlockW + headerGap + labelW) / 2;
          const chevPulse = Math.floor(frame / 8) % 3;
          ctx.textAlign = 'center';
          for (let c = 0; c < 3; c++) {
            const bright = (2 - c) === chevPulse;
            ctx.fillStyle = bright ? '#facc15' : 'rgba(56, 189, 248, 0.45)';
            ctx.fillText('◄', headerStartX + 7 + c * chevStep, headerY);
          }
          ctx.textAlign = 'left';
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText(labelText, headerStartX + chevBlockW + headerGap, headerY);
          ctx.textAlign = 'center';

          // Clipped mechanical rolling year slot (2027 -> 2019)
          const slotW = 240;
          const slotH = 84;
          const slotX = cx - slotW / 2;
          const slotY = cy - slotH / 2;
          rRect(ctx, slotX, slotY, slotW, slotH, 10);
          ctx.fillStyle = 'rgba(7, 12, 26, 0.92)';
          ctx.fill();
          ctx.strokeStyle = yrTop === 2019 ? '#facc15' : '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.save();
          rRect(ctx, slotX + 3, slotY + 3, slotW - 6, slotH - 6, 8);
          ctx.clip();
          ctx.font = `800 54px ${FONT_DISPLAY}`;
          const offsetPx = frac * 76;
          // Subtle chromatic aberration mid-roll
          if (frac > 0.08 && frac < 0.92) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.fillText(String(yrTop), cx - 3, cy + 19 + offsetPx);
            ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
            ctx.fillText(String(yrTop), cx + 3, cy + 19 + offsetPx);
          }
          ctx.fillStyle = yrTop === 2019 ? '#facc15' : '#ffffff';
          ctx.fillText(String(yrTop), cx, cy + 19 + offsetPx);
          if (yrBot !== yrTop) {
            ctx.fillStyle = yrBot === 2019 ? '#facc15' : '#7dd3fc';
            ctx.fillText(String(yrBot), cx, cy + 19 - 76 + offsetPx);
          }
          ctx.restore();

          // Live 2019 ◄── 2027 scrub bar
          const barW = 240;
          const barX = cx - barW / 2;
          const barY = cy + 62;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(barX, barY, barW, 6);
          const fillW = barW * rwProg;
          ctx.fillStyle = rwProg > 0.92 ? '#facc15' : '#38bdf8';
          ctx.fillRect(barX + barW - fillW, barY, fillW, 6);
          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 10px ${FONT_MONO}`;
          ctx.textAlign = 'left';
          ctx.fillText('2019', barX, barY + 20);
          ctx.textAlign = 'right';
          ctx.fillText('2027', barX + barW, barY + 20);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('ORIGIN: NIE MYSORE', cx, barY + 20);

          ctx.textAlign = 'left';
          ctx.restore();
        } else {
          lastRewindYr = -1;
        }

        /* ---------- B. LEVEL 01 · NIE MYSORE HERITAGE GATE & 4 PEDESTALS ---------- */
        const nieGateX = 2120 - camX;
        if (nieGateX > -280 && nieGateX < W + 240) {
          // Layered pixel campus trees framing the walkway
          [nieGateX - 115, nieGateX + 245].forEach((tx) => {
            ctx.fillStyle = '#5c3a21';
            ctx.fillRect(tx - 6, GROUND_Y - 54, 12, 54);
            ctx.fillStyle = '#14532d';
            ctx.beginPath();
            ctx.arc(tx, GROUND_Y - 72, 28, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#15803d';
            ctx.beginPath();
            ctx.arc(tx - 10, GROUND_Y - 82, 19, 0, Math.PI * 2);
            ctx.arc(tx + 12, GROUND_Y - 78, 17, 0, Math.PI * 2);
            ctx.fill();
          });

          // Mysore Heritage Sandstone-and-Navy Archway Gate
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(nieGateX, GROUND_Y - 154, 192, 154);
          ctx.fillStyle = '#d6b48a';
          ctx.fillRect(nieGateX + 8, GROUND_Y - 146, 36, 146);
          ctx.fillRect(nieGateX + 148, GROUND_Y - 146, 36, 146);
          ctx.fillRect(nieGateX, GROUND_Y - 166, 192, 22);

          // Terracotta pitched pediment & clock tower
          ctx.fillStyle = '#9a3412';
          ctx.beginPath();
          ctx.moveTo(nieGateX - 12, GROUND_Y - 166);
          ctx.lineTo(nieGateX + 96, GROUND_Y - 208);
          ctx.lineTo(nieGateX + 204, GROUND_Y - 166);
          ctx.closePath();
          ctx.fill();

          // Clock dial
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.arc(nieGateX + 96, GROUND_Y - 182, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(nieGateX + 96, GROUND_Y - 182);
          ctx.lineTo(nieGateX + 96, GROUND_Y - 189);
          ctx.moveTo(nieGateX + 96, GROUND_Y - 182);
          ctx.lineTo(nieGateX + 102, GROUND_Y - 180);
          ctx.stroke();

          // Wrought-iron arched entry opening
          ctx.fillStyle = '#070e1c';
          ctx.beginPath();
          ctx.arc(nieGateX + 96, GROUND_Y - 82, 46, Math.PI, 0);
          ctx.lineTo(nieGateX + 142, GROUND_Y);
          ctx.lineTo(nieGateX + 50, GROUND_Y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Vintage campus streetlamp
          ctx.fillStyle = '#475569';
          ctx.fillRect(nieGateX - 42, GROUND_Y - 116, 4, 116);
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(nieGateX - 40, GROUND_Y - 120, 7, 0, Math.PI * 2);
          ctx.fill();

          // Campus header plaque
          rRect(ctx, nieGateX + 18, GROUND_Y - 162, 156, 20, 4);
          ctx.fillStyle = '#0f172a';
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.font = `700 10px ${FONT_DISPLAY}`;
          ctx.textAlign = 'center';
          ctx.fillText('NIE MYSORE · EST. 1946', nieGateX + 96, GROUND_Y - 148);
          ctx.textAlign = 'left';
        }

        // 4 Architectural Year Pedestals (YR 1 - YR 4) — closer spacing & taller staircase heights
        const pedestals = [
          { x: 2660, w: 180, h: 62, yr: 'YR 1 · 2019', title: 'C / C++ & CORE CS', icon: '</>', col: '#38bdf8' },
          { x: 2908, w: 180, h: 108, yr: 'YR 2 · 2020', title: 'DSA & SQL LOGIC', icon: '⎇', col: '#34d399' },
          { x: 3156, w: 180, h: 154, yr: 'YR 3 · 2021', title: 'OS & SYS PROJECTS', icon: '>_', col: '#a78bfa' },
          { x: 3408, w: 220, h: 200, yr: 'YR 4 · 2023', title: 'B.E. CSE · 9.30 CGPA', icon: '★', col: '#facc15', grad: true },
        ];

        pedestals.forEach((p) => {
          const px = p.x - camX;
          if (px + p.w < -80 || px > W + 80) return;
          const topY = GROUND_Y - p.h;
          const active = scrollX >= p.x - 40;

          // Beveled architectural stone-and-steel platform
          ctx.fillStyle = '#111c30';
          ctx.fillRect(px, topY, p.w, p.h);
          ctx.strokeStyle = active ? p.col : '#334155';
          ctx.lineWidth = 2;
          ctx.strokeRect(px, topY, p.w, p.h);

          // Marble top ledge (exact foot landing surface)
          ctx.fillStyle = p.grad ? '#fef08a' : '#cbd5e1';
          ctx.fillRect(px - 4, topY, p.w + 8, 7);

          // Progress LED strip
          ctx.fillStyle = active ? p.col : '#1e293b';
          ctx.fillRect(px + 12, topY + 14, p.w - 24, 4);

          // Celebratory golden pillars on YR 4
          if (p.grad) {
            ctx.fillStyle = '#eab308';
            ctx.fillRect(px + 6, topY - 46, 8, 46);
            ctx.fillRect(px + p.w - 14, topY - 46, 8, 46);
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(px + 10, topY - 50, 5, 0, Math.PI * 2);
            ctx.arc(px + p.w - 10, topY - 50, 5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Floating dark-glass curriculum plaque above pedestal
          const qy = topY - (p.grad ? 112 : 82);
          rRect(ctx, px + 4, qy, p.w - 8, 52, 6);
          ctx.fillStyle = 'rgba(7, 13, 28, 0.92)';
          ctx.fill();
          ctx.strokeStyle = active ? p.col : '#334155';
          ctx.lineWidth = 1.8;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = p.col;
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText(`${p.icon}  ${p.yr}`, px + p.w / 2, qy + 20);
          ctx.fillStyle = '#f8fafc';
          ctx.font = `700 11px ${FONT_DISPLAY}`;
          ctx.fillText(p.title, px + p.w / 2, qy + 39);
          ctx.textAlign = 'left';
        });

        /* ---------- C. LEVEL 02 · THE RETRY LOOP (GATES 01-04 + GATE 05 SABRE) ---------- */
        drawFailureGate(GATE_XS[0], camX, 0, 'TECH ROUND', '403 REJECTED', 45, 'laser');
        drawFailureGate(GATE_XS[1], camX, 1, 'MANAGERIAL', '403 REJECTED', 68, 'vault');
        drawFailureGate(GATE_XS[2], camX, 2, 'FINAL HR #1', 'SO CLOSE · 403', 90, 'hr');
        drawFailureGate(GATE_XS[3], camX, 3, 'FINAL HR #2', 'STILL STANDING', 95, 'hr');

        // Gate 05: Sabre Breakthrough Victory Portal
        const g5x = GATE5_X - camX;
        if (g5x > -240 && g5x < W + 240) {
          const broken = gate5BurstDone;
          const gw = 114;
          const gh = 198;

          // Rotating golden victory sunbeam rays right after shatter
          if (gate5AnimTimer > 0) {
            ctx.save();
            ctx.translate(g5x, GROUND_Y - 105);
            ctx.rotate(frame * 0.02);
            const alpha = clamp01(gate5AnimTimer / 60) * 0.35;
            for (let r = 0; r < 10; r++) {
              ctx.rotate((Math.PI * 2) / 10);
              ctx.fillStyle = r % 2 === 0 ? `rgba(250, 204, 21, ${alpha})` : `rgba(52, 211, 153, ${alpha})`;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(-14, -220);
              ctx.lineTo(14, -220);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }

          // Obsidian & champagne-gold victory pillars with emerald veins
          ctx.fillStyle = '#0b1422';
          ctx.fillRect(g5x - gw / 2, GROUND_Y - gh, 18, gh);
          ctx.fillRect(g5x + gw / 2 - 18, GROUND_Y - gh, 18, gh);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(g5x - gw / 2, GROUND_Y - gh, 18, gh);
          ctx.strokeRect(g5x + gw / 2 - 18, GROUND_Y - gh, 18, gh);

          ctx.fillStyle = '#10b981';
          ctx.fillRect(g5x - gw / 2 + 7, GROUND_Y - gh + 16, 4, gh - 26);
          ctx.fillRect(g5x + gw / 2 - 11, GROUND_Y - gh + 16, 4, gh - 26);

          // Glowing crown beacons
          ctx.fillStyle = '#facc15';
          ctx.fillRect(g5x - gw / 2 - 10, GROUND_Y - gh - 18, gw + 20, 20);
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.arc(g5x - gw / 2 + 9, GROUND_Y - gh - 24, 6, 0, Math.PI * 2);
          ctx.arc(g5x + gw / 2 - 9, GROUND_Y - gh - 24, 6, 0, Math.PI * 2);
          ctx.fill();

          // Quantum lattice barrier (vanishes when shattered!)
          if (!broken) {
            ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
            ctx.fillRect(g5x - gw / 2 + 18, GROUND_Y - gh + 4, gw - 36, gh - 6);
            ctx.strokeStyle = 'rgba(110, 231, 183, 0.55)';
            ctx.lineWidth = 1.5;
            for (let y = GROUND_Y - gh + 18; y < GROUND_Y - 8; y += 22) {
              ctx.beginPath();
              ctx.moveTo(g5x - gw / 2 + 18, y);
              ctx.lineTo(g5x + gw / 2 - 18, y);
              ctx.stroke();
            }
          }

          // Mounted Victory Signboard
          const sby = GROUND_Y - gh - 98;
          rRect(ctx, g5x - 108, sby, 216, 68, 8);
          ctx.fillStyle = 'rgba(6, 20, 28, 0.95)';
          ctx.fill();
          ctx.strokeStyle = broken ? '#34d399' : '#facc15';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.textAlign = 'center';
          ctx.fillStyle = '#facc15';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('ATTEMPT 05 · BREAKTHROUGH', g5x, sby + 20);
          ctx.fillStyle = '#34d399';
          ctx.font = `800 13px ${FONT_DISPLAY}`;
          ctx.fillText('200 OK · SABRE OFFER', g5x, sby + 40);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText(broken ? 'BARRIER SHATTERED ✓' : 'QA INTERNSHIP UNLOCKED', g5x, sby + 56);
          ctx.textAlign = 'left';
        }

        /* ---------- D. LEVEL 03 · FIRST 8 MONTHS: QA & SELENIUM -> DE PORTAL ---------- */
        const qa1X = 7180 - camX;
        if (qa1X > -260 && qa1X < W + 260) {
          rRect(ctx, qa1X - 115, GROUND_Y - 152, 230, 152, 8);
          ctx.fillStyle = 'rgba(10, 18, 34, 0.94)';
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#38bdf8';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('SABRE · CARGORM · MONTHS 1–5', qa1X, GROUND_Y - 128);
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 13px ${FONT_DISPLAY}`;
          ctx.fillText('API · QA VALIDATION', qa1X, GROUND_Y - 106);
          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 10px ${FONT_MONO}`;
          ctx.fillText('MANUAL TESTING & VALIDATION', qa1X, GROUND_Y - 84);
          ['✓ API Endpoint Testing', '✓ Functional QA & Regressions', '✓ Pre-Release Sanity Checks'].forEach((t, i) => {
            ctx.fillStyle = '#cbd5e1';
            ctx.font = `600 9px ${FONT_MONO}`;
            ctx.fillText(t, qa1X, GROUND_Y - 58 + i * 18);
          });
          ctx.textAlign = 'left';
        }

        // Station 2: Selenium Automation Script saving 2 days (loads once to 100% when mascot passes through)
        const qa2X = 7740 - camX;
        if (qa2X > -260 && qa2X < W + 260) {
          const charWorldXNow = camX + getCharacterScreenX();
          if (charWorldXNow < 7420) {
            seleniumRunStarted = false;
            seleniumProgress = 0;
            seleniumPassPlayed = false;
          }
          if (!isReplaying && charWorldXNow >= 7560) {
            seleniumRunStarted = true;
          }
          if (seleniumRunStarted && seleniumProgress < 1) {
            seleniumProgress = Math.min(1, seleniumProgress + 0.018);
            if (frame % 7 === 0) SFX.seleniumTick(seleniumProgress);
            if (seleniumProgress >= 1 && !seleniumPassPlayed) {
              seleniumPassPlayed = true;
              SFX.seleniumPass();
            }
          }

          rRect(ctx, qa2X - 122, GROUND_Y - 156, 244, 156, 8);
          ctx.fillStyle = 'rgba(8, 22, 32, 0.94)';
          ctx.fill();
          ctx.strokeStyle = seleniumProgress >= 1 ? '#34d399' : '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#34d399';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('AUTOMATION BREAKTHROUGH', qa2X, GROUND_Y - 132);
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 13px ${FONT_DISPLAY}`;
          ctx.fillText('SELENIUM SANITY SCRIPT', qa2X, GROUND_Y - 110);
          ctx.fillStyle = '#a7f3d0';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText('SAVED 2 DAYS · PROVED ENGINEERING GRIT', qa2X, GROUND_Y - 88);

          // Single-run progress bar (0% -> 100% PASS)
          const pbX = qa2X - 96;
          const pbY = GROUND_Y - 64;
          const pbW = 192;
          rRect(ctx, pbX, pbY, pbW, 16, 4);
          ctx.fillStyle = '#0f172a';
          ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          if (seleniumProgress > 0) {
            rRect(ctx, pbX + 2, pbY + 2, Math.max(4, (pbW - 4) * seleniumProgress), 12, 3);
            ctx.fillStyle = seleniumProgress >= 1 ? '#34d399' : '#38bdf8';
            ctx.fill();
          }

          ctx.fillStyle = seleniumProgress >= 1 ? '#34d399' : '#7dd3fc';
          ctx.font = `700 10px ${FONT_MONO}`;
          const pctLabel =
            seleniumProgress >= 1
              ? 'AUTO SANITY: 100% PASS ✓'
              : seleniumRunStarted
              ? `RUNNING SUITE... ${Math.round(seleniumProgress * 100)}%`
              : 'STATUS: READY';
          ctx.fillText(pctLabel, qa2X, GROUND_Y - 26);
          ctx.textAlign = 'left';
        }

        // Station 3: Upgraded QA -> Data Engineer Transition Portal (x: 8260)
        const portalX = 8260 - camX;
        if (portalX > -260 && portalX < W + 260) {
          const pw = 112;
          const ph = 188;
          const activeGlow = dePortalBurstDone ? 1 : 0.65;

          // Radiant holographic ground pad reflection
          const padGrad = ctx.createRadialGradient(portalX, GROUND_Y + 2, 6, portalX, GROUND_Y + 2, 76);
          padGrad.addColorStop(0, `rgba(34, 211, 238, ${0.42 * activeGlow})`);
          padGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.fillStyle = padGrad;
          ctx.fillRect(portalX - 76, GROUND_Y - 6, 152, 24);

          // Translucent holographic scanner curtain
          const curtGrad = ctx.createLinearGradient(portalX, GROUND_Y - ph, portalX, GROUND_Y);
          curtGrad.addColorStop(0, 'rgba(34, 211, 238, 0.24)');
          curtGrad.addColorStop(0.5, 'rgba(52, 211, 153, 0.12)');
          curtGrad.addColorStop(1, 'rgba(34, 211, 238, 0.22)');
          ctx.fillStyle = curtGrad;
          ctx.fillRect(portalX - pw / 2 + 12, GROUND_Y - ph + 8, pw - 24, ph - 8);

          // Sweeping horizontal scanner laser beam
          const laserY = GROUND_Y - 14 - ((Math.sin(frame * 0.085) + 1) * 0.5) * (ph - 30);
          ctx.fillStyle = 'rgba(103, 232, 249, 0.9)';
          ctx.fillRect(portalX - pw / 2 + 12, laserY, pw - 24, 3);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
          ctx.fillRect(portalX - pw / 2 + 12, laserY - 8, pw - 24, 18);

          // Twin obsidian-cyan portal pylons
          ctx.fillStyle = '#0b1526';
          ctx.fillRect(portalX - pw / 2, GROUND_Y - ph, 14, ph);
          ctx.fillRect(portalX + pw / 2 - 14, GROUND_Y - ph, 14, ph);
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 2;
          ctx.strokeRect(portalX - pw / 2, GROUND_Y - ph, 14, ph);
          ctx.strokeRect(portalX + pw / 2 - 14, GROUND_Y - ph, 14, ph);

          ctx.fillStyle = '#34d399';
          ctx.fillRect(portalX - pw / 2 + 5, GROUND_Y - ph + 14, 4, ph - 26);
          ctx.fillRect(portalX + pw / 2 - 9, GROUND_Y - ph + 14, 4, ph - 26);

          // Overhead compiler console signboard
          rRect(ctx, portalX - 108, GROUND_Y - ph - 72, 216, 62, 8);
          ctx.fillStyle = 'rgba(6, 16, 30, 0.95)';
          ctx.fill();
          ctx.strokeStyle = dePortalBurstDone ? '#34d399' : '#22d3ee';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#22d3ee';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('ROLE COMPILER · SABRE', portalX, GROUND_Y - ph - 50);
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 13px ${FONT_DISPLAY}`;
          ctx.fillText('QA → DATA ENGINEER', portalX, GROUND_Y - ph - 30);
          ctx.fillStyle = '#6ee7b7';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText(dePortalBurstDone ? 'TRANSITION COMPLETE ✓' : 'STEP THROUGH TO UPGRADE', portalX, GROUND_Y - ph - 16);
          ctx.textAlign = 'left';
        }

        /* ---------- E. LEVEL 04 · DATA ENGINEER @ SABRE (ETL, CLOUD COST, DISCREPANCY RADAR) ---------- */
        // 1. Production ETL Foundry (Conceptual Pipeline: RAW/GCS -> PYSPARK -> BIGQUERY -> AI MODELS & UI TEAMS)
        const etlX = 9360 - camX;
        if (etlX > -380 && etlX < W + 380) {
          const fw = 420;
          const fh = 212;
          const fx = etlX - fw / 2;
          const fy = GROUND_Y - fh;

          rRect(ctx, fx, fy, fw, fh, 10);
          ctx.fillStyle = 'rgba(7, 14, 28, 0.95)';
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#38bdf8';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('SABRE · PRODUCTION PIPELINE ARCHITECTURE', etlX, fy + 22);
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 14px ${FONT_DISPLAY}`;
          ctx.fillText('PRODUCTION ETL FOUNDRY', etlX, fy + 42);

          const midY = fy + 106;
          const n1 = { x: fx + 16, y: midY - 24, w: 78, h: 48, lbl: 'RAW / GCS', sub: 'EXTRACT', col: '#94a3b8' };
          const n2 = { x: fx + 114, y: midY - 24, w: 82, h: 48, lbl: 'PYSPARK', sub: 'TRANSFORM', col: '#38bdf8' };
          const n3 = { x: fx + 216, y: midY - 24, w: 84, h: 48, lbl: 'BIGQUERY', sub: 'WAREHOUSE', col: '#facc15' };
          const n4a = { x: fx + 322, y: midY - 42, w: 82, h: 36, lbl: 'AI MODELS', sub: 'SERVE', col: '#34d399' };
          const n4b = { x: fx + 322, y: midY + 6, w: 82, h: 36, lbl: 'UI TEAMS', sub: 'SERVE', col: '#c084fc' };

          // Connecting pipeline conduits
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(n1.x + n1.w, midY);
          ctx.lineTo(n2.x, midY);
          ctx.moveTo(n2.x + n2.w, midY);
          ctx.lineTo(n3.x, midY);
          ctx.moveTo(n3.x + n3.w, midY);
          ctx.lineTo(n3.x + n3.w + 11, midY);
          ctx.lineTo(n3.x + n3.w + 11, n4a.y + n4a.h / 2);
          ctx.lineTo(n4a.x, n4a.y + n4a.h / 2);
          ctx.moveTo(n3.x + n3.w + 11, midY);
          ctx.lineTo(n3.x + n3.w + 11, n4b.y + n4b.h / 2);
          ctx.lineTo(n4b.x, n4b.y + n4b.h / 2);
          ctx.stroke();

          // Stage-to-stage animated data packets (separate beginPath per packet)
          const p1 = (frame * 0.028) % 1;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(n1.x + n1.w + (n2.x - (n1.x + n1.w)) * p1, midY, 3.4, 0, Math.PI * 2);
          ctx.fill();

          const p2 = ((frame * 0.028) + 0.35) % 1;
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(n2.x + n2.w + (n3.x - (n2.x + n2.w)) * p2, midY, 3.4, 0, Math.PI * 2);
          ctx.fill();

          const p3 = ((frame * 0.028) + 0.7) % 1;
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.arc(n3.x + n3.w + 11 + (n4a.x - (n3.x + n3.w + 11)) * p3, n4a.y + n4a.h / 2, 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(n3.x + n3.w + 11 + (n4b.x - (n3.x + n3.w + 11)) * p3, n4b.y + n4b.h / 2, 3.2, 0, Math.PI * 2);
          ctx.fill();

          // Render ETL stage nodes
          [n1, n2, n3].forEach((nd) => {
            rRect(ctx, nd.x, nd.y, nd.w, nd.h, 6);
            ctx.fillStyle = '#0f172a';
            ctx.fill();
            ctx.strokeStyle = nd.col;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = `700 9px ${FONT_DISPLAY}`;
            ctx.fillText(nd.lbl, nd.x + nd.w / 2, nd.y + 21);
            ctx.fillStyle = nd.col;
            ctx.font = `600 8px ${FONT_MONO}`;
            ctx.fillText(nd.sub, nd.x + nd.w / 2, nd.y + 37);
          });

          [n4a, n4b].forEach((nd) => {
            rRect(ctx, nd.x, nd.y, nd.w, nd.h, 6);
            ctx.fillStyle = '#0f172a';
            ctx.fill();
            ctx.strokeStyle = nd.col;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = `700 9px ${FONT_DISPLAY}`;
            ctx.fillText(nd.lbl, nd.x + nd.w / 2, nd.y + 15);
            ctx.fillStyle = nd.col;
            ctx.font = `600 7.5px ${FONT_MONO}`;
            ctx.fillText(nd.sub, nd.x + nd.w / 2, nd.y + 28);
          });

          // Control-plane footer bar
          rRect(ctx, fx + 16, fy + fh - 38, fw - 32, 24, 5);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#7dd3fc';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText('ORCHESTRATED BY AIRFLOW · INFRA VIA TERRAFORM', etlX, fy + fh - 22);
          ctx.textAlign = 'left';
        }

        // 2. Cloud Cost Optimizer — Reversible Sleek Red-to-Green -30% Glass Pillar (x: 10180)
        const costX = 10180 - camX;
        if (costX > -280 && costX < W + 280) {
          const charWorldXNow = camX + getCharacterScreenX();
          const shouldOpt = !isReplaying && charWorldXNow >= 10040;
          if (shouldOpt && !prevCloudOptTriggered) {
            SFX.cloudCostOptimize();
          }
          prevCloudOptTriggered = shouldOpt;
          cloudOptTriggered = shouldOpt;
          const targetOpt = shouldOpt ? 1 : 0;
          cloudOptProgress += (targetOpt - cloudOptProgress) * 0.055;
          if (Math.abs(targetOpt - cloudOptProgress) < 0.002) cloudOptProgress = targetOpt;

          const t = clamp01(cloudOptProgress);
          const ease = t * t * (3 - 2 * t);
          const maxH = 186;
          const curH = maxH * (1 - 0.3 * ease);
          const col = lerpHex('#f43f5e', '#10b981', ease);
          const colLight = lerpHex('#fda4af', '#6ee7b7', ease);
          const barW = 78;
          const bx = costX - barW / 2;
          const by = GROUND_Y - curH;

          ctx.save();
          // Soft ambient pillar glow
          const glow = ctx.createRadialGradient(costX, GROUND_Y - curH * 0.5, 10, costX, GROUND_Y - curH * 0.5, 115);
          glow.addColorStop(0, ease > 0.5 ? 'rgba(16, 185, 129, 0.24)' : 'rgba(244, 63, 94, 0.22)');
          glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(costX - 115, GROUND_Y - maxH - 30, 230, maxH + 36);

          // Delicate dashed original 100% hairline & quiet -30% delta readout once shrinking
          if (ease > 0.06) {
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = `rgba(148, 163, 184, ${0.42 * ease})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(bx - 12, GROUND_Y - maxH);
            ctx.lineTo(bx + barW + 12, GROUND_Y - maxH);
            ctx.stroke();
            ctx.restore();

            ctx.textAlign = 'center';
            ctx.fillStyle = `rgba(110, 231, 183, ${ease})`;
            ctx.font = `700 11px ${FONT_MONO}`;
            ctx.fillText(`-${Math.round(30 * ease)}%`, costX, GROUND_Y - maxH + (maxH - curH) * 0.55);
          }

          // Sleek translucent glass pillar
          const fillGrad = ctx.createLinearGradient(bx, by, bx, GROUND_Y);
          fillGrad.addColorStop(0, ease > 0.5 ? 'rgba(16, 185, 129, 0.36)' : 'rgba(244, 63, 94, 0.36)');
          fillGrad.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
          rRect(ctx, bx, by, barW, curH, 10);
          ctx.fillStyle = fillGrad;
          ctx.fill();
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Subtle vertical glass sheen
          rRect(ctx, bx + 6, by + 8, 10, Math.max(12, curH - 16), 5);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.fill();

          // Clean centered readout inside pillar
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 18px ${FONT_DISPLAY}`;
          ctx.fillText(`${Math.round(100 - 30 * ease)}%`, costX, by + Math.min(44, curH * 0.42));
          ctx.fillStyle = colLight;
          ctx.font = `600 8.5px ${FONT_MONO}`;
          ctx.fillText(ease > 0.5 ? 'OPTIMIZED ✓' : 'HIGH COST', costX, by + Math.min(64, curH * 0.62));

          // Minimal floating header above original height
          ctx.fillStyle = colLight;
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('CLOUD COST OPTIMIZER', costX, GROUND_Y - maxH - 32);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText(ease > 0.5 ? 'n2 / e2-standard-4' : 'n2-highmem-4', costX, GROUND_Y - maxH - 14);
          ctx.textAlign = 'left';
          ctx.restore();
        }

        // 3. Automated Daily Discrepancy Radar (x: 10780)
        const radarX = 10780 - camX;
        if (radarX > -300 && radarX < W + 300) {
          rRect(ctx, radarX - 134, GROUND_Y - 178, 268, 178, 10);
          ctx.fillStyle = 'rgba(7, 16, 28, 0.94)';
          ctx.fill();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#34d399';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('AUTOMATED DAILY VALIDATION', radarX, GROUND_Y - 154);
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 13px ${FONT_DISPLAY}`;
          ctx.fillText('DISCREPANCY RADAR', radarX, GROUND_Y - 132);

          // Mini sweeping radar dial on left
          const rcx = radarX - 78;
          const rcy = GROUND_Y - 68;
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(rcx, rcy, 34, 0, Math.PI * 2);
          ctx.arc(rcx, rcy, 20, 0, Math.PI * 2);
          ctx.stroke();
          const ang = frame * 0.055;
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(rcx, rcy);
          ctx.lineTo(rcx + Math.cos(ang) * 34, rcy + Math.sin(ang) * 34);
          ctx.stroke();

          // 3 Monitored Tables on right
          ['✓ Trip', '✓ Service', '✓ ConfiguredOrder'].forEach((tb, idx) => {
            const ty = GROUND_Y - 102 + idx * 26;
            rRect(ctx, radarX - 24, ty, 142, 20, 4);
            ctx.fillStyle = '#0f172a';
            ctx.fill();
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = '#6ee7b7';
            ctx.font = `600 9px ${FONT_MONO}`;
            ctx.textAlign = 'left';
            ctx.fillText(tb, radarX - 16, ty + 13);
          });

          ctx.textAlign = 'center';
          ctx.fillStyle = '#facc15';
          ctx.font = `700 9.5px ${FONT_MONO}`;
          ctx.fillText('-95% MANUAL CHECKS · ALERTING ✓', radarX, GROUND_Y - 14);
          ctx.textAlign = 'left';
        }

        /* ---------- F. LEVEL 05 · WELLS FARGO TOWER & CONSENT ENGINE ---------- */
        const wfTowerX = 11460 - camX;
        if (wfTowerX > -280 && wfTowerX < W + 280) {
          // Crimson-Obsidian Enterprise Tower
          ctx.fillStyle = '#1c1018';
          ctx.fillRect(wfTowerX - 96, GROUND_Y - 210, 192, 210);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(wfTowerX - 96, GROUND_Y - 210, 192, 210);

          // Golden architectural crown cornice
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(wfTowerX - 104, GROUND_Y - 222, 208, 16);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(wfTowerX - 104, GROUND_Y - 224, 208, 4);

          // Illuminated executive office windows
          for (let wy = GROUND_Y - 142; wy < GROUND_Y - 68; wy += 24) {
            for (let wx = wfTowerX - 74; wx <= wfTowerX + 54; wx += 32) {
              ctx.fillStyle = (wx + wy) % 3 === 0 ? 'rgba(250, 204, 21, 0.35)' : 'rgba(248, 113, 113, 0.22)';
              ctx.fillRect(wx, wy, 20, 14);
            }
          }

          // Grand gold-framed lobby arch
          ctx.fillStyle = '#0b101d';
          ctx.fillRect(wfTowerX - 30, GROUND_Y - 54, 60, 54);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(wfTowerX - 30, GROUND_Y - 54, 60, 54);

          // Tower Emblem
          ctx.textAlign = 'center';
          ctx.fillStyle = '#facc15';
          ctx.font = `800 16px ${FONT_DISPLAY}`;
          ctx.fillText('WELLS FARGO', wfTowerX, GROUND_Y - 180);
          ctx.fillStyle = '#fef3c7';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText('JUL 2026 – PRESENT · BLR', wfTowerX, GROUND_Y - 162);
          ctx.textAlign = 'left';
        }

        // Consent Engine Privacy Firewall Console (x: 12080)
        const ceX = 12080 - camX;
        if (ceX > -340 && ceX < W + 340) {
          rRect(ctx, ceX - 178, GROUND_Y - 196, 356, 196, 10);
          ctx.fillStyle = 'rgba(12, 10, 22, 0.95)';
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#facc15';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('MARKETING PRIVACY PLATFORM · TCPA', ceX, GROUND_Y - 172);
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 14px ${FONT_DISPLAY}`;
          ctx.fillText('CONSENT ENGINE FIREWALL', ceX, GROUND_Y - 150);

          // Telemetry pill row
          ctx.fillStyle = '#38bdf8';
          ctx.font = `700 9px ${FONT_MONO}`;
          ctx.fillText('100+ PIPELINES · 1B+ ROWS · 10+ SOURCES → REAL-TIME', ceX, GROUND_Y - 130);

          // Animated Opt-Out Scrub Pipeline across Emerald Privacy Shield
          const pipeY = GROUND_Y - 82;
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(ceX - 150, pipeY);
          ctx.lineTo(ceX + 150, pipeY);
          ctx.stroke();

          // Emerald Shield Gate at center
          rRect(ctx, ceX - 24, pipeY - 30, 48, 60, 8);
          ctx.fillStyle = 'rgba(6, 78, 59, 0.9)';
          ctx.fill();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.fillStyle = '#6ee7b7';
          ctx.font = `700 8px ${FONT_MONO}`;
          ctx.fillText('PRIVACY', ceX, pipeY - 4);
          ctx.fillText('SHIELD', ceX, pipeY + 10);

          // Flowing packets: red OPT-OUT deflected at shield, green OK passing through
          for (let p = 0; p < 4; p++) {
            const t = ((frame * 0.014 + p * 0.25) % 1);
            const isOptOut = p % 2 === 0;
            const px = ceX - 144 + t * 288;
            if (isOptOut && px > ceX - 28) {
              // Scrubbed downward into quarantine
              const drop = (px - (ceX - 28)) * 0.65;
              if (drop < 46) {
                ctx.fillStyle = '#f43f5e';
                ctx.fillRect(ceX - 32, pipeY + drop, 10, 10);
              }
            } else {
              ctx.fillStyle = isOptOut ? '#f43f5e' : '#34d399';
              ctx.fillRect(px - 5, pipeY - 5, 10, 10);
            }
          }

          ctx.fillStyle = '#fda4af';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText('OPT-OUT SCRUBBED ✕', ceX - 88, GROUND_Y - 22);
          ctx.fillStyle = '#6ee7b7';
          ctx.fillText('COMPLIANT DISPATCH ✓', ceX + 86, GROUND_Y - 22);
          ctx.textAlign = 'left';
        }

        /* ---------- G. LEVEL 06 · CLOUD LAKEHOUSE MIGRATION (EDL -> DATA PRIVATE CLOUD) & EDL DATA QUALITY ---------- */
        const migX = 13220 - camX;
        if (migX > -360 && migX < W + 360) {
          rRect(ctx, migX - 186, GROUND_Y - 196, 372, 196, 10);
          ctx.fillStyle = 'rgba(7, 15, 30, 0.95)';
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#38bdf8';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('TOP PROGRAM PRIORITY · WELLS FARGO', migX, GROUND_Y - 172);
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 14px ${FONT_DISPLAY}`;
          ctx.fillText('CLOUD LAKEHOUSE MIGRATION', migX, GROUND_Y - 150);

          // Left Card: Legacy EDL (Hive Tables)
          rRect(ctx, migX - 166, GROUND_Y - 126, 126, 86, 8);
          ctx.fillStyle = '#111827';
          ctx.fill();
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = '#fbbf24';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('EDL', migX - 103, GROUND_Y - 102);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = `700 10px ${FONT_DISPLAY}`;
          ctx.fillText('HIVE TABLES', migX - 103, GROUND_Y - 82);
          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText('LEGACY PLATFORM', migX - 103, GROUND_Y - 62);

          // Center Animated MODERNIZE Stream
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(migX - 36, GROUND_Y - 83);
          ctx.lineTo(migX + 34, GROUND_Y - 83);
          ctx.stroke();
          const mDot = ((frame * 0.03) % 1);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(migX - 34 + mDot * 66, GROUND_Y - 83, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#7dd3fc';
          ctx.font = `700 8px ${FONT_MONO}`;
          ctx.fillText('MODERNIZE', migX - 1, GROUND_Y - 94);

          // Right Card: Data Private Cloud (Apache Iceberg · Spark)
          rRect(ctx, migX + 38, GROUND_Y - 126, 132, 86, 8);
          ctx.fillStyle = '#07222c';
          ctx.fill();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#34d399';
          ctx.font = `700 9px ${FONT_MONO}`;
          ctx.fillText('DATA PRIVATE CLOUD', migX + 104, GROUND_Y - 102);
          ctx.fillStyle = '#ffffff';
          ctx.font = `700 10px ${FONT_DISPLAY}`;
          ctx.fillText('APACHE ICEBERG', migX + 104, GROUND_Y - 82);
          ctx.fillStyle = '#6ee7b7';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText('SPARK · MODERNIZED ✓', migX + 104, GROUND_Y - 62);

          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText('HIVE → ICEBERG LAKEHOUSE AT SCALE', migX, GROUND_Y - 18);
          ctx.textAlign = 'left';
        }

        // EDL Automated Data Quality Guard (x: 13960)
        const dqX = 13960 - camX;
        if (dqX > -340 && dqX < W + 340) {
          rRect(ctx, dqX - 170, GROUND_Y - 190, 340, 190, 10);
          ctx.fillStyle = 'rgba(7, 16, 28, 0.95)';
          ctx.fill();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#34d399';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText('COMMERCIAL BANKING & VENDOR FEEDS', dqX, GROUND_Y - 166);
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 14px ${FONT_DISPLAY}`;
          ctx.fillText('EDL DATA QUALITY GUARD', dqX, GROUND_Y - 144);

          // 3 Live SLA Scanner Bays
          const checks = ['COMPLETENESS', 'TIMELINESS', 'VOLUME CHECK'];
          const activeIdx = Math.floor(frame / 40) % 3;
          checks.forEach((lbl, idx) => {
            const bx = dqX - 150 + idx * 102;
            const by = GROUND_Y - 122;
            const scanning = idx === activeIdx;
            rRect(ctx, bx, by, 94, 58, 6);
            ctx.fillStyle = scanning ? 'rgba(16, 185, 129, 0.16)' : '#0f172a';
            ctx.fill();
            ctx.strokeStyle = scanning ? '#34d399' : '#334155';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            ctx.fillStyle = '#e2e8f0';
            ctx.font = `700 8px ${FONT_MONO}`;
            ctx.fillText(lbl, bx + 47, by + 22);
            ctx.fillStyle = '#34d399';
            ctx.font = `700 10px ${FONT_MONO}`;
            ctx.fillText('SLA PASS ✓', bx + 47, by + 44);
          });

          // Quarantine banner
          rRect(ctx, dqX - 150, GROUND_Y - 50, 300, 28, 5);
          ctx.fillStyle = 'rgba(127, 29, 29, 0.45)';
          ctx.fill();
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = '#fecaca';
          ctx.font = `600 9px ${FONT_MONO}`;
          ctx.fillText('STALE DNC DATA BLOCKED BEFORE DISPATCH', dqX, GROUND_Y - 32);
          ctx.textAlign = 'left';
        }
      }

      /* ---------------------------------------------------------
         10. SKILLS, INVENTORY & UPGRADED MAGNETIC PICKUP ANIMATION
         --------------------------------------------------------- */
      function awardSkill(id) {
        if (collectedSkills.has(id)) return;
        collectedSkills.add(id);
        document.getElementById('skills-count').textContent = String(collectedSkills.size);
        document.getElementById('skills-total').textContent = String(TOTAL_SKILLS);

        // Append inventory chip (NO "SKILL GET:" popup toast per user rule)
        const tray = document.getElementById('inv-chips');
        const chip = document.createElement('span');
        chip.className = 'inv-chip';
        chip.textContent = id;
        tray.appendChild(chip);
        tray.parentElement.scrollLeft = tray.parentElement.scrollWidth;
      }

      function spawnSparks(wx, wy, color, count = 16, spd = 4.2) {
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const v = 1.2 + Math.random() * spd;
          fxParticles.push({
            x: wx,
            y: wy,
            vx: Math.cos(ang) * v,
            vy: Math.sin(ang) * v - 1.5,
            size: 2.5 + Math.random() * 3.5,
            color,
            life: 1.0,
            decay: 0.02 + Math.random() * 0.02,
          });
        }
      }

      function getCharacterScreenX() {
        return W * 0.5;
      }

      function drawCollectibleSkills(camX) {
        const charScreenX = getCharacterScreenX();
        const charWorldX = camX + charScreenX;

        WORLD_SKILLS.forEach((sk) => {
          if (sk.collected) return;

          // Trigger magnetic pickup once Samaresh approaches (forward only, never during reverse replay)
          if (!isReplaying && charWorldX >= sk.x - 42) {
            sk.collected = true;
            awardSkill(sk.id);
            SFX.skillZip();
            skillPickups.push({
              id: sk.id,
              wx: sk.x,
              wy: GROUND_Y - sk.yOff,
              t: 0,
              trail: [],
            });
            return;
          }

          const sx = sk.x - camX;
          if (sx < -120 || sx > W + 120) return;
          const bob = Math.sin(frame * 0.08 + sk.x * 0.02) * 6;
          const sy = GROUND_Y - sk.yOff + bob;
          const bw = Math.max(76, sk.id.length * 8 + 24);
          const bh = 28;

          // Orbiting micro-sparks
          const orbitRx = Math.max(44, bw * 0.54);
          for (let o = 0; o < 2; o++) {
            const ang = frame * 0.07 + o * Math.PI;
            const ox = sx + Math.cos(ang) * orbitRx;
            const oy = sy + Math.sin(ang) * 14;
            ctx.fillStyle = o === 0 ? '#38bdf8' : '#facc15';
            ctx.beginPath();
            ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Glowing badge pill with diamond crest & shimmering diagonal gleam
          ctx.save();
          rRect(ctx, sx - bw / 2, sy - bh / 2, bw, bh, 7);
          ctx.fillStyle = 'rgba(7, 14, 30, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Shimmer sweep
          ctx.save();
          rRect(ctx, sx - bw / 2, sy - bh / 2, bw, bh, 7);
          ctx.clip();
          const gx = ((frame * 2.4 + sk.x) % (bw + 60)) - 30;
          ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
          ctx.beginPath();
          ctx.moveTo(sx - bw / 2 + gx, sy - bh / 2);
          ctx.lineTo(sx - bw / 2 + gx + 12, sy - bh / 2);
          ctx.lineTo(sx - bw / 2 + gx + 2, sy + bh / 2);
          ctx.lineTo(sx - bw / 2 + gx - 10, sy + bh / 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Top diamond crest
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(sx, sy - bh / 2 - 6);
          ctx.lineTo(sx + 5, sy - bh / 2);
          ctx.lineTo(sx, sy - bh / 2 + 5);
          ctx.lineTo(sx - 5, sy - bh / 2);
          ctx.closePath();
          ctx.fill();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#e0f2fe';
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText(sk.id, sx, sy + 4);
          ctx.textAlign = 'left';
          ctx.restore();
        });

        // Animate active magnetic-tether & comet-swoop pickups
        for (let i = skillPickups.length - 1; i >= 0; i--) {
          const pk = skillPickups[i];
          pk.t += 0.045;
          const targetWx = camX + charScreenX;
          const targetWy = GROUND_Y - 72;

          let curX, curY;
          if (pk.t < 0.35) {
            const p = pk.t / 0.35;
            curX = pk.wx;
            curY = pk.wy - Math.sin(p * Math.PI * 0.5) * 26;
            // Dashed energy tether to Samaresh
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(curX - camX, curY);
            ctx.lineTo(charScreenX, targetWy);
            ctx.stroke();
            ctx.restore();
          } else {
            const p = clamp01((pk.t - 0.35) / 0.65);
            const ease = p * p;
            curX = pk.wx + (targetWx - pk.wx) * ease;
            curY = (pk.wy - 26) + (targetWy - (pk.wy - 26)) * ease - Math.sin(p * Math.PI) * 32;
          }

          pk.trail.push({ x: curX, y: curY });
          if (pk.trail.length > 9) pk.trail.shift();

          // Comet ribbon trail
          for (let j = 1; j < pk.trail.length; j++) {
            const a = j / pk.trail.length;
            ctx.strokeStyle = `rgba(250, 204, 21, ${a * 0.7})`;
            ctx.lineWidth = a * 5;
            ctx.beginPath();
            ctx.moveTo(pk.trail[j - 1].x - camX, pk.trail[j - 1].y);
            ctx.lineTo(pk.trail[j].x - camX, pk.trail[j].y);
            ctx.stroke();
          }

          // Glowing orb core
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(curX - camX, curY, 6, 0, Math.PI * 2);
          ctx.fill();

          if (pk.t >= 1) {
            SFX.skillCollect(collectedSkills.size);
            spawnSparks(targetWx, targetWy, '#38bdf8', 14, 4.5);
            spawnSparks(targetWx, targetWy, '#facc15', 10, 3.8);
            shockwaves.push({ x: targetWx, y: targetWy, r: 6, maxR: 54, col: '#38bdf8', life: 1 });
            floatingPopups.push({
              x: targetWx,
              y: targetWy - 36,
              text: `+ ${pk.id}`,
              col: '#facc15',
              life: 1,
            });
            skillPickups.splice(i, 1);
          }
        }
      }

      /* ---------------------------------------------------------
         11. CENTERED PINNED ARSENAL BOARD (LEVEL 07)
         --------------------------------------------------------- */
      function drawArsenalBoard(camX) {
        const enter = smoothstep(14420, 14680, scrollX);
        const exit = 1 - smoothstep(15720, 15980, scrollX);
        const vis = enter * exit;
        if (vis <= 0.01) return;

        const boardW = Math.min(760, W - 44);
        const boardH = Math.min(340, GROUND_Y - 190);
        const bx = (W - boardW) / 2;
        const by = Math.max(96, GROUND_Y - boardH - 126);

        ctx.save();
        ctx.globalAlpha = vis;

        // Board container
        rRect(ctx, bx, by, boardW, boardH, 12);
        ctx.fillStyle = 'rgba(7, 12, 26, 0.92)';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Header
        ctx.textAlign = 'center';
        ctx.fillStyle = '#facc15';
        ctx.font = `800 13px ${FONT_DISPLAY}`;
        ctx.fillText('INVENTORY · THE ARSENAL', W / 2, by + 24);
        ctx.textAlign = 'left';

        // 2x2 Category Grid
        const pad = 14;
        const gap = 12;
        const cardW = (boardW - pad * 2 - gap) / 2;
        const cardH = (boardH - 42 - pad - gap) / 2;
        const charScreenX = getCharacterScreenX();

        // Sequential scroll slot-in animation across Arsenal scroll span (skills already earned in Levels 03–06)
        const unlockProg = clamp01((scrollX - 14620) / (15580 - 14620));
        const unlockCount = Math.floor(unlockProg * ARSENAL_FLAT.length);

        let globalIdx = 0;
        ARSENAL_CATEGORIES.forEach((cat, ci) => {
          const col = ci % 2;
          const row = Math.floor(ci / 2);
          const cx = bx + pad + col * (cardW + gap);
          const cy = by + 36 + row * (cardH + gap);

          rRect(ctx, cx, cy, cardW, cardH, 8);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = cat.color;
          ctx.font = `700 10px ${FONT_MONO}`;
          ctx.fillText(cat.title, cx + 12, cy + 20);

          // Layout skill pills inside category card
          let pillX = cx + 10;
          let pillY = cy + 32;
          cat.items.forEach((name) => {
            const idxNow = globalIdx++;
            const rank = arsenalUnlockRank[idxNow];
            const pw = Math.min(cardW - 22, name.length * 6.8 + 16);
            const ph = 20;
            if (pillX + pw > cx + cardW - 8) {
              pillX = cx + 10;
              pillY += 25;
            }
            const targetScreenX = pillX + pw / 2;
            const targetScreenY = pillY + ph / 2;

            if (!isReplaying && rank < unlockCount && !arsenalUnlocked.has(name)) {
              arsenalUnlocked.add(name);
              if (frame - lastArsenalSfxFrame >= 4) {
                lastArsenalSfxFrame = frame;
                SFX.arsenalSlot(arsenalUnlocked.size);
              }
              flyingBadges.push({
                name,
                col: cat.color,
                sx: charScreenX,
                sy: GROUND_Y - 72,
                tx: targetScreenX,
                ty: targetScreenY,
                t: 0,
              });
            }

            const unlocked = arsenalUnlocked.has(name);
            rRect(ctx, pillX, pillY, pw, ph, 4);
            ctx.fillStyle = unlocked ? 'rgba(15, 23, 42, 0.96)' : 'rgba(15, 23, 42, 0.35)';
            ctx.fill();
            ctx.strokeStyle = unlocked ? cat.color : 'rgba(71, 85, 105, 0.45)';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            ctx.fillStyle = unlocked ? '#f8fafc' : 'rgba(148, 163, 184, 0.35)';
            ctx.font = `600 9px ${FONT_MONO}`;
            ctx.fillText(name, pillX + 8, pillY + 13);

            pillX += pw + 6;
          });
        });

        // Animate flying Arsenal badge arcs with arrival sparks
        for (let i = flyingBadges.length - 1; i >= 0; i--) {
          const fb = flyingBadges[i];
          fb.t += 0.06;
          const p = clamp01(fb.t);
          const curX = fb.sx + (fb.tx - fb.sx) * p;
          const curY = fb.sy + (fb.ty - fb.sy) * p - Math.sin(p * Math.PI) * 54;

          ctx.fillStyle = fb.col;
          ctx.beginPath();
          ctx.arc(curX, curY, 4.5, 0, Math.PI * 2);
          ctx.fill();

          if (fb.t >= 1) {
            spawnSparks(camX + fb.tx, fb.ty, fb.col, 8, 2.8);
            flyingBadges.splice(i, 1);
          }
        }

        ctx.restore();
      }

      /* ---------------------------------------------------------
         12. CHARACTER POSITIONING, OUTFITS, TRIGGERS & FX
         --------------------------------------------------------- */
      function drawCharacterAndFX(camX, speed) {
        const charScreenX = getCharacterScreenX();
        const charWorldX = camX + charScreenX;

        // One-shot forward triggers (suppressed during 8x reverse replay)
        if (!isReplaying) {
          // Gates 01-04 kinetic rejection triggers (re-arm when scrolling back before each gate)
          GATE_XS.forEach((gx, idx) => {
            if (charWorldX < gx - 160) {
              rejectedGatesDone[idx] = false;
            }
            if (!rejectedGatesDone[idx] && charWorldX >= gx) {
              rejectedGatesDone[idx] = true;
              gateImpactTimers[idx] = 28;
              SFX.reject(idx);
              screenShake = 11;
              hitRecoilTimer = 18;
              screenFlash = { alpha: 0.34, color: idx >= 2 ? '#f59e0b' : '#f43f5e' };
              spawnSparks(gx, GROUND_Y - 82, idx >= 2 ? '#f59e0b' : '#f43f5e', 24, 5.8);
              shockwaves.push({ x: gx, y: GROUND_Y - 82, r: 10, maxR: 78, col: '#f43f5e', life: 1 });
              floatingPopups.push({
                x: gx,
                y: GROUND_Y - 140,
                text: idx >= 2 ? '403 · FINAL HR REJECTED' : '403 · REJECTED',
                col: idx >= 2 ? '#fbbf24' : '#fb7185',
                life: 1.2,
              });
              // Unleash thunderstorm right after the 3rd campus placement rejection
              if (idx === 2) {
                spawnLightningBolt(true);
                thunderNextTimer = 85;
              }
            }
          });

          // Gate 05 Sabre Breakthrough shatter burst (re-arms when scrolling back)
          if (charWorldX < GATE5_X - 180) {
            gate5BurstDone = false;
          }
          if (!gate5BurstDone && charWorldX >= GATE5_X) {
            gate5BurstDone = true;
            gate5AnimTimer = 90;
            SFX.shatterBreakthrough();
            screenShake = 14;
            screenFlash = { alpha: 0.42, color: '#34d399' };
            for (let s = 0; s < 26; s++) {
              shatterShards.push({
                x: GATE5_X + (Math.random() - 0.5) * 60,
                y: GROUND_Y - 30 - Math.random() * 140,
                vx: (Math.random() - 0.3) * 9,
                vy: -2 - Math.random() * 7,
                w: 6 + Math.random() * 8,
                h: 6 + Math.random() * 8,
                rot: Math.random() * Math.PI,
                vrot: (Math.random() - 0.5) * 0.25,
                col: s % 2 === 0 ? '#34d399' : '#facc15',
                life: 1.2,
              });
            }
            spawnSparks(GATE5_X, GROUND_Y - 100, '#facc15', 30, 6.2);
            shockwaves.push({ x: GATE5_X, y: GROUND_Y - 100, r: 12, maxR: 150, col: '#34d399', life: 1 });
            floatingPopups.push({
              x: GATE5_X,
              y: GROUND_Y - 175,
              text: '200 OK · SABRE OFFER UNLOCKED ✓',
              col: '#34d399',
              life: 1.45,
            });
          }

          // Level 03 Data Engineer Promotion Portal: re-arm when scrolling back before portal
          if (charWorldX < 8080) {
            dePortalBurstDone = false;
          }
          if (!dePortalBurstDone && charWorldX >= 8260) {
            dePortalBurstDone = true;
            dePortalAnimTimer = 115;
            SFX.portalUpgrade();
            screenShake = 9;
            screenFlash = { alpha: 0.34, color: '#22d3ee' };
            portalDataMotes.length = 0;
            const tokens = ['PYSPARK', 'AIRFLOW', 'BIGQUERY', 'TERRAFORM', 'SQL', 'DAG'];
            tokens.forEach((tok, idx) => {
              portalDataMotes.push({
                text: tok,
                ang: (idx / tokens.length) * Math.PI * 2,
                radius: 76,
                yOff: 14 + idx * 17,
                col: idx % 2 === 0 ? '#67e8f9' : '#6ee7b7',
                life: 1.25,
              });
            });
            spawnSparks(8260, GROUND_Y - 84, '#22d3ee', 22, 5.2);
            spawnSparks(8260, GROUND_Y - 84, '#34d399', 16, 4.4);
            shockwaves.push({ x: 8260, y: GROUND_Y - 88, r: 10, maxR: 130, col: '#22d3ee', life: 1 });
            shockwaves.push({ x: 8260, y: GROUND_Y - 88, r: 4, maxR: 92, col: '#34d399', life: 1 });
            floatingPopups.push({
              x: 8260,
              y: GROUND_Y - 170,
              text: '▲ ROLE UPGRADED · DATA ENGINEER ✓',
              col: '#67e8f9',
              life: 1.45,
            });
          }

          // Wells Fargo Entrance Audio (re-arms if user scrolls back before the tower)
          if (charWorldX < 11180) {
            wellsFargoEntered = false;
          }
          if (!wellsFargoEntered && charWorldX >= 11380) {
            wellsFargoEntered = true;
            SFX.wellsFargoEnter();
          }

          // Finale celebration fireworks
          if (scrollX > 15820) {
            fireworksTimer++;
            if (fireworksTimer % 36 === 0) {
              const cols = ['#facc15', '#38bdf8', '#34d399', '#c084fc'];
              const fx = camX + W * (0.2 + Math.random() * 0.6);
              const fy = GROUND_Y - 180 - Math.random() * 140;
              SFX.firework();
              spawnSparks(fx, fy, cols[Math.floor(Math.random() * cols.length)], 22, 5.2);
            }
          }
        }

        // Smooth scale interpolation: prominent Hero size -> crisp journey size -> +16% Sabre boost
        const heroBlend = 1 - smoothstep(0, 760, scrollX);
        const boost = smoothstep(GATE5_X - 40, GATE5_X + 220, scrollX) * 0.16;
        const heroU = Math.min(20.72, Math.max(14.21, H * 0.0221));
        const journeyU = 6.5;
        const u = (journeyU + (heroU - journeyU) * heroBlend) * (1 + boost);

        // Flush pedestal alignment, bouncy parabolic hopping & hit recoil
        const ped = getPedestalMotion(charWorldX);
        if (charWorldX < 3610) {
          yr4LandingDustDone = false;
          if (charWorldX < 3580) lastFlashGhostWx = -9999;
        }

        if (!isReplaying) {
          if (!prevInAir && ped.inAir) {
            SFX.jump(ped.isGradJump);
            if (ped.isGradJump) {
              // Speed Force sonic takeoff boom & radial lightning crackle on YR 4 ledge
              const launchY = GROUND_Y - ped.elev;
              screenShake = Math.max(screenShake, 5.5);
              screenFlash = { alpha: 0.18, color: '#facc15' };
              shockwaves.push({ x: charWorldX, y: launchY - 36, r: 10, maxR: 84, col: '#facc15', life: 1.0 });
              shockwaves.push({ x: charWorldX, y: launchY - 36, r: 4, maxR: 56, col: '#ef4444', life: 0.95 });
              spawnFlashArc(charWorldX, launchY - 28, 92, 74, '#facc15', 4);
              spawnFlashArc(charWorldX, launchY - 28, 76, 58, '#ef4444', 2);
              spawnSparks(charWorldX, launchY - 12, '#facc15', 16, 5.2);
              spawnSparks(charWorldX, launchY - 12, '#ef4444', 10, 4.4);
            }
          } else if (prevInAir && !ped.inAir && !ped.landSquash) {
            SFX.land(false);
          }
        }
        prevInAir = ped.inAir;

        // Pre-jump Speed Force charge crackle while coiling on the YR 4 pedestal edge
        if (!isReplaying && ped.crouchAmt > 0.08 && frame % 3 === 0) {
          const crouchFootY = GROUND_Y - ped.elev;
          spawnFlashArc(charWorldX + (Math.random() - 0.5) * 26, crouchFootY - 18 - Math.random() * 44, 48, 38, frame % 6 === 0 ? '#ef4444' : '#facc15', 1);
          fxParticles.push({
            x: charWorldX + (Math.random() - 0.5) * 28,
            y: crouchFootY - 6 - Math.random() * 24,
            vx: (Math.random() - 0.5) * 3.4,
            vy: -1.4 - Math.random() * 2.2,
            size: 2.2 + Math.random() * 2.4,
            color: frame % 6 === 0 ? '#ef4444' : '#fef08a',
            life: 0.72,
            decay: 0.055,
          });
        }

        // Flash / Speed Force trail points, lightning arcs & sparks during the YR 4 leap
        if (!isReplaying && ped.isGradJump) {
          const curFootY = GROUND_Y - ped.elev;
          if (Math.abs(speed) > 0.25 || flashTrailPoints.length === 0) {
            flashTrailPoints.push({
              x: charWorldX,
              footY: curFootY,
              life: 1.0,
              seed: frame * 0.73 + charWorldX * 0.05,
            });
            if (flashTrailPoints.length > 26) flashTrailPoints.shift();
          }
          if (frame % 3 === 0) {
            spawnFlashArc(charWorldX - facing * 10, curFootY - 32 - Math.random() * 46, 72, 50, frame % 6 === 0 ? '#ef4444' : '#facc15', 1);
          }
          if (frame % 2 === 0) {
            fxParticles.push({
              x: charWorldX - facing * 14 + (Math.random() - 0.5) * 18,
              y: curFootY - 16 - Math.random() * 68,
              vx: -facing * (2.6 + Math.random() * 3.2),
              vy: -0.6 + Math.random() * 1.4,
              size: 2.4 + Math.random() * 2.8,
              color: frame % 4 === 0 ? '#ef4444' : frame % 3 === 0 ? '#fef08a' : '#facc15',
              life: 0.85,
              decay: 0.042,
            });
          }
        }

        // Speed Force touchdown shockwave, ground-skimming lightning & electric burst on YR 4 landing
        if (!isReplaying && !yr4LandingDustDone && charWorldX >= 3934 && charWorldX <= 4010) {
          yr4LandingDustDone = true;
          SFX.land(true);
          screenShake = Math.max(screenShake, 7.5);
          screenFlash = { alpha: 0.22, color: '#facc15' };
          shockwaves.push({ x: charWorldX, y: GROUND_Y - 4, r: 10, maxR: 96, col: '#facc15', life: 1.0 });
          shockwaves.push({ x: charWorldX, y: GROUND_Y - 4, r: 4, maxR: 66, col: '#ef4444', life: 0.92 });
          spawnFlashArc(charWorldX, GROUND_Y - 6, 125, 22, '#facc15', 4, true);
          spawnFlashArc(charWorldX, GROUND_Y - 12, 95, 76, '#ef4444', 3);
          spawnSparks(charWorldX, GROUND_Y - 6, '#facc15', 22, 5.4);
          spawnSparks(charWorldX, GROUND_Y - 6, '#ef4444', 14, 4.6);
          spawnSparks(charWorldX, GROUND_Y - 6, '#fef08a', 10, 3.8);
        }
        const recoilX = hitRecoilTimer > 0 ? -Math.sin((hitRecoilTimer / 18) * Math.PI) * 14 : 0;
        const footY = GROUND_Y - ped.elev;
        const shadowOffsetY = Math.max(0, ped.elev - ped.surfaceElev);
        const outfit = getCurrentOutfit(scrollX);
        const isMoving = Math.abs(speed) > 0.35;
        const blink = frame % 185 < 6;
        let sadness = 0;
        if (scrollX >= GATE_XS[0] && scrollX < GATE5_X) {
          sadness = 5 - getCurrentHearts(scrollX);
        }

        // Holographic Data-Engineer Upgrade Aura & Back-Half Beam behind Samaresh
        if (dePortalAnimTimer > 0) {
          const pAlpha = clamp01(dePortalAnimTimer / 45);
          const colW = 78 + Math.sin(frame * 0.25) * 6;
          ctx.save();
          const beamGrad = ctx.createLinearGradient(charScreenX - colW / 2, 0, charScreenX + colW / 2, 0);
          beamGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
          beamGrad.addColorStop(0.5, `rgba(34, 211, 238, ${0.34 * pAlpha})`);
          beamGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.fillStyle = beamGrad;
          ctx.fillRect(charScreenX - colW / 2, footY - 224, colW, 228);
          ctx.restore();
        }

        // Draw Samaresh (hit-blink briefly during recoil; glitchy between 4th rejection and cracking Gate 05)
        const isGlitchy = !isReplaying && charWorldX >= GATE_XS[3] && charWorldX < GATE5_X;
        const mascotOpts = {
          isMoving,
          inAir: ped.inAir,
          jumpVel: ped.jumpVel,
          landSquash: ped.landSquash,
          crouchAmt: ped.crouchAmt,
          isGradJump: ped.isGradJump,
          shadowOffsetY,
          dir: facing,
          blink,
          sadness,
        };

        // Snapshot Speedster afterimage echoes along the YR 4 Flash leap
        if (!isReplaying && ped.isGradJump && Math.abs(charWorldX - lastFlashGhostWx) >= 22) {
          lastFlashGhostWx = charWorldX;
          flashAfterimages.push({
            wx: charWorldX,
            footY,
            u,
            outfit,
            opts: { ...mascotOpts, noShadow: true, noFX: true },
            life: 1.0,
          });
          if (flashAfterimages.length > 6) flashAfterimages.shift();
        }

        // Render Speed Force crackling lightning wake behind Samaresh
        if (flashTrailPoints.length > 1) {
          const decayRate = ped.isGradJump ? 0.022 : 0.075;
          for (let i = flashTrailPoints.length - 1; i >= 0; i--) {
            flashTrailPoints[i].life -= decayRate;
            if (flashTrailPoints[i].life <= 0) flashTrailPoints.splice(i, 1);
          }

          if (flashTrailPoints.length > 1) {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            // 3 parallel Speed Force lightning streams (head, chest, boots)
            const ribbonOffsets = [
              { yOff: -112, amp: 10, outer: 'rgba(239, 68, 68, 0.5)', mid: '#facc15', core: '#fef9c3', w: 2.2 },
              { yOff: -65, amp: 13, outer: 'rgba(239, 68, 68, 0.58)', mid: '#fbbf24', core: '#ffffff', w: 2.8 },
              { yOff: -18, amp: 9, outer: 'rgba(249, 115, 22, 0.52)', mid: '#facc15', core: '#fef08a', w: 2.2 },
            ];
            ribbonOffsets.forEach((rb, rIdx) => {
              const buildPath = () => {
                ctx.beginPath();
                for (let i = 0; i < flashTrailPoints.length; i++) {
                  const pt = flashTrailPoints[i];
                  const sx = pt.x - camX;
                  const tNorm = i / (flashTrailPoints.length - 1);
                  const jitter =
                    i === flashTrailPoints.length - 1
                      ? 0
                      : Math.sin(frame * 1.35 + i * 2.7 + rIdx * 4.1) * rb.amp * (1 - tNorm * 0.45);
                  const sy = pt.footY + rb.yOff + jitter;
                  if (i === 0) ctx.moveTo(sx, sy);
                  else ctx.lineTo(sx, sy);
                }
              };
              const tailAlpha = clamp01(flashTrailPoints[flashTrailPoints.length - 1].life);
              ctx.globalAlpha = tailAlpha * 0.92;
              buildPath();
              ctx.strokeStyle = rb.outer;
              ctx.lineWidth = rb.w * 3.0;
              ctx.stroke();

              buildPath();
              ctx.strokeStyle = rb.mid;
              ctx.lineWidth = rb.w * 1.35;
              ctx.stroke();

              buildPath();
              ctx.strokeStyle = rb.core;
              ctx.lineWidth = Math.max(0.9, rb.w * 0.5);
              ctx.stroke();
            });
            ctx.restore();
          }
        }

        // Render translucent crimson-and-gold Flash speedster afterimages
        for (let i = flashAfterimages.length - 1; i >= 0; i--) {
          const gh = flashAfterimages[i];
          gh.life -= ped.isGradJump ? 0.042 : 0.075;
          if (gh.life <= 0) {
            flashAfterimages.splice(i, 1);
            continue;
          }
          const cxOff = 138;
          const cyOff = 248;
          flashGhostCtx.clearRect(0, 0, 276, 276);
          drawMascot(cxOff, cyOff, gh.u, gh.outfit, gh.opts, flashGhostCtx);
          flashGhostCtx.save();
          flashGhostCtx.globalCompositeOperation = 'source-atop';
          // Older echoes shift deeper Speed Force crimson; newer echoes gleam golden-amber
          flashGhostCtx.fillStyle = gh.life > 0.55 ? 'rgba(250, 204, 21, 0.56)' : 'rgba(239, 68, 68, 0.62)';
          flashGhostCtx.fillRect(0, 0, 276, 276);
          flashGhostCtx.restore();

          ctx.save();
          ctx.globalAlpha = clamp01(gh.life) * 0.46;
          ctx.drawImage(flashGhostCanvas, gh.wx - camX - cxOff, gh.footY - cyOff);
          ctx.restore();
        }

        // Electric Speed Force kinetic aura behind Samaresh during the YR 4 leap
        if (!isReplaying && ped.isGradJump) {
          ctx.save();
          const auraGrad = ctx.createRadialGradient(charScreenX, footY - 70, 12, charScreenX, footY - 70, 114);
          auraGrad.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
          auraGrad.addColorStop(0.48, 'rgba(239, 68, 68, 0.24)');
          auraGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.arc(charScreenX, footY - 70, 114, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (hitRecoilTimer === 0 || Math.floor(hitRecoilTimer / 3) % 2 === 0) {
          if (isGlitchy) {
            // Render Samaresh cleanly onto offscreen buffer so all glitching happens INSIDE the mascot itself
            const cxOff = 138;
            const cyOff = 248;
            const burst = (frame % 21) < 9 || (frame % 13) === 0;
            if (burst && frame - lastGlitchSfxFrame >= 20) {
              lastGlitchSfxFrame = frame;
              SFX.glitch();
            }
            const drawX = charScreenX + recoilX;

            // 1. Ground contact shadow stays anchored cleanly on the street
            const airShrink = Math.max(0.32, 1 - shadowOffsetY / 270);
            ctx.fillStyle = `rgba(2, 6, 23, ${0.44 * airShrink})`;
            ctx.beginPath();
            ctx.ellipse(drawX, footY + 1.5 + shadowOffsetY, 5.8 * u * airShrink, 1.3 * u * airShrink, 0, 0, Math.PI * 2);
            ctx.fill();

            // 2. Draw base mascot into offscreen glitchCanvas
            glitchCtx.clearRect(0, 0, 276, 276);
            drawMascot(cxOff, cyOff, u, outfit, { ...mascotOpts, noShadow: true }, glitchCtx);

            // 3. Apply internal pixel-corruption bands & scanline flicker STRICTLY INSIDE the mascot silhouette
            glitchCtx.save();
            glitchCtx.globalCompositeOperation = 'source-atop';
            // Subtle dark CRT interlace lines inside his body
            glitchCtx.fillStyle = burst ? 'rgba(2, 6, 23, 0.28)' : 'rgba(2, 6, 23, 0.14)';
            for (let sy = 44; sy < 256; sy += 4) {
              glitchCtx.fillRect(0, sy, 276, 1.5);
            }
            // Internal digital corruption blocks clipped to mascot body
            const corruptCount = burst ? 7 : 3;
            for (let c = 0; c < corruptCount; c++) {
              const cy = 68 + ((frame * 17 + c * 29) % 172);
              const ch = 2 + ((frame + c * 3) % 5);
              glitchCtx.fillStyle =
                c % 3 === 0
                  ? 'rgba(244, 63, 94, 0.65)'
                  : c % 3 === 1
                  ? 'rgba(34, 211, 238, 0.65)'
                  : 'rgba(248, 250, 252, 0.55)';
              glitchCtx.fillRect(62 + ((frame * 7 + c * 19) % 86), cy, 30 + ((c * 13) % 48), ch);
            }
            glitchCtx.restore();

            // 4. Create subtle cyan & magenta channel splits strictly from the mascot silhouette
            const splitPx = burst ? 3.5 + (frame % 3) : 1.5;
            [
              { col: '#22d3ee', dx: -splitPx, alpha: burst ? 0.45 : 0.2 },
              { col: '#f43f5e', dx: splitPx, alpha: burst ? 0.45 : 0.2 },
            ].forEach((ch) => {
              glitchTintCtx.clearRect(0, 0, 276, 276);
              glitchTintCtx.drawImage(glitchCanvas, 0, 0);
              glitchTintCtx.globalCompositeOperation = 'source-in';
              glitchTintCtx.fillStyle = ch.col;
              glitchTintCtx.fillRect(0, 0, 276, 276);
              glitchTintCtx.globalCompositeOperation = 'source-over';
              ctx.save();
              ctx.globalAlpha = ch.alpha;
              ctx.drawImage(glitchTintCanvas, drawX - cxOff + ch.dx, footY - cyOff);
              ctx.restore();
            });

            // 5. Draw horizontally displaced body slices of the mascot himself (true in-mascot tearing!)
            const sliceBands = [36, 68, 94, 120, 146, 172, 198, 224, 258];
            for (let s = 0; s < sliceBands.length - 1; s++) {
              const y0 = sliceBands[s];
              const sh = sliceBands[s + 1] - y0;
              const tearHash = (frame * 5 + s * 11) % 7;
              let dx = 0;
              if (burst && tearHash < 3) {
                dx = (s % 2 === 0 ? 1 : -1) * (3 + ((frame * 3 + s * 7) % 8));
              } else if (!burst && tearHash === 0) {
                dx = (s % 2 === 0 ? 1 : -1) * 2;
              }
              // Brief single-slice signal drop on peak glitch frames
              const dropSlice = burst && (frame % 17 === 0) && s === (frame % 6);
              if (dropSlice) continue;
              ctx.drawImage(glitchCanvas, 0, y0, 276, sh, drawX - cxOff + dx, footY - cyOff + y0, 276, sh);
            }
          } else {
            drawMascot(charScreenX + recoilX, footY, u, outfit, mascotOpts);
          }
        }

        // Foreground Speed Force kinetic streaks & crackling boot lightning during YR 4 leap
        if (!isReplaying && ped.isGradJump) {
          ctx.save();
          // Crisp tangential speed lines whipping past Samaresh
          for (let s = 0; s < 5; s++) {
            const sy = footY - 12 - s * 22 + Math.sin(frame * 0.5 + s * 2.1) * 5;
            const len = 34 + ((frame * 9 + s * 23) % 44);
            const sx = charScreenX - facing * (12 + ((frame * 7 + s * 17) % 34));
            const grad = ctx.createLinearGradient(sx, sy, sx - facing * len, sy);
            grad.addColorStop(0, s % 2 === 0 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(239, 68, 68, 0.72)');
            grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = s % 2 === 0 ? 2.2 : 1.5;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - facing * len, sy);
            ctx.stroke();
          }

          // Miniature crackling Speed Force bolt looping around his boots/torso
          ctx.strokeStyle = 'rgba(254, 249, 195, 0.92)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const ang = frame * 0.45 + k * 1.15;
            const bx = charScreenX + Math.cos(ang) * (20 + (k % 2) * 10);
            const by = footY - 16 - k * 19 + Math.sin(frame * 0.9 + k) * 6;
            if (k === 0) ctx.moveTo(bx, by);
            else ctx.lineTo(bx, by);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Render & decay Speed Force branching lightning arcs (crouch charge, takeoff, mid-air, touchdown)
        if (flashLightningArcs.length > 0) {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let i = flashLightningArcs.length - 1; i >= 0; i--) {
            const arc = flashLightningArcs[i];
            arc.life -= arc.decay;
            if (arc.life <= 0) {
              flashLightningArcs.splice(i, 1);
              continue;
            }
            const alpha = clamp01(arc.life);
            const traceArc = () => {
              ctx.beginPath();
              ctx.moveTo(arc.pts[0].x - camX, arc.pts[0].y);
              for (let p = 1; p < arc.pts.length; p++) {
                ctx.lineTo(arc.pts[p].x - camX, arc.pts[p].y);
              }
            };
            ctx.globalAlpha = alpha * 0.42;
            ctx.strokeStyle = arc.col;
            ctx.lineWidth = arc.lw * 3.1;
            traceArc();
            ctx.stroke();

            ctx.globalAlpha = alpha * 0.9;
            ctx.strokeStyle = arc.col;
            ctx.lineWidth = arc.lw * 1.2;
            traceArc();
            ctx.stroke();

            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(0.8, arc.lw * 0.45);
            traceArc();
            ctx.stroke();
          }
          ctx.restore();
        }

        // Foreground Holographic Compiler Scan Ring + 3 Converging Orbital Data Rings during DE Transition
        if (dePortalAnimTimer > 0) {
          const prog = 1 - dePortalAnimTimer / 115; // 0 -> 1
          const pAlpha = clamp01(dePortalAnimTimer / 35);
          const bodyMidY = footY - 72;
          const scanRingY = footY - (1 - Math.abs(Math.cos(prog * Math.PI * 1.5))) * 152;

          ctx.save();
          // Vertical laser compilation ring sweeping across Samaresh
          ctx.strokeStyle = `rgba(103, 232, 249, ${0.9 * pAlpha})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(charScreenX, scanRingY, 42, 10, 0, 0, Math.PI * 2);
          ctx.stroke();

          // 3 converging tilted orbital rings locking onto his Architect form
          const ringSpecs = [
            { col: '#22d3ee', tilt: 0.35, spd: 0.11, rScale: 1.0 },
            { col: '#34d399', tilt: -0.38, spd: -0.09, rScale: 0.88 },
            { col: '#facc15', tilt: 0.14, spd: 0.14, rScale: 0.74 },
          ];
          ringSpecs.forEach((rs, idx) => {
            const rad = (66 - prog * 20) * rs.rScale;
            ctx.save();
            ctx.translate(charScreenX, bodyMidY);
            ctx.rotate(rs.tilt + Math.sin(frame * 0.04 + idx) * 0.15);
            ctx.strokeStyle = rs.col;
            ctx.globalAlpha = 0.72 * pAlpha;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(0, 0, Math.max(18, rad), Math.max(6, rad * 0.3), 0, 0, Math.PI * 2);
            ctx.stroke();

            // Orbiting bright data node on each ring
            const dotAng = frame * rs.spd + idx * 2.1;
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = pAlpha;
            ctx.beginPath();
            ctx.arc(Math.cos(dotAng) * Math.max(18, rad), Math.sin(dotAng) * Math.max(6, rad * 0.3), 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
          ctx.restore();
        }

        // Escalating Level 02 Storm Rain & Dark Vignette (+ Thunderstorm intensity after 3rd rejection)
        const stormAmt = smoothstep(4520, 5850, scrollX) * (1 - smoothstep(GATE5_X - 20, GATE5_X + 260, scrollX));
        const thunderAmt =
          smoothstep(GATE_XS[2] - 40, GATE_XS[2] + 90, scrollX) *
          (1 - smoothstep(GATE5_X - 20, GATE5_X + 220, scrollX));

        if (thunderAmt > 0.35 && !isReplaying) {
          thunderNextTimer--;
          if (thunderNextTimer <= 0) {
            spawnLightningBolt(Math.random() > 0.45);
            thunderNextTimer = 95 + Math.floor(Math.random() * 110);
          }
        } else if (thunderAmt <= 0.01) {
          thunderNextTimer = 16;
        }

        if (stormAmt > 0.01) {
          ctx.save();
          const rainSpdMul = 1 + thunderAmt * 0.48;
          const rainTilt = 0.28 + thunderAmt * 0.14;
          ctx.strokeStyle = `rgba(165, 212, 255, ${stormAmt * (0.34 + thunderAmt * 0.24)})`;
          ctx.lineWidth = 1.4 + thunderAmt * 0.45;
          ctx.beginPath();
          STORM_RAIN.forEach((r) => {
            r.y += r.spd * rainSpdMul;
            r.x -= r.spd * rainSpdMul * rainTilt;
            if (r.y > GROUND_Y) {
              r.y = -20;
              r.x = Math.random() * (W + 260);
            }
            if (r.x < -40) r.x = W + 40;
            const dLen = r.len * (1 + thunderAmt * 0.35);
            ctx.moveTo(r.x, r.y);
            ctx.lineTo(r.x - dLen * rainTilt, r.y + dLen);
          });
          ctx.stroke();

          // Subtle raindrop pavement splashes during the post-3rd-rejection thunderstorm
          if (thunderAmt > 0.15) {
            ctx.strokeStyle = `rgba(186, 230, 253, ${thunderAmt * 0.32})`;
            ctx.lineWidth = 1.1;
            for (let sp = 0; sp < 10; sp++) {
              const sx = ((sp * 173 + frame * 11) % W);
              const sr = 2 + ((frame + sp * 5) % 9) * 0.75;
              ctx.beginPath();
              ctx.ellipse(sx, GROUND_Y + 2, sr, sr * 0.28, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.72);
          vig.addColorStop(0, 'rgba(0,0,0,0)');
          vig.addColorStop(1, `rgba(2, 6, 18, ${stormAmt * (0.55 + thunderAmt * 0.14)})`);
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }

        // Shatter shards (Gate 05)
        for (let i = shatterShards.length - 1; i >= 0; i--) {
          const sh = shatterShards[i];
          sh.x += sh.vx;
          sh.y += sh.vy;
          sh.vy += 0.28;
          sh.rot += sh.vrot;
          sh.life -= 0.016;
          if (sh.life <= 0) {
            shatterShards.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = clamp01(sh.life);
          ctx.translate(sh.x - camX, sh.y);
          ctx.rotate(sh.rot);
          ctx.fillStyle = sh.col;
          ctx.fillRect(-sh.w / 2, -sh.h / 2, sh.w, sh.h);
          ctx.restore();
        }

        // Shockwave rings
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.r += (sw.maxR - sw.r) * 0.14;
          sw.life -= 0.045;
          if (sw.life <= 0) {
            shockwaves.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = clamp01(sw.life);
          ctx.strokeStyle = sw.col;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sw.x - camX, sw.y, sw.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Sparks
        for (let i = fxParticles.length - 1; i >= 0; i--) {
          const p = fxParticles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.15;
          p.life -= p.decay;
          if (p.life <= 0) {
            fxParticles.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = clamp01(p.life);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - camX, p.y, p.size, p.size);
          ctx.restore();
        }

        // Floating canvas callout popups
        for (let i = floatingPopups.length - 1; i >= 0; i--) {
          const fp = floatingPopups[i];
          fp.y -= 0.85;
          fp.life -= 0.016;
          if (fp.life <= 0) {
            floatingPopups.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = clamp01(fp.life);
          ctx.textAlign = 'center';
          ctx.font = `800 12px ${FONT_DISPLAY}`;
          ctx.fillStyle = '#020617';
          ctx.fillText(fp.text, fp.x - camX + 2, fp.y + 2);
          ctx.fillStyle = fp.col;
          ctx.fillText(fp.text, fp.x - camX, fp.y);
          ctx.textAlign = 'left';
          ctx.restore();
        }

        // Screen flash overlay
        if (screenFlash.alpha > 0.01) {
          ctx.fillStyle = screenFlash.color;
          ctx.globalAlpha = screenFlash.alpha;
          ctx.fillRect(0, 0, W, H);
          ctx.globalAlpha = 1;
          screenFlash.alpha *= 0.86;
        }

        // Decay impact & animation timers
        for (let i = 0; i < 4; i++) {
          if (gateImpactTimers[i] > 0) gateImpactTimers[i]--;
        }
        if (hitRecoilTimer > 0) hitRecoilTimer--;
        if (gate5AnimTimer > 0) gate5AnimTimer--;
        if (dePortalAnimTimer > 0) dePortalAnimTimer--;
        if (screenShake > 0.2) screenShake *= 0.84;
        else screenShake = 0;
      }

      /* ---------------------------------------------------------
         13. HUD, STAGE JUMP BUTTONS, DIALOGUE & BANNERS
         --------------------------------------------------------- */
      const heroOverlay = document.getElementById('hero-overlay');
      const topHud = document.getElementById('top-hud');
      const bottomHud = document.getElementById('bottom-hud');
      const phaseDialogue = document.getElementById('phase-dialogue');
      const dialogueMoodEl = document.getElementById('dialogue-mood');
      const dialogueTypedEl = document.getElementById('dialogue-typed');
      const levelBanner = document.getElementById('level-banner');
      const bannerSub = document.getElementById('banner-sub');
      const bannerTitle = document.getElementById('banner-title');
      const hudLevelCard = document.getElementById('hud-level-card');
      const hudLevelSub = document.getElementById('hud-level-sub');
      const hudLevelTitle = document.getElementById('hud-level-title');
      const hudHearts = document.getElementById('hud-hearts');
      const finaleCard = document.getElementById('finale-card');
      let levelCardAnimTimeout = null;
      const stageBtnsWrap = document.getElementById('stage-btns');
      const stageBtnEls = [];
      STAGES.forEach((st) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'stage-btn';
        b.textContent = String(st.idx);
        b.title = st.title;
        b.addEventListener('click', () => {
          SFX.tick(760);
          isReplaying = false;
          targetScrollX = st.x;
        });
        stageBtnsWrap.appendChild(b);
        stageBtnEls.push(b);
      });

      document.getElementById('skills-total').textContent = String(TOTAL_SKILLS);

      let lastHeartsDrawn = -1;
      function renderHearts(count) {
        if (count === lastHeartsDrawn) return;
        lastHeartsDrawn = count;
        let html = '';
        for (let i = 0; i < 5; i++) {
          const full = i < count;
          html += `<span style="color:${full ? '#f43f5e' : '#334155'};font-size:13px;line-height:1;text-shadow:${full ? '0 0 8px rgba(244,63,94,0.6)' : 'none'};">♥</span>`;
        }
        hudHearts.innerHTML = html;
      }

      function showLevelBanner(sub, title) {
        SFX.levelBanner();
        bannerSub.textContent = sub;
        bannerTitle.textContent = title;
        levelBanner.classList.remove('show');
        void levelBanner.offsetWidth; // Restart horizontal laser-shutter cleanly
        levelBanner.classList.add('show');
        clearTimeout(bannerTimeout);
        bannerTimeout = setTimeout(() => {
          levelBanner.classList.remove('show');
        }, 1500);
      }

      function updateUI() {
        // Smooth Hero overlay fade out on opening scroll (keep overlay passthrough so canvas touch swipes work)
        const heroOpacity = clamp01(1 - scrollX / 480);
        heroOverlay.style.opacity = String(heroOpacity);
        heroOverlay.style.visibility = heroOpacity > 0.02 ? 'visible' : 'hidden';

        const level1Started = scrollX >= STAGES[1].x - 160;
        const inGame = scrollX > 420;
        topHud.classList.toggle('visible', level1Started);
        bottomHud.classList.toggle('visible', inGame);

        renderHearts(getCurrentHearts(scrollX));

        // Active Stage resolution
        let curStage = STAGES[0];
        for (let i = STAGES.length - 1; i >= 0; i--) {
          if (scrollX >= STAGES[i].x - 160) {
            curStage = STAGES[i];
            break;
          }
        }

        if (curStage.idx !== activeStageIdx) {
          activeStageIdx = curStage.idx;
          stageBtnEls.forEach((btn, idx) => btn.classList.toggle('active', idx === activeStageIdx));

          if (curStage.idx < 1) {
            // Hide top-left level card completely until Level 01
            hudLevelCard.classList.add('level-hidden');
            hudLevelCard.classList.remove('level-changing');
          } else {
            hudLevelSub.textContent = curStage.sub;
            hudLevelTitle.textContent = curStage.title;
            hudLevelCard.classList.remove('level-hidden');
            hudLevelCard.classList.remove('level-changing');
            void hudLevelCard.offsetWidth; // Retrigger sweep & text-swap animation
            hudLevelCard.classList.add('level-changing');
            clearTimeout(levelCardAnimTimeout);
            levelCardAnimTimeout = setTimeout(() => {
              hudLevelCard.classList.remove('level-changing');
            }, 680);
          }

          if (curStage.banner && !isReplaying && bootDone) {
            showLevelBanner(curStage.sub, curStage.title);
          }
        }

        // Phase Typewriter Dialogue (no text during Home or Rewind)
        let beat = null;
        if (!isReplaying && scrollX >= 1850) {
          for (let i = 0; i < DIALOGUE_BEATS.length; i++) {
            if (scrollX >= DIALOGUE_BEATS[i].minX && scrollX < DIALOGUE_BEATS[i].maxX) {
              beat = DIALOGUE_BEATS[i];
              break;
            }
          }
        }

        if (beat) {
          phaseDialogue.classList.add('visible');
          const key = beat.minX + ':' + beat.mood;
          if (key !== activeDialogueKey) {
            activeDialogueKey = key;
            dialogueMoodEl.textContent = beat.mood;
            dialogueFullText = beat.text;
            dialogueShownChars = 0;
            dialogueTypedEl.textContent = '';
          }
          dialogueTick++;
          if (dialogueShownChars < dialogueFullText.length && dialogueTick % 2 === 0) {
            dialogueShownChars = Math.min(dialogueFullText.length, dialogueShownChars + 2);
            dialogueTypedEl.textContent = dialogueFullText.slice(0, dialogueShownChars);
          }
        } else {
          phaseDialogue.classList.remove('visible');
          activeDialogueKey = '';
        }

        // Finale Connect Card at the end of the world
        finaleCard.classList.toggle('show', !isReplaying && scrollX >= 15820);
      }

      /* ---------------------------------------------------------
         14. BOOT SPLASH, CHOREOGRAPHED HOME REVEAL & 8x REPLAY RESET
         --------------------------------------------------------- */
      const {
  hideBootSplash,
  runHomeRevealAnimation,
  startBootSequence,
} = createBootAndHero({
  onBootComplete() {
    bootDone = true;
  },
});

function resetSkillsInventory() {
        collectedSkills.clear();
        arsenalUnlocked.clear();
        shuffleArsenalOrder();
        WORLD_SKILLS.forEach((s) => {
          s.collected = false;
        });
        document.getElementById('skills-count').textContent = '0';
        document.getElementById('inv-chips').innerHTML = '';
        skillPickups.length = 0;
        flyingBadges.length = 0;
      }

      function resetJourneyTriggers() {
        gate5BurstDone = false;
        dePortalBurstDone = false;
        seleniumRunStarted = false;
        seleniumProgress = 0;
        seleniumPassPlayed = false;
        lastRewindYr = -1;
        prevInAir = false;
        cloudOptTriggered = false;
        prevCloudOptTriggered = false;
        cloudOptProgress = 0;
        wellsFargoEntered = false;
        yr4LandingDustDone = false;
        for (let i = 0; i < 4; i++) {
          rejectedGatesDone[i] = false;
          gateImpactTimers[i] = 0;
        }
        shatterShards.length = 0;
        shockwaves.length = 0;
        floatingPopups.length = 0;
        portalDataMotes.length = 0;
        lightningBolts.length = 0;
        flashAfterimages.length = 0;
        flashLightningArcs.length = 0;
        flashTrailPoints.length = 0;
        lastFlashGhostWx = -9999;
        thunderNextTimer = 0;
        thunderSkyFlash = 0;
        hitRecoilTimer = 0;
        gate5AnimTimer = 0;
        dePortalAnimTimer = 0;
        activeStageIdx = -1;
        activeDialogueKey = '';
        hudLevelCard.classList.add('level-hidden');
        hudLevelCard.classList.remove('level-changing');
      }

      // Skip loading splash on replay — directly play Home screen animation
      function replayInitialHomeAnimation() {
        isReplaying = false;
        scrollX = 0;
        prevScrollX = 0;
        targetScrollX = 0;
        facing = 1;
        walkCycle = 0;
        resetJourneyTriggers();
        resetSkillsInventory();
        hideBootSplash();
        bootDone = true;
        runHomeRevealAnimation();
      }

      /* ---------------------------------------------------------
         15. INPUT HANDLERS, MODALS, CRT & REPLAY (8x)
         --------------------------------------------------------- */
      const cvModal = document.getElementById('cv-modal');
      const crtOverlay = document.getElementById('crt-overlay');

      function isCvOpen() {
        return !cvModal.classList.contains('hidden');
      }

      function openCv() {
        SFX.tick(820);
        cvModal.classList.remove('hidden');
        cvModal.classList.add('flex');
      }

      function closeCv() {
        SFX.tick(520);
        cvModal.classList.add('hidden');
        cvModal.classList.remove('flex');
      }

      function toggleCrt() {
        SFX.tick(640);
        crtOverlay.classList.toggle('active');
      }

      function toggleSfx() {
  const enabled = toggleSfxState();
  ['hero-sfx-btn', 'hud-sfx-btn'].forEach((id) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.textContent = enabled ? 'SFX: ON' : 'SFX: OFF';
    btn.classList.toggle('border-emerald-400', enabled);
    btn.classList.toggle('text-emerald-300', enabled);
    btn.classList.toggle('border-slate-600', !enabled);
    btn.classList.toggle('text-slate-400', !enabled);
  });
}

['hero-cv-btn', 'hud-cv-btn', 'finale-cv-btn'].forEach((id) => {
        document.getElementById(id).addEventListener('click', openCv);
      });
      document.getElementById('close-cv-btn').addEventListener('click', closeCv);
      cvModal.addEventListener('click', (e) => {
        if (e.target === cvModal) closeCv();
      });

      ['hero-crt-btn', 'hud-crt-btn'].forEach((id) => {
        document.getElementById(id).addEventListener('click', toggleCrt);
      });

      ['hero-sfx-btn', 'hud-sfx-btn'].forEach((id) => {
        document.getElementById(id).addEventListener('click', toggleSfx);
      });

      document.getElementById('copy-email-btn').addEventListener('click', copyEmail);
      document.getElementById('cv-copy-email').addEventListener('click', copyEmail);

      document.getElementById('skip-wf-btn').addEventListener('click', () => {
        SFX.tick(780);
        isReplaying = false;
        targetScrollX = 11380;
      });

      // 8x Speed Reverse Replay -> Directly plays Home Reveal Animation
      document.getElementById('replay-btn').addEventListener('click', () => {
        SFX.replaySweep();
        finaleCard.classList.remove('show');
        levelBanner.classList.remove('show');
        resetSkillsInventory();
        resetJourneyTriggers();
        isReplaying = true;
      });

      // Smooth Scroll Wheel
      window.addEventListener(
        'wheel',
        (e) => {
          if (!bootDone || isCvOpen() || isReplaying) return;
          e.preventDefault();
          const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
          targetScrollX = Math.max(0, Math.min(WORLD_END, targetScrollX + delta * 1.15));
        },
        { passive: false }
      );

      // Keyboard Arrow / WASD Scroll
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isCvOpen()) {
          closeCv();
          return;
        }
        if (!bootDone || isCvOpen() || isReplaying) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'd' || e.key === 'D') keys.right = true;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'A') keys.left = true;
      });
      window.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'd' || e.key === 'D') keys.right = false;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'A') keys.left = false;
      });

      // Touch Swipe Support (Vertical & Horizontal)
      let touchLastX = null;
      let touchLastY = null;
      window.addEventListener(
        'touchstart',
        (e) => {
          if (!bootDone || isCvOpen() || isReplaying) return;
          if (e.target && e.target.closest && e.target.closest('button, a, #cv-modal, .inv-bar')) return;
          if (e.touches.length === 1) {
            touchLastX = e.touches[0].clientX;
            touchLastY = e.touches[0].clientY;
          }
        },
        { passive: true }
      );
      window.addEventListener(
        'touchmove',
        (e) => {
          if (!bootDone || isCvOpen() || isReplaying) return;
          if (touchLastX !== null && e.touches.length === 1) {
            const dx = touchLastX - e.touches[0].clientX;
            const dy = touchLastY - e.touches[0].clientY;
            touchLastX = e.touches[0].clientX;
            touchLastY = e.touches[0].clientY;
            const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
            targetScrollX = Math.max(0, Math.min(WORLD_END, targetScrollX + d * 2.1));
          }
        },
        { passive: true }
      );
      window.addEventListener('touchend', () => {
        touchLastX = null;
        touchLastY = null;
      });

      /* ---------------------------------------------------------
         16. MAIN 60FPS ANIMATION LOOP
         --------------------------------------------------------- */
      function loop() {
        frame++;

        // Animate blinking mascot on Boot Splash while visible
        if (!bootDone) {
          bootMCtx.clearRect(0, 0, bootMascotCanvas.width, bootMascotCanvas.height);
          drawMascot(
            bootMascotCanvas.width / 2,
            bootMascotCanvas.height - 16,
            6.9,
            'corporate',
            { isMoving: false, blink: frame % 120 < 6, noFX: true },
            bootMCtx
          );
        }

        prevScrollX = scrollX;
        if (isReplaying) {
          // 8x speed reverse playback + synchronized 8x milestone audio
          scrollX = Math.max(0, scrollX - 168);
          targetScrollX = scrollX;
          triggerReplay8xAudio(prevScrollX, scrollX, frame);
          if (scrollX <= 0) {
            SFX.replay8x('homeArrive');
            replayInitialHomeAnimation();
          }
        } else {
          if (keys.right) targetScrollX = Math.min(WORLD_END, targetScrollX + 18);
          if (keys.left) targetScrollX = Math.max(0, targetScrollX - 18);
          scrollX += (targetScrollX - scrollX) * 0.11;
          if (Math.abs(targetScrollX - scrollX) < 0.08) scrollX = targetScrollX;
        }

        const speed = scrollX - prevScrollX;
        if (Math.abs(speed) > 0.35) {
          facing = speed >= 0 ? 1 : -1;
          walkCycle += Math.min(0.42, Math.abs(speed) * 0.018);
          if (!isReplaying && !prevInAir) {
            const halfStep = Math.floor(walkCycle / Math.PI);
            if (halfStep !== lastStepHalfCycle) {
              lastStepHalfCycle = halfStep;
              SFX.step();
            }
          }
        } else {
          walkCycle *= 0.85;
        }

        const camX = Math.max(0, scrollX - W * 0.5);

        ctx.save();
        if (screenShake > 0.2) {
          ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
        }

        ctx.clearRect(-20, -20, W + 40, H + 40);
        drawSkyAndDataCenter(camX);
        drawWorldScenes(camX);
        drawGround(camX);
        drawCollectibleSkills(camX);
        drawArsenalBoard(camX);
        drawCharacterAndFX(camX, speed);

        ctx.restore();

        updateUI();
        requestAnimationFrame(loop);
      }

      export function bootPortfolio() {
  resize();
  hydrateSocialLinks();
  initAudio(true);
  startBootSequence();
  loop();
}
