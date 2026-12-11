/**
 * ThreeSteps LLC — GSAP 3.12.5 Horizontal Brand Reveal
 * Weighted Mechanical Ratchet Drum Act 1 + Horizontal Glide & Editorial Wave Act 2
 * Adapted from ThreeSteps_Logo_Reveal_Animation.html for a scrollable hero stage.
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
      gsap.set(iconWrapEl, { x: 0, y: 0 });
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
      gsap.set(iconWrapEl, { x: 0, y: 0 });
      gsap.set(['#group-step-1', '#group-step-2', '#group-step-3'], { opacity: 0 });
      gsap.set('#steps-merged', { opacity: 1 });
      gsap.set(['#label-1', '#label-2', '#label-3'], { yPercent: -105, opacity: 0 });
      gsap.set('#wordmark .char', { yPercent: 0, opacity: 1 });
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

      // Mechanical ratchet counter labels staged right below the drum window
      gsap.set(['#label-1', '#label-2', '#label-3'], {
        yPercent: 105,
        opacity: 0,
        force3D: true
      });

      // Wordmark characters ready below editorial mask
      gsap.set('#wordmark .char', { yPercent: 115, opacity: 0, force3D: true });

      masterTimeline = gsap.timeline();

      // ===================================================================
      // ACT 1: Mechanical Piston Steps + Weighted Mechanical Ratchet Drum
      // ===================================================================

      // Step 1 (t = 0.22s): #step-1 slides in + #label-1 ("DISCOVERY") rolls into view
      masterTimeline
        .to('#step-1', { x: 0, duration: 0.36, ease: 'expo.out' }, 0.22)
        .to('#label-1', { yPercent: 0, opacity: 0.85, duration: 0.48, ease: 'power3.out' }, 0.22);

      // Step 2 (t = 1.26s): #step-2 slides in + #label-2 ("DEVELOPMENT") pushes #label-1 out
      masterTimeline
        .to('#step-2', { x: 0, duration: 0.36, ease: 'expo.out' }, 1.26)
        .to('#label-1', { yPercent: -105, opacity: 0, duration: 0.46, ease: 'power3.out' }, 1.26)
        .to('#label-2', { yPercent: 0, opacity: 0.85, duration: 0.46, ease: 'power3.out' }, 1.26);

      // Step 3 (t = 2.30s): #step-3 slides in + #label-3 ("DEPLOYMENT") pushes #label-2 out
      masterTimeline
        .to('#step-3', { x: 0, duration: 0.36, ease: 'expo.out' }, 2.3)
        .to('#label-2', { yPercent: -105, opacity: 0, duration: 0.46, ease: 'power3.out' }, 2.3)
        .to('#label-3', { yPercent: 0, opacity: 0.85, duration: 0.46, ease: 'power3.out' }, 2.3);

      // Seamless merge (t = 2.68s): instant swap to unified silhouette (zero seams)
      masterTimeline
        .set('#steps-merged', { opacity: 1 }, 2.68)
        .set(['#group-step-1', '#group-step-2', '#group-step-3'], { opacity: 0 }, 2.68);

      // ===================================================================
      // ACT 2: Overlapped Glide + Option B Editorial Letter-by-Letter Wave
      // ===================================================================

      // t = 3.34s: #label-3 ("DEPLOYMENT") rolls cleanly upward out of the drum window
      masterTimeline.to(
        '#label-3',
        { yPercent: -105, opacity: 0, duration: 0.28, ease: 'power2.in' },
        3.34
      );

      // t = 3.46s: Icon glides smoothly to final left lockup + subtle camera micro-breath
      masterTimeline
        .to(iconWrapEl, { x: 0, duration: 0.72, ease: 'expo.inOut' }, 3.46)
        .to(lockupEl, { scale: 1, duration: 0.95, ease: 'power3.out' }, 3.46);

      // t = 3.66s: Editorial letter-by-letter vertical wave on "ThreeSteps"
      masterTimeline.to(
        '#wordmark .char',
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.62,
          stagger: 0.026,
          ease: 'power4.out',
          force3D: true
        },
        3.66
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
    const fontTimeout = new Promise((resolve) => setTimeout(resolve, 600));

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
