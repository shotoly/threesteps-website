/**
 * ThreeSteps LLC — Adaptive Navigation, Modal Lightbox & Viral Referral Loop
 * Implements Modern Web Guidance patterns (`navbar`, `dialog`, Popover polyfill).
 */
(function () {
  'use strict';

  // 1. Conditional Popover Polyfill (Mandatory feature detection per Modern Web Guidance)
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(
      () => {}
    );
  }

  window.addEventListener('DOMContentLoaded', () => {
    // =========================================================================
    // 2. Adaptive Responsive Site Navbar (ResizeObserver + Popover Sync)
    // =========================================================================
    const siteHeader = document.querySelector('.site-header');
    const headerInner = document.querySelector('.header-inner');
    const siteMenu = document.getElementById('site-menu');

    if (siteHeader && headerInner && siteMenu) {
      let lastCollapsedWidth = 0;

      const syncNavbarLayout = () => {
        const wasWide = siteHeader.classList.contains('is-wide');
        const currentWidth = headerInner.clientWidth;

        if (!wasWide && currentWidth <= lastCollapsedWidth) {
          return;
        }

        let wasOpen = false;
        try {
          wasOpen = siteMenu.matches(':popover-open');
        } catch {
          wasOpen = siteMenu.classList.contains(':popover-open');
        }

        siteHeader.classList.add('is-measuring', 'is-wide');
        siteMenu.removeAttribute('popover');

        const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth;

        if (!fitsInline) {
          siteHeader.classList.remove('is-wide');
          siteMenu.setAttribute('popover', 'auto');
          lastCollapsedWidth = currentWidth;
          if (wasOpen && typeof siteMenu.showPopover === 'function') {
            try {
              siteMenu.showPopover();
            } catch {
              // Ignore if already open
            }
          }
        } else {
          lastCollapsedWidth = 0;
        }

        requestAnimationFrame(() => {
          siteHeader.classList.remove('is-measuring');
        });
      };

      const ro = new ResizeObserver(() => syncNavbarLayout());
      ro.observe(siteHeader);
      ro.observe(siteMenu);
      syncNavbarLayout();

      // Dismiss mobile popover cleanly after selecting an anchor link
      siteMenu.addEventListener('click', (event) => {
        const link = event.target.closest('a');
        if (!link) return;
        if (!siteHeader.classList.contains('is-wide') && typeof siteMenu.hidePopover === 'function') {
          try {
            siteMenu.hidePopover();
          } catch {
            // Ignore if already closed
          }
        }
      });
    }

    // =========================================================================
    // 3. Screenshot Showcase Lightbox (<dialog closedby="any"> + Fallback)
    // =========================================================================
    const lightboxDialog = document.getElementById('lightbox-dialog');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxTitle = document.getElementById('lightbox-title');

    if (lightboxDialog && lightboxImg && lightboxTitle) {
      document.querySelectorAll('.screenshot-zoom-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const img = btn.querySelector('img');
          const title = btn.getAttribute('data-title') || 'WikiCards Gameplay Capture';
          if (!img) return;

          lightboxImg.src = img.currentSrc || img.src;
          lightboxImg.alt = img.alt;
          lightboxImg.width = img.naturalWidth || Number(img.getAttribute('width')) || 1024;
          lightboxImg.height = img.naturalHeight || Number(img.getAttribute('height')) || 760;
          lightboxTitle.textContent = title;
          const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (typeof document.startViewTransition === 'function' && !prefersReduced) {
            document.startViewTransition(() => lightboxDialog.showModal());
          } else {
            lightboxDialog.showModal();
          }
        });
      });

      // Fallback for browsers without native HTMLDialogElement.prototype.closedBy
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (e, dialog) => {
          const r = dialog.getBoundingClientRect();
          return (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          );
        };
        let pressedOutside = false;
        lightboxDialog.addEventListener('pointerdown', (e) => {
          pressedOutside = isOutside(e, lightboxDialog);
        });
        lightboxDialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && isOutside(e, lightboxDialog)) {
            lightboxDialog.close();
          }
        });
      }
    }

    // =========================================================================
    // 4. Satirical Temu-Style Zeno's Paradox Viral Referral Simulator
    // =========================================================================
    const referralBtn = document.getElementById('btn-referral-spin');
    const referralPercentEl = document.getElementById('referral-percent');
    const referralProgressEl = document.getElementById('referral-progress');
    const referralStatusEl = document.getElementById('referral-status');

    const ZENO_STEPS = [
      {
        pct: '99.85%',
        val: 99.85,
        msg: 'Code copied. Only 0.15% left: invite 2 classmates to unlock your Legendary pack.'
      },
      {
        pct: '99.94%',
        val: 99.94,
        msg: 'Copied again. Just 3 group-chat shares remaining.'
      },
      {
        pct: '99.982%',
        val: 99.98,
        msg: 'Copied. You unlocked 1 of 40 Golden Shard Fragments for the final 0.018%.'
      },
      {
        pct: '99.996%',
        val: 99.99,
        msg: 'Copied. Robin (CMO) appreciates your unpaid acquisition work. Invite 5 cousins.'
      },
      {
        pct: '99.9999%',
        val: 99.99,
        msg: 'Copied. Asymptote reached. Zero free packs issued, €0 acquisition cost.'
      }
    ];

    let zenoIdx = 0;
    if (referralBtn && referralPercentEl && referralProgressEl && referralStatusEl) {
      referralBtn.addEventListener('click', async () => {
        const step = ZENO_STEPS[Math.min(zenoIdx, ZENO_STEPS.length - 1)];
        zenoIdx += 1;

        referralPercentEl.textContent = step.pct;
        referralProgressEl.value = step.val;
        referralStatusEl.textContent = step.msg;

        const sharePayload = 'https://wikicards.elision.dev/ (Promo Code: STEP-UP-5X)';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(sharePayload);
          } catch {
            // Clipboard write blocked in non-gesture context; visual feedback still updates
          }
        }
      });
    }

    // =========================================================================
    // 5. In-Page Triggers to Open ThreeSteps Customer Care™ Popover
    // =========================================================================
    const chatDialog = document.getElementById('chat-dialog');
    const chatInput = document.getElementById('chat-input');
    if (chatDialog) {
      document.querySelectorAll('[data-open-chat]').forEach((trigger) => {
        trigger.addEventListener('click', () => {
          if (typeof chatDialog.showPopover === 'function') {
            try {
              chatDialog.showPopover();
            } catch {
              // Already open
            }
          } else {
            chatDialog.setAttribute('open', '');
          }
          if (chatInput) {
            requestAnimationFrame(() => chatInput.focus());
          }
        });
      });
    }
  });
})();
