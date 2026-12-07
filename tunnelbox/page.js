// Tunnelbox page: the header's line once the page moves, the section in view
// in the header, and the screenshot viewer. Without this script the page is
// complete: a tile of the gallery opens its screenshot as a plain picture.
(() => {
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

  // The gallery: a tile opens its whole screenshot over the page, with the
  // previous and next ones a click or an arrow key away. The screenshots are
  // taken at twice the panel's size, so they are shown at half their pixels,
  // or narrower when the window is.
  const viewer = document.querySelector('.viewer');
  const shots = [...document.querySelectorAll('.gallery .shot')];
  if (viewer && shots.length && typeof viewer.showModal === 'function') {
    const picture = viewer.querySelector('.viewer-body img');
    const body = viewer.querySelector('.viewer-body');
    const title = viewer.querySelector('.viewer-title');
    const count = viewer.querySelector('.viewer-count');
    let at = 0;

    const show = (index) => {
      at = (index + shots.length) % shots.length;
      const shot = shots[at];
      picture.removeAttribute('src');
      picture.width = Math.round(Number(shot.dataset.width) / 2);
      picture.height = Math.round(Number(shot.dataset.height) / 2);
      picture.alt = shot.querySelector('img').alt;
      picture.src = shot.href;
      title.textContent = shot.querySelector('strong').textContent;
      count.textContent = (at + 1) + ' / ' + shots.length;
      body.scrollTop = 0;
    };

    shots.forEach((shot, i) => shot.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      show(i);
      viewer.showModal();
    }));
    viewer.querySelector('.viewer-prev').addEventListener('click', () => show(at - 1));
    viewer.querySelector('.viewer-next').addEventListener('click', () => show(at + 1));
    viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
    viewer.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') show(at - 1);
      else if (event.key === 'ArrowRight') show(at + 1);
    });
    // A click on the dark around the picture closes it, as Escape does.
    viewer.addEventListener('click', (event) => {
      if (event.target === viewer || event.target === body) viewer.close();
    });
    viewer.addEventListener('close', () => shots[at].focus());
  }
})();
