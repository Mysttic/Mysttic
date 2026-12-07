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
  // The heading: each line is sized to run the full width of the page.
  const heading = document.querySelector('.hero h1');
  const headLines = heading ? [...heading.querySelectorAll('.line')] : [];
  function fitHeading() {
    if (!headLines.length) return;
    // On a phone a full-width line would be too small: the heading wraps.
    const narrow = innerWidth < 640;
    heading.classList.toggle('is-fit', !narrow);
    if (narrow) { headLines.forEach((line) => { line.style.fontSize = ''; }); return; }
    const room = heading.clientWidth;
    for (const line of headLines) {
      line.style.fontSize = '100px';
      const natural = line.getBoundingClientRect().width;
      line.style.fontSize = natural > 0 ? (Math.floor(100 * room / natural * 0.995 * 10) / 10) + 'px' : '';
    }
  }
  if (headLines.length) {
    fitHeading();
    addEventListener('resize', fitHeading);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeading);
  }

  // How it looks: the big screen follows the strip under it, and any shot on
  // the page opens full size in a lightbox. Without the script every shot is
  // a plain link to its picture.
  const pl = (root.lang || '').startsWith('pl');
  const words = pl
    ? { prev: 'Poprzedni zrzut', next: 'Następny zrzut', close: 'Zamknij', box: 'Zrzuty ekranu w pełnym rozmiarze' }
    : { prev: 'Previous screenshot', next: 'Next screenshot', close: 'Close', box: 'Screenshots at full size' };

  const zoomable = [...document.querySelectorAll('a[data-zoom]')];
  const shot = (a) => ({ src: a.getAttribute('href'), alt: (a.querySelector('img') || {}).alt || '' });
  const swipe = (el, onLeft, onRight) => {
    let x0 = null;
    el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
    el.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) (dx < 0 ? onLeft : onRight)();
    });
    el.addEventListener('pointercancel', () => { x0 = null; });
  };
  const swap = (img, item) => {
    if (img.getAttribute('src') === item.src) return;
    const next = new Image();
    next.src = item.src;
    img.classList.add('is-out');
    const show = () => {
      img.src = item.src;
      img.alt = item.alt;
      requestAnimationFrame(() => img.classList.remove('is-out'));
    };
    const ready = next.decode ? next.decode() : Promise.resolve();
    Promise.all([ready.catch(() => {}), new Promise((r) => setTimeout(r, still.matches ? 0 : 140))]).then(show);
  };

  let openAt = null;
  if (zoomable.length && typeof HTMLDialogElement === 'function') {
    const box = document.createElement('dialog');
    box.className = 'lightbox';
    box.setAttribute('aria-label', words.box);
    box.innerHTML =
      '<img alt="" draggable="false">' +
      '<button class="close" type="button">×</button>' +
      '<button class="nav prev" type="button"></button>' +
      '<button class="nav next" type="button"></button>' +
      '<span class="count" aria-live="polite"></span>';
    document.body.append(box);
    const big = box.querySelector('img');
    const count = box.querySelector('.count');
    box.querySelector('.close').setAttribute('aria-label', words.close);
    box.querySelector('.prev').setAttribute('aria-label', words.prev);
    box.querySelector('.next').setAttribute('aria-label', words.next);
    let items = [];
    let at = 0;

    const show = (i, first) => {
      at = (i + items.length) % items.length;
      if (first) { big.src = items[at].src; big.alt = items[at].alt; } else swap(big, items[at]);
      count.textContent = (at + 1) + ' / ' + items.length;
      if (items.length > 1) [at + 1, at - 1].forEach((j) => { new Image().src = items[(j + items.length) % items.length].src; });
    };
    // A shot opens among the shots of its own group: the strip, or alone.
    openAt = (a) => {
      const group = zoomable.filter((z) => z.dataset.zoom === a.dataset.zoom);
      items = group.map(shot);
      box.classList.toggle('single', items.length < 2);
      show(group.indexOf(a), true);
      root.classList.add('has-lightbox');
      box.showModal();
    };
    box.addEventListener('close', () => root.classList.remove('has-lightbox'));
    box.querySelector('.close').addEventListener('click', () => box.close());
    box.querySelector('.prev').addEventListener('click', () => show(at - 1));
    box.querySelector('.next').addEventListener('click', () => show(at + 1));
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    box.addEventListener('keydown', (e) => {
      if (items.length < 2) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
    });
    swipe(big, () => items.length > 1 && show(at + 1), () => items.length > 1 && show(at - 1));

    zoomable.forEach((a) => {
      if (a.closest('.thumbs')) return; // the strip picks, the big screen opens
      a.addEventListener('click', (e) => { e.preventDefault(); openAt(a); });
    });
  }

  const gallery = document.querySelector('[data-gallery]');
  if (gallery) {
    const view = gallery.querySelector('.view');
    const open = view.querySelector('.open');
    const screen = open.querySelector('img');
    const thumbs = [...gallery.querySelectorAll('.thumbs a')];
    let at = 0;

    const pick = (i, focus) => {
      at = (i + thumbs.length) % thumbs.length;
      const a = thumbs[at];
      thumbs.forEach((t) => t.removeAttribute('aria-current'));
      a.setAttribute('aria-current', 'true');
      open.href = a.getAttribute('href');
      swap(screen, shot(a));
      const strip = a.closest('.thumbs');
      if (strip.scrollWidth > strip.clientWidth) {
        const li = a.parentElement;
        strip.scrollTo({ left: li.offsetLeft - (strip.clientWidth - li.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
      }
      if (focus) a.focus();
    };

    thumbs.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); pick(i); }));
    view.querySelectorAll('.nav').forEach((b) => {
      b.hidden = false;
      b.addEventListener('click', () => pick(at + (b.classList.contains('prev') ? -1 : 1)));
    });
    gallery.querySelector('.thumbs').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); pick(at - 1, true); }
      if (e.key === 'ArrowRight') { e.preventDefault(); pick(at + 1, true); }
    });
    if (openAt) {
      open.addEventListener('click', (e) => {
        e.preventDefault();
        openAt(thumbs[at]);
      });
    }
    swipe(open, () => pick(at + 1), () => pick(at - 1));
    // A swipe on the big screen must not also open the lightbox.
    let downX = 0;
    open.addEventListener('pointerdown', (e) => { downX = e.clientX; });
    open.addEventListener('click', (e) => {
      if (Math.abs(e.clientX - downX) > 10 && e.clientX !== 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
  }
})();
