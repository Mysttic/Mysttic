// simple-hl7 page: the header, the record under the headline played back once,
// the fault picker, the response-time chart, the scenarios run row by row, the
// view switch and the screen viewer. Without this script the page is complete:
// the record shows its final state, the frame shows the correct one, the table
// under the chart holds the numbers, the protocol holds its results and a
// screen opens as a plain picture. The words the script writes come from
// #page-text, so the English and Polish pages share it.
(() => {
  const T = JSON.parse(document.getElementById('page-text')?.textContent || '{}');
  const lang = document.documentElement.lang || 'en';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ms = (v) => `${v.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${T.ms || 'ms'}`;
  const wait = (t) => new Promise((done) => setTimeout(done, reduced ? 0 : t));
  const once = (el, run, threshold = 0.35) => {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { run(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); run(); }
    }, { threshold });
    io.observe(el);
  };

  /* Header: a line once the page moves, and the section in view. */
  {
    const header = $('.site-header');
    const links = $$('.nav a[href^="#"]');
    const targets = links.map((a) => document.querySelector(a.getAttribute('href')));
    let queued = false;
    const draw = () => {
      queued = false;
      header?.classList.toggle('scrolled', scrollY > 4);
      const line = innerHeight / 3;
      let at = -1;
      targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= line) at = i; });
      links.forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    draw();
  }

  /* The record: the message goes out byte by byte, the time runs along the
     ruler, the ACK comes back, the checks pass and the verdict is stamped. */
  {
    const record = $('[data-record]');
    if (record && !reduced && record.animate) {
      const [sent, ack] = $$('.lane .bytes', record);
      const bar = $('.ruler-bar', record);
      const counter = $('[data-ms]', record);
      const total = 46.8;
      const fade = [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }];
      let t = 150;
      [...sent.children].forEach((el) => { el.animate(fade, { duration: 260, delay: t, fill: 'backwards', easing: 'ease-out' }); t += 45; });
      t += 120;
      const ruler = 1100;
      bar.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: ruler, delay: t, fill: 'backwards', easing: 'cubic-bezier(.3,.1,.3,1)' });
      $$('.ruler-key li', record).forEach((el, i) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: t + i * (ruler / 4), fill: 'backwards' }));
      const start = performance.now() + t;
      counter.textContent = ms(0);
      const count = (now) => {
        const p = Math.min(1, Math.max(0, (now - start) / ruler));
        counter.textContent = ms(total * (1 - Math.pow(1 - p, 2)));
        if (p < 1) requestAnimationFrame(count); else counter.textContent = ms(total);
      };
      requestAnimationFrame(count);
      t += ruler + 60;
      [...ack.children].forEach((el) => { el.animate(fade, { duration: 260, delay: t, fill: 'backwards', easing: 'ease-out' }); t += 45; });
      $$('.lane', record)[1].querySelector('.lane-name').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: t - 200, fill: 'backwards' });
      t += 100;
      $$('.checks li', record).forEach((el) => { el.animate(fade, { duration: 240, delay: t, fill: 'backwards', easing: 'ease-out' }); t += 70; });
      $('.stamp', record).animate(
        [{ opacity: 0, transform: 'rotate(-2deg) scale(1.6)' }, { opacity: 1, transform: 'rotate(-2deg) scale(.96)', offset: .75 }, { opacity: 1, transform: 'rotate(-2deg) scale(1)' }],
        { duration: 360, delay: t + 80, fill: 'backwards', easing: 'ease-in' }
      );
    }
  }

  /* Faults: the same admission, broken the ways gateways break it. The
     messages are the program's own (src/mllp/framing.js, src/hl7/encoding.js
     and their Polish versions in public/js/format.js). */
  {
    const box = $('[data-faults]');
    if (box) {
      const F = T.faults || {};
      const c = (hex, cls = '') => `<span class="c${cls ? ' ' + cls : ''}">${hex}</span>`;
      const g = (html) => `<span class="g">${html}</span>`;
      const msh = (enc) => g(`<b>MSH</b>|^~\\&amp;|HIS|SZPITAL_LODZ|…|${enc ? '<mark>UNICODE UTF-8</mark>' : 'UNICODE UTF-8'}`);
      const evn = g('<b>EVN</b>|A01|…');
      const pid = (name) => g(`<b>PID</b>|1||…||${name}||…`);
      const pv1 = g('<b>PV1</b>|1|I|…');
      const NAME = 'Zażółć^Gęślą^Jaźń';
      const BYTES = '5A 61 BF F3 B3 E6 5E 47 EA 9C 6C B9 5E 4A 61 9F F1'.split(' ');
      const hex = () => `<p class="said-label">${esc(T.pidBytes || 'PID-5')}</p><div class="hex">${BYTES.map((b, i) => {
        const bad = parseInt(b, 16) > 0x7f;
        return `<span${bad ? ' class="bad"' : ''}>${b}<small>${esc([...NAME][i])}</small></span>`;
      }).join('')}</div>`;
      const frame = (sep, end, opts = {}) => [
        c('0B'), msh(opts.enc), c(sep, opts.sepCls), evn, c(sep, opts.sepCls),
        pid(opts.enc ? '<mark class="bad">Za���^G�l�^Ja��</mark>' : NAME), c(sep, opts.sepCls), pv1, opts.lastSep ?? c(sep, opts.sepCls), end
      ].join('\n');
      const END = c('1C', 'end') + c('0D', 'end');
      const FRAMES = {
        ok: () => frame('0D', END),
        suffix: () => frame('0D', c('0D', 'bad') + c('0A', 'bad')),
        lf: () => frame('0A', END, { sepCls: 'bad' }),
        nocr: () => frame('0D', END, { lastSep: c('0D', 'ghost') }),
        enc: () => frame('0D', END, { enc: true })
      };
      const bytes = $('[data-fault-bytes]', box);
      const msg = $('[data-fault-msg]', box);
      const note = $('[data-fault-note]', box);
      const tabs = $$('[data-fault]', box);
      const draw = (key) => {
        tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.fault === key)));
        bytes.innerHTML = FRAMES[key]() + (key === 'enc' ? hex() : '');
        const text = F[key] || {};
        if (text.msg) msg.textContent = text.msg;
        if (text.note) note.textContent = text.note;
        msg.classList.toggle('ok', key === 'ok');
        if (!reduced && msg.animate) msg.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
      };
      tabs.forEach((b) => b.addEventListener('click', () => draw(b.dataset.fault)));
      $('[role="tablist"]', box).addEventListener('keydown', (e) => {
        const i = tabs.findIndex((b) => b.getAttribute('aria-selected') === 'true');
        const j = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : -1;
        if (j < 0) return;
        e.preventDefault();
        tabs[j].focus();
        draw(tabs[j].dataset.fault);
      });
      draw('ok');
    }
  }

  /* Response times: scenario 08's twenty ACKs. One series, so no legend; the
     table under the chart is its text version. */
  {
    const plot = $('[data-plot]');
    if (plot) {
      const VALUES = [46.3, 46.9, 47.4, 48.3, 47.6, 45.9, 46.1, 52.8, 47.0, 46.6, 46.2, 47.9, 46.8, 49.1, 46.4, 46.0, 47.3, 58.7, 46.9, 46.5];
      const TOP = 60;
      const sorted = [...VALUES].sort((a, b) => a - b);
      const p95 = sorted[Math.max(0, Math.ceil(0.95 * sorted.length) - 1)];
      const pct = (v) => `${(v / TOP) * 100}%`;
      const grid = [0, 20, 40, 60].map((v) => `<div class="grid-line${v ? '' : ' base'}" style="--y:${pct(v)}"><span>${v === TOP ? `${v} ${esc(T.ms || 'ms')}` : v}</span></div>`).join('');
      const bars = VALUES.map((v, i) => {
        const n = i + 1;
        const label = n === 1 || n % 5 === 0 ? `<em>${n}</em>` : '';
        return `<span class="bar" data-i="${i}"><i style="--h:${pct(v)}"></i>${label}</span>`;
      }).join('');
      plot.innerHTML = `${grid}<div class="bars">${bars}</div><div class="p95" style="--y:${pct(p95)}"><span>${esc(T.p95 || 'p95')} ${ms(p95)}</span></div><div class="tip" hidden></div>`;
      const tip = $('.tip', plot);
      $$('.bar', plot).forEach((bar) => {
        bar.addEventListener('mouseenter', () => {
          const i = Number(bar.dataset.i);
          const v = VALUES[i];
          tip.textContent = `${T.message || 'Message'} ${i + 1}: ${T.ack || 'ACK'} AA ${ms(v)}`;
          tip.hidden = false;
          const half = tip.offsetWidth / 2;
          const x = bar.offsetLeft + bar.offsetWidth / 2;
          tip.style.left = `${Math.min(Math.max(x, half), plot.offsetWidth - half)}px`;
          tip.style.top = `${plot.offsetHeight * (1 - v / TOP)}px`;
        });
        bar.addEventListener('mouseleave', () => { tip.hidden = true; });
      });
      if (!reduced && plot.animate) {
        const marks = $$('.bar i', plot);
        marks.forEach((m) => { m.style.transform = 'scaleY(0)'; });
        once(plot, () => {
          marks.forEach((m, i) => {
            m.style.transform = '';
            m.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 420, delay: i * 35, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.3,1)' });
          });
        });
      }
    }
  }

  /* Scenarios: the protocol fills in row by row, as a run does. */
  {
    const table = $('[data-protocol]');
    const again = $('[data-run]');
    if (table) {
      const cells = $$('tbody td:last-child', table);
      const done = cells.map((td) => td.innerHTML);
      let busy = false;
      const run = async () => {
        if (busy) return;
        busy = true;
        if (again) again.disabled = true;
        cells.forEach((td) => { td.innerHTML = '<span class="res wait">—</span>'; });
        for (let i = 0; i < cells.length; i += 1) {
          cells[i].innerHTML = `<span class="res run">${esc(T.running || 'running…')}</span>`;
          await wait(i === 5 ? 520 : 260);
          cells[i].innerHTML = done[i];
        }
        busy = false;
        if (again) { again.hidden = false; again.disabled = false; }
      };
      again?.addEventListener('click', run);
      if (reduced) { if (again) again.hidden = false; } else once(table, run, 0.4);
    }
  }

  /* Views: Simple and Full, the app's own switch. */
  {
    const seg = $('[data-views]');
    const screen = $('[data-screen]');
    if (seg && screen) {
      const buttons = $$('[data-view]', seg);
      const pick = (key) => {
        buttons.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.view === key)));
        $$('[data-view-img]', screen).forEach((img) => { img.hidden = img.dataset.viewImg !== key; });
      };
      buttons.forEach((b) => {
        b.addEventListener('click', () => pick(b.dataset.view));
        b.addEventListener('pointerenter', () => { const img = $(`[data-view-img="${b.dataset.view}"]`, screen); if (img) img.loading = 'eager'; }, { once: true });
      });
      seg.addEventListener('keydown', (e) => {
        const i = buttons.findIndex((b) => b.getAttribute('aria-selected') === 'true');
        const j = e.key === 'ArrowRight' ? (i + 1) % buttons.length : e.key === 'ArrowLeft' ? (i - 1 + buttons.length) % buttons.length : -1;
        if (j < 0) return;
        e.preventDefault();
        buttons[j].focus();
        pick(buttons[j].dataset.view);
      });
    }
  }

  /* The viewer: a tile opens its whole screen, the others an arrow away. */
  const viewer = $('.viewer');
  const shots = $$('.gallery .shot');
  if (viewer && shots.length && typeof viewer.showModal === 'function') {
    const picture = $('.viewer-body img', viewer);
    const body = $('.viewer-body', viewer);
    const title = $('.viewer-title', viewer);
    const count = $('.viewer-count', viewer);
    let at = 0;
    const show = (i) => {
      at = (i + shots.length) % shots.length;
      const shot = shots[at];
      picture.removeAttribute('src');
      picture.width = Number(shot.dataset.width);
      picture.height = Number(shot.dataset.height);
      picture.alt = $('img', shot).alt;
      picture.src = shot.href;
      title.textContent = $('strong', shot).textContent;
      count.textContent = `${at + 1} / ${shots.length}`;
      body.scrollTop = 0;
    };
    shots.forEach((shot, i) => shot.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      show(i);
      viewer.showModal();
    }));
    $('.viewer-prev', viewer).addEventListener('click', () => show(at - 1));
    $('.viewer-next', viewer).addEventListener('click', () => show(at + 1));
    $('.viewer-close', viewer).addEventListener('click', () => viewer.close());
    viewer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(at - 1);
      else if (e.key === 'ArrowRight') show(at + 1);
    });
    viewer.addEventListener('click', (e) => { if (e.target === viewer || e.target === body) viewer.close(); });
    viewer.addEventListener('close', () => shots[at].focus());
  }
})();
