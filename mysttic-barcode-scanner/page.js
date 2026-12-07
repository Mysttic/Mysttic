// mysttic-barcode-scanner page. The hero scans its label and types the four
// values into the form, over and over while it is in view. In "How a scan
// comes apart" the code stays in view while the four steps scroll past, and
// each step lights its own layer. The top bar marks the part being read, the
// film plays muted while it is in view, the before and after picture follows
// a drag, and the screens open in a viewer. Without this script, or when the
// system asks for less motion, the page is complete and still: the form shows
// filled and every layer is lit.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  // The scene: a sweep of the laser, then the values typed one key at a time,
  // TAB moving to the next box, a pause on the finished form, and again.
  const scene = document.querySelector('[data-scene]');
  if (scene && !still) {
    const laser = scene.querySelector('.laser');
    const boxes = [...scene.querySelectorAll('[data-box]')];
    const done = scene.querySelector('[data-done]');
    const values = boxes.map((box) => box.textContent);
    let visible = true;
    scene.classList.add('is-live');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0.2 }).observe(scene);
    }
    const reset = () => {
      boxes.forEach((box) => { box.textContent = ''; box.classList.remove('on', 'full'); });
      done.classList.remove('show');
    };
    const run = async () => {
      for (;;) {
        while (!visible || document.hidden) await wait(400);
        reset();
        await wait(700);
        laser.classList.remove('go');
        void laser.offsetWidth;
        laser.classList.add('go');
        await wait(1150);
        for (let i = 0; i < boxes.length; i++) {
          const box = boxes[i];
          box.classList.add('on');
          for (const ch of values[i]) {
            box.textContent += ch;
            await wait(38);
          }
          box.classList.remove('on');
          box.classList.add('full');
          await wait(160);
        }
        done.classList.add('show');
        await wait(3600);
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

  // The steps: how far each has scrolled in decides which layers are lit.
  // Beside the code (wide windows) a step counts as it rises to the level of
  // the code's centre; under it (phones) as it rises to just below it.
  const scope = document.querySelector('[data-scope]');
  const bar = document.querySelector('.top');
  let steps = () => {};
  if (scope && !still) {
    const pin = scope.querySelector('.pin');
    const stages = [...scope.querySelectorAll('[data-stage]')];
    const layers = [...scope.querySelectorAll('.layer')];
    let sized = [0, 0];
    let shown = -2;
    scope.classList.add('is-live');
    steps = () => {
      const height = innerHeight;
      const header = bar ? bar.offsetHeight : 0;
      const tall = pin.offsetHeight;
      const size = stages[0].offsetHeight;
      const last = stages[stages.length - 1].offsetHeight;
      if (tall !== sized[0] || last !== sized[1]) {
        sized = [tall, last];
        scope.style.setProperty('--pin', tall + 'px');
        scope.style.setProperty('--last', last + 'px');
      }
      const beside = pin.getBoundingClientRect().right <= stages[0].getBoundingClientRect().left + 1;
      const centre = Math.max(header + 16, (height + header - tall) / 2) + tall / 2;
      const under = header + tall;
      const to = beside ? centre - size * 0.1 : under + Math.min((height - under) * 0.1, 40);
      const from = to + size * (beside ? 0.45 : 0.6);
      let now = -1;
      stages.forEach((stage, i) => {
        const box = stage.getBoundingClientRect();
        const at = beside ? box.top + box.height / 2 : box.top;
        const p = clamp((from - at) / (from - to));
        stage.style.setProperty('--p', p.toFixed(3));
        if (p > 0.5) now = i;
      });
      if (now === shown) return;
      shown = now;
      layers.forEach((layer, i) => {
        layer.classList.toggle('on', i <= Math.max(now, 0));
        layer.classList.toggle('now', i === now);
      });
      scope.classList.toggle('split-on', now >= 2);
    };
  }

  // The top bar: which part is being read.
  const parts = [...document.querySelectorAll('main [data-part]')];
  const links = [...document.querySelectorAll('.sets a')];
  let current = '';
  let queued = false;
  function draw() {
    queued = false;
    document.body.classList.toggle('scrolled', scrollY > 20);
    steps();
    const line = scrollY + innerHeight * 0.35;
    let at = parts[0];
    parts.forEach((part) => { if (part.offsetTop <= line) at = part; });
    if (scrollY + innerHeight >= root.scrollHeight - 4) at = parts[parts.length - 1];
    const id = at ? at.id : '';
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

  // The film: muted, looping, playing only while it is in view.
  const film = document.getElementById('demo');
  if (film && film.play && !still && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) film.play().catch(() => {});
      else film.pause();
    }), { threshold: 0.3 }).observe(film);
  }

  // Cards rise into place the first time they are seen.
  if (!still && 'IntersectionObserver' in window) {
    const cards = [...document.querySelectorAll('.case, .ladder li, .gallery li, .tile, .faq details, .items li')];
    cards.forEach((card) => card.classList.add('rise'));
    const watch = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      watch.unobserve(entry.target);
    }), { threshold: 0.12 });
    cards.forEach((card) => watch.observe(card));
  }

  // Before and after: a range input laid over the picture moves the line.
  // Without the script the picture stays split in the middle.
  document.querySelectorAll('[data-slider]').forEach((slider) => {
    const input = slider.querySelector('input');
    if (!input) return;
    input.hidden = false;
    const set = () => slider.style.setProperty('--at', input.value + '%');
    input.addEventListener('input', set);
    set();
  });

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
