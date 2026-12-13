/**
 * ThreeSteps LLC — High-Craft Motion & Interaction Layer
 * GSAP 3.12.5 + ScrollTrigger:
 *  1. Smooth section transitions & reading progress bar
 *  2. Smooth anchor scrolling + active nav state (zero white flash)
 *  3. Subtle GPU parallax (Hero exit & WikiCards showcase depth)
 *  4. Scroll-triggered reveals (once: true, staggered, progressive)
 *  5. Desktop-only adaptive custom cursor & magnetic CTA buttons
 *  6. Editorial clip-path + 1.06 -> 1 de-zoom reveal on WikiCards media
 * Respects prefers-reduced-motion and disables pointer effects on touch.
 */
(function () {
  'use strict';

  function initMotion() {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;

    if (!gsap) return;
    if (ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
    }

    // =========================================================================
    // 1. Smooth Anchor Navigation (Zero Abrupt Jump / Zero White Flash)
    // =========================================================================
    const headerEl = document.querySelector('.site-header');

    function getHeaderOffset() {
      return headerEl ? headerEl.getBoundingClientRect().height + 16 : 80;
    }

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;

        event.preventDefault();
        const targetY =
          href === '#top'
            ? 0
            : Math.max(0, target.getBoundingClientRect().top + window.scrollY - getHeaderOffset());

        if (reducedMotion) {
          window.scrollTo(0, targetY);
        } else {
          const scrollObj = { y: window.scrollY };
          gsap.to(scrollObj, {
            y: targetY,
            duration: 0.72,
            ease: 'power3.inOut',
            overwrite: 'auto',
            onUpdate: () => window.scrollTo(0, scrollObj.y)
          });
        }

        if (history.pushState) {
          history.pushState(null, '', href);
        }
      });
    });

    // If reduced motion is requested, stop here so all content remains static & instant
    if (reducedMotion || !ScrollTrigger) {
      return;
    }

    // =========================================================================
    // 2. Reading Progress Bar & Active Navigation Section Sync
    // =========================================================================
    const progressEl = document.getElementById('scroll-progress');
    if (progressEl) {
      gsap.to(progressEl, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.15
        }
      });
    }

    const navLinks = Array.from(
      document.querySelectorAll('.site-menu a[href^="#"]')
    );
    navLinks.forEach((link) => {
      const id = link.getAttribute('href');
      if (!id) return;
      const section = document.querySelector(id);
      if (!section) return;

      ScrollTrigger.create({
        trigger: section,
        start: 'top 42%',
        end: 'bottom 42%',
        onToggle: (self) => {
          if (self.isActive) {
            navLinks.forEach((l) => l.removeAttribute('aria-current'));
            link.setAttribute('aria-current', 'true');
          }
        }
      });
    });

    // =========================================================================
    // 3. Smooth Section Continuity & Subtle GPU Parallax
    // =========================================================================
    const heroStage = document.querySelector('.hero-stage');
    const heroInner = document.querySelector('.hero-inner');
    if (heroStage && heroInner) {
      gsap.to(heroInner, {
        y: 44,
        opacity: 0.32,
        ease: 'none',
        scrollTrigger: {
          trigger: heroStage,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.5
        }
      });
    }

    // Gentle section entrance continuity (never locks content invisible)
    document.querySelectorAll('main > .section').forEach((section) => {
      const header = section.querySelector('.section-header');
      if (header) {
        gsap.from(header.children, {
          y: 22,
          opacity: 0,
          duration: 0.62,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: header,
            start: 'top 88%',
            once: true
          }
        });
      }
    });

    // =========================================================================
    // 4. Staggered Scroll Reveals (once: true, GPU transform + opacity)
    // =========================================================================
    const revealGroups = [
      { container: '.steps-grid', items: '.step-card', y: 26, stagger: 0.1 },
      { container: '.comparison-table tbody', items: 'tr', y: 16, stagger: 0.055 },
      { container: '.team-grid', items: '.exec-card', y: 26, stagger: 0.1 },
      { container: '.roadmap-grid', items: '.roadmap-card', y: 26, stagger: 0.1 }
    ];

    revealGroups.forEach(({ container, items, y, stagger }) => {
      const parent = document.querySelector(container);
      if (!parent) return;
      const children = parent.querySelectorAll(items);
      if (!children.length) return;

      gsap.from(children, {
        y,
        opacity: 0,
        duration: 0.65,
        stagger,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: parent,
          start: 'top 88%',
          once: true
        }
      });
    });

    const referralCard = document.querySelector('.referral-trap-card');
    if (referralCard) {
      gsap.from(referralCard, {
        y: 24,
        opacity: 0,
        duration: 0.68,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: referralCard,
          start: 'top 88%',
          once: true
        }
      });
    }

    // =========================================================================
    // 5. WikiCards Media Staging (Clip-Path Reveal + 1.06 -> 1 De-Zoom + Parallax)
    // =========================================================================
    const showcaseFigures = Array.from(document.querySelectorAll('.showcase-figure'));
    showcaseFigures.forEach((figure, idx) => {
      const img = figure.querySelector('.screenshot-zoom-btn img');

      gsap.fromTo(
        figure,
        {
          clipPath: 'inset(7% 0% 0% 0% round 0.875rem)',
          opacity: 0
        },
        {
          clipPath: 'inset(0% 0% 0% 0% round 0.875rem)',
          opacity: 1,
          duration: 0.82,
          delay: (idx % 2) * 0.09,
          ease: 'power3.out',
          clearProps: 'clipPath,opacity',
          scrollTrigger: {
            trigger: figure,
            start: 'top 88%',
            once: true
          }
        }
      );

      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.06 },
          {
            scale: 1,
            duration: 0.95,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: figure,
              start: 'top 88%',
              once: true
            }
          }
        );
      }
    });

    // Subtle differential desktop parallax on right-column WikiCards items
    const mm = gsap.matchMedia();
    mm.add('(min-width: 961px)', () => {
      const rightColFigures = showcaseFigures.filter((_, i) => i % 2 === 1);
      rightColFigures.forEach((fig) => {
        gsap.fromTo(
          fig,
          { y: 18 },
          {
            y: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: fig,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7
            }
          }
        );
      });
    });

    // Refresh ScrollTrigger once images/fonts settle so positions are exact
    window.addEventListener('load', () => {
      ScrollTrigger.refresh();
    });

    // =========================================================================
    // 6. Desktop-Only Adaptive Custom Cursor & Magnetic CTA Buttons
    // =========================================================================
    if (!isFinePointer) {
      return;
    }

    // 6a. Adaptive Minimalist Cursor
    document.documentElement.classList.add('has-custom-cursor');
    const cursorRoot = document.createElement('div');
    cursorRoot.className = 'custom-cursor';
    cursorRoot.setAttribute('aria-hidden', 'true');
    cursorRoot.innerHTML =
      '<div class="custom-cursor-ring"><span class="custom-cursor-label">View</span></div>' +
      '<div class="custom-cursor-dot"></div>';
    document.body.appendChild(cursorRoot);

    const cursorDot = cursorRoot.querySelector('.custom-cursor-dot');
    const cursorRing = cursorRoot.querySelector('.custom-cursor-ring');

    const dotX = gsap.quickTo(cursorDot, 'x', { duration: 0.08, ease: 'power3.out' });
    const dotY = gsap.quickTo(cursorDot, 'y', { duration: 0.08, ease: 'power3.out' });
    const ringX = gsap.quickTo(cursorRing, 'x', { duration: 0.24, ease: 'power3.out' });
    const ringY = gsap.quickTo(cursorRing, 'y', { duration: 0.24, ease: 'power3.out' });

    let cursorShown = false;

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        dotX(e.clientX);
        dotY(e.clientY);
        ringX(e.clientX);
        ringY(e.clientY);

        if (!cursorShown) {
          cursorShown = true;
          cursorRoot.classList.add('is-visible');
        }

        const target = e.target;
        if (target && target.closest && target.closest('input, textarea, #chat-dialog')) {
          cursorRoot.classList.add('is-hidden');
          cursorRoot.removeAttribute('data-mode');
          return;
        }
        cursorRoot.classList.remove('is-hidden');

        if (target && target.closest && target.closest('.screenshot-zoom-btn')) {
          cursorRoot.setAttribute('data-mode', 'media');
        } else if (target && target.closest && target.closest('a, button')) {
          cursorRoot.setAttribute('data-mode', 'interactive');
        } else {
          cursorRoot.removeAttribute('data-mode');
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerleave', () => {
      cursorRoot.classList.remove('is-visible');
      cursorShown = false;
    });

    // 6b. Magnetic CTA Attraction (Subtle ±8px pull with crisp elastic return)
    const magneticSelectors = '.btn-white, .btn-brand, .nav-cta-link, .chat-fab';
    document.querySelectorAll(magneticSelectors).forEach((el) => {
      const moveX = gsap.quickTo(el, 'x', { duration: 0.28, ease: 'power3.out' });
      const moveY = gsap.quickTo(el, 'y', { duration: 0.28, ease: 'power3.out' });
      const maxOffset = 8;

      el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = el.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        moveX(Math.max(-1, Math.min(1, relX)) * maxOffset);
        moveY(Math.max(-1, Math.min(1, relY)) * maxOffset);
      });

      el.addEventListener('pointerleave', () => {
        gsap.to(el, {
          x: 0,
          y: 0,
          duration: 0.55,
          ease: 'elastic.out(1, 0.45)',
          overwrite: 'auto'
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initMotion);
  } else {
    initMotion();
  }
})();
