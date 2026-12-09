(function () {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  const hasST = typeof window.ScrollTrigger !== 'undefined';
  const hasThree = typeof window.THREE !== 'undefined';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  let lenis = null;

  /* ---------- Mobile / desktop navigation ---------- */
  const navToggle = $('#navToggle');
  const siteNav = $('#siteNav');

  function openNav() {
    siteNav.classList.add('open');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeNav() {
    siteNav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  function setupNav() {
    navToggle.addEventListener('click', () => {
      siteNav.classList.contains('open') ? closeNav() : openNav();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && siteNav.classList.contains('open')) {
        closeNav();
        navToggle.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 800) closeNav();
    });

    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id.length < 2) return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        closeNav();
        if (lenis) {
          lenis.scrollTo(target, { offset: 0, duration: 1.4 });
        } else {
          target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        }
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        history.replaceState(null, '', id);
      });
    });
  }

  /* ---------- Smooth scrolling (Lenis) ---------- */
  function setupSmoothScroll() {
    if (reduceMotion || typeof window.Lenis === 'undefined') return;
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    if (hasGsap && hasST) {
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  /* ---------- Split titles into characters (keeps <br> and icons) ---------- */
  const TITLE_SELECTOR = '.section-title.split, .block-title.split';

  function splitTitles() {
    $$(TITLE_SELECTOR).forEach((title) => {
      const label = title.textContent.replace(/\s+/g, ' ').trim();
      title.setAttribute('aria-label', label);

      Array.from(title.childNodes).forEach((node) => {
        if (node.nodeType !== Node.TEXT_NODE) {
          if (node.nodeType === Node.ELEMENT_NODE) node.setAttribute('aria-hidden', 'true');
          return;
        }
        const text = node.textContent.replace(/\s+/g, ' ');
        if (!text.trim()) return;

        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(' '));
            return;
          }
          const w = document.createElement('span');
          w.className = 'word';
          w.setAttribute('aria-hidden', 'true');
          w.style.display = 'inline-block';
          w.style.whiteSpace = 'nowrap';
          Array.from(part).forEach((ch) => {
            const c = document.createElement('span');
            c.className = 'char';
            c.textContent = ch;
            w.appendChild(c);
          });
          frag.appendChild(w);
        });
        title.replaceChild(frag, node);
      });
    });
  }

  /* ---------- Three.js interactive 3D scene ---------- */
  function initScene() {
    const canvas = $('#scene');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      canvas.style.display = 'none';
      return null;
    }

    const isSmall = window.innerWidth < 800;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.z = 7;

    const RED = 0xff1f3d;
    const group = new THREE.Group();
    scene.add(group);

    const outer = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.1, 1),
      new THREE.MeshBasicMaterial({ color: RED, wireframe: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending })
    );
    group.add(outer);

    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.9, 0.28, isSmall ? 90 : 140, 14),
      new THREE.MeshBasicMaterial({ color: RED, wireframe: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    group.add(knot);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.1, 0.012, 8, 140),
      new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending })
    );
    group.add(ring);

    const count = isSmall ? 350 : 700;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 4 + Math.random() * 9;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({ color: RED, size: 0.05, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    scene.add(particles);

    const state = {
      intro: (hasGsap && !reduceMotion) ? 0 : 1,
      base: 1,
      baseX: 2.5,
      portrait: false,
      boost: 0
    };
    const pointer = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };
    const spin = { x: 0, y: 0 };
    const clock = new THREE.Clock();
    let lastW = 0;
    let lastH = 0;
    let lastOpacity = -1;

    function resize(force) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (!force && w === lastW && Math.abs(h - lastH) < 160) return;
      lastW = w;
      lastH = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      state.portrait = w / h < 1.1;
      state.baseX = state.portrait ? 0 : 2.5;
      state.base = state.portrait ? 0.7 : 1;
      camera.position.z = state.portrait ? 8 : 7;
      if (reduceMotion) draw();
    }

    function draw() {
      const sy = window.pageYOffset || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, sy / maxScroll);
      const heroF = Math.max(0, 1 - sy / window.innerHeight);

      group.position.x = state.baseX * Math.cos(p * Math.PI * 3);
      group.position.y = (state.portrait ? 0.9 * heroF : 0) + Math.sin(clock.elapsedTime * 0.8) * 0.1;
      group.scale.setScalar(Math.max(0.0001, state.base * state.intro));
      knot.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2) * 0.05);

      outer.rotation.x = spin.x + tilt.y * 0.5;
      outer.rotation.y = spin.y + tilt.x * 0.7;
      knot.rotation.x = -spin.x * 1.6;
      knot.rotation.y = spin.y * 1.8;
      ring.rotation.x = Math.PI / 2.4 + tilt.y * 0.3;
      ring.rotation.z = spin.y * 0.6;
      particles.rotation.y = spin.y * 0.15 + p * 1.5;

      camera.position.x += (tilt.x * 0.4 - camera.position.x) * 0.04;
      camera.lookAt(0, 0, 0);

      const opacity = (0.3 + 0.7 * heroF) * (state.portrait ? 0.6 : 1);
      if (Math.abs(opacity - lastOpacity) > 0.01) {
        canvas.style.opacity = opacity.toFixed(2);
        lastOpacity = opacity;
      }
      renderer.render(scene, camera);
    }

    function frame() {
      const dt = Math.min(clock.getDelta(), 0.05);
      tilt.x += (pointer.x - tilt.x) * 0.05;
      tilt.y += (pointer.y - tilt.y) * 0.05;
      spin.x += dt * (0.1 + state.boost * 1.5);
      spin.y += dt * (0.18 + state.boost * 3);
      state.boost *= Math.exp(-3 * dt);
      draw();
      requestAnimationFrame(frame);
    }

    window.addEventListener('pointermove', (e) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    window.addEventListener('pointerdown', () => { state.boost = 1; }, { passive: true });
    window.addEventListener('resize', () => resize(false));

    resize(true);

    return {
      start() {
        if (reduceMotion) { draw(); return; }
        requestAnimationFrame(frame);
      },
      intro() {
        if (hasGsap && !reduceMotion) {
          gsap.to(state, { intro: 1, duration: 1.8, ease: 'power3.out' });
        }
      }
    };
  }

  /* ---------- Project card 3D tilt (mouse and touch) ---------- */
  function setupCardTilt() {
    if (reduceMotion) return;
    $$('.project-card').forEach((card) => {
      const reset = () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      };
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        card.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', reset);
      card.addEventListener('pointerup', reset);
      card.addEventListener('pointercancel', reset);
      card.addEventListener('blur', reset);
    });
  }

  /* ---------- Loader ---------- */
  function hideLoaderNow() {
    const loader = $('#loader');
    if (loader) loader.style.display = 'none';
    document.body.classList.remove('is-loading');
  }

  function runLoader(onStart) {
    const loader = $('#loader');
    const fill = $('#loaderFill');
    const count = $('#loaderCount');
    const counter = { v: 0 };

    if (lenis) lenis.stop();
    gsap.set('.loader-name span', { display: 'inline-block' });
    gsap.fromTo('.loader-name span', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, stagger: 0.15, ease: 'power4.out' });
    gsap.fromTo('.loader-tag', { opacity: 0 }, { opacity: 1, duration: 1 });

    function render() {
      fill.style.width = counter.v + '%';
      count.textContent = Math.round(counter.v);
    }

    const loaded = new Promise((resolve) => {
      if (document.readyState === 'complete') resolve();
      else window.addEventListener('load', resolve, { once: true });
      setTimeout(resolve, 6000);
    });

    const first = new Promise((resolve) => {
      gsap.to(counter, { v: 90, duration: 1.6, ease: 'power2.out', onUpdate: render, onComplete: resolve });
    });

    Promise.all([first, loaded]).then(() => {
      gsap.to(counter, {
        v: 100, duration: 0.5, ease: 'power1.out', onUpdate: render,
        onComplete: () => {
          const tl = gsap.timeline();
          tl.to('.loader-inner', { opacity: 0, scale: 1.08, duration: 0.5, ease: 'power2.in' });
          tl.to(loader, {
            yPercent: -100, duration: 0.9, ease: 'power4.inOut',
            onComplete: () => { loader.style.display = 'none'; }
          });
          tl.call(() => {
            document.body.classList.remove('is-loading');
            if (lenis) lenis.start();
            onStart();
          }, null, '-=0.5');
        }
      });
    });
  }

  /* ---------- Hero intro ---------- */
  function heroIntro() {
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

    // y: 0 is set on both sides so GSAP never keeps an old pixel offset from the CSS
    tl.fromTo('.hero-bg-text', { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'power2.out' })
      .fromTo('.hero-photo', { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 1.6 }, 0)
      .fromTo('.hero .line-inner', { yPercent: 110, y: 0 }, { yPercent: 0, y: 0, duration: 1.2, stagger: 0.15 }, 0.3)
      .fromTo('.hero .reveal', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, '-=0.7')
      .fromTo('.scroll-hint', { opacity: 0 }, { opacity: 1, duration: 1 }, '-=0.5');
  }

  /* ---------- Scroll-triggered animations ---------- */
  function setupScrollAnimations() {
    gsap.registerPlugin(ScrollTrigger);

    $$(TITLE_SELECTOR).forEach((title) => {
      const chars = title.querySelectorAll('.char');
      if (!chars.length) return;
      gsap.fromTo(
        chars,
        { yPercent: 100, y: 0 },
        {
          yPercent: 0, y: 0, duration: 0.9, stagger: 0.035, ease: 'power4.out',
          scrollTrigger: { trigger: title, start: 'top 88%', once: true }
        }
      );
    });

    ScrollTrigger.batch('.reveal-scroll', {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => {
        batch.forEach((el) => { el.style.transition = 'none'; });
        gsap.fromTo(
          batch,
          { opacity: 0, y: 36 },
          { opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out', clearProps: 'transform,transition' }
        );
      }
    });

    gsap.to('.hero-left, .hero-right', {
      opacity: 0.2, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'center top', end: 'bottom top', scrub: true }
    });

    window.addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* ---------- Start everything ---------- */
  setupNav();
  splitTitles();
  setupCardTilt();

  if (!hasGsap || !hasST || reduceMotion) {
    // Simple mode: show everything without GSAP animations
    root.classList.remove('js');
    hideLoaderNow();
    if (hasThree) {
      const simpleScene = initScene();
      if (simpleScene) simpleScene.start();
    }
    return;
  }

  setupSmoothScroll();
  const scene = hasThree ? initScene() : null;
  setupScrollAnimations();
  if (scene) scene.start();
  runLoader(() => {
    heroIntro();
    if (scene) scene.intro();
  });
})();