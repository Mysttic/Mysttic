// Chatt page. The headline's two lines are sized to run the full width of the
// page. The radar stays in view while the three roads scroll past it, and the
// lit range grows with the scroll: Bluetooth, then Wi-Fi, then the internet.
// The top bar marks the part being read, the demo film plays muted while it
// is in view, and the screens open in a viewer. Without this script, or when
// the system asks for less motion, the page is complete and still: the radar
// shows every road at once.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x) => Math.min(1, Math.max(0, x));

  // The headline: each line fills the width of the page.
  const heading = document.querySelector('.hero h1');
  const lines = heading ? [...heading.querySelectorAll('.line')] : [];
  function fitHeading() {
    if (!lines.length) return;
    heading.classList.add('is-fit');
    const room = heading.clientWidth;
    for (const line of lines) {
      line.style.fontSize = '100px';
      const natural = line.getBoundingClientRect().width;
      line.style.fontSize = natural > 0 ? (Math.floor(100 * room / natural * 0.995 * 10) / 10) + 'px' : '';
    }
  }
  if (lines.length) {
    fitHeading();
    addEventListener('resize', fitHeading);
    addEventListener('load', fitHeading);
    if (document.fonts) {
      // Measure again once the page's own typeface has replaced the fallback.
      if (document.fonts.load) document.fonts.load('800 100px Figtree').then(fitHeading, () => {});
      if (document.fonts.ready) document.fonts.ready.then(fitHeading);
    }
  }

  // The radar: how far each road has scrolled in decides how far the range
  // reaches. Beside the radar (wide windows) a road counts as it rises to the
  // level of the radar's centre; under the radar (phones) as it rises to
  // settle just below it. Distances are measured in the road's own height, so
  // the pace is the same on a small and on a tall screen.
  const scope = document.querySelector('[data-scope]');
  const bar = document.querySelector('.top');
  let range = () => {};
  if (scope && !still.matches) {
    const pin = scope.querySelector('.pin');
    const stages = [...scope.querySelectorAll('[data-stage]')];
    const reachers = [...scope.querySelectorAll('[data-reach]')];
    const marks = [...scope.querySelectorAll('[data-r]')].map((el) => ({ el, r: Number(el.dataset.r) }));
    const stops = [38, 90, 180, 270];
    const ease = (x) => x * x * (3 - 2 * x);
    let drawn = -1;
    let sized = [0, 0];
    scope.classList.add('is-live');
    range = () => {
      const height = innerHeight;
      const header = bar ? bar.offsetHeight : 0;
      const tall = pin.offsetHeight;
      const size = stages[0].offsetHeight;
      const beside = pin.getBoundingClientRect().right <= stages[0].getBoundingClientRect().left + 1;
      const last = stages[stages.length - 1].offsetHeight;
      if (tall !== sized[0] || last !== sized[1]) {
        sized = [tall, last];
        scope.style.setProperty('--pin', tall + 'px');
        scope.style.setProperty('--last', last + 'px');
      }
      // Where the pinned radar sits: its centre (beside) or its lower edge (under).
      const centre = Math.max(header + 16, (height + header - tall) / 2) + tall / 2;
      const under = header + tall;
      const to = beside ? centre - size * 0.12 : under + Math.min((height - under) * 0.12, 48);
      const from = to + size * (beside ? 0.6 : 0.7);
      let reach = stops[0];
      let now = -1;
      stages.forEach((stage, i) => {
        const box = stage.getBoundingClientRect();
        const at = beside ? box.top + box.height / 2 : box.top;
        const p = clamp((from - at) / (from - to));
        stage.style.setProperty('--p', p.toFixed(3));
        reach += (stops[i + 1] - stops[i]) * ease(p);
        if (p > 0.5) now = i;
      });
      stages.forEach((stage, i) => stage.classList.toggle('now', i === now));
      if (Math.abs(reach - drawn) < 0.05) return;
      drawn = reach;
      reachers.forEach((el) => el.setAttribute('r', reach.toFixed(1)));
      marks.forEach(({ el, r }) => el.classList.toggle('on', reach >= r - 1));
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
    range();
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
  if (film && film.play && !still.matches && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) film.play().catch(() => {});
      else film.pause();
    }), { threshold: 0.3 }).observe(film);
  }

  if (!still.matches && 'IntersectionObserver' in window) {
    const cards = [...document.querySelectorAll('.items > li, .store, .faq details')];
    cards.forEach((card) => card.classList.add('rise'));
    const watch = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      watch.unobserve(entry.target);
    }), { threshold: 0.15 });
    cards.forEach((card) => watch.observe(card));
  }

  // The screens scroll sideways: the arrows move them by what is in view.
  const gallery = document.querySelector('.gallery');
  const back = document.querySelector('.arrow.prev');
  const forth = document.querySelector('.arrow.next');
  if (gallery && back && forth) {
    const step = (dir) => gallery.scrollBy({ left: dir * gallery.clientWidth * 0.85, behavior: still.matches ? 'auto' : 'smooth' });
    const ends = () => {
      back.disabled = gallery.scrollLeft <= 2;
      forth.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2;
    };
    back.hidden = forth.hidden = false;
    back.addEventListener('click', () => step(-1));
    forth.addEventListener('click', () => step(1));
    gallery.addEventListener('scroll', ends, { passive: true });
    gallery.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
    });
    addEventListener('resize', ends);
    addEventListener('load', ends);
    ends();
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
