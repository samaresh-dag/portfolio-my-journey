/**
 * Procedural Web Audio Synthesizer, Room Reverb & Milestone Fanfares.
 */
/* ---------------------------------------------------------
         2B. PROCEDURAL WEB AUDIO DATA-CENTER SOUND ENGINE
         --------------------------------------------------------- */
      let audioCtx = null;
      let masterGain = null;
      let dryGain = null;
      let wetGain = null;
      let reverbNode = null;
      let sfxEnabled = false;
      let audioJustUnlockedAt = 0;
      let noiseBuffer = null;
      const lastPlayedAt = {};

      // Build a silky short stereo room impulse response for studio-grade UI & sci-fi depth
      function createImpulseResponse(ac, duration = 0.55, decay = 3.2) {
        const len = Math.floor(ac.sampleRate * duration);
        const impulse = ac.createBuffer(2, len, ac.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const data = impulse.getChannelData(ch);
          let lp = 0;
          for (let i = 0; i < len; i++) {
            const env = Math.pow(1 - i / len, decay);
            const white = Math.random() * 2 - 1;
            // Gentle one-pole lowpass damping so reverb tail stays warm, never harsh
            lp = lp * 0.72 + white * 0.28;
            data[i] = lp * env;
          }
        }
        return impulse;
      }

      function initAudio(fromGesture = false) {
        if (!sfxEnabled) return null;
        try {
          if (!audioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            audioCtx = new AC();

            // Master warmth filter + smooth compressor bus
            const warmth = audioCtx.createBiquadFilter();
            warmth.type = 'lowshelf';
            warmth.frequency.value = 260;
            warmth.gain.value = 2.5;

            const highSmooth = audioCtx.createBiquadFilter();
            highSmooth.type = 'lowpass';
            highSmooth.frequency.value = 9200;

            const comp = audioCtx.createDynamicsCompressor();
            comp.threshold.value = -14;
            comp.knee.value = 18;
            comp.ratio.value = 4;
            comp.attack.value = 0.005;
            comp.release.value = 0.14;

            masterGain = audioCtx.createGain();
            masterGain.gain.value = 0.58;

            dryGain = audioCtx.createGain();
            dryGain.gain.value = 0.9;

            wetGain = audioCtx.createGain();
            wetGain.gain.value = 0.34;

            reverbNode = audioCtx.createConvolver();
            reverbNode.buffer = createImpulseResponse(audioCtx, 0.58, 3.0);

            dryGain.connect(warmth);
            reverbNode.connect(wetGain);
            wetGain.connect(warmth);
            warmth.connect(highSmooth);
            highSmooth.connect(masterGain);
            masterGain.connect(comp);
            comp.connect(audioCtx.destination);

            // Pre-build smooth white-noise buffer for filtered air sweeps & impacts
            const len = Math.floor(audioCtx.sampleRate * 0.75);
            noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          }
          if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
          }
          if (audioCtx.state === 'closed') return null;
          return audioCtx.state === 'running' || fromGesture ? audioCtx : null;
        } catch (err) {
          return null;
        }
      }

      // Eagerly unlock/resume Web Audio on any user gesture without interfering with the SFX button
      ['pointerdown', 'mousedown', 'keydown', 'click', 'touchstart', 'wheel'].forEach((evt) => {
        window.addEventListener(
          evt,
          () => {
            if (!sfxEnabled) return;
            const wasInactive = !audioCtx || audioCtx.state !== 'running';
            initAudio(true);
            if (wasInactive && evt !== 'wheel') {
              audioJustUnlockedAt = performance.now();
            }
          },
          { passive: true, capture: true }
        );
      });

      function canPlay(key, minGapMs) {
        const now = performance.now();
        if (lastPlayedAt[key] && now - lastPlayedAt[key] < minGapMs) return false;
        lastPlayedAt[key] = now;
        return true;
      }

      function routeOut(node, reverbSend = 0.25) {
        if (!dryGain || !reverbNode || !audioCtx) return;
        node.connect(dryGain);
        if (reverbSend > 0) {
          const send = audioCtx.createGain();
          send.gain.value = reverbSend;
          node.connect(send);
          send.connect(reverbNode);
        }
      }

      // Warm filtered oscillator voice with smooth ADSR envelope & optional reverb send
      function playTone(opts) {
        const ac = initAudio();
        if (!ac || !dryGain) return;
        const {
          f1 = 440,
          f2 = f1,
          dur = 0.18,
          type = 'sine',
          vol = 0.08,
          delay = 0,
          attack = 0.008,
          filterStart = 0,
          filterEnd = filterStart,
          q = 1.0,
          reverb = 0.25,
          detune = 0,
        } = opts;

        const now = ac.currentTime + delay;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type;
        osc.detune.setValueAtTime(detune, now);
        osc.frequency.setValueAtTime(Math.max(24, f1), now);
        if (f2 !== f1) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(24, f2), now + dur);
        }

        const atk = Math.min(attack, dur * 0.4);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + atk);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        if (filterStart > 0) {
          const flt = ac.createBiquadFilter();
          flt.type = 'lowpass';
          flt.Q.value = q;
          flt.frequency.setValueAtTime(Math.max(60, filterStart), now);
          if (filterEnd !== filterStart) {
            flt.frequency.exponentialRampToValueAtTime(Math.max(60, filterEnd), now + dur);
          }
          osc.connect(flt);
          flt.connect(gain);
        } else {
          osc.connect(gain);
        }

        routeOut(gain, reverb);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      }

      // Crystalline FM glass/bell voice (modern futuristic UI & milestone chimes)
      function playGlassBell(freq, dur = 0.34, vol = 0.07, delay = 0, reverb = 0.65, modRatio = 2.0) {
        const ac = initAudio();
        if (!ac || !dryGain) return;
        const now = ac.currentTime + delay;
        const carrier = ac.createOscillator();
        const mod = ac.createOscillator();
        const modGain = ac.createGain();
        const env = ac.createGain();

        carrier.type = 'sine';
        carrier.frequency.setValueAtTime(freq, now);

        mod.type = 'sine';
        mod.frequency.setValueAtTime(freq * modRatio, now);
        modGain.gain.setValueAtTime(freq * 0.75, now);
        modGain.gain.exponentialRampToValueAtTime(1, now + dur * 0.65);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(vol, now + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.connect(env);
        routeOut(env, reverb);

        carrier.start(now);
        mod.start(now);
        carrier.stop(now + dur + 0.03);
        mod.stop(now + dur + 0.03);
      }

      // Filtered noise texture for sleek air-whooshes, soft footsteps & crystal shatter
      function playNoise(opts) {
        const ac = initAudio();
        if (!ac || !dryGain || !noiseBuffer) return;
        const {
          dur = 0.14,
          vol = 0.05,
          filterType = 'bandpass',
          f1 = 1200,
          f2 = f1,
          q = 1.6,
          delay = 0,
          attack = 0.01,
          reverb = 0.25,
        } = opts;

        const now = ac.currentTime + delay;
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer;
        const flt = ac.createBiquadFilter();
        flt.type = filterType;
        flt.Q.value = q;
        flt.frequency.setValueAtTime(Math.max(50, f1), now);
        if (f2 !== f1) {
          flt.frequency.exponentialRampToValueAtTime(Math.max(50, f2), now + dur);
        }

        const gain = ac.createGain();
        const atk = Math.min(attack, dur * 0.35);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + atk);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(flt);
        flt.connect(gain);
        routeOut(gain, reverb);
        src.start(now);
        src.stop(now + dur + 0.03);
      }

      const SFX = {
        // Tactile modern glass-switch UI click
        tick(pitch = 720) {
          const jitter = 0.98 + Math.random() * 0.04;
          playTone({ f1: pitch * jitter, f2: pitch * 1.12 * jitter, dur: 0.045, type: 'sine', vol: 0.05, attack: 0.003, reverb: 0.25 });
          playNoise({ dur: 0.018, vol: 0.022, filterType: 'bandpass', f1: 2800, f2: 1800, q: 2.2, attack: 0.002, reverb: 0.1 });
        },

        // Sleek boot relay pulse rising softly across the 16 segments
        bootStep(idx) {
          const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
          const f = scale[idx % scale.length] * (idx >= 8 ? 1.5 : 1);
          playTone({ f1: f, f2: f * 1.01, dur: 0.075, type: 'sine', vol: 0.032, attack: 0.004, reverb: 0.4 });
        },

        // Warm Cmaj9 startup bloom when engine comes online
        bootReady() {
          const chord = [261.63, 329.63, 392.0, 493.88, 587.33];
          chord.forEach((f, i) => {
            playGlassBell(f, 0.55, 0.045, i * 0.045, 0.85, 2.0);
          });
          playTone({ f1: 130.81, f2: 130.81, dur: 0.65, type: 'triangle', vol: 0.06, attack: 0.04, filterStart: 420, reverb: 0.4 });
        },

        // Soft, organic damped footstep (subtle & rate-limited so it never grates)
        step() {
          if (!canPlay('step', 155)) return;
          const v = 0.92 + Math.random() * 0.16;
          playTone({ f1: 92 * v, f2: 46 * v, dur: 0.042, type: 'sine', vol: 0.022, attack: 0.003, filterStart: 220, reverb: 0.05 });
          playNoise({ dur: 0.028, vol: 0.011, filterType: 'lowpass', f1: 480 * v, f2: 180, q: 0.8, attack: 0.003, reverb: 0.05 });
        },

        // Tactile mechanical timecode detent click + warm golden resonance lock on 2019
        rewindYear(yr) {
          const norm = Math.max(0, Math.min(8, yr - 2019));
          const freq = 340 + norm * 42;
          playTone({ f1: freq, f2: freq * 0.78, dur: 0.065, type: 'triangle', vol: 0.045, attack: 0.003, filterStart: 1600, filterEnd: 650, reverb: 0.25 });
          playNoise({ dur: 0.035, vol: 0.02, filterType: 'bandpass', f1: 2400, f2: 1200, q: 3.2, attack: 0.002, reverb: 0.15 });
          if (yr === 2019) {
            playGlassBell(587.33, 0.42, 0.065, 0.03, 0.8, 2.0);
            playGlassBell(880.0, 0.52, 0.06, 0.09, 0.9, 2.0);
          }
        },

        // Cinematic horizontal laser-shutter air swipe + warm telemetry lock chord
        levelBanner() {
          if (!canPlay('banner', 320)) return;
          playNoise({ dur: 0.28, vol: 0.042, filterType: 'bandpass', f1: 520, f2: 2600, q: 2.0, attack: 0.04, reverb: 0.65 });
          playTone({ f1: 220, f2: 330, dur: 0.22, type: 'triangle', vol: 0.04, attack: 0.02, filterStart: 1100, filterEnd: 2200, reverb: 0.55 });
          playGlassBell(659.25, 0.42, 0.052, 0.04, 0.85, 2.0);
          playGlassBell(987.77, 0.5, 0.048, 0.1, 0.9, 2.0);
        },

        // Smooth aerodynamic spring-lift (with Flash Speed Force sonic launch on YR 4 leap)
        jump(isGrad = false) {
          if (!canPlay('jump', 120)) return;
          if (isGrad) {
            // Speed Force sonic boom & crackling lightning discharge
            playTone({ f1: 140, f2: 42, dur: 0.22, type: 'sine', vol: 0.11, attack: 0.004, reverb: 0.35 });
            playTone({ f1: 240, f2: 1180, dur: 0.28, type: 'sawtooth', vol: 0.036, attack: 0.006, filterStart: 1200, filterEnd: 4600, q: 1.8, reverb: 0.55 });
            playNoise({ dur: 0.28, vol: 0.068, filterType: 'bandpass', f1: 900, f2: 4200, q: 2.2, attack: 0.004, reverb: 0.55 });
            playNoise({ dur: 0.12, vol: 0.052, filterType: 'highpass', f1: 3200, f2: 1600, q: 1.1, delay: 0.03, attack: 0.002, reverb: 0.45 });
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playGlassBell(f, 0.34, 0.044, 0.02 + i * 0.035, 0.72));
          } else {
            playTone({ f1: 195, f2: 430, dur: 0.14, type: 'sine', vol: 0.052, attack: 0.008, reverb: 0.25 });
            playNoise({ dur: 0.09, vol: 0.018, filterType: 'bandpass', f1: 700, f2: 1600, q: 1.4, attack: 0.01, reverb: 0.2 });
          }
        },

        // Soft cushioned touchdown thump + Speed Force electric impact & graduation chord on YR 4 land
        land(isGrad = false) {
          if (!canPlay('land', 100)) return;
          playTone({ f1: 120, f2: 44, dur: 0.095, type: 'sine', vol: 0.065, attack: 0.004, filterStart: 280, reverb: 0.15 });
          playNoise({ dur: 0.055, vol: 0.022, filterType: 'lowpass', f1: 520, f2: 160, q: 0.9, attack: 0.003, reverb: 0.12 });
          if (isGrad) {
            playTone({ f1: 135, f2: 34, dur: 0.32, type: 'sine', vol: 0.125, attack: 0.004, reverb: 0.45 });
            playNoise({ dur: 0.18, vol: 0.055, filterType: 'highpass', f1: 2800, f2: 1100, q: 1.2, attack: 0.002, reverb: 0.55 });
            [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, i) => {
              playGlassBell(f, 0.62, 0.05, 0.02 + i * 0.045, 0.9, 2.0);
            });
          }
        },

        // Weighty cyber-security 403 barrier impact (deep sub thud + damped metallic deny tone — never shrill)
        reject(idx) {
          const base = idx >= 2 ? 124 : 146;
          // Deep sub-impact punch
          playTone({ f1: 130, f2: 38, dur: 0.24, type: 'sine', vol: 0.12, attack: 0.004, reverb: 0.25 });
          // Filtered minor-second denial pair
          playTone({ f1: base, f2: base * 0.88, dur: 0.22, type: 'triangle', vol: 0.075, attack: 0.006, filterStart: 950, filterEnd: 320, q: 2.2, reverb: 0.35 });
          playTone({ f1: base * 1.06, f2: base * 0.84, dur: 0.24, type: 'sawtooth', vol: 0.032, delay: 0.03, attack: 0.008, filterStart: 780, filterEnd: 240, q: 1.8, reverb: 0.35 });
          playNoise({ dur: 0.14, vol: 0.045, filterType: 'bandpass', f1: 920, f2: 260, q: 1.5, attack: 0.004, reverb: 0.25 });
        },

        // Subtle atmospheric digital micro-stutter during post-4th-rejection glitch
        glitch() {
          if (!canPlay('glitch', 340)) return;
          const f = 420 + Math.random() * 680;
          playTone({ f1: f, f2: f * (Math.random() > 0.5 ? 0.68 : 1.32), dur: 0.042, type: 'triangle', vol: 0.022, attack: 0.002, filterStart: 1500, reverb: 0.3 });
          playNoise({ dur: 0.038, vol: 0.016, filterType: 'bandpass', f1: 2200, f2: 1100, q: 3.0, attack: 0.002, reverb: 0.25 });
        },

        // Dramatic crystalline shatter + soaring emerald/gold breakthrough fanfare (Gate 05 Sabre)
        shatterBreakthrough() {
          // Deep barrier release sub-drop
          playTone({ f1: 150, f2: 42, dur: 0.3, type: 'sine', vol: 0.12, attack: 0.005, reverb: 0.35 });
          // Sparkling glass scatter burst
          playNoise({ dur: 0.26, vol: 0.072, filterType: 'highpass', f1: 2800, f2: 1400, q: 1.0, attack: 0.003, reverb: 0.6 });
          [2489, 3135, 2793, 3520].forEach((f, i) => {
            playGlassBell(f, 0.22, 0.028, i * 0.028, 0.75, 2.75);
          });
          // Uplifting major-9 breakthrough chord bloom
          [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
            playGlassBell(f, 0.68, 0.058, 0.06 + i * 0.055, 0.92, 2.0);
          });
        },

        // Ultra-clean damped terminal relay pulse as Selenium runs 0 -> 100%
        seleniumTick(p) {
          if (!canPlay('selTick', 95)) return;
          const f = 460 + p * 340;
          playTone({ f1: f, f2: f * 1.03, dur: 0.042, type: 'sine', vol: 0.024, attack: 0.003, reverb: 0.25 });
        },

        // Rewarding double glass-bell pass chime at 100%
        seleniumPass() {
          playGlassBell(659.25, 0.28, 0.06, 0, 0.6, 2.0);
          playGlassBell(987.77, 0.45, 0.068, 0.085, 0.8, 2.0);
        },

        // Futuristic holographic compiler phase-sweep + orbital harmonic lock-in (QA -> Data Engineer)
        portalUpgrade() {
          playNoise({ dur: 0.48, vol: 0.048, filterType: 'bandpass', f1: 380, f2: 3400, q: 2.8, attack: 0.06, reverb: 0.75 });
          playTone({ f1: 196, f2: 587.33, dur: 0.42, type: 'triangle', vol: 0.052, attack: 0.04, filterStart: 1200, filterEnd: 3200, reverb: 0.65 });
          [392.0, 493.88, 587.33, 783.99, 1174.66].forEach((f, i) => {
            playGlassBell(f, 0.6, 0.052, 0.08 + i * 0.055, 0.9, 2.0);
          });
        },

        // Silky magnetic pull whoosh when skill lifts off
        skillZip() {
          playTone({ f1: 360, f2: 880, dur: 0.13, type: 'sine', vol: 0.038, attack: 0.01, reverb: 0.35 });
          playNoise({ dur: 0.11, vol: 0.018, filterType: 'bandpass', f1: 1000, f2: 2600, q: 2.0, attack: 0.01, reverb: 0.3 });
        },

        // Sparkling pentatonic FM crystal chime on skill absorption
        skillCollect(count) {
          const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
          const root = scale[count % scale.length];
          playGlassBell(root, 0.32, 0.058, 0, 0.7, 2.0);
          playGlassBell(root * 1.5, 0.4, 0.042, 0.055, 0.85, 2.0);
        },

        // Velvety glass-marimba slot-in blip for randomized Arsenal board
        arsenalSlot(idx) {
          if (!canPlay('arsenal', 75)) return;
          const notes = [440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
          const f = notes[idx % notes.length] * (0.99 + Math.random() * 0.02);
          playGlassBell(f, 0.22, 0.038, 0, 0.65, 2.0);
        },

        // Soft celebratory firework thump + airy sparkle tail
        firework() {
          playTone({ f1: 110, f2: 42, dur: 0.16, type: 'sine', vol: 0.048, attack: 0.005, reverb: 0.55 });
          playNoise({ dur: 0.34, vol: 0.036, filterType: 'bandpass', f1: 1800, f2: 520, q: 1.2, delay: 0.02, attack: 0.01, reverb: 0.8 });
          playGlassBell(1046.5 + Math.random() * 520, 0.28, 0.022, 0.04, 0.85, 2.5);
        },

        // Smooth high-speed reverse tape spin-down on Replay (8x)
        replaySweep() {
          playNoise({ dur: 0.24, vol: 0.045, filterType: 'bandpass', f1: 2600, f2: 520, q: 2.2, attack: 0.02, reverb: 0.45 });
          playTone({ f1: 820, f2: 260, dur: 0.22, type: 'triangle', vol: 0.045, attack: 0.015, filterStart: 2000, filterEnd: 520, reverb: 0.4 });
        },

        // Triumphant achievement anthem as the Cloud Cost Optimizer achieves -30% GCP savings (D Major 9)
        cloudCostOptimize() {
          if (!canPlay('cloudOpt', 450)) return;
          // Crisp downward efficiency compression shimmer as compute spend drops
          playTone({ f1: 640, f2: 220, dur: 0.28, type: 'triangle', vol: 0.042, attack: 0.012, filterStart: 1900, filterEnd: 520, reverb: 0.45 });
          playNoise({ dur: 0.26, vol: 0.022, filterType: 'bandpass', f1: 2200, f2: 640, q: 2.0, attack: 0.02, reverb: 0.5 });

          // Lush detuned synth-brass achievement pad (D3, A3, F#4, A4) swelling warmly
          [
            { f: 146.83, vol: 0.052, delay: 0.08 },
            { f: 220.0, vol: 0.04, delay: 0.1 },
            { f: 369.99, vol: 0.034, delay: 0.14 },
            { f: 440.0, vol: 0.032, delay: 0.18 },
          ].forEach((p) => {
            playTone({ f1: p.f, f2: p.f, dur: 1.25, type: 'sawtooth', vol: p.vol * 0.55, delay: p.delay, attack: 0.09, filterStart: 540, filterEnd: 2100, q: 1.1, reverb: 0.72, detune: -6 });
            playTone({ f1: p.f, f2: p.f, dur: 1.25, type: 'triangle', vol: p.vol, delay: p.delay, attack: 0.08, filterStart: 950, filterEnd: 2400, reverb: 0.72, detune: 6 });
          });

          // Uplifting D Major achievement melody (D5 -> E5 -> F#5 -> A5 -> B5 -> soaring D6)
          const melody = [
            { f: 587.33, t: 0.08, dur: 0.24, vol: 0.052 },
            { f: 659.25, t: 0.2, dur: 0.22, vol: 0.05 },
            { f: 739.99, t: 0.32, dur: 0.26, vol: 0.056 },
            { f: 880.0, t: 0.45, dur: 0.28, vol: 0.06 },
            { f: 987.77, t: 0.6, dur: 0.26, vol: 0.058 },
            { f: 1174.66, t: 0.74, dur: 0.88, vol: 0.07 },
          ];
          melody.forEach((n) => {
            playGlassBell(n.f, n.dur, n.vol, n.t, 0.86, 2.0);
            playTone({ f1: n.f * 0.5, f2: n.f * 0.5, dur: n.dur * 0.9, type: 'triangle', vol: n.vol * 0.52, delay: n.t, attack: 0.015, filterStart: 1800, reverb: 0.6 });
          });

          // Grounded bass anchor + celebratory harmonic sparkles on the D6 achievement climax
          playTone({ f1: 73.42, f2: 73.42, dur: 0.85, type: 'sine', vol: 0.085, delay: 0.74, attack: 0.025, reverb: 0.4 });
          playGlassBell(1479.98, 0.55, 0.032, 0.82, 0.92, 2.0);
          playGlassBell(1760.0, 0.68, 0.034, 0.9, 0.94, 2.0);
        },

        // Grand career-milestone achievement fanfare when entering Wells Fargo (C Major)
        wellsFargoEnter() {
          if (!canPlay('wfEnter', 500)) return;
          // Cinematic timpani strikes anchoring the milestone arrival
          playTone({ f1: 72, f2: 49, dur: 0.34, type: 'sine', vol: 0.12, delay: 0.02, attack: 0.006, reverb: 0.5 });
          playTone({ f1: 98, f2: 65.41, dur: 0.38, type: 'sine', vol: 0.11, delay: 0.2, attack: 0.008, reverb: 0.55 });
          playTone({ f1: 68, f2: 43.65, dur: 0.72, type: 'sine', vol: 0.135, delay: 0.86, attack: 0.008, reverb: 0.65 });

          // Sweeping airy cymbal crest rising into the fanfare climax
          playNoise({ dur: 0.68, vol: 0.028, filterType: 'bandpass', f1: 750, f2: 3400, q: 1.5, delay: 0.22, attack: 0.24, reverb: 0.85 });

          // Rich golden brass ensemble harmony (C3, G3, C4, E4, G4)
          [
            { f: 130.81, vol: 0.058, delay: 0.18 },
            { f: 196.0, vol: 0.05, delay: 0.2 },
            { f: 261.63, vol: 0.044, delay: 0.22 },
            { f: 329.63, vol: 0.04, delay: 0.52 },
            { f: 392.0, vol: 0.042, delay: 0.68 },
          ].forEach((b) => {
            playTone({ f1: b.f, f2: b.f, dur: 1.4, type: 'sawtooth', vol: b.vol * 0.58, delay: b.delay, attack: 0.08, filterStart: 480, filterEnd: 2400, q: 1.15, reverb: 0.78, detune: -7 });
            playTone({ f1: b.f, f2: b.f, dur: 1.4, type: 'sawtooth', vol: b.vol * 0.52, delay: b.delay, attack: 0.08, filterStart: 520, filterEnd: 2500, q: 1.15, reverb: 0.78, detune: 7 });
            playTone({ f1: b.f, f2: b.f, dur: 1.4, type: 'triangle', vol: b.vol * 0.75, delay: b.delay, attack: 0.06, filterStart: 1200, reverb: 0.72 });
          });

          // Triumphant heroic Wells Fargo milestone melody (G4 -> C5 -> D5 -> E5 -> G5 -> soaring C6)
          const fanfare = [
            { f: 392.0, t: 0.04, dur: 0.22, vol: 0.056 },
            { f: 523.25, t: 0.2, dur: 0.3, vol: 0.065 },
            { f: 587.33, t: 0.38, dur: 0.22, vol: 0.058 },
            { f: 659.25, t: 0.52, dur: 0.26, vol: 0.064 },
            { f: 783.99, t: 0.68, dur: 0.32, vol: 0.07 },
            { f: 1046.5, t: 0.86, dur: 1.05, vol: 0.078 },
          ];
          fanfare.forEach((n) => {
            playGlassBell(n.f, n.dur, n.vol, n.t, 0.9, 2.0);
            playTone({ f1: n.f, f2: n.f, dur: n.dur * 0.85, type: 'triangle', vol: n.vol * 0.5, delay: n.t, attack: 0.02, filterStart: 2200, reverb: 0.7 });
          });

          // Shimmering golden bell crown over the C6 summit chord
          playGlassBell(1318.51, 0.78, 0.038, 0.94, 0.94, 2.0);
          playGlassBell(1567.98, 0.86, 0.036, 1.04, 0.95, 2.0);
          playGlassBell(2093.0, 0.92, 0.028, 1.15, 0.95, 2.0);
        },

        // Dramatic lightning crack + deep rolling thunderstorm rumble (after 3rd rejection)
        thunder(intensity = 1.0) {
          if (!canPlay('thunder', 650)) return;
          const lvl = Math.max(0.45, Math.min(1.2, intensity));
          // Sharp high-voltage electrical crack at bolt strike
          playNoise({ dur: 0.14, vol: 0.085 * lvl, filterType: 'highpass', f1: 2800, f2: 850, q: 1.0, attack: 0.002, reverb: 0.7 });
          playTone({ f1: 112, f2: 30, dur: 0.44, type: 'sine', vol: 0.145 * lvl, attack: 0.005, reverb: 0.65 });

          // Staggered overlapping low-pass rolling thunder rumbles
          playNoise({ dur: 0.68, vol: 0.115 * lvl, filterType: 'lowpass', f1: 310, f2: 95, q: 1.2, delay: 0.05, attack: 0.04, reverb: 0.92 });
          playNoise({ dur: 0.7, vol: 0.095 * lvl, filterType: 'lowpass', f1: 240, f2: 75, q: 1.3, delay: 0.32, attack: 0.08, reverb: 0.94 });
          playNoise({ dur: 0.7, vol: 0.072 * lvl, filterType: 'lowpass', f1: 190, f2: 65, q: 1.1, delay: 0.62, attack: 0.1, reverb: 0.95 });
          playTone({ f1: 54, f2: 34, dur: 0.85, type: 'triangle', vol: 0.07 * lvl, delay: 0.14, attack: 0.09, filterStart: 140, filterEnd: 70, reverb: 0.85 });
          playTone({ f1: 46, f2: 29, dur: 0.95, type: 'sine', vol: 0.065 * lvl, delay: 0.45, attack: 0.12, reverb: 0.88 });
        },

        // Compressed 8x-speed reverse animation sounds synchronized to mascot traversal during Replay
        replay8x(type, arg = 0) {
          switch (type) {
            case 'step':
              if (!canPlay('r8step', 42)) return;
              playTone({ f1: 145, f2: 230, dur: 0.022, type: 'sine', vol: 0.015, attack: 0.002, reverb: 0.08 });
              break;
            case 'arsenal':
              if (!canPlay('r8arsenal', 36)) return;
              playGlassBell(987.77 - (arg % 6) * 70, 0.055, 0.032, 0, 0.3, 2.0);
              break;
            case 'banner':
              if (!canPlay('r8banner', 55)) return;
              playNoise({ dur: 0.045, vol: 0.028, filterType: 'bandpass', f1: 2400, f2: 650, q: 2.0, attack: 0.004, reverb: 0.35 });
              playGlassBell(987.77, 0.055, 0.036, 0, 0.35, 2.0);
              playGlassBell(659.25, 0.065, 0.034, 0.018, 0.35, 2.0);
              break;
            case 'skill': {
              const scale = [1046.5, 880.0, 783.99, 659.25, 587.33, 523.25];
              const f = scale[arg % scale.length];
              playTone({ f1: 860, f2: 380, dur: 0.032, type: 'sine', vol: 0.03, attack: 0.002, reverb: 0.25 });
              playGlassBell(f * 1.15, 0.065, 0.042, 0.008, 0.4, 2.0);
              break;
            }
            case 'wellsfargo':
              [1046.5, 783.99, 659.25, 523.25, 392.0].forEach((f, i) => {
                playGlassBell(f, 0.085, 0.046, i * 0.014, 0.45, 2.0);
              });
              break;
            case 'cloudOpt':
              [1174.66, 880.0, 739.99, 587.33].forEach((f, i) => {
                playGlassBell(f, 0.075, 0.044, i * 0.014, 0.4, 2.0);
              });
              playTone({ f1: 220, f2: 640, dur: 0.07, type: 'triangle', vol: 0.036, attack: 0.005, reverb: 0.25 });
              break;
            case 'portal':
              playNoise({ dur: 0.07, vol: 0.038, filterType: 'bandpass', f1: 3200, f2: 420, q: 2.6, attack: 0.005, reverb: 0.4 });
              [1174.66, 783.99, 587.33, 392.0].forEach((f, i) => {
                playGlassBell(f, 0.075, 0.04, i * 0.014, 0.45, 2.0);
              });
              break;
            case 'selenium':
              playGlassBell(987.77, 0.055, 0.04, 0, 0.35, 2.0);
              playGlassBell(659.25, 0.06, 0.04, 0.016, 0.35, 2.0);
              break;
            case 'gate5':
              playNoise({ dur: 0.055, vol: 0.048, filterType: 'highpass', f1: 1800, f2: 3200, q: 1.0, attack: 0.003, reverb: 0.4 });
              [1108.73, 880.0, 659.25, 440.0].forEach((f, i) => {
                playGlassBell(f, 0.08, 0.045, i * 0.014, 0.45, 2.0);
              });
              break;
            case 'glitch':
              if (!canPlay('r8glitch', 48)) return;
              playTone({ f1: 960, f2: 480, dur: 0.025, type: 'triangle', vol: 0.024, attack: 0.002, reverb: 0.2 });
              break;
            case 'reject':
              playTone({ f1: 72, f2: 165, dur: 0.045, type: 'sine', vol: 0.068, attack: 0.003, reverb: 0.2 });
              playTone({ f1: 140 + arg * 12, f2: 195 + arg * 12, dur: 0.045, type: 'triangle', vol: 0.045, attack: 0.003, filterStart: 620, filterEnd: 1100, reverb: 0.22 });
              break;
            case 'gradLand':
              [1174.66, 987.77, 783.99, 659.25, 523.25].forEach((f, i) => {
                playGlassBell(f, 0.08, 0.042, i * 0.012, 0.45, 2.0);
              });
              break;
            case 'jump':
              playTone({ f1: arg ? 640 : 460, f2: 210, dur: 0.04, type: 'sine', vol: 0.04, attack: 0.003, reverb: 0.22 });
              break;
            case 'rewindTick': {
              if (!canPlay('r8rw', 28)) return;
              const f = 360 + (arg % 9) * 46;
              playTone({ f1: f * 0.85, f2: f * 1.15, dur: 0.026, type: 'triangle', vol: 0.036, attack: 0.002, reverb: 0.2 });
              break;
            }
            case 'homeArrive':
              [392.0, 523.25, 659.25].forEach((f, i) => {
                playGlassBell(f, 0.42, 0.046, i * 0.035, 0.75, 2.0);
              });
              break;
          }
        },

        // Clean modern double glass-bell confirmation for Copy Email
        copyOk() {
          playGlassBell(783.99, 0.22, 0.055, 0, 0.55, 2.0);
          playGlassBell(1174.66, 0.36, 0.06, 0.065, 0.75, 2.0);
        },
      };

/** Return whether sound effects are currently enabled. */
export function isSfxEnabled() {
  return sfxEnabled;
}

/** Toggle SFX on/off cleanly and resume or suspend Web Audio. */
export function toggleSfxState() {
  sfxEnabled = !sfxEnabled;
  if (sfxEnabled) {
    const ac = initAudio(true);
    if (ac && ac.state === 'suspended') {
      ac.resume().then(() => SFX.tick(880)).catch(() => {});
    } else {
      SFX.tick(880);
    }
  } else if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend().catch(() => {});
  }
  return sfxEnabled;
}

export { SFX, initAudio };
