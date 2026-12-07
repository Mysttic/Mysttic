// Tunnelbox page: the scroll moves the packet along the top bar, changes the
// stage light, lays the panel's window flat and sends a packet down each
// connection's pipe. Without this script the page is complete and still:
// every connection is up and the window lies flat.
(() => {
  const root = document.documentElement;
  const scenes = [...document.querySelectorAll('main [data-scene]')];
  const links = [...document.querySelectorAll('.bar a')];
  const packet = document.querySelector('.packet');
  const now = document.querySelector('.now');
  const tunnels = document.querySelector('.tunnels');
  const list = tunnels ? tunnels.querySelector('.conns') : null;
  const conns = list ? [...list.querySelectorAll('.conn')] : [];
  const count = tunnels ? tunnels.querySelector('.tunnels-head .count') : null;
  const frame = document.querySelector('.window .frame');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  let tops = [];      // where each part starts, in page pixels
  let current = -1;
  let live = false;   // the page follows the scroll
  let queued = false;

  function measure() {
    const end = root.scrollHeight;
    tops = scenes.map((scene, i) => (i === 0 ? 0 : scene.getBoundingClientRect().top + scrollY));
    scenes.forEach((scene, i) => {
      const span = (i + 1 < tops.length ? tops[i + 1] : end) - tops[i];
      if (links[i]) links[i].style.setProperty('--w', String(Math.max(1, Math.round(span))));
    });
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
    if (packet && links[at]) {
      packet.style.setProperty('--x', (links[at].offsetLeft + links[at].offsetWidth * fill).toFixed(1) + 'px');
    }

    if (!live) return;

    // The window lies flat once the top of the page has scrolled by a third
    // of the window's height.
    if (frame) frame.style.setProperty('--tilt', (1 - clamp(scrollY / (height * 0.33), 0, 1)).toFixed(4));

    let up = 0;
    for (const conn of conns) {
      // A packet sets off when its connection enters at the bottom of the
      // window and lands when the connection is a little below the middle.
      const top = conn.getBoundingClientRect().top;
      const p = clamp((height - top) / (height * 0.42), 0, 1);
      conn.style.setProperty('--p', p.toFixed(4));
      conn.classList.toggle('up', p >= 1);
      if (p >= 1) up += 1;
    }
    tunnels.classList.toggle('all', up === conns.length);
    if (count) count.textContent = String(up);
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

  // Reduced motion: everything stays where the stylesheet puts it.
  function motion() {
    live = !still.matches;
    root.classList.toggle('rise-live', live && 'IntersectionObserver' in window);
    if (tunnels) tunnels.classList.toggle('is-live', live && conns.length > 0);
    if (!live) {
      conns.forEach((conn) => {
        conn.style.removeProperty('--p');
        conn.classList.remove('up');
      });
      if (tunnels) tunnels.classList.remove('all');
      if (count) count.textContent = String(conns.length);
      if (frame) frame.style.removeProperty('--tilt');
    }
    refresh();
  }

  // Pictures and cards rise into place once, as they come into view.
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        seen.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.rise').forEach((el) => seen.observe(el));
  }

  // The ciphertext behind the security heading: random, and different on
  // every visit, like the real thing.
  const cipher = document.querySelector('.cipher');
  if (cipher) {
    const hex = '0123456789abcdef';
    const bytes = new Uint8Array(160);
    for (let row = 0; row < 4; row += 1) {
      (window.crypto || window.msCrypto).getRandomValues(bytes);
      let text = '';
      for (const b of bytes) text += hex[b >> 4] + hex[b & 15] + (Math.random() < 0.12 ? ' ' : '');
      const span = document.createElement('span');
      span.textContent = text + text;
      cipher.appendChild(span);
    }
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
})();
