// Chatt page. The top bar marks the part being read. How it works is a
// thread: its messages arrive one by one as it comes into view, and each one
// gets its second tick, delivered, a moment later. The add-on switches can be
// flipped to see them move, and say that in the app they start off. The
// screens open in a viewer. Without this script, or with reduced motion, the
// page is complete and still: every message is there and delivered.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const parts = [...document.querySelectorAll('main [data-part]')];
  const links = [...document.querySelectorAll('.sets a')];
  const motion = !still.matches && 'IntersectionObserver' in window;

  let current = -1;
  let queued = false;
  function draw() {
    queued = false;
    document.body.classList.toggle('scrolled', scrollY > 20);
    const line = scrollY + innerHeight * 0.35;
    let at = 0;
    parts.forEach((part, i) => { if (part.offsetTop <= line) at = i; });
    if (scrollY + innerHeight >= root.scrollHeight - 4) at = parts.length - 1;
    if (at !== current) {
      current = at;
      const id = parts[at] && parts[at].id;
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

  if (motion) {
    // The thread: messages arrive in turn, then each is delivered.
    const thread = document.querySelector('.thread');
    if (thread) {
      thread.classList.add('motion');
      const msgs = [...thread.querySelectorAll('.msg')];
      const watch = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        watch.disconnect();
        msgs.forEach((msg, i) => {
          setTimeout(() => msg.classList.add('in'), 450 * i);
          setTimeout(() => msg.classList.add('done'), 450 * i + 700);
        });
      }, { threshold: 0.25 });
      watch.observe(thread);
    }

    const cards = [...document.querySelectorAll('.who-grid article, .feature, .addon, .store, .shield li')];
    cards.forEach((card) => card.classList.add('rise'));
    const riseWatch = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      riseWatch.unobserve(entry.target);
    }), { threshold: 0.15 });
    cards.forEach((card) => riseWatch.observe(card));

    // The demo plays by itself, muted; the controls are there either way.
    const film = document.getElementById('demo');
    if (film) {
      const play = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) film.play().catch(() => {});
        else film.pause();
      }), { threshold: 0.4 });
      play.observe(film);
    }
  }

  // Add-on switches: they move, and the line under them says where they start.
  document.querySelectorAll('.addon .switch').forEach((sw) => {
    const state = sw.closest('.addon').querySelector('.state');
    const off = state ? state.textContent : '';
    sw.addEventListener('click', () => {
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on));
      if (state) state.textContent = on ? sw.dataset.on : off;
    });
  });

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
