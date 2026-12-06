// Language choice for pages that exist in more than one language.
//
// English lives at the address a page always had (/mystticrock/), every other
// language under its code (/pl/mystticrock/). A page names its versions with
// <link rel="alternate" hreflang="..."> in the head, and this script has to
// come after those links, because it reads them while the page is loading.
//
// The rules, in order:
// 1. A choice made with a language link (a[data-lang]) is remembered and wins
//    on every page that has that language, in both directions.
// 2. With no choice yet, an English page hands over to the version in the
//    browser's first language, when the page has one.
// 3. Nothing else moves the reader. A Polish address opened directly stays
//    Polish, so a search engine reads each version at its own address.
(function () {
  var KEY = 'mysttic-lang';
  var DEFAULT = 'en';

  var script = document.currentScript;
  if (!script || !script.src) return;

  // The site root is the folder that holds assets/. Read from this script's
  // own address, it is right on the real domain and in a preview from a folder.
  var root = new URL('..', script.src).href;
  var here = location.href.split('#')[0].split('?')[0];
  if (here.indexOf(root) !== 0) return;
  var path = here.slice(root.length);

  var has = {};
  var links = document.querySelectorAll('link[rel="alternate"][hreflang]');
  for (var i = 0; i < links.length; i++) {
    var code = links[i].getAttribute('hreflang').toLowerCase();
    if (code !== 'x-default') has[code] = true;
  }

  var current = DEFAULT;
  var prefix = /^([a-z]{2})\//.exec(path);
  if (prefix && prefix[1] !== DEFAULT && has[prefix[1]]) {
    current = prefix[1];
    path = path.slice(3);
  }

  function address(code) {
    return root + (code === DEFAULT ? '' : code + '/') + path + location.search + location.hash;
  }

  var chosen = null;
  try { chosen = localStorage.getItem(KEY); } catch (e) {}

  var want = null;
  if (chosen) {
    if (has[chosen]) want = chosen;
  } else if (current === DEFAULT) {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    var first = String(list[0] || '').toLowerCase().slice(0, 2);
    if (has[first]) want = first;
  }
  if (want && want !== current) {
    location.replace(address(want));
    return;
  }

  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[data-lang]') : null;
    if (!link) return;
    try { localStorage.setItem(KEY, link.getAttribute('data-lang')); } catch (e) {}
  });
})();
