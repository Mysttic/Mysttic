// Save Link to Notion page. The highlighter crosses the headline once; on the
// desk the sentence is marked, the shortcut goes down and the saved page lands
// on the article, again while it is in view. The ways to save become tabs, the
// shelf of screens gets arrows, and the screens open in a viewer. Without this
// script, or when the system asks for less motion, the page is complete and
// still: the words are marked, the saved page lies on the desk, and the three
// ways to save are shown one under another.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  // The headline and the desk.
  const desk = document.querySelector('[data-desk]');
  const hl = document.querySelector('[data-hl]');
  if (desk && hl && !still) {
    const mark = desk.querySelector('[data-mark]');
    const keys = [...desk.querySelectorAll('[data-keys] kbd')];
    const saved = desk.querySelector('[data-saved]');
    let visible = true;
    document.body.classList.add('is-live');
    setTimeout(() => hl.classList.add('on'), 350);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0.25 }).observe(desk);
    }
    const run = async () => {
      for (;;) {
        while (!visible || document.hidden) await wait(400);
        mark.classList.remove('on');
        saved.classList.remove('in');
        await wait(1400);
        mark.classList.add('on');
        await wait(1300);
        for (const key of keys) { key.classList.add('down'); await wait(140); }
        await wait(220);
        keys.forEach((key) => key.classList.remove('down'));
        saved.classList.add('in');
        await wait(4800);
      }
    };
    run();
  }

  // The top bar gets its line once the page moves.
  const edge = () => document.body.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', edge, { passive: true });
  edge();

  // Ways to save: tabs, with arrow keys between them.
  const sw = document.querySelector('[data-switch]');
  if (sw) {
    const list = sw.querySelector('[role="tablist"]');
    const tabs = [...sw.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const pick = (i, focus) => {
      tabs.forEach((tab, j) => {
        const on = i === j;
        tab.setAttribute('aria-selected', on);
        tab.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
    };
    list.hidden = false;
    sw.classList.add('is-tabbed');
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => pick(i));
      tab.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') pick((i + 1) % tabs.length, true);
        if (event.key === 'ArrowLeft') pick((i - 1 + tabs.length) % tabs.length, true);
      });
    });
    pick(0);
  }

  // The shelf: arrows scroll it by one screen.
  const strip = document.querySelector('[data-strip]');
  const arrows = document.querySelector('.arrows');
  if (strip && arrows) {
    arrows.hidden = false;
    const step = () => strip.querySelector('li').offsetWidth + 24;
    arrows.querySelector('[data-prev]').addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: still ? 'auto' : 'smooth' }));
    arrows.querySelector('[data-next]').addEventListener('click', () => strip.scrollBy({ left: step(), behavior: still ? 'auto' : 'smooth' }));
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
