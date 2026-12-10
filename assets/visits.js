// Visit counter: Cloudflare Web Analytics. It sets no cookies and keeps
// nothing in the browser. It runs only on the real site, so previews and
// local copies are not counted.
//
// Product pages and the home page load this file. Privacy policies, terms and
// licence pages do not: they describe apps that have no analytics, and stay
// free of any counter themselves.
(function () {
  if (location.hostname !== 'programistticsolutions.com') return;
  var beacon = document.createElement('script');
  beacon.defer = true;
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.setAttribute('data-cf-beacon', '{"token": "7b5a733c5154451e8f4351df40de376a"}');
  document.head.appendChild(beacon);
})();
