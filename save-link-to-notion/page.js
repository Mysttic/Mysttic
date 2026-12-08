// Save Link to Notion page. The playground: a browser with four sample pages
// and the Reading list database next to it. Select a sentence and save it from
// the bubble, open the extension's popup, or press Quick save; the row lands in
// the table, the Gallery or the Board, and a click opens it. Saving a page that
// is already there updates its row. If the visitor does nothing for a few
// seconds the playground plays itself once. The screens open in a viewer.
// Without this script the playground is a still picture with the table filled
// in, and the screens open as pictures. All words come from the page itself,
// so the English and Polish pages share this file.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  // The header gets a line once the page moves.
  const onScroll = () => document.body.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Arrow keys and Home/End move along a row of tabs.
  const tablist = (buttons, select) => {
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => select(i));
      button.addEventListener('keydown', (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: buttons.length - 1 - i }[event.key];
        if (step === undefined) return;
        event.preventDefault();
        const next = (i + step + buttons.length) % buttons.length;
        select(next);
        buttons[next].focus();
      });
    });
  };
  const mark = (buttons, at) => buttons.forEach((button, i) => {
    button.setAttribute('aria-selected', String(i === at));
    button.tabIndex = i === at ? 0 : -1;
  });

  const play = document.querySelector('[data-play]');
  const wordsNode = document.getElementById('play-words');
  if (play && wordsNode) {
    const words = JSON.parse(wordsNode.textContent);
    const $ = (sel) => play.querySelector(sel);
    const view = $('[data-view]');
    const pages = [...play.querySelectorAll('[data-page]')];
    const tabButtons = [...play.querySelectorAll('[data-tab]')];
    const viewButtons = [...play.querySelectorAll('[data-v]')];
    const addr = $('[data-addr]');
    const bubble = $('[data-bubble]');
    const pop = $('[data-pop]');
    const ext = $('[data-ext]');
    const badge = $('[data-badge]');
    const db = $('[data-db]');
    const count = $('[data-count]');
    const toast = $('[data-toast]');
    const peek = $('[data-peek]');
    const f = {
      title: $('[data-f-title]'), hl: $('[data-f-hl]'), note: $('[data-f-note]'),
      tags: $('[data-f-tags]'), clip: $('[data-f-clip]'), save: $('[data-f-save]'), known: $('[data-known]'),
    };

    document.body.classList.add('is-live');
    play.closest('section').querySelectorAll('[data-btabs], [data-quick], [data-ext], [data-views], [data-hint]').forEach((node) => { node.hidden = false; });
    const hintOff = document.querySelector('[data-hint-off]');
    if (hintOff) hintOff.hidden = true;

    // What a "name:colour" list says.
    const pair = (text) => { const [name, colour] = text.split(':'); return { name, colour }; };
    const colourOf = (node) => ((node.className.match(/c-(\w+)/) || [])[1] || 'gray');

    // The rows already in the database, read from the table on the page.
    const rows = [...play.querySelectorAll('tr[data-row]')].map((tr) => ({
      url: tr.dataset.url,
      title: tr.querySelector('.nm').textContent,
      fav: pair(tr.dataset.fav),
      cover: tr.dataset.cover,
      type: (() => { const t = tr.querySelector('td .t'); return { name: t.textContent, colour: colourOf(t) }; })(),
      tags: [...tr.querySelectorAll('td:nth-of-type(2) .t')].map((t) => ({ name: t.textContent, colour: colourOf(t) })),
      hl: tr.querySelector('.hl').textContent,
      note: tr.dataset.note || '',
      when: tr.querySelector('.when').textContent,
      body: null,
    }));
    const plural = new Intl.PluralRules(document.documentElement.lang || 'en');
    let current = 0;
    let shown = 'table';
    let fresh = null;
    let peeked = null;
    let opener = null;

    const tag = (t, as = 'b') => { const node = el(as, `t c-${t.colour}`, t.name); return node; };
    const favicon = (fav) => { const node = el('span', `fav f-${fav.colour}`, fav.name); node.setAttribute('aria-hidden', 'true'); return node; };

    // The three views of the database.
    const table = $('[data-table]');
    const tableScroll = table.closest('.db-scroll');
    const renderTable = () => {
      table.tBodies[0].replaceChildren(...rows.map((row) => {
        const tr = el('tr');
        tr.dataset.row = row.url;
        const th = el('th'); th.scope = 'row';
        const name = el('button', 'nm'); name.type = 'button';
        name.append(favicon(row.fav), el('span', '', row.title));
        name.addEventListener('click', () => openPeek(row.url, name));
        th.append(name);
        const type = el('td'); type.append(tag(row.type));
        const tags = el('td'); tags.append(...row.tags.map((t) => tag(t)));
        tr.append(th, type, tags, el('td', 'hl', row.hl), el('td', 'when', row.when));
        tr.addEventListener('click', (event) => { if (!event.target.closest('button')) name.click(); });
        if (row.url === fresh) tr.classList.add('fresh');
        return tr;
      }));
      return tableScroll;
    };
    const card = (row) => {
      const button = el('button');
      button.type = 'button';
      if (shown === 'gallery') button.append(el('i', `cv-${row.cover}`));
      const title = el('b'); title.append(favicon(row.fav), document.createTextNode(row.title));
      const tags = el('span', 'tags'); tags.append(...row.tags.map((t) => tag(t, 'span')));
      button.append(title, tags);
      button.addEventListener('click', () => openPeek(row.url, button));
      if (row.url === fresh) button.classList.add('fresh');
      return button;
    };
    const renderGallery = () => { const grid = el('div', 'gal'); grid.append(...rows.map(card)); return grid; };
    const renderBoard = () => {
      const board = el('div', 'board');
      const types = [];
      rows.forEach((row) => { if (!types.some((t) => t.name === row.type.name)) types.push(row.type); });
      board.append(...types.map((type) => {
        const column = el('section');
        const items = rows.filter((row) => row.type.name === type.name);
        const head = el('h4'); head.append(tag(type, 'span'), document.createTextNode(String(items.length)));
        column.append(head, ...items.map(card));
        return column;
      }));
      return board;
    };
    const render = () => {
      count.textContent = `${rows.length} ${words.pages[plural.select(rows.length)] || words.pages.other}`;
      const node = shown === 'gallery' ? renderGallery() : shown === 'board' ? renderBoard() : renderTable();
      if (node !== db.firstElementChild) db.replaceChildren(node);
      fresh = null;
    };

    // The peek: a saved row opened at the side, like Notion's side peek.
    const openPeek = (url, from) => {
      const row = rows.find((r) => r.url === url);
      if (!row) return;
      peeked = url;
      if (from) opener = from;
      const bar = el('div', 'p-bar');
      const close = el('button', '', `⇥ ${words.close}`); close.type = 'button';
      close.addEventListener('click', closePeek);
      bar.append(close);
      const cover = el('div', `p-cover cv-${row.cover}`);
      const inner = el('div', 'p-in');
      const icon = el('div', `p-icon f-${row.fav.colour}`, row.fav.name); icon.setAttribute('aria-hidden', 'true');
      const props = el('dl', 'p-props');
      const prop = (label, value) => {
        const line = el('div');
        const dd = el('dd');
        if (value == null || value === '' || (Array.isArray(value) && !value.length)) dd.append(el('span', 'none', words.empty));
        else if (Array.isArray(value)) dd.append(...value);
        else if (value instanceof Node) dd.append(value);
        else dd.textContent = value;
        line.append(el('dt', '', label), dd);
        props.append(line);
      };
      prop(words.props.link, el('span', 'link', `https://${row.url}`));
      prop(words.props.type, tag(row.type));
      prop(words.props.tags, row.tags.map((t) => tag(t)));
      prop(words.props.hl, row.hl);
      prop(words.props.note, row.note);
      prop(words.props.saved, row.when);
      const body = el('div', 'p-body');
      if (row.body) {
        body.append(el('h5', '', words.clipped), ...row.body.map((node) => node.cloneNode(true)));
      } else {
        body.append(el('p', 'empty', words.noBody));
      }
      inner.append(icon, el('h4', '', row.title), props, body);
      peek.replaceChildren(bar, cover, inner);
      peek.hidden = false;
      close.focus({ preventScroll: true });
    };
    const closePeek = () => {
      if (peek.hidden) return;
      peek.hidden = true;
      peeked = null;
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
    peek.addEventListener('keydown', (event) => { if (event.key === 'Escape') closePeek(); });

    let toastTimer;
    const say = (text) => {
      toast.textContent = text;
      toast.classList.add('on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('on'), 2800);
    };
    let badgeTimer;
    const tick = () => {
      badge.classList.add('on');
      clearTimeout(badgeTimer);
      badgeTimer = setTimeout(() => badge.classList.remove('on'), 1800);
    };

    // Saving: a new row on top, or the row that is there updated.
    const page = () => pages[current];
    const pageTags = () => page().dataset.tags.split(' ').map(pair);
    const save = ({ title, hl = '', note = '', tags = pageTags(), clip = false }) => {
      const p = page();
      const url = p.dataset.url;
      const body = clip ? [...p.querySelector('.s-body').children].map((node) => {
        const copy = node.cloneNode(true);
        copy.querySelectorAll('[data-key], .marked').forEach((span) => span.replaceWith(...span.childNodes));
        return copy;
      }) : null;
      const known = rows.find((row) => row.url === url);
      if (known) {
        known.title = title || known.title;
        tags.forEach((t) => { if (!known.tags.some((k) => k.name === t.name)) known.tags.push(t); });
        known.hl = hl || known.hl;
        known.note = note || known.note;
        known.body = body || known.body;
      } else {
        rows.unshift({
          url, title: title || p.querySelector('.s-title').textContent, fav: pair(p.dataset.fav), cover: p.dataset.cover,
          type: pair(p.dataset.type), tags, hl, note, when: words.justNow, body,
        });
      }
      fresh = url;
      render();
      say(known ? words.updated : words.saved);
      tick();
      if (peeked === url) openPeek(url);
    };

    // The selection and its bubble.
    let selection = '';
    let range = null;
    const hideBubble = () => { bubble.hidden = true; bubble.classList.remove('press'); };
    const placeBubble = () => {
      if (!pop.hidden) return;
      const sel = getSelection();
      const article = page();
      if (!sel.rangeCount || sel.isCollapsed || !article.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        selection = ''; range = null; hideBubble(); return;
      }
      const text = sel.toString().trim().replace(/\s+/g, ' ');
      if (text.length < 3) { hideBubble(); return; }
      selection = text;
      range = sel.getRangeAt(0).cloneRange();
      const box = range.getBoundingClientRect();
      const frame = view.getBoundingClientRect();
      const half = Math.min(110, frame.width / 2);
      bubble.style.left = `${Math.max(half, Math.min(frame.width - half, box.left + box.width / 2 - frame.left))}px`;
      bubble.style.top = `${Math.max(48, box.top - frame.top)}px`;
      bubble.hidden = false;
    };
    let selTimer;
    document.addEventListener('selectionchange', () => { clearTimeout(selTimer); selTimer = setTimeout(placeBubble, 120); });
    // Pressing these must not drop the selection they act on.
    [bubble, ext, $('[data-quick]')].forEach((b) => b.addEventListener('mousedown', (event) => event.preventDefault()));
    const keepMark = () => {
      if (!range) return;
      try { const span = el('span', 'marked'); range.surroundContents(span); } catch (e) { /* across paragraphs: leave it */ }
    };
    bubble.addEventListener('click', () => {
      const text = selection;
      keepMark();
      getSelection().removeAllRanges();
      hideBubble();
      save({ hl: text });
    });

    // The popup.
    const closePop = (focus) => {
      if (pop.hidden) return;
      pop.hidden = true;
      ext.setAttribute('aria-expanded', 'false');
      if (focus) ext.focus({ preventScroll: true });
    };
    const openPop = () => {
      const p = page();
      const known = rows.find((row) => row.url === p.dataset.url);
      f.title.value = known ? known.title : p.querySelector('.s-title').textContent;
      f.hl.value = selection;
      f.note.value = known ? known.note : '';
      f.clip.checked = false;
      f.known.hidden = !known;
      if (known) f.known.textContent = known.when === words.justNow ? words.knownNow : words.known.replace('{date}', known.when);
      f.save.textContent = known ? words.update : words.save;
      const offer = [...pageTags(), { name: words.laterTag, colour: 'gray' }];
      f.tags.replaceChildren(...offer.map((t, i) => {
        const button = el('button', `t c-${t.colour}`, t.name);
        button.type = 'button';
        button.dataset.colour = t.colour;
        button.setAttribute('aria-pressed', String(i < offer.length - 1));
        button.addEventListener('click', () => button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true')));
        return button;
      }));
      hideBubble();
      pop.hidden = false;
      ext.setAttribute('aria-expanded', 'true');
      f.title.focus({ preventScroll: true });
    };
    ext.addEventListener('click', () => (pop.hidden ? openPop() : closePop(true)));
    $('[data-pop-close]').addEventListener('click', () => closePop(true));
    pop.addEventListener('keydown', (event) => { if (event.key === 'Escape') closePop(true); });
    f.save.addEventListener('click', () => {
      const tags = [...f.tags.querySelectorAll('[aria-pressed="true"]')].map((b) => ({ name: b.textContent, colour: b.dataset.colour }));
      if (f.hl.value.trim() && f.hl.value.trim() === selection) keepMark();
      save({ title: f.title.value.trim(), hl: f.hl.value.trim(), note: f.note.value.trim(), tags, clip: f.clip.checked });
      getSelection().removeAllRanges();
      closePop(true);
    });

    $('[data-quick]').addEventListener('click', () => {
      const text = selection;
      if (text) keepMark();
      getSelection().removeAllRanges();
      hideBubble();
      closePop(false);
      save({ hl: text });
    });

    // The browser's tabs and the database's views.
    const showPage = (i) => {
      current = i;
      mark(tabButtons, i);
      pages.forEach((p, n) => { p.hidden = n !== i; });
      addr.textContent = pages[i].dataset.url;
      closePop(false);
      hideBubble();
      const sel = getSelection();
      if (sel.rangeCount && play.contains(sel.anchorNode)) sel.removeAllRanges();
    };
    tablist(tabButtons, showPage);
    const showView = (i) => {
      shown = viewButtons[i].dataset.v;
      mark(viewButtons, i);
      render();
    };
    tablist(viewButtons, showView);
    render();

    // Once, if nobody touches it: a sentence is selected, saved from the
    // bubble, and the database turns to its gallery and back.
    let touched = false;
    ['pointerdown', 'keydown', 'focusin'].forEach((type) => play.addEventListener(type, (event) => { if (event.isTrusted) touched = true; }));
    const demo = async () => {
      await wait(2500);
      const key = page().querySelector('[data-key]');
      if (touched || !key || !getSelection().isCollapsed) return;
      const r = document.createRange();
      r.selectNodeContents(key);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      await wait(1500);
      if (touched || bubble.hidden) return;
      bubble.classList.add('press');
      await wait(250);
      if (touched) { hideBubble(); return; }
      bubble.click();
      await wait(2600);
      if (touched) return;
      showView(1);
      await wait(3000);
      if (touched) return;
      showView(0);
    };
    if (!still && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        demo();
      }, { threshold: 0.3 });
      io.observe(play);
    }
  }

  // The viewer: a tap on a screen opens it whole, the arrows and keys step
  // through the rest. Without <dialog> the link opens the picture itself.
  const viewer = document.querySelector('.viewer');
  const shots = [...document.querySelectorAll('[data-gallery-item]')];
  if (viewer && typeof viewer.showModal === 'function' && shots.length) {
    const img = viewer.querySelector('img');
    const caption = viewer.querySelector('figcaption');
    let at = 0;
    const show = (i) => {
      at = (i + shots.length) % shots.length;
      const shot = shots[at];
      img.src = shot.href;
      img.alt = shot.querySelector('img').alt;
      caption.textContent = shot.dataset.caption || '';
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
