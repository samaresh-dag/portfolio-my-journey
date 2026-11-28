/**
 * Boot Splash Progress Loader & Choreographed Home Screen Reveal Controller.
 */
import { clamp01 } from '../utils/math.js';
import { SFX } from '../audio/soundEngine.js';

export function createBootAndHero({ onBootComplete }) {
  const bootSplash = document.getElementById('boot-splash');
  const bootBar = document.getElementById('boot-bar');
  const bootStatus = document.getElementById('boot-status');
  const bootSegs = [];

  for (let i = 0; i < 16; i++) {
    const seg = document.createElement('div');
    seg.className = 'boot-seg';
    bootBar.appendChild(seg);
    bootSegs.push(seg);
  }

  let heroAnimTimers = [];
  function clearHeroTimers() {
    heroAnimTimers.forEach((id) => clearTimeout(id));
    heroAnimTimers = [];
  }

  function animateCounter(el, target, suffix, dur = 680) {
    const start = performance.now();
    function step(now) {
      const p = clamp01((now - start) / dur);
      const val = Math.round(target * p);
      el.textContent = `${val}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function hideBootSplash() {
    bootSplash.classList.add('hidden-boot');
  }

  function runHomeRevealAnimation() {
    clearHeroTimers();

    const heroName = document.getElementById('hero-name');
    const heroTag = document.getElementById('hero-tag');
    const heroSub = document.getElementById('hero-sub');
    const heroGreetSpeaker = document.getElementById('hero-greet-speaker');
    const heroGreeting = document.getElementById('hero-greeting');
    const statCards = Array.from(document.querySelectorAll('.stat-card'));

    heroName.textContent = '';
    heroGreeting.textContent = '';
    heroTag.classList.remove('revealed');
    heroSub.classList.remove('revealed');
    heroGreetSpeaker.style.opacity = '0';
    statCards.forEach((c) => c.classList.remove('revealed'));
    document.getElementById('stat-yrs').textContent = '0+';
    document.getElementById('stat-gcp').textContent = '0x';

    heroAnimTimers.push(setTimeout(() => heroTag.classList.add('revealed'), 120));

    const fullName = 'SAMARESH M S';
    for (let i = 1; i <= fullName.length; i++) {
      heroAnimTimers.push(
        setTimeout(() => {
          heroName.textContent = fullName.slice(0, i);
        }, 220 + i * 52)
      );
    }

    heroAnimTimers.push(setTimeout(() => heroSub.classList.add('revealed'), 820));

    heroAnimTimers.push(
      setTimeout(() => {
        statCards.forEach((c) => c.classList.add('revealed'));
        animateCounter(document.getElementById('stat-yrs'), 3, '+');
        animateCounter(document.getElementById('stat-gcp'), 2, 'x');
      }, 1050)
    );

    const greetText =
      'Welcome to my interactive DAG! Just scroll gently to walk through my journey from NIE Mysore to Sabre & Wells Fargo.';
    heroAnimTimers.push(
      setTimeout(() => {
        heroGreetSpeaker.style.opacity = '1';
        for (let i = 1; i <= greetText.length; i++) {
          heroAnimTimers.push(
            setTimeout(() => {
              heroGreeting.textContent = greetText.slice(0, i);
            }, i * 16)
          );
        }
      }, 1220)
    );
  }

  function startBootSequence() {
    let filled = 0;
    const stepMs = 75;
    const timer = setInterval(() => {
      if (filled < bootSegs.length) {
        bootSegs[filled].classList.add('filled');
        SFX.bootStep(filled);
        filled++;
        if (filled === 8) bootStatus.textContent = 'INITIALIZING PIPELINES...';
        if (filled === 14) bootStatus.textContent = 'READY · EXIT 0';
      } else {
        clearInterval(timer);
        SFX.bootReady();
        setTimeout(() => {
          hideBootSplash();
          if (onBootComplete) onBootComplete();
          runHomeRevealAnimation();
        }, 220);
      }
    }, stepMs);
  }

  return {
    hideBootSplash,
    runHomeRevealAnimation,
    startBootSequence,
  };
}
