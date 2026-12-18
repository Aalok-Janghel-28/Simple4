/**
 * ==========================================================================
 * main.js — Interactive UI, Filtering & Form Validation
 * ==========================================================================
 * Uses Vanilla ES6+ & Web Animations API (WAAPI) for lightweight transitions.
 * ==========================================================================
 */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * Lightweight WAAPI entrance helper (animates transform & opacity only).
   */
  function animateFadeIn(element, delay = 0) {
    if (prefersReducedMotion || typeof element.animate !== 'function') return;

    element.animate(
      [
        { opacity: 0, transform: 'translate3d(0, 16px, 0) scale(0.98)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
      ],
      {
        duration: 380,
        delay,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'both',
      }
    );
  }

  /**
   * Subtle WAAPI horizontal shake on invalid form fields.
   */
  function animateErrorShake(element) {
    if (prefersReducedMotion || typeof element.animate !== 'function') return;

    element.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(6px)' },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 300, easing: 'ease-out' }
    );
  }

  /**
   * Mobile navigation drawer + smooth anchor scrolling.
   */
  function initNavigation() {
    const toggleBtn = document.getElementById('nav-toggle');
    const drawer = document.getElementById('mobile-drawer');

    const closeDrawer = () => {
      if (!toggleBtn || !drawer) return;
      toggleBtn.setAttribute('aria-expanded', 'false');
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-menu-open');
      window.ApologyMotion?.resumeScroll();
    };

    if (toggleBtn && drawer) {
      toggleBtn.addEventListener('click', () => {
        const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
        const nextState = !isOpen;
        toggleBtn.setAttribute('aria-expanded', String(nextState));
        drawer.classList.toggle('is-open', nextState);
        drawer.setAttribute('aria-hidden', String(!nextState));
        document.body.classList.toggle('is-menu-open', nextState);

        if (nextState) {
          window.ApologyMotion?.pauseScroll();
          drawer.querySelectorAll('.mobile-drawer__link').forEach((item, idx) => {
            animateFadeIn(item, idx * 45);
          });
        } else {
          window.ApologyMotion?.resumeScroll();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
          closeDrawer();
          toggleBtn.focus();
        }
      });
    }

    // Smooth anchor navigation via Lenis/ApologyMotion
    document.querySelectorAll('[data-scroll-to]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const target = link.getAttribute('data-scroll-to');
        if (!target) return;
        e.preventDefault();
        closeDrawer();
        window.ApologyMotion?.scrollTo(target);
      });
    });

    // Replay "EGO" Shatter triggers
    ['replay-shatter-btn', 'mobile-replay-btn', 'footer-replay-btn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', () => {
        closeDrawer();
        window.ApologyMotion?.replayShatter();
      });
    });
  }

  /**
   * Filterable reflection cards with WAAPI transitions + ScrollTrigger refresh.
   */
  function initReflectionFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.story-card');
    if (!filterButtons.length || !cards.length) return;

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter || 'all';

        filterButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });

        let visibleIndex = 0;
        cards.forEach((card) => {
          const matches = filter === 'all' || card.dataset.category === filter;
          card.classList.toggle('is-hidden', !matches);
          if (matches) {
            animateFadeIn(card, visibleIndex * 55);
            visibleIndex += 1;
          }
        });

        const track = document.getElementById('showcase-track');
        if (track && window.innerWidth < 900) {
          track.scrollTo({ left: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        }

        window.ApologyMotion?.refreshShowcase();
      });
    });
  }

  /**
   * Interactive apology reply form: validation, WAAPI feedback & clipboard copy.
   */
  function initReplyForm() {
    const form = document.getElementById('apology-form');
    const successPanel = document.getElementById('form-success');
    const summaryEl = document.getElementById('form-success-summary');
    const nameInput = document.getElementById('sender-name');
    const messageInput = document.getElementById('sender-message');
    const errorName = document.getElementById('error-name');
    const errorMessage = document.getElementById('error-message');
    const copyBtn = document.getElementById('copy-note-btn');
    const editBtn = document.getElementById('edit-note-btn');
    const copyToast = document.getElementById('copy-toast');

    if (!form || !successPanel || !nameInput || !messageInput) return;

    let latestFormattedNote = '';

    const setFieldError = (input, errorEl, message) => {
      const field = input.closest('.form-field');
      if (message) {
        field?.classList.add('has-error');
        if (errorEl) errorEl.textContent = message;
        input.setAttribute('aria-invalid', 'true');
        if (field) animateErrorShake(field);
        return false;
      }
      field?.classList.remove('has-error');
      if (errorEl) errorEl.textContent = '';
      input.removeAttribute('aria-invalid');
      return true;
    };

    const validateName = () => {
      const val = nameInput.value.trim();
      if (!val) {
        return setFieldError(nameInput, errorName, 'Please apna naam ya nickname likho.');
      }
      return setFieldError(nameInput, errorName, '');
    };

    const validateMessage = () => {
      const val = messageInput.value.trim();
      if (val.length < 4) {
        return setFieldError(
          messageInput,
          errorMessage,
          'Kam se kam kuch shabd likho — "abhi space chahiye" bhi bilkul chalega.'
        );
      }
      return setFieldError(messageInput, errorMessage, '');
    };

    nameInput.addEventListener('blur', validateName);
    messageInput.addEventListener('blur', validateMessage);

    nameInput.addEventListener('input', () => {
      if (nameInput.getAttribute('aria-invalid') === 'true') validateName();
    });

    messageInput.addEventListener('input', () => {
      if (messageInput.getAttribute('aria-invalid') === 'true') validateMessage();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const isNameValid = validateName();
      const isMsgValid = validateMessage();
      if (!isNameValid || !isMsgValid) return;

      const selectedMood =
        form.querySelector('input[name="mood"]:checked')?.value || 'Baat karne ke liye ready hoon';
      const senderName = nameInput.value.trim();
      const senderMsg = messageInput.value.trim();

      latestFormattedNote = `Naam: ${senderName}\nFeeling: ${selectedMood}\nNote: "${senderMsg}"`;

      if (summaryEl) {
        summaryEl.textContent = `${senderName}, maine tumhari baat samjhi ("${selectedMood}"). Neeche button se note copy karke jab mann ho chat par bhej dena.`;
      }

      form.hidden = true;
      successPanel.hidden = false;
      if (copyToast) copyToast.textContent = '';
      animateFadeIn(successPanel);
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        if (!latestFormattedNote) return;
        try {
          await navigator.clipboard.writeText(latestFormattedNote);
          if (copyToast) copyToast.textContent = 'Clipboard par copy ho gaya!';
        } catch {
          if (copyToast) {
            copyToast.textContent = 'Auto-copy nahi ho paaya — please manually copy kar lo.';
          }
        }
      });
    }

    if (editBtn) {
      editBtn.addEventListener('click', () => {
        successPanel.hidden = true;
        form.hidden = false;
        animateFadeIn(form);
        messageInput.focus();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initReflectionFilters();
    initReplyForm();
  });
})();
