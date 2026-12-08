// simple-rest page: the header, the working copy of the window under the
// headline, the schedule's token line, the TCP console's framings and the
// screen viewer. Without this script the page is complete: the window shows
// one request and its answer, the token line is empty and a screen opens as a
// plain picture. The few words the script writes come from #page-text, so the
// English and Polish pages share it.
(() => {
  const T = JSON.parse(document.getElementById('page-text')?.textContent || '{}');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const TOKEN_LENGTH = 105;
  const wait = (ms) => new Promise((done) => setTimeout(done, reduced ? 0 : ms));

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

  /* JSON in the app's colours. */
  const pretty = (value) => esc(JSON.stringify(value, null, 2)).replace(
    /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
    (m, str, colon, lit) => {
      if (str) return colon ? `<span class="k">${str}</span>${colon}` : `<span class="s">${str}</span>`;
      if (lit) return `<span class="b">${m}</span>`;
      return `<span class="n">${m}</span>`;
    });

  /* The working copy of the window. */
  const app = $('#app');
  if (app) {
    const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJkZXYiLCJleHAiOjE3NjUyMDQ4MDB9.Qx7cN2uXbT9LkVJ0w8mWg5d3H1pR6sYzA4eFiK0oC2E';
    const ENVS = {
      dev: { base: 'http://localhost:3000', user: 'dev@shop.test', password: 'dev-password', order_id: '1042', gh: 'https://api.github.com', token: TOKEN },
      prod: { base: 'https://api.shop.example', user: 'ops@shop.example', password: 'k7#Lq2!vR9', order_id: '58211', gh: 'https://api.github.com', token: TOKEN }
    };
    const json = { 'Content-Type': 'application/json' };
    const bearer = { type: 'Bearer', value: '{{token}}' };
    const ids = (env) => (env === 'prod' ? [58211, 58214, 58230] : [1042, 1043, 1044]);
    const REQS = {
      login: {
        name: 'Login', method: 'POST', url: '{{base}}/auth/token', headers: json,
        body: '{\n  "username": "{{user}}",\n  "password": "{{password}}"\n}',
        reply: () => ({ code: 200, text: 'OK', ms: [41, 126], body: { access_token: TOKEN, token_type: 'Bearer', expires_in: 300 }, extra: { 'Cache-Control': 'no-store' } })
      },
      orders: {
        name: 'Open orders', method: 'GET', url: '{{base}}/orders?status=open&limit=2', headers: { Accept: 'application/json' }, auth: bearer,
        reply: (env) => {
          const [a, b] = ids(env);
          return { code: 200, text: 'OK', ms: [38, 92], body: { items: [{ id: a, status: 'open', total: 129.9 }, { id: b, status: 'open', total: 48 }], next: `/orders?status=open&limit=2&after=${b}` } };
        }
      },
      order: {
        name: 'Order', method: 'GET', url: '{{base}}/orders/{{order_id}}', headers: { Accept: 'application/json' }, auth: bearer,
        reply: (env) => ({ code: 200, text: 'OK', ms: [22, 71], body: { id: ids(env)[0], status: 'open', created: '2026-12-07T14:22:05Z', items: [{ sku: 'KB-104', name: 'Keyboard', qty: 1, price: 129.9 }], total: 129.9, currency: 'PLN' } })
      },
      create: {
        name: 'Create order', method: 'POST', url: '{{base}}/orders', headers: json, auth: bearer,
        body: '{\n  "items": [{ "sku": "KB-104", "qty": 2 }],\n  "note": "Leave at reception"\n}',
        reply: (env) => ({ code: 201, text: 'Created', ms: [57, 148], body: { id: ids(env)[2], status: 'open', total: 259.8 }, extra: { Location: `/orders/${ids(env)[2]}` } })
      },
      pay: {
        name: 'Mark as paid', method: 'PATCH', url: '{{base}}/orders/{{order_id}}', headers: json, auth: bearer,
        body: '{ "status": "paid" }',
        reply: (env) => ({ code: 200, text: 'OK', ms: [31, 88], body: { id: ids(env)[0], status: 'paid' } })
      },
      cancel: {
        name: 'Cancel order', method: 'DELETE', url: '{{base}}/orders/{{order_id}}', auth: bearer,
        reply: () => ({ code: 204, text: 'No Content', ms: [19, 64], body: null })
      },
      release: {
        name: 'Latest release', method: 'GET', url: '{{gh}}/repos/Mysttic/simple-rest/releases/latest', headers: { Accept: 'application/vnd.github+json' },
        reply: () => ({
          code: 200, text: 'OK', ms: [436, 436], proto: 'HTTP/2.0',
          body: {
            tag_name: 'v1.4.0', name: 'simple-rest 1.4.0', published_at: '2026-11-05T17:52:51Z',
            assets: [
              { name: 'simple-rest-1.4.0-windows-amd64.exe', size: 7977984 },
              { name: 'simple-rest-1.4.0-linux-amd64', size: 7757986 },
              { name: 'simple-rest-1.4.0-linux-arm64', size: 7209122 },
              { name: 'simple-rest-1.4.0-checksums.txt', size: 294 }
            ]
          },
          extra: { 'X-RateLimit-Remaining': '59' }
        })
      }
    };

    // The names are the page's own, read from the list, so each language
    // keeps its words.
    $$('[data-req]', app).forEach((b) => {
      const r = REQS[b.dataset.req];
      const text = [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      if (r && text) r.name = text;
    });

    const state = { req: 'orders', env: 'dev', rt: 'params', pt: 'body', mode: 'response', busy: false, last: {}, history: [] };
    const el = {
      name: $('[data-req-name]', app), method: $('[data-method]', app), url: $('[data-url]', app),
      pane: $('[data-req-pane]', app), status: $('[data-status]', app), out: $('[data-out]', app),
      send: $('[data-send]', app), curl: $('[data-curl]', app), env: $('[data-env]', app),
      host: $('[data-host]', app), hcount: $('[data-hcount]', app), list: $('[data-side-list]', app),
      histCount: $('[data-hist-count]', app)
    };
    const colList = el.list.innerHTML;
    const vars = () => ENVS[state.env];
    const resolve = (text) => String(text).replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars() ? vars()[k] : m));
    const marked = (text) => esc(text).replace(/\{\{(\w+)\}\}/g, (m, k) => `<span class="v" title="${esc(k in vars() ? (k === 'token' ? vars()[k].slice(0, 12) + '…' : vars()[k]) : '')}">${m}</span>`);
    const hostOf = (url) => { try { return new URL(url).host; } catch { return url; } };
    const bytes = (s) => new TextEncoder().encode(s).length;

    function answer(id) {
      const r = REQS[id].reply(state.env);
      const text = r.body == null ? '' : JSON.stringify(r.body, null, 2);
      const ms = state.env === 'prod' ? r.ms[1] : r.ms[0];
      const proto = r.proto || (state.env === 'prod' ? 'HTTP/2.0' : 'HTTP/1.1');
      const headers = Object.assign(
        r.body == null ? {} : { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(bytes(text)) },
        { Date: new Date().toUTCString(), 'X-Request-Id': Math.random().toString(16).slice(2, 10) },
        r.extra || {});
      return { code: r.code, text: r.text, ms, proto, size: bytes(text), body: r.body, headers };
    }

    function drawRequest() {
      const r = REQS[state.req];
      el.name.textContent = r.name;
      el.method.textContent = r.method;
      el.method.className = `method m m-${r.method}`;
      el.url.innerHTML = marked(r.url);
      el.host.textContent = hostOf(resolve(r.url));
      $$('[data-req]', app).forEach((b) => b.setAttribute('aria-current', String(b.dataset.req === state.req)));
      $$('[data-rt]', app).forEach((b) => {
        b.setAttribute('aria-selected', String(b.dataset.rt === state.rt));
        if (!b.dataset.label) b.dataset.label = b.textContent.trim();
        const n = b.dataset.rt === 'headers' ? Object.keys(r.headers || {}).length : 0;
        const dot = (b.dataset.rt === 'body' && r.body) || (b.dataset.rt === 'auth' && r.auth);
        b.innerHTML = esc(b.dataset.label) + (n ? ` <i>${n}</i>` : '') + (dot ? ' <i>•</i>' : '');
      });
      drawPane();
    }

    function drawPane() {
      const r = REQS[state.req];
      const rows = (pairs) => `<table class="kv"><tr><th>Key</th><th>Value</th></tr>${pairs.map(([k, v]) => `<tr><td>${marked(k)}</td><td>${marked(v)}</td></tr>`).join('')}</table>`;
      let html;
      if (state.rt === 'params') {
        const q = r.url.split('?')[1];
        html = q ? rows(q.split('&').map((p) => p.split('='))) : `<p class="pane-note">—</p>`;
      } else if (state.rt === 'headers') {
        html = r.headers ? rows(Object.entries(r.headers)) : `<p class="pane-note">—</p>`;
      } else if (state.rt === 'body') {
        html = r.body ? `<pre class="pane-code">${marked(r.body)}</pre>` : `<p class="pane-note">none</p>`;
      } else if (state.rt === 'auth') {
        html = r.auth ? rows([['Type', r.auth.type], ['Token', r.auth.value]]) : `<p class="pane-note">No auth</p>`;
      } else {
        html = rows([['Timeout', '30 s'], ['Follow redirects', 'on'], ['Verify TLS', 'on'], ['Cookie jar', 'on']]);
      }
      el.pane.innerHTML = html;
    }

    function drawStatus(res) {
      if (!res) { el.status.innerHTML = `<b class="wait">${esc(T.sending || 'Sending…')}</b>`; return; }
      const cls = res.code < 300 ? 'ok' : res.code < 400 ? 'redir' : 'bad';
      el.status.innerHTML = `<b class="${cls}">${res.code} ${esc(res.text)}</b><span>${res.ms} ms</span><span>${res.size} B</span><span>${res.proto}</span>`;
    }

    function drawOut() {
      const res = state.last[state.req];
      el.out.classList.remove('wrap');
      $$('[data-pt]', app).forEach((b) => b.setAttribute('aria-selected', String(state.mode === 'response' && b.dataset.pt === state.pt)));
      if (state.mode === 'curl') {
        const r = REQS[state.req];
        const lines = [`curl${r.method === 'GET' ? '' : ' -X ' + r.method} '${resolve(r.url)}'`];
        Object.entries(r.headers || {}).forEach(([k, v]) => lines.push(`  -H '${k}: ${resolve(v)}'`));
        if (r.auth) lines.push(`  -H 'Authorization: Bearer ${vars().token}'`);
        if (r.body) lines.push(`  --data-raw '${resolve(r.body).replace(/\s*\n\s*/g, ' ')}'`);
        const cmd = lines.join(' \\\n');
        el.out.classList.add('wrap');
        el.out.innerHTML = `<button type="button" class="copy" data-copy>${esc(T.copy || 'Copy')}</button>${esc(cmd)}`;
        $('[data-copy]', el.out).addEventListener('click', async (e) => {
          try { await navigator.clipboard.writeText(cmd); e.target.textContent = T.copied || 'Copied'; } catch { /* the viewer may refuse */ }
        });
        return;
      }
      if (state.mode === 'env') {
        const v = vars();
        const w = Math.max(...Object.keys(v).map((k) => k.length)) + 2;
        const rows = Object.entries(v).filter(([k]) => k !== 'token').map(([k, val]) => `<span class="k">${esc(k.padEnd(w))}</span>${esc(k === 'password' ? '••••••••' : val)}`);
        rows.push(`<span class="k">${'token'.padEnd(w)}</span><span class="s">${esc(v.token.slice(0, 6))}… (${v.token.length} ${esc(T.chars || 'chars')})</span>  <span class="h">${esc(T.envSet || '')}</span>`);
        el.out.innerHTML = `<span class="h">${esc(T.envTitle || 'Variables of')} ${esc(state.env)}</span>\n\n${rows.join('\n')}`;
        return;
      }
      if (state.mode === 'import' || state.mode === 'export') {
        el.out.classList.add('wrap');
        el.out.innerHTML = `<span class="h">${esc(state.mode === 'import' ? T.importNote : T.exportNote)}</span>`;
        return;
      }
      if (!res) { el.out.innerHTML = `<span class="h">${esc(T.pressSend || '')}</span>`; return; }
      if (state.pt === 'headers') {
        el.out.innerHTML = Object.entries(res.headers).map(([k, v]) => `<span class="k">${esc(k)}</span>: ${esc(v)}`).join('\n');
      } else {
        el.out.innerHTML = res.body == null ? `<span class="h">${esc(T.noBody || 'No body')}</span>` : pretty(res.body);
      }
      el.hcount.textContent = Object.keys(res.headers).length;
    }

    function drawSide(which) {
      $$('[data-side]', app).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.side === which)));
      if (which === 'hist') {
        el.list.innerHTML = state.history.length
          ? `<ul class="hist">${state.history.map((h) => `<li><span class="m m-${h.method}">${h.method}</span><span>${esc(h.name)}</span><small>${h.at} · ${h.code} · ${h.ms} ms · ${esc(h.env)}</small></li>`).join('')}</ul>`
          : `<p class="side-empty">${esc(T.historyEmpty || '')}</p>`;
      } else {
        el.list.innerHTML = colList;
        bindReqs();
        drawRequest();
      }
    }

    async function send() {
      if (state.busy) return;
      state.busy = true;
      state.mode = 'response';
      el.send.disabled = true;
      drawStatus(null);
      el.out.innerHTML = '';
      const nodes = $$('[data-node]', app);
      const wires = $$('.wire', app);
      const res = answer(state.req);
      const hop = async (i, dir) => {
        const w = wires[i];
        w.classList.remove('out', 'back');
        void w.offsetWidth;
        w.classList.add(dir);
        await wait(330);
      };
      nodes[0].classList.add('on');
      await hop(0, 'out');
      nodes[1].classList.add('on');
      await hop(1, 'out');
      nodes[2].classList.add('on');
      await wait(Math.min(res.ms, 450));
      await hop(1, 'back');
      await hop(0, 'back');
      nodes.forEach((n) => n.classList.remove('on'));
      wires.forEach((w) => w.classList.remove('out', 'back'));
      state.last[state.req] = res;
      const r = REQS[state.req];
      const now = new Date();
      state.history.unshift({ method: r.method, name: r.name, code: res.code, ms: res.ms, env: state.env, at: now.toTimeString().slice(0, 8) });
      state.history = state.history.slice(0, 200);
      el.histCount.textContent = state.history.length;
      if ($('[data-side="hist"]', app).getAttribute('aria-selected') === 'true') drawSide('hist');
      drawStatus(res);
      drawOut();
      el.send.disabled = false;
      state.busy = false;
    }

    function pick(id) {
      if (state.busy) return;
      state.req = id;
      state.mode = 'response';
      const r = REQS[id];
      state.rt = r.body ? 'body' : r.url.includes('?') ? 'params' : r.auth ? 'auth' : 'headers';
      drawRequest();
      const res = state.last[id];
      if (res) drawStatus(res); else el.status.innerHTML = `<b class="wait">${esc(T.notSent || '')}</b>`;
      drawOut();
    }

    function bindReqs() {
      $$('[data-req]', app).forEach((b) => b.addEventListener('click', () => pick(b.dataset.req)));
    }

    bindReqs();
    $$('[data-rt]', app).forEach((b) => b.addEventListener('click', () => { state.rt = b.dataset.rt; drawRequest(); }));
    $$('[data-pt]', app).forEach((b) => b.addEventListener('click', () => { state.mode = 'response'; state.pt = b.dataset.pt; drawOut(); }));
    $$('[data-side]', app).forEach((b) => b.addEventListener('click', () => drawSide(b.dataset.side)));
    $$('[data-panel]', app).forEach((b) => b.addEventListener('click', () => { state.mode = state.mode === b.dataset.panel ? 'response' : b.dataset.panel; drawOut(); }));
    el.send.addEventListener('click', send);
    el.curl.addEventListener('click', () => { state.mode = state.mode === 'curl' ? 'response' : 'curl'; drawOut(); });
    el.env.addEventListener('change', () => {
      state.env = el.env.value;
      state.last = {};
      if (state.mode !== 'env') state.mode = 'response';
      drawRequest();
      el.status.innerHTML = `<b class="wait">${esc(T.notSent || '')}</b><span>env ${esc(state.env)}</span>`;
      drawOut();
    });
    app.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); send(); } });

    // The first answer is there before anyone presses anything.
    state.last.orders = answer('orders');
    drawRequest();
    drawStatus(state.last.orders);
    drawOut();
  }

  /* Schedules: a token every four minutes, each living five, on a fifteen
     minute line that runs thirty times faster than the clock. */
  const sched = $('[data-sched]');
  if (sched) {
    const track = $('[data-life]', sched);
    const ago = $('[data-sched-ago]', sched);
    const next = $('[data-sched-next]', sched);
    const tok = $('[data-sched-token]', sched);
    const cap = $('[data-sched-cap]', sched);
    const SPAN = 900, LIFE = 300, EVERY = 240, SPEED = 30;
    const tails = ['Qx7c', 'm2Pa', 'R9dL', 'v4Ke'];
    const issues = [0, 240, 480, 720];
    track.innerHTML = issues.map((s, i) => `<div class="token lane-${i % 2}" style="left:${(s / SPAN) * 100}%;width:${(Math.min(LIFE, SPAN - s) / SPAN) * 100}%" hidden>token ${i + 1}</div>`).join('') + '<div class="cursor"></div>';
    const bars = $$('.token', track);
    const cursor = $('.cursor', track);
    const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    let shown = -1;
    const paint = (t) => {
      const at = Math.floor(t / EVERY);
      cursor.style.left = `calc(${(t / SPAN) * 100}% - 1px)`;
      bars.forEach((b, i) => { b.hidden = issues[i] > t; b.classList.toggle('live', i === at); });
      const since = t - issues[at];
      ago.textContent = since < 60 ? `${Math.floor(since)}s` : `${Math.floor(since / 60)}m`;
      next.textContent = `${T.nextRun || 'in'} ${clock(issues[at] + EVERY - t)}`;
      if (shown !== at) { shown = at; tok.textContent = `eyJhbG…${tails[at]} (${TOKEN_LENGTH} ${T.chars || 'chars'})`; }
    };
    if (reduced) {
      paint(330);
    } else {
      if (cap && T.faster) cap.textContent += ' ' + T.faster;
      let start = null, running = false, frame = 0;
      const step = (now) => {
        if (start === null) start = now;
        paint((((now - start) / 1000) * SPEED) % SPAN);
        if (running) frame = requestAnimationFrame(step);
      };
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !running) { running = true; start = null; frame = requestAnimationFrame(step); }
        else if (!entry.isIntersecting && running) { running = false; cancelAnimationFrame(frame); }
      }).observe(sched);
      paint(0);
    }
  }

  /* The TCP console: one device per framing, what goes out and what comes back. */
  const tcp = $('[data-tcp]');
  if (tcp) {
    const NAMES = { '\x0b': 'VT', '\x1c': 'FS', '\r': 'CR', '\n': 'LF', '\x02': 'STX', '\x03': 'ETX' };
    const show = (s) => esc(s).replace(/([|^~])/g, '$1<wbr>').replace(/[\x0b\x1c\r\n\x02\x03]/g, (c) => `<i>&lt;${NAMES[c]}&gt;</i><wbr>`);
    const PRESETS = {
      none: { name: 'Echo service', host: '10.0.0.5:7', frame: '—', tx: 'hello', rx: 'hello', ms: 2 },
      lf: { name: 'Sensor gateway', host: '10.0.0.12:5000', frame: '… 0A', tx: 'READ temp\n', rx: 'temp=21.4\n', ms: 4 },
      crlf: { name: 'Scale', host: '192.168.1.31:4001', frame: '… 0D 0A', tx: 'SI\r\n', rx: 'S S      12.345 g\r\n', ms: 38 },
      mllp: {
        name: 'Lab analyser', host: '192.168.1.40:2575', frame: '0B … 1C 0D',
        tx: '\x0bMSH|^~\\&|SIMPLE-REST|LAB|ANALYZER|LAB|20261002093000||ORM^O01|MSG00042|P|2.5\rPID|1||100234||Kowalska^Anna||19850312|F\rORC|NW|ORD-7781\rOBR|1|ORD-7781||CBC^Complete blood count\x1c\r',
        rx: '\x0bMSH|^~\\&|ANALYZER|LAB|SIMPLE-REST|LAB|20261002093000||ACK^O01|ACKMSG00042|P|2.5\rMSA|AA|MSG00042\x1c\r',
        ms: 47
      },
      stx: { name: 'Terminal', host: '10.0.0.20:6000', frame: '02 … 03', tx: '\x02STATUS\x03', rx: '\x02READY\x03', ms: 12 }
    };
    const stamp = (d) => d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0');
    const draw = (key, animate) => {
      const p = PRESETS[key];
      $$('[data-frame]', tcp).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.frame === key)));
      $('[data-tcp-name]', tcp).textContent = (T.devices || {})[key] || p.name;
      $('[data-tcp-host]', tcp).textContent = p.host;
      $('[data-tcp-frame]', tcp).textContent = p.frame;
      const t0 = new Date();
      const t1 = new Date(t0.getTime() + p.ms);
      const row = (dir, d, s) => `<div class="row ${dir}${animate ? ' is-new' : ''}"><span class="t">${stamp(d)}</span><span class="d">${dir.toUpperCase()}</span><span class="b">${new TextEncoder().encode(s).length} B</span><span class="x">${show(s)}</span></div>`;
      $('[data-tcp-log]', tcp).innerHTML = row('tx', t0, p.tx) + row('rx', t1, p.rx);
      $('[data-tcp-reply]', tcp).textContent = `${T.reply || 'Reply in'} ${p.ms} ms`;
    };
    $$('[data-frame]', tcp).forEach((b) => b.addEventListener('click', () => draw(b.dataset.frame, true)));
    tcp.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
      const tabs = $$('[data-frame]', tcp);
      const i = tabs.findIndex((b) => b.getAttribute('aria-selected') === 'true');
      const j = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : -1;
      if (j < 0) return;
      e.preventDefault();
      tabs[j].focus();
      draw(tabs[j].dataset.frame, true);
    });
    draw('mllp', false);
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
      title.textContent = $('span', shot).textContent;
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
