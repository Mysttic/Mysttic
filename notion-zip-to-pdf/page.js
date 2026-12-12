/* Notion ZIP → PDF page. Everything here is a nicety: without this file
   the sheets read top to bottom, the settings sheet shows the contents page
   the converter printed with its default settings, and every page of the
   sample opens as a picture of its own.

   1. The viewer's bar counts the sheet in view, and the bookmarks on the
      left mark it.
   2. In chapter 1, a file of the export and its section light up together.
   3. Chapter 2 applies the settings to the sample handbook. samples.js holds,
      for every combination of the settings that move pages, how many pages
      the converter printed and where each section started; the other
      settings only change words. The words come from a JSON block in the
      page, so both languages share this file.
   4. Chapter 4 opens the pages of the sample in a viewer. */
(function () {
  'use strict';

  var lang = document.documentElement.lang === 'pl' ? 'pl' : 'en';
  var data = window.NZP_SAMPLES && window.NZP_SAMPLES[lang];
  var DEFAULT = 'A4|chapter|1|1|1';

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function fill(text, values) {
    return text.replace(/\{(\w+)\}/g, function (all, key) { return key in values ? values[key] : all; });
  }

  var plural = window.Intl && Intl.PluralRules ? new Intl.PluralRules(lang) : null;
  function counted(forms, n) {
    var form = plural ? plural.select(n) : (n === 1 ? 'one' : 'other');
    return fill(forms[form] || forms.other, { n: n });
  }

  function size(bytes) {
    var kb = bytes / 1024;
    var text = kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(kb)) + ' kB';
    return lang === 'pl' ? text.replace('.', ',') : text;
  }

  /* --- 1. The page in view ------------------------------------------------ */

  var sheets = [].slice.call(document.querySelectorAll('[data-sheet]'));
  var counter = document.querySelector('[data-counter]');
  var marks = [].slice.call(document.querySelectorAll('.marks a'));
  if (sheets.length && counter) {
    counter.querySelector('[data-count]').textContent = sheets.length;
    counter.hidden = false;
    var now = counter.querySelector('[data-now]');
    var shown = -1;
    var queued = false;
    var update = function () {
      queued = false;
      var line = window.innerHeight * 0.38;
      var current = 0;
      for (var i = 0; i < sheets.length; i++) {
        if (sheets[i].getBoundingClientRect().top <= line) current = i;
      }
      if (current === shown) return;
      shown = current;
      now.textContent = current + 1;
      var id = sheets[current].id;
      marks.forEach(function (link) {
        if (link.getAttribute('href') === '#' + id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };
    var queue = function () {
      if (!queued) { queued = true; window.requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  }

  /* --- 2. The export's files and their sections ----------------------------- */

  var tree = document.querySelector('[data-tree]');
  if (tree) {
    if (data) {
      var first = data.layouts[DEFAULT];
      [].forEach.call(tree.querySelectorAll('[data-outline] [data-sec]'), function (row) {
        var at = first && first.at[row.getAttribute('data-sec')];
        var pg = row.querySelector('.pg');
        if (at && pg) pg.textContent = at[0];
      });
    }
    var light = function (sec, on) {
      [].forEach.call(tree.querySelectorAll('[data-sec="' + sec + '"]'), function (node) {
        node.classList.toggle('lit', on);
      });
    };
    [].forEach.call(tree.querySelectorAll('[data-sec]'), function (node) {
      var sec = node.getAttribute('data-sec');
      node.addEventListener('mouseenter', function () { light(sec, true); });
      node.addEventListener('mouseleave', function () { light(sec, false); });
    });
  }

  /* --- 3. Try the settings ----------------------------------------------------- */

  var form = document.querySelector('[data-settings]');
  var wordsNode = document.getElementById('play-words');
  if (form && wordsNode && data) {
    var words = JSON.parse(wordsNode.textContent);
    var head = document.querySelector('[data-head]');
    var tabs = document.querySelector('[data-tabs]');
    var leaf = document.querySelector('[data-leaf]');
    var strip = document.querySelector('[data-strip]');
    var tab = 'toc';
    // The cover carries the day of the conversion, as the converter's does.
    var today = new Date().toISOString().slice(0, 10);

    form.hidden = false;
    tabs.hidden = false;
    [].forEach.call(document.querySelectorAll('[data-js-only]'), function (node) { node.hidden = false; });
    form.addEventListener('submit', function (event) { event.preventDefault(); });

    var settings = function () {
      return {
        title: form.elements.title.value.trim(),
        format: form.elements.format.value,
        pageBreaks: form.elements.pageBreaks.value,
        cover: form.elements.cover.checked,
        numbering: form.elements.numbering.checked,
        toc: form.elements.toc.checked,
        drop: form.elements.drop.checked,
        tocTitle: form.elements.tocTitle.value.trim() || data.toc,
        tocDepth: Number(form.elements.tocDepth.value)
      };
    };

    var label = function (section, numbering) {
      return (numbering && section.num ? section.num + ' ' : '') + section.title;
    };

    var tocRow = function (section, s, page) {
      var li = el('li', 'l' + section.depth);
      li.setAttribute('data-page', page);
      var a = el('a');
      a.href = '#try';
      if (s.numbering && section.num) a.appendChild(el('span', 'tn', section.num));
      a.appendChild(el('span', 'text', section.title));
      a.appendChild(el('span', 'dots'));
      a.appendChild(el('span', 'pg', page));
      li.appendChild(a);
      return li;
    };

    var drawLeaf = function (s, layout) {
      leaf.textContent = '';
      if (tab === 'toc') {
        if (!s.toc) {
          leaf.appendChild(el('p', 'empty', words.noToc));
          return;
        }
        var toc = el('div', 'toc');
        toc.appendChild(el('p', 'toc-title', s.tocTitle));
        var list = el('ol');
        data.sections.forEach(function (section) {
          if (section.depth > s.tocDepth) return;
          var at = layout.at[section.id];
          if (at) list.appendChild(tocRow(section, s, at[0]));
        });
        toc.appendChild(list);
        leaf.appendChild(toc);
        return;
      }
      var marksList = el('ol', 'marklist');
      if (s.toc && layout.at['nx-toc']) {
        var tocMark = el('li', 'm1');
        tocMark.setAttribute('data-page', layout.at['nx-toc'][0]);
        tocMark.appendChild(el('span', 't', s.tocTitle));
        tocMark.appendChild(el('span', 'p', fill(words.page, { n: layout.at['nx-toc'][0] })));
        marksList.appendChild(tocMark);
      }
      data.sections.forEach(function (section) {
        var at = layout.at[section.id];
        if (!at) return;
        var li = el('li', 'm' + Math.max(1, section.depth));
        li.setAttribute('data-page', at[0]);
        li.appendChild(el('span', 't', label(section, s.numbering)));
        li.appendChild(el('span', 'p', fill(words.page, { n: at[0] })));
        marksList.appendChild(li);
      });
      leaf.appendChild(marksList);
    };

    var drawStrip = function (s, layout) {
      strip.textContent = '';
      strip.classList.toggle('letter', s.format === 'Letter');
      var tocPage = s.toc && layout.at['nx-toc'] ? layout.at['nx-toc'][0] : 0;
      var starts = {};
      data.sections.forEach(function (section) {
        var at = layout.at[section.id];
        if (!at) return;
        (starts[at[0]] = starts[at[0]] || []).push({ section: section, y: at[1] });
      });
      var tocRows = data.sections.filter(function (section) { return section.depth <= s.tocDepth; });

      for (var page = 1; page <= layout.pages; page++) {
        var li = el('li');
        li.setAttribute('data-page', page);
        var box = el('span', 'mini');
        if (s.cover && page === 1) {
          var ct = el('span', 'ct');
          ct.appendChild(el('i', null, data.icon));
          ct.appendChild(el('b', null, s.title || data.title));
          ct.appendChild(el('small', null, today));
          box.appendChild(ct);
          box.setAttribute('aria-label', words.cover);
        } else if (page === tocPage) {
          box.appendChild(el('span', 'tt', s.tocTitle));
          tocRows.forEach(function (section, index) {
            var line = el('span', 'tl');
            line.style.top = (16 + index * 4.2) + '%';
            line.style.left = (12 + Math.max(0, section.depth - 1) * 5) + '%';
            box.appendChild(line);
          });
          box.appendChild(el('span', 'fo', page));
        } else {
          var lines = el('span', 'ln');
          lines.style.top = '7%';
          lines.style.bottom = '9%';
          lines.style.height = 'auto';
          box.appendChild(lines);
          (starts[page] || []).sort(function (a, b) { return a.y - b.y; }).forEach(function (start) {
            var title = el('span', 'st d' + Math.max(1, start.section.depth));
            title.style.top = (Math.max(0.065, start.y) * 100).toFixed(1) + '%';
            if (s.numbering && start.section.num) title.appendChild(el('span', 'sn', start.section.num));
            title.appendChild(document.createTextNode(start.section.title));
            box.appendChild(title);
          });
          box.appendChild(el('span', 'fo', page));
        }
        li.appendChild(box);
        li.appendChild(el('span', 'idx', page));
        strip.appendChild(li);
      }
    };

    var render = function () {
      var s = settings();
      var key = [s.format, s.pageBreaks, s.cover ? 1 : 0, s.toc ? 1 : 0, s.drop ? 1 : 0].join('|');
      var layout = data.layouts[key];
      if (!layout) return;
      [].forEach.call(form.querySelectorAll('[data-toc-only]'), function (node) { node.hidden = !s.toc; });
      head.textContent = '';
      head.appendChild(el('b', null, fill(words.file, { title: s.title || data.title })));
      head.appendChild(el('span', null, fill(words.paper, { pages: counted(words.pages, layout.pages), format: s.format })));
      drawLeaf(s, layout);
      drawStrip(s, layout);
    };

    var lit = function (page, on, flash) {
      var item = strip.querySelector('li[data-page="' + page + '"]');
      if (!item) return;
      item.classList.toggle('lit', on);
      if (flash) {
        item.classList.remove('flash');
        void item.offsetWidth;
        item.classList.add('flash');
      }
    };
    var rowPage = function (event) {
      var row = event.target.closest && event.target.closest('li[data-page]');
      return row && leaf.contains(row) ? row.getAttribute('data-page') : null;
    };
    leaf.addEventListener('mouseover', function (event) { var p = rowPage(event); if (p) lit(p, true); });
    leaf.addEventListener('mouseout', function (event) { var p = rowPage(event); if (p) lit(p, false); });
    leaf.addEventListener('focusin', function (event) { var p = rowPage(event); if (p) lit(p, true); });
    leaf.addEventListener('focusout', function (event) { var p = rowPage(event); if (p) lit(p, false); });
    leaf.addEventListener('click', function (event) {
      var p = rowPage(event);
      if (!p) return;
      event.preventDefault();
      lit(p, true, true);
    });

    tabs.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-tab]');
      if (!button) return;
      tab = button.getAttribute('data-tab');
      [].forEach.call(tabs.querySelectorAll('button'), function (other) {
        var on = other === button;
        other.setAttribute('aria-selected', on ? 'true' : 'false');
        other.tabIndex = on ? 0 : -1;
      });
      render();
    });
    tabs.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      var other = tabs.querySelector('button[aria-selected="false"]');
      other.focus();
      other.click();
    });

    form.addEventListener('input', render);
    form.addEventListener('change', render);
    render();
  }

  /* --- Sizes of the sample's files ------------------------------------------- */

  if (data && wordsNode) {
    var sizeWords = JSON.parse(wordsNode.textContent);
    [].forEach.call(document.querySelectorAll('[data-size]'), function (link) {
      var small = link.querySelector('small');
      if (!small) return;
      if (link.getAttribute('data-size') === 'pdf') {
        small.textContent = counted(sizeWords.pages, data.pdf.pages) + ', ' + size(data.pdf.size);
      } else {
        small.textContent = size(data.zip.size);
      }
    });
  }

  /* --- 4. The pages of the sample, whole --------------------------------------- */

  var viewer = document.querySelector('dialog.viewer');
  var items = [].slice.call(document.querySelectorAll('[data-gallery-item]'));
  if (viewer && items.length && typeof viewer.showModal === 'function') {
    var picture = viewer.querySelector('img');
    var caption = viewer.querySelector('figcaption');
    var index = 0;
    var show = function (next) {
      index = (next + items.length) % items.length;
      var item = items[index];
      picture.src = item.getAttribute('href');
      var thumb = item.querySelector('img');
      picture.alt = thumb ? thumb.alt : '';
      caption.textContent = item.getAttribute('data-caption') || '';
    };
    items.forEach(function (item, at) {
      item.addEventListener('click', function (event) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        show(at);
        viewer.showModal();
      });
    });
    viewer.querySelector('.close').addEventListener('click', function () { viewer.close(); });
    viewer.querySelector('.prev').addEventListener('click', function () { show(index - 1); });
    viewer.querySelector('.next').addEventListener('click', function () { show(index + 1); });
    viewer.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') { event.preventDefault(); show(index - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); show(index + 1); }
    });
    viewer.addEventListener('click', function (event) {
      if (event.target === viewer) viewer.close();
    });
  }
})();
