// Save Link to Notion page. The hero marks a sentence in the article, presses
// the shortcut, and the article drops into the database as its newest row,
// over and over while it is in view. The top bar marks the part being read,
// the tally counts up once, cards rise into place, and the screens open in a
// viewer. Without this script, or when the system asks for less motion, the
// page is complete and still: the sentence is marked and the row is there.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  // The scene: the sentence is marked, the three keys go down one by one,
  // the toolbar icon shows its tick, the row drops in, a pause, and again.
  const scene = document.querySelector('[data-scene]');
  if (scene && !still) {
    const mark = scene.querySelector('[data-mark]');
    const keys = [...scene.querySelectorAll('[data-press] kbd')];
    const ext = scene.querySelector('[data-ext]');
    const row = scene.querySelector('[data-row]');
    const done = scene.querySelector('[data-done]');
    let visible = true;
    scene.classList.add('is-live');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0.2 }).observe(scene);
    }
    const reset = () => {
      mark.classList.remove('on');
      keys.forEach((key) => key.classList.remove('down'));
      ext.classList.remove('on');
      row.classList.remove('in');
      done.classList.remove('show');
    };
    const run = async () => {
      for (;;) {
        while (!visible || document.hidden) await wait(400);
        reset();
        await wait(900);
        mark.classList.add('on');
        await wait(1300);
        for (const key of keys) {
          key.classList.add('down');
          await wait(140);
        }
        await wait(260);
        keys.forEach((key) => key.classList.remove('down'));
        ext.classList.add('on');
        await wait(350);
        row.classList.add('in');
        await wait(500);
        done.classList.add('show');
        await wait(3800);
      }
    };
    run();
  }

  // The tally counts up once, the first time it comes into view.
  if (!still && 'IntersectionObserver' in window) {
    const numbers = [...document.querySelectorAll('[data-count]')];
    const watch = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      watch.unobserve(entry.target);
      const el = entry.target;
      const to = Number(el.dataset.count);
      const start = performance.now();
      const tick = (now) => {
        const t = clamp((now - start) / 900);
        el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    numbers.forEach((el) => watch.observe(el));
  }

  // The top bar: which part is being read.
  const parts = [...document.querySelectorAll('main [data-part]')];
  const links = [...document.querySelectorAll('.sets a')];
  let current = '';
  let queued = false;
  function draw() {
    queued = false;
    document.body.classList.toggle('scrolled', scrollY > 20);
    const line = scrollY + innerHeight * 0.35;
    let at = parts[0];
    parts.forEach((part) => { if (part.offsetTop <= line) at = part; });
    if (scrollY + innerHeight >= root.scrollHeight - 4) at = parts[parts.length - 1];
    // A part with no link of its own lights the link of the part before it.
    let id = at ? at.id : '';
    for (let i = parts.indexOf(at); i >= 0 && !links.some((link) => link.hash === '#' + id); i--) id = parts[i].id;
    if (id !== current) {
      current = id;
      links.forEach((link) => {
        if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', queue);
  draw();

  // Cards rise into place the first time they are seen.
  if (!still && 'IntersectionObserver' in window) {
    const cards = [...document.querySelectorAll('.trio li, .case, .feats li, .pops li, .wide, .vows li, .setup li, .faq details')];
    cards.forEach((card) => card.classList.add('rise'));
    const watch = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      watch.unobserve(entry.target);
    }), { threshold: 0.12 });
    cards.forEach((card) => watch.observe(card));
  }

  // The viewer: a tap on a screen opens it whole, the arrows and keys step
  // through the rest. Without <dialog> the link opens the picture itself.
  const viewer = document.querySelector('.viewer');
  const shots = [...document.querySelectorAll('[data-gallery] a')];
  if (viewer && typeof viewer.showModal === 'function' && shots.length) {
    const img = viewer.querySelector('img');
    const caption = viewer.querySelector('figcaption');
    let at = 0;
    const show = (i) => {
      at = (i + shots.length) % shots.length;
      const shot = shots[at];
      img.src = shot.href;
      img.alt = shot.querySelector('img').alt;
      caption.textContent = shot.querySelector('span').textContent;
    };
    shots.forEach((shot, i) => shot.addEventListener('click', (event) => {
      event.preventDefault();
      show(i);
      viewer.showModal();
    }));
    viewer.querySelector('.prev').addEventListener('click', () => show(at - 1));
    viewer.querySelector('.next').addEventListener('click', () => show(at + 1));
    viewer.querySelector('.close').addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close(); });
    viewer.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') show(at - 1);
      if (event.key === 'ArrowRight') show(at + 1);
    });
  }
})();
