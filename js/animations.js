/**
 * ==========================================================================
 * animations.js — Motion Architecture (GSAP, ScrollTrigger, Lenis)
 * ==========================================================================
 * Handles:
 *  1. "EGO" polygonal shard generation & preloader shatter timeline
 *  2. Lenis buttery-smooth scrolling synced to GSAP ticker
 *  3. Hero staggered entry, ambient parallax & magnetic CTA buttons
 *  4. Realizations grid staggered reveal + 3D tilt & GPU spotlight
 *  5. Responsive horizontal scroll showcase via ScrollTrigger.matchMedia()
 *  6. Scroll-triggered stat counters & prefers-reduced-motion compliance
 * ==========================================================================
 */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let lenis = null;
  let shatterTl = null;
  let horizontalTween = null;
  let heroPlayed = false;

  // Vertex grid (5x3) covering 0..100% of the EGO stage for seamless triangulation
  const GRID_ROWS = [
    [
      [0, 0],
      [24, 0],
      [49, 0],
      [75, 0],
      [100, 0],
    ],
    [
      [0, 52],
      [26, 40],
      [52, 58],
      [78, 43],
      [100, 50],
    ],
    [
      [0, 100],
      [27, 100],
      [51, 100],
      [74, 100],
      [100, 100],
    ],
  ];

  /**
   * Generates 16 polygonal HTML shards + matching SVG fracture lines from GRID_ROWS.
   * Each shard animates only GPU-accelerated transform & opacity properties.
   */
  function buildEgoShatterGeometry() {
    const shardsContainer = document.getElementById('ego-shards');
    const cracksSvg = document.getElementById('ego-cracks');
    if (!shardsContainer || !cracksSvg || shardsContainer.childElementCount > 0) {
      return [];
    }

    const shards = [];
    const seenEdges = new Set();

    const addCrackEdge = (p1, p2) => {
      // Skip outer perimeter edges so cracks appear strictly inside EGO
      const isOuter =
        (p1[0] === 0 && p2[0] === 0) ||
        (p1[0] === 100 && p2[0] === 100) ||
        (p1[1] === 0 && p2[1] === 0) ||
        (p1[1] === 100 && p2[1] === 100);
      if (isOuter) return;

      const keyA = `${p1[0]},${p1[1]}-${p2[0]},${p2[1]}`;
      const keyB = `${p2[0]},${p2[1]}-${p1[0]},${p1[1]}`;
      if (seenEdges.has(keyA) || seenEdges.has(keyB)) return;
      seenEdges.add(keyA);

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', String(p1[0]));
      line.setAttribute('y1', String(p1[1]));
      line.setAttribute('x2', String(p2[0]));
      line.setAttribute('y2', String(p2[1]));
      cracksSvg.appendChild(line);
    };

    const createShard = (a, b, c) => {
      const cx = (a[0] + b[0] + c[0]) / 3;
      const cy = (a[1] + b[1] + c[1]) / 3;

      const shard = document.createElement('div');
      shard.className = 'ego-shard';
      shard.style.clipPath = `polygon(${a[0]}% ${a[1]}%, ${b[0]}% ${b[1]}%, ${c[0]}% ${c[1]}%)`;
      shard.style.transformOrigin = `${cx}% ${cy}%`;

      const textSpan = document.createElement('span');
      textSpan.className = 'ego-shard__text';
      textSpan.textContent = 'EGO';
      shard.appendChild(textSpan);

      // Compute outward radial velocity scaled for mobile/desktop viewports
      const viewportScale = Math.max(0.58, Math.min(1, window.innerWidth / 640));
      const vx = cx - 50;
      const vy = cy - 50;
      const dist = Math.hypot(vx, vy) || 1;
      const force = (160 + (dist / 50) * 220) * viewportScale;

      shard.dataset.dx = String(
        ((vx / dist) * force + (Math.random() - 0.5) * 60 * viewportScale).toFixed(1)
      );
      shard.dataset.dy = String(
        ((vy / dist) * force + (65 + Math.random() * 80) * viewportScale).toFixed(1)
      );
      shard.dataset.rot = String((((vx >= 0 ? 1 : -1) * (25 + Math.random() * 65))).toFixed(1));
      shard.dataset.rx = String(((Math.random() - 0.5) * 90).toFixed(1));
      shard.dataset.ry = String(((Math.random() - 0.5) * 90).toFixed(1));

      shardsContainer.appendChild(shard);
      shards.push(shard);

      addCrackEdge(a, b);
      addCrackEdge(b, c);
      addCrackEdge(c, a);
    };

    for (let r = 0; r < GRID_ROWS.length - 1; r += 1) {
      for (let c = 0; c < GRID_ROWS[r].length - 1; c += 1) {
        const tl = GRID_ROWS[r][c];
        const tr = GRID_ROWS[r][c + 1];
        const bl = GRID_ROWS[r + 1][c];
        const br = GRID_ROWS[r + 1][c + 1];

        // Alternate diagonal direction for natural shatter look
        if ((r + c) % 2 === 0) {
          createShard(tl, tr, br);
          createShard(tl, br, bl);
        } else {
          createShard(tl, tr, bl);
          createShard(tr, br, bl);
        }
      }
    }

    return shards;
  }

  /**
   * Initializes Lenis smooth scrolling and binds it to GSAP ScrollTrigger.
   */
  function initSmoothScroll() {
    if (prefersReducedMotion || typeof window.Lenis === 'undefined') {
      return;
    }

    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    if (typeof window.ScrollTrigger !== 'undefined') {
      lenis.on('scroll', window.ScrollTrigger.update);
    }

    window.gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    window.gsap.ticker.lagSmoothing(0);
  }

  /**
   * Smoothly scrolls to a selector or numeric target using Lenis (or native fallback).
   */
  function scrollToTarget(target) {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return;

    const headerHeight = document.getElementById('site-header')?.offsetHeight || 72;

    if (lenis && !prefersReducedMotion) {
      lenis.scrollTo(el, { offset: -headerHeight + 8 });
    } else {
      const top = el.getBoundingClientRect().top + window.scrollY - headerHeight + 8;
      window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }

  /**
   * Plays the staggered Hero text and CTA reveal once the preloader exits.
   */
  function playHeroReveal() {
    if (prefersReducedMotion || heroPlayed) return;
    heroPlayed = true;

    const targets = document.querySelectorAll('.hero-reveal');
    if (!targets.length) return;

    window.gsap.fromTo(
      targets,
      { y: 38, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.9,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform',
      }
    );
  }

  /**
   * Finishes the preloader state, unlocks scrolling, and triggers Hero entry.
   */
  function completePreloader() {
    const preloader = document.getElementById('preloader');
    document.body.classList.remove('is-preloading');
    if (preloader) {
      preloader.style.display = 'none';
      preloader.setAttribute('aria-hidden', 'true');
    }
    if (lenis) {
      lenis.start();
    }
    playHeroReveal();
    if (typeof window.ScrollTrigger !== 'undefined') {
      window.ScrollTrigger.refresh();
    }
  }

  /**
   * Runs the "EGO" appear -> fracture -> shatter preloader timeline.
   */
  function playShatterIntro({ isReplay = false } = {}) {
    const preloader = document.getElementById('preloader');
    const backdrop = preloader?.querySelector('.preloader__backdrop');
    const solid = document.getElementById('ego-solid');
    const cracks = document.getElementById('ego-cracks');
    const kicker = document.getElementById('preloader-kicker');
    const sub = document.getElementById('preloader-sub');

    if (prefersReducedMotion || !preloader || typeof window.gsap === 'undefined') {
      completePreloader();
      return;
    }

    const shards = buildEgoShatterGeometry();
    const gsap = window.gsap;

    if (shatterTl) {
      shatterTl.kill();
    }

    // Lock scroll during shatter
    document.body.classList.add('is-preloading');
    if (lenis) lenis.stop();

    preloader.style.display = 'grid';
    preloader.removeAttribute('aria-hidden');

    if (kicker) kicker.textContent = 'Abhi tak ego pakad kar rakha tha...';
    gsap.set(preloader, { opacity: 1 });
    gsap.set(backdrop, { opacity: 1 });
    gsap.set(solid, { opacity: 0, scale: 0.88, x: 0, y: 0, rotation: 0 });
    gsap.set(cracks, { opacity: 0, scale: 1 });
    gsap.set(kicker, { opacity: 0, y: 14 });
    gsap.set(sub, { opacity: 0, y: 12 });
    gsap.set(shards, {
      opacity: 0,
      x: 0,
      y: 0,
      rotation: 0,
      rotationX: 0,
      rotationY: 0,
      scale: 1,
    });

    if (!isReplay) {
      gsap.set('.hero-reveal', { opacity: 0, y: 38 });
    }

    shatterTl = gsap.timeline({
      onComplete: completePreloader,
    });

    // 1. EGO enters firmly and holds so the moment sinks in
    shatterTl
      .to([kicker, sub], {
        opacity: 1,
        y: 0,
        duration: 0.7,
        stagger: 0.14,
        ease: 'power2.out',
      })
      .to(
        solid,
        {
          opacity: 1,
          scale: 1,
          duration: 0.9,
          ease: 'power3.out',
        },
        '-=0.45'
      )
      // Pause briefly on solid EGO before cracking
      .to({}, { duration: 0.55 })
      // 2. Tremor + glowing fracture lines appear across EGO
      .to(solid, {
        x: 3.5,
        rotation: 0.8,
        duration: 0.08,
        repeat: 7,
        yoyo: true,
        ease: 'none',
      })
      .to(
        cracks,
        {
          opacity: 1,
          duration: 0.45,
          ease: 'power2.in',
        },
        '-=0.48'
      )
      // 3. Impact shatter: solid hides, 16 polygonal shards explode slowly in 3D space
      .add(() => {
        if (kicker) kicker.textContent = 'Ab ye ego toot gaya.';
      })
      .set(solid, { opacity: 0 })
      .set(shards, { opacity: 1 })
      .to(
        cracks,
        {
          opacity: 0,
          scale: 1.22,
          duration: 0.65,
          ease: 'power2.out',
        },
        '<'
      )
      .to(
        shards,
        {
          x: (_, el) => Number(el.dataset.dx),
          y: (_, el) => Number(el.dataset.dy),
          rotation: (_, el) => Number(el.dataset.rot),
          rotationX: (_, el) => Number(el.dataset.rx),
          rotationY: (_, el) => Number(el.dataset.ry),
          scale: 0.72,
          opacity: 0,
          duration: 1.85,
          stagger: { amount: 0.16, from: 'center' },
          ease: 'power2.out',
        },
        '<'
      )
      // 4. Smoothly reveal the apology page underneath
      .to(
        [kicker, sub, '#preloader-skip'],
        {
          opacity: 0,
          y: -10,
          duration: 0.55,
          ease: 'power2.in',
        },
        '-=1.05'
      )
      .to(
        preloader,
        {
          opacity: 0,
          duration: 0.8,
          ease: 'power2.out',
        },
        '-=0.5'
      );
  }

  /**
   * Adds subtle scroll parallax and floating motion to Hero ambient orbs.
   */
  function initHeroParallax() {
    if (prefersReducedMotion || typeof window.gsap === 'undefined') return;

    const gsap = window.gsap;
    const orbs = document.querySelectorAll('.orb[data-parallax]');

    orbs.forEach((orb, idx) => {
      const factor = Number(orb.dataset.parallax) || 0.12;

      // Gentle ambient drift
      gsap.to(orb, {
        y: idx % 2 === 0 ? -18 : 18,
        x: idx % 2 === 0 ? 12 : -12,
        duration: 4.5 + idx,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // Scroll-linked parallax depth
      gsap.to(orb, {
        yPercent: factor * 140,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    });
  }

  /**
   * Magnetic micro-interaction for primary CTA buttons on fine-pointer devices.
   */
  function initMagneticButtons() {
    if (prefersReducedMotion || !hasFinePointer || typeof window.gsap === 'undefined') return;

    const gsap = window.gsap;
    const buttons = document.querySelectorAll('[data-magnetic]');

    buttons.forEach((btn) => {
      const inner = btn.querySelector('.magnetic-btn__inner');
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3.out' });
      const innerXTo = inner
        ? gsap.quickTo(inner, 'x', { duration: 0.4, ease: 'power3.out' })
        : null;
      const innerYTo = inner
        ? gsap.quickTo(inner, 'y', { duration: 0.4, ease: 'power3.out' })
        : null;

      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = e.clientX - rect.left - rect.width / 2;
        const relY = e.clientY - rect.top - rect.height / 2;
        xTo(relX * 0.24);
        yTo(relY * 0.24);
        if (innerXTo && innerYTo) {
          innerXTo(relX * 0.14);
          innerYTo(relY * 0.14);
        }
      });

      btn.addEventListener('pointerleave', () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.65, ease: 'elastic.out(1, 0.45)' });
        if (inner) {
          gsap.to(inner, { x: 0, y: 0, duration: 0.65, ease: 'elastic.out(1, 0.45)' });
        }
      });
    });
  }

  /**
   * Realizations grid: staggered scroll fade-up + 3D perspective tilt + GPU spotlight.
   */
  function initRealizationCards() {
    if (prefersReducedMotion || typeof window.gsap === 'undefined') return;

    const gsap = window.gsap;
    const cards = document.querySelectorAll('#cards-grid .glow-card');
    if (!cards.length) return;

    gsap.from(cards, {
      y: 42,
      opacity: 0,
      duration: 0.8,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '#cards-grid',
        start: 'top 82%',
        once: true,
      },
    });

    if (!hasFinePointer) return;

    cards.forEach((card) => {
      const spotlight = card.querySelector('.glow-card__spotlight');
      const rxTo = gsap.quickTo(card, 'rotationX', { duration: 0.35, ease: 'power2.out' });
      const ryTo = gsap.quickTo(card, 'rotationY', { duration: 0.35, ease: 'power2.out' });

      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const normX = px / rect.width - 0.5;
        const normY = py / rect.height - 0.5;

        rxTo(-normY * 8);
        ryTo(normX * 8);

        if (spotlight) {
          gsap.set(spotlight, { x: px, y: py });
        }
      });

      card.addEventListener('pointerleave', () => {
        rxTo(0);
        ryTo(0);
      });
    });
  }

  /**
   * Responsive horizontal-scroll showcase driven by vertical ScrollTrigger on desktop.
   */
  function initHorizontalShowcase() {
    if (prefersReducedMotion || typeof window.ScrollTrigger === 'undefined') return;

    const mm = window.gsap.matchMedia();

    mm.add('(min-width: 900px)', () => {
      const pin = document.getElementById('showcase-pin');
      const track = document.getElementById('showcase-track');
      if (!pin || !track) return;

      const getDistance = () => Math.max(0, track.scrollWidth - pin.clientWidth);

      horizontalTween = window.gsap.to(track, {
        x: () => -getDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: '#reflections',
          start: 'top top+=72',
          end: () => `+=${Math.max(getDistance(), 1)}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });

      return () => {
        if (horizontalTween) {
          horizontalTween.kill();
          horizontalTween = null;
        }
        window.gsap.set(track, { clearProps: 'transform' });
      };
    });
  }

  /**
   * Animated stat counters & reflection quotes triggered on scroll.
   */
  function initStatsCounters() {
    const counters = document.querySelectorAll('.counter');
    if (!counters.length) return;

    if (prefersReducedMotion || typeof window.ScrollTrigger === 'undefined') {
      counters.forEach((el) => {
        el.textContent = `${el.dataset.target || '0'}${el.dataset.suffix || ''}`;
      });
      return;
    }

    const gsap = window.gsap;

    gsap.from('.stat-card', {
      y: 30,
      opacity: 0,
      duration: 0.7,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '.stats-grid',
        start: 'top 84%',
        once: true,
      },
    });

    counters.forEach((el) => {
      const target = Number(el.dataset.target) || 0;
      const suffix = el.dataset.suffix || '';
      const state = { value: 0 };

      window.ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          if (target === 0) {
            // Count down briefly from 10 -> 0 for "0 Excuses Left"
            state.value = 10;
            gsap.to(state, {
              value: 0,
              duration: 1.1,
              ease: 'power3.out',
              onUpdate: () => {
                el.textContent = `${Math.round(state.value)}${suffix}`;
              },
            });
            return;
          }

          gsap.to(state, {
            value: target,
            duration: 1.4,
            ease: 'power3.out',
            onUpdate: () => {
              el.textContent = `${Math.round(state.value)}${suffix}`;
            },
          });
        },
      });
    });
  }

  /**
   * Scroll-triggered reveal for the closing personal note & big pleading face.
   */
  function initFinaleReveal() {
    if (prefersReducedMotion || typeof window.gsap === 'undefined') return;

    const card = document.querySelector('.finale__card');
    if (!card) return;

    window.gsap.from(card, {
      y: 40,
      opacity: 0,
      duration: 0.9,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '#final-apology',
        start: 'top 82%',
        once: true,
      },
    });
  }

  /**
   * Public motion API consumed by main.js.
   */
  window.ApologyMotion = {
    scrollTo: scrollToTarget,
    pauseScroll: () => {
      if (lenis) lenis.stop();
    },
    resumeScroll: () => {
      if (lenis && !document.body.classList.contains('is-preloading')) {
        lenis.start();
      }
    },
    replayShatter: () => {
      scrollToTarget('#hero');
      playShatterIntro({ isReplay: true });
    },
    refreshShowcase: () => {
      if (typeof window.ScrollTrigger !== 'undefined') {
        window.ScrollTrigger.refresh();
      }
    },
  };

  document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    initSmoothScroll();
    initHeroParallax();
    initMagneticButtons();
    initRealizationCards();
    initHorizontalShowcase();
    initStatsCounters();
    initFinaleReveal();

    const skipBtn = document.getElementById('preloader-skip');
    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        if (shatterTl) shatterTl.kill();
        completePreloader();
      });
    }

    playShatterIntro({ isReplay: false });
  });
})();
