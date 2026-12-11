/**
 * ThreeSteps LLC — GSAP 3.12.5 Mechanical & Editorial Brand Reveal
 * Faithfully adapted from ThreeSteps_Logo_Reveal_Animation_1.html for a
 * scrollable corporate hero stage (no 16:9 viewport lock, reduced-motion aware).
 */
(function () {
  'use strict';

  const GSAP_SOURCES = [
    '/assets/vendor/gsap.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js',
    'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js'
  ];

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load ' + src));
      document.head.appendChild(script);
    });
  }

  async function ensureGSAP() {
    if (window.gsap) return window.gsap;
    for (let i = 0; i < GSAP_SOURCES.length; i++) {
      try {
        await loadScript(GSAP_SOURCES[i]);
        if (window.gsap) return window.gsap;
      } catch {
        // Try next source
      }
    }
    return null;
  }

  function applyStaticFinalState() {
    const merged = document.getElementById('steps-merged');
    if (merged) merged.style.opacity = '1';
    ['group-step-1', 'group-step-2', 'group-step-3'].forEach((id) => {
      const g = document.getElementById(id);
      if (g) g.style.opacity = '0';
    });
    document.querySelectorAll('#wordmark .char').forEach((ch) => {
      ch.style.opacity = '1';
      ch.style.transform = 'none';
    });
  }

  function initIntro() {
    const gsap = window.gsap;
    const stageEl = document.getElementById('brand-reveal-stage');
    const lockupEl = document.getElementById('lockup');
    const iconWrapEl = document.getElementById('icon-wrap');
    const btnReplay = document.getElementById('btn-replay-intro');

    if (!gsap || !stageEl || !lockupEl || !iconWrapEl) {
      applyStaticFinalState();
      return;
    }

    let masterTimeline = null;
    let resizeTimer = null;

    function getIconCenterOffsetX() {
      gsap.set(lockupEl, { scale: 1, x: 0, y: 0 });
      gsap.set(iconWrapEl, { x: 0 });
      const stageRect = stageEl.getBoundingClientRect();
      const iconRect = iconWrapEl.getBoundingClientRect();
      const stageCenterX = stageRect.left + stageRect.width / 2;
      const iconCenterX = iconRect.left + iconRect.width / 2;
      return stageCenterX - iconCenterX;
    }

    function setFinalLockupGSAP() {
      if (masterTimeline) {
        masterTimeline.kill();
        masterTimeline = null;
      }
      gsap.set(lockupEl, { scale: 1, x: 0, y: 0 });
      gsap.set(iconWrapEl, { x: 0 });
      gsap.set(['#group-step-1', '#group-step-2', '#group-step-3'], { opacity: 0 });
      gsap.set('#steps-merged', { opacity: 1 });
      gsap.set(['#label-1', '#label-2', '#label-3'], { y: '-110%', opacity: 0 });
      gsap.set('#wordmark .char', { y: '0%', opacity: 1 });
    }

    function buildAndPlayTimeline(startProgress) {
      if (masterTimeline) {
        masterTimeline.kill();
      }

      const centerOffsetX = getIconCenterOffsetX();

      // Clean GPU-accelerated initial states
      gsap.set(lockupEl, { scale: 0.975, transformOrigin: '50% 50%', force3D: true });
      gsap.set(iconWrapEl, { x: centerOffsetX, force3D: true });

      // Individual step groups visible, pistons retracted outside their clipped slots
      gsap.set(['#group-step-1', '#group-step-2', '#group-step-3'], { opacity: 1 });
      gsap.set(['#step-1', '#step-2', '#step-3'], { x: -82, opacity: 1, force3D: true });
      gsap.set('#steps-merged', { opacity: 0 });

      // Minimalist micro-labels ready below mask window
      gsap.set(['#label-1', '#label-2', '#label-3'], { y: '110%', opacity: 0, force3D: true });

      // Wordmark characters ready below editorial mask
      gsap.set('#wordmark .char', { y: '115%', opacity: 0, force3D: true });

      masterTimeline = gsap.timeline();

      // ===================================================================
      // ACT 1: Mechanical Dead-Stop Piston Steps + Clean Minimal Micro-Labels
      // ===================================================================
      masterTimeline
        .to('#step-1', { x: 0, duration: 0.28, ease: 'expo.out' }, 0.22)
        .to('#label-1', { y: '0%', opacity: 0.84, duration: 0.26, ease: 'power3.out' }, 0.22);

      masterTimeline
        .to('#label-1', { y: '-110%', opacity: 0, duration: 0.2, ease: 'power2.in' }, 0.88)
        .to('#step-2', { x: 0, duration: 0.28, ease: 'expo.out' }, 0.94)
        .to('#label-2', { y: '0%', opacity: 0.84, duration: 0.26, ease: 'power3.out' }, 0.94);

      masterTimeline
        .to('#label-2', { y: '-110%', opacity: 0, duration: 0.2, ease: 'power2.in' }, 1.6)
        .to('#step-3', { x: 0, duration: 0.28, ease: 'expo.out' }, 1.66)
        .to('#label-3', { y: '0%', opacity: 0.84, duration: 0.26, ease: 'power3.out' }, 1.66);

      // t = 1.96s: Seamless swap to unified staircase polygon (zero seams)
      masterTimeline
        .set('#steps-merged', { opacity: 1 }, 1.96)
        .set(['#group-step-1', '#group-step-2', '#group-step-3'], { opacity: 0 }, 1.96);

      // ===================================================================
      // ACT 2: Overlapped Glide + Option B Editorial Letter-by-Letter Wave
      // ===================================================================
      masterTimeline.to(
        '#label-3',
        { y: '-110%', opacity: 0, duration: 0.22, ease: 'power2.in' },
        2.32
      );

      masterTimeline
        .to(iconWrapEl, { x: 0, duration: 0.72, ease: 'expo.inOut' }, 2.38)
        .to(lockupEl, { scale: 1, duration: 0.95, ease: 'power3.out' }, 2.38);

      masterTimeline.to(
        '#wordmark .char',
        {
          y: '0%',
          opacity: 1,
          duration: 0.62,
          stagger: 0.026,
          ease: 'power4.out',
          force3D: true
        },
        2.56
      );

      if (typeof startProgress === 'number') {
        masterTimeline.progress(startProgress);
        if (startProgress < 1) {
          masterTimeline.play();
        }
      } else {
        masterTimeline.play(0);
      }
    }

    if (btnReplay) {
      btnReplay.addEventListener('click', () => {
        buildAndPlayTimeline();
      });
    }

    window.addEventListener('resize', () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!masterTimeline) return;
        const currentProgress = masterTimeline.progress();
        if (currentProgress >= 1) {
          gsap.set(iconWrapEl, { x: 0 });
          gsap.set(lockupEl, { scale: 1 });
        } else {
          buildAndPlayTimeline(currentProgress);
        }
      }, 120);
    });

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setFinalLockupGSAP();
      return;
    }

    const fontsReady =
      document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(() => {})
        : Promise.resolve();
    const fontTimeout = new Promise((resolve) => setTimeout(resolve, 500));

    Promise.race([fontsReady, fontTimeout]).then(() => {
      buildAndPlayTimeline();
    });
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => {
      ensureGSAP().then(() => initIntro());
    });
  } else {
    ensureGSAP().then(() => initIntro());
  }
})();
