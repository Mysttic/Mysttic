// Tunnelbox page: the header's line once the page moves, the section in view
// in the header, the screens as tabs and the theme switch. Without this script
// the page is complete: every screen stands one under another and the theme
// follows the system, or the choice assets/theme.js already applied.
(() => {
  const root = document.documentElement;

  // The header gets its bottom line once the page has moved.
  const header = document.querySelector('.site-header');
  const links = [...document.querySelectorAll('.nav a[href^="#"]')];
  const targets = links.map((link) => document.querySelector(link.getAttribute('href')));
  let queued = false;

  function draw() {
    queued = false;
    if (header) header.classList.toggle('scrolled', scrollY > 4);
    // The section in view is the last one whose top has passed a line a
    // third of the way down the window.
    const line = innerHeight / 3;
    let at = -1;
    targets.forEach((target, i) => {
      if (target && target.getBoundingClientRect().top <= line) at = i;
    });
    links.forEach((link, i) => {
      if (i === at) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(draw);
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  draw();

  // The screens: one list of figures, turned into tabs.
  for (const tour of document.querySelectorAll('[data-tabs]')) {
    const list = tour.querySelector('[role="tablist"]');
    const tabs = list ? [...list.querySelectorAll('[role="tab"]')] : [];
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    if (!tabs.length || panels.some((panel) => !panel)) continue;

    const select = (index, focus) => {
      tabs.forEach((tab, i) => {
        const on = i === index;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (focus) tabs[index].focus();
    };
    tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));
    list.addEventListener('keydown', (event) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const last = tabs.length - 1;
      const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next, true);
    });
    list.hidden = false;
    tour.classList.add('is-tabs');
    select(0);
  }

  // The theme switch: the system setting, light, dark, and round again. The
  // choice goes where assets/theme.js keeps it, so every page of the site
  // opens in it. The button names each state in the page's language.
  const KEY = 'mysttic-theme';
  const MODES = ['system', 'light', 'dark'];
  const button = document.querySelector('.theme-toggle');
  if (button) {
    let mode = 'system';
    try {
      const saved = localStorage.getItem(KEY);
      if (MODES.includes(saved)) mode = saved;
    } catch (e) { /* site data blocked: stay with the system */ }

    const paint = () => {
      const label = button.getAttribute('data-label-' + mode) || mode;
      button.dataset.mode = mode;
      button.title = label;
      button.setAttribute('aria-label', label);
    };
    // The browser's bars take the page's background, as theme.js does.
    const bar = () => {
      let meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'theme-color';
        document.head.appendChild(meta);
      }
      const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
      if (bg) meta.content = bg;
    };

    button.addEventListener('click', () => {
      mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
      try { localStorage.setItem(KEY, mode); } catch (e) { /* nothing to keep it in */ }
      if (mode === 'system') root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', mode);
      bar();
      paint();
    });
    paint();
    button.hidden = false;
  }
})();
