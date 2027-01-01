(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const english = root.lang.toLowerCase().startsWith('en');
  const languageLink = $('[data-language-toggle]');
  languageLink?.addEventListener('click', () => {
    const hash = location.hash;
    if (hash && document.getElementById(hash.slice(1))) languageLink.hash = hash;
  });
  const themeButton = $('[data-theme-toggle]');
  const accentButton = $('[data-accent-toggle]');
  const accents = ['lime', 'cyan', 'sunset'];
  const accentNames = { lime: 'Lime', cyan: 'Ice', sunset: 'Sunset' };

  function setTheme(theme) {
    root.dataset.theme = theme;
    if (themeButton) {
      const label = english ? (theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode') : (theme === 'dark' ? 'Zum hellen Modus wechseln' : 'Zum dunklen Modus wechseln');
      themeButton.setAttribute('aria-label', label);
      themeButton.title = label;
      themeButton.setAttribute('aria-pressed', String(theme === 'light'));
      $('.theme-toggle__glyph', themeButton).textContent = theme === 'dark' ? '☀' : '◐';
      themeButton.hidden = false;
    }
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#101110' : '#f2f3ec';
  }
  function setAccent(accent) {
    root.dataset.accent = accent;
    if (!accentButton) return;
    const label = english ? 'Accent colour: ' + accentNames[accent] + ' – change' : 'Farbstil: ' + accentNames[accent] + ' – wechseln';
    accentButton.title = label;
    accentButton.setAttribute('aria-label', label);
    $$('[data-accent-dot]', accentButton).forEach(dot => dot.classList.toggle('is-active', dot.dataset.accentDot === accent));
    accentButton.hidden = false;
  }
  const storedTheme = read('portfolio-theme');
  setTheme(storedTheme === 'light' ? 'light' : 'dark');
  const storedAccent = read('portfolio-accent');
  setAccent(accents.includes(storedAccent) ? storedAccent : 'lime');
  themeButton?.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(theme); save('portfolio-theme', theme);
  });
  accentButton?.addEventListener('click', () => {
    const accent = accents[(accents.indexOf(root.dataset.accent) + 1) % accents.length];
    setAccent(accent); save('portfolio-accent', accent);
  });
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });


  // One-time typewriter intro with a stable layout and accessible full text.
  const introTyping = $('[data-typewriter]');
  if (introTyping && !reduceMotion.matches && !document.hidden &&
      (!location.hash || location.hash === '#hero') &&
      introTyping.getBoundingClientRect().top < innerHeight) {
    const source = $('.typewriter-source', introTyping);
    const visual = $('.typewriter-visual', introTyping);
    if (source && visual) {
      const characters = Array.from(source.textContent);
      let timeout = 0;
      let position = 0;
      let finished = false;
      function finishTyping() {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        visual.hidden = true;
        introTyping.classList.remove('is-typing');
        document.removeEventListener('visibilitychange', handleVisibility);
        reduceMotion.removeEventListener('change', handleMotion);
      }
      function handleVisibility() { if (document.hidden) finishTyping(); }
      function handleMotion() { if (reduceMotion.matches) finishTyping(); }
      function writeCharacter() {
        if (finished) return;
        visual.textContent = characters.slice(0, ++position).join('');
        timeout = setTimeout(position < characters.length ? writeCharacter : finishTyping, position < characters.length ? 24 : 100);
      }
      visual.hidden = false;
      introTyping.classList.add('is-typing');
      document.addEventListener('visibilitychange', handleVisibility);
      reduceMotion.addEventListener('change', handleMotion);
      writeCharacter();
    }
  }

  // Site navigation and active section; no constantly running animation loop.
  const navigation = $('[data-nav-panel]');
  const menu = $('[data-nav-toggle]');
  const scrim = $('[data-nav-scrim]');
  if (navigation && menu) {
    const isDesktop = matchMedia('(min-width: 980px)');
    function setMenu(open, focus = false) {
      navigation.classList.toggle('open', open);
      document.body.classList.toggle('nav-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', english ? (open ? 'Close navigation' : 'Open navigation') : (open ? 'Navigation schliessen' : 'Navigation öffnen'));
      if (focus) menu.focus();
    }
    menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
    scrim?.addEventListener('click', () => setMenu(false, true));
    navigation.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') setMenu(false, true); });
    isDesktop.addEventListener('change', () => setMenu(false));
    const sections = $$('a[href^="#"]', navigation).map(link => ({ link, section: document.getElementById(link.hash.slice(1)) })).filter(item => item.section);
    let queued = false;
    function updateNav() {
      const marker = Math.min(innerHeight * .38, 260);
      let active = null;
      sections.forEach(item => { if (item.section.getBoundingClientRect().top <= marker) active = item.link; });
      if (sections.length && scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 8) active = sections.at(-1).link;
      sections.forEach(({ link }) => { if (link === active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); });
      queued = false;
    }
    function queueNav() { if (!queued) { queued = true; requestAnimationFrame(updateNav); } }
    addEventListener('scroll', queueNav, { passive: true });
    addEventListener('resize', queueNav, { passive: true });
    updateNav();
  }

  // Reveal content when entering the viewport; content stays visible without JS.
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) { target.classList.remove('is-reveal-pending'); observer.unobserve(target); }
      });
    }, { threshold: .06, rootMargin: '0px 0px -48px 0px' });
    $$('[data-scroll-reveal]').forEach(el => {
      el.classList.add('scroll-reveal');
      if (el.getBoundingClientRect().top > innerHeight - 48) {
        el.classList.add('is-reveal-pending');
        observer.observe(el);
        el.addEventListener('focusin', () => { el.classList.remove('is-reveal-pending'); observer.unobserve(el); }, { once: true });
      }
    });
    reduceMotion.addEventListener('change', event => {
      if (event.matches) { observer.disconnect(); $$('.is-reveal-pending').forEach(el => el.classList.remove('is-reveal-pending')); }
    });
  }

  // Ride View: the additional photograph is fetched only on the first click.
  const stage = $('[data-hero-stage]');
  const rideButton = $('[data-hero-switch]');
  if (stage && rideButton) {
    const portrait = $('[data-hero-panel="portrait"]', stage);
    const ride = $('[data-hero-panel="ride"]', stage);
    const photo = $('[data-ride-src]', stage);
    const label = $('[data-hero-label]', stage);
    const buttonLabel = $('[data-hero-switch-label]', rideButton);
    let riding = false, loaded = false, sweepTimer;
    rideButton.hidden = false;
    rideButton.addEventListener('click', async () => {
      if (!riding && !loaded) {
        rideButton.disabled = true;
        buttonLabel.textContent = english ? 'Loading …' : 'Lädt …';
        try {
          photo.src = photo.dataset.rideSrc;
          if (photo.decode) await photo.decode();
          else if (!photo.complete) await new Promise((resolve, reject) => { photo.onload = resolve; photo.onerror = reject; });
          if (!photo.naturalWidth) throw new Error('Bild nicht verfügbar');
          loaded = true;
        } catch {
          photo.removeAttribute('src');
          buttonLabel.textContent = english ? 'Try again' : 'Erneut versuchen';
          rideButton.disabled = false;
          return;
        }
        rideButton.disabled = false;
      }
      riding = !riding;
      portrait.classList.toggle('is-active', !riding);
      portrait.setAttribute('aria-hidden', String(riding));
      ride.classList.toggle('is-active', riding);
      ride.setAttribute('aria-hidden', String(!riding));
      label.textContent = riding ? (english ? 'Motorcycle' : 'Motorrad') : 'Osaka, Japan';
      buttonLabel.textContent = riding ? 'Portrait View' : 'Ride View';
      rideButton.setAttribute('aria-pressed', String(riding));
      clearTimeout(sweepTimer);
      stage.classList.remove('is-shifting');
      if (!reduceMotion.matches) {
        requestAnimationFrame(() => {
          stage.classList.add('is-shifting');
          sweepTimer = setTimeout(() => stage.classList.remove('is-shifting'), 720);
        });
      }
    });
  }

  const triggers = $$('[data-lightbox-trigger]');
  const box = $('[data-lightbox]');
  if (box && triggers.length) {
    const image = $('[data-lightbox-image]', box);
    const caption = $('[data-lightbox-caption]', box);
    const counter = $('[data-lightbox-counter]', box);
    const closeButton = $('.lightbox__close', box);
    const back = $('[data-lightbox-prev]', box);
    const next = $('[data-lightbox-next]', box);
    let index = 0, returnFocus = null, opened = false;
    function show(position) {
      index = (position + triggers.length) % triggers.length;
      const item = triggers[index];
      image.alt = item.dataset.alt;
      image.src = item.dataset.src;
      caption.textContent = item.dataset.caption;
      counter.textContent = (index + 1) + ' / ' + triggers.length;
    }
    function open(position, source) {
      if (!opened) returnFocus = source;
      show(position);
      opened = true; box.hidden = false;
      box.setAttribute('aria-hidden', 'false');
      document.body.classList.add('lightbox-open');
      requestAnimationFrame(() => { if (opened) box.classList.add('is-open'); });
      closeButton.focus({ preventScroll: true });
    }
    function close() {
      if (!opened) return;
      opened = false; box.classList.remove('is-open'); box.hidden = true;
      box.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('lightbox-open');
      returnFocus?.focus({ preventScroll: true });
    }
    triggers.forEach((item, i) => item.addEventListener('click', () => open(i, item)));
    $$('[data-lightbox-close]', box).forEach(button => button.addEventListener('click', close));
    back.addEventListener('click', () => show(index - 1));
    next.addEventListener('click', () => show(index + 1));
    document.addEventListener('keydown', event => {
      if (!opened) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); show(index - 1); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); show(index + 1); }
      else if (event.key === 'Tab') {
        const focusable = [closeButton, back, next];
        const current = focusable.indexOf(document.activeElement);
        if (current === -1 || (event.shiftKey && current === 0) || (!event.shiftKey && current === focusable.length - 1)) {
          event.preventDefault(); focusable[event.shiftKey ? focusable.length - 1 : 0].focus();
        }
      }
    });
  }
})();

