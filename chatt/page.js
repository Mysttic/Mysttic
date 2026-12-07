// Chatt page. The top bar marks the part being read. The demo film under the
// headline plays by itself, muted, unless the system asks for less motion.
// Pointing at a road beside the radar, or moving to it with the keyboard,
// brings out its ring. The screens open in a viewer. Without this script the
// page is complete: the film has its controls and the radar shows every road.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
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
  draw();

  // The film: muted, looping, playing only while it is in view.
  const film = document.getElementById('demo');
  if (film && !still.matches && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) film.play().catch(() => {});
      else film.pause();
    }), { threshold: 0.3 }).observe(film);
  }

  // The radar: a road in focus brings out its ring.
  const radar = document.querySelector('.radar');
  document.querySelectorAll('.road[data-road]').forEach((road) => {
    const on = () => radar && radar.setAttribute('data-on', road.dataset.road);
    const off = () => radar && radar.removeAttribute('data-on');
    road.addEventListener('pointerenter', on);
    road.addEventListener('pointerleave', off);
    road.addEventListener('focus', on);
    road.addEventListener('blur', off);
  });

  if (!still.matches && 'IntersectionObserver' in window) {
    const cards = [...document.querySelectorAll('.steps li, .who article, .list li, .road, .points > div, .store')];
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
