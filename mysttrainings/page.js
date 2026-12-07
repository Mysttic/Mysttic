// mysttrainings page. The scroll fills the progress line in the top bar like
// the player's line over a workout, marks the part being read and ticks off the
// four steps one by one. The screens open in a viewer. Without this script, or with
// reduced motion, the page is complete and still: every step is done.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const parts = [...document.querySelectorAll('main [data-part]')];
  const links = [...document.querySelectorAll('.sets a')];
  const progress = document.querySelector('.progress');
  const now = document.querySelector('.now');
  const count = now && now.querySelector('.count');
  const label = now && now.querySelector('b');
  const of = root.lang === 'pl' ? ' z ' : ' of ';

  if (still.matches || !('IntersectionObserver' in window)) root.classList.add('no-motion');

  let current = -1;
  let queued = false;

  function draw() {
    queued = false;
    const most = root.scrollHeight - innerHeight;
    const done = most > 0 ? Math.min(1, Math.max(0, scrollY / most)) : 1;
    if (progress) progress.style.setProperty('--done', done.toFixed(4));
    document.body.classList.toggle('scrolled', scrollY > 40);

    const line = scrollY + innerHeight * 0.35;
    let at = 0;
    parts.forEach((part, i) => { if (part.offsetTop <= line) at = i; });
    if (done >= 0.995) at = parts.length - 1;
    if (at !== current) {
      current = at;
      links.forEach((link, i) => {
        if (i === at) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      if (count) count.textContent = (at + 1) + of + parts.length;
      if (label && links[at]) label.textContent = links[at].textContent.trim();
    }
  }
  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  draw();

  if (!root.classList.contains('no-motion')) {
    // Steps: each one is ticked off in fire as it comes into view.
    const steps = [...document.querySelectorAll('.steps li')];
    const stepWatch = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const i = steps.indexOf(entry.target);
      setTimeout(() => entry.target.classList.add('done'), 180 * (i % 4));
      stepWatch.unobserve(entry.target);
    }), { threshold: 0.6 });
    steps.forEach((step) => stepWatch.observe(step));


    // Cards rise into place as they arrive.
    const cards = [...document.querySelectorAll('.who article, .feature, .join-steps li, .gallery li')];
    cards.forEach((card) => card.classList.add('rise'));
    const riseWatch = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      riseWatch.unobserve(entry.target);
    }), { threshold: 0.15 });
    cards.forEach((card) => riseWatch.observe(card));
  }

  // The screens scroll sideways: the arrows move them by what is in view.
  const gallery = document.querySelector('.gallery');
  const back = document.querySelector('.arrow.prev');
  const forth = document.querySelector('.arrow.next');
  if (gallery && back && forth) {
    const step = (dir) => gallery.scrollBy({ left: dir * gallery.clientWidth * 0.9, behavior: still.matches ? 'auto' : 'smooth' });
    const ends = () => {
      back.disabled = gallery.scrollLeft <= 2;
      forth.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2;
    };
    back.hidden = forth.hidden = false;
    back.addEventListener('click', () => step(-1));
    forth.addEventListener('click', () => step(1));
    gallery.addEventListener('scroll', ends, { passive: true });
    addEventListener('resize', ends);
    gallery.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
    });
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
