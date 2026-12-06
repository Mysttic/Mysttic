// MystticRock page: the scroll moves the tick on the section bar, changes the
// stage light and sends the tiles along the string lanes. Without this script
// the page is complete and still: every tile rests on the play line.
(() => {
  const root = document.documentElement;
  const scenes = [...document.querySelectorAll('main [data-scene]')];
  const links = [...document.querySelectorAll('.bar a')];
  const tick = document.querySelector('.tick');
  const now = document.querySelector('.now');
  const lanes = document.querySelector('.lanes');
  const list = lanes ? lanes.querySelector('.strings') : null;
  const strings = list ? [...list.querySelectorAll('.string')] : [];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  let tops = [];      // where each part starts, in page pixels
  let wire = 0;       // a string's distance from the top of its lane
  let current = -1;
  let live = false;   // tiles follow the scroll
  let queued = false;

  function measure() {
    const end = root.scrollHeight;
    tops = scenes.map((scene, i) => (i === 0 ? 0 : scene.getBoundingClientRect().top + scrollY));
    scenes.forEach((scene, i) => {
      const span = (i + 1 < tops.length ? tops[i + 1] : end) - tops[i];
      if (links[i]) links[i].style.setProperty('--w', String(Math.max(1, Math.round(span))));
    });
    const first = strings[0] && strings[0].querySelector('.wire');
    wire = first ? first.offsetTop : 0;
  }

  function draw() {
    queued = false;
    const height = innerHeight;
    const end = root.scrollHeight;
    const most = end - height;
    // The reading line starts at the top of the window and reaches its bottom
    // by the end of the page, so the first part is on at the start and the
    // last one fills up at the very end.
    const line = scrollY + (most > 0 ? clamp(scrollY / most, 0, 1) : 0) * height;

    let at = 0;
    let fill = 0;
    scenes.forEach((scene, i) => {
      const from = tops[i];
      const to = i + 1 < tops.length ? tops[i + 1] : end;
      const part = clamp((line - from) / Math.max(1, to - from), 0, 1);
      if (links[i]) links[i].style.setProperty('--f', part.toFixed(4));
      if (line >= from) { at = i; fill = part; }
    });

    if (at !== current && scenes[at]) {
      current = at;
      links.forEach((link, i) => {
        if (i === at) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      document.body.dataset.scene = scenes[at].dataset.scene;
      if (now && links[at]) now.textContent = links[at].textContent.trim();
    }
    if (tick && links[at]) {
      tick.style.setProperty('--x', (links[at].offsetLeft + links[at].offsetWidth * fill).toFixed(1) + 'px');
    }

    if (live) {
      let landed = 0;
      for (const string of strings) {
        // A tile sets off when its string enters at the bottom of the window
        // and lands when the string is a little below the middle.
        const y = string.getBoundingClientRect().top + wire;
        const p = clamp((height - y) / (height * 0.36), 0, 1);
        string.style.setProperty('--p', p.toFixed(4));
        string.classList.toggle('hit', p >= 1);
        if (p >= 1) landed += 1;
      }
      list.classList.toggle('chord', landed === strings.length);
    }
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(draw);
  }

  function refresh() {
    measure();
    queue();
  }

  // Reduced motion: the tiles stay where the stylesheet puts them.
  function motion() {
    live = strings.length > 0 && !still.matches;
    if (lanes) lanes.classList.toggle('is-live', live);
    if (!live && list) {
      strings.forEach((string) => {
        string.style.removeProperty('--p');
        string.classList.remove('hit');
      });
      list.classList.remove('chord');
    }
    refresh();
  }

  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', refresh);
  addEventListener('load', refresh);
  if ('ResizeObserver' in window) {
    const main = document.querySelector('main');
    if (main) new ResizeObserver(refresh).observe(main);
  }
  if (still.addEventListener) still.addEventListener('change', motion);
  motion();

  // The demo plays by itself while it is in view, unless the system asks for
  // less motion or the reader has paused it. The controls are there either way.
  const demo = document.getElementById('demo');
  if (demo && 'IntersectionObserver' in window) {
    let ours = false;     // the pause below, not the reader's
    let stopped = false;  // the reader paused it
    demo.addEventListener('pause', () => {
      if (!ours) stopped = true;
      ours = false;
    });
    demo.addEventListener('play', () => { stopped = false; });
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!stopped && !still.matches) demo.play().catch(() => {});
      } else if (!demo.paused) {
        ours = true;
        demo.pause();
      }
    }, { threshold: 0.35 }).observe(demo);
  }
})();
