// simple-hl7 page: the header, the interface under the headline with its view
// switch, the record played back once it comes into view, the fault picker,
// the response-time chart, the scenarios run row by row and the screen viewer.
// Without this script the page is complete: a screenshot stands for the
// interface, the record shows its final state, the frame shows the correct
// one, the table under the chart holds the numbers, the protocol holds its
// results and a screen opens as a plain picture. The words the script writes
// come from #page-text, so the English and Polish pages share it.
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

  /* The interface, drawn: the screen the program shows, built here from its own
     labels, with the view switch and the parts it can hide. The keys and the
     three presets are the program's own (public/js/view.js); an element carries
     the keys that hide it in data-v, and one style rule hides every element
     whose key is off, as the program does. Without this script the figure
     holds a screenshot of the Full view. */
  {
    const demo = $('[data-demo]');
    const views = demo && $('[data-views]', demo);
    if (demo && views) {
      const SIMPLE = [
        'top.clock', 'top.counter', 'top.pause', 'top.filters', 'top.export',
        'listeners.framing', 'listeners.ack', 'listeners.stats',
        'sender.framing', 'sender.ackFraming', 'sender.timeouts', 'sender.series', 'sender.options',
        'sender.preview', 'sender.status', 'sender.details',
        'scenarios',
        'timeline.delta', 'timeline.endpoint', 'timeline.bytes', 'timeline.conn',
        'inspector.framing', 'inspector.details', 'inspector.hex', 'inspector.tools'
      ];
      const STANDARD = [
        'top.clock', 'top.counter', 'top.pause',
        'listeners.ack',
        'sender.ackFraming', 'sender.series', 'sender.options', 'sender.preview', 'sender.status', 'sender.details',
        'timeline.delta', 'timeline.bytes', 'timeline.conn',
        'inspector.details', 'inspector.tools'
      ];
      const PRESETS = { simple: SIMPLE, standard: STANDARD, full: [] };
      const NAMES = { simple: 'Prosty', standard: 'Standardowy', full: 'Pełny', custom: 'Własny' };
      /* Until a part is switched by hand, Custom shows a sender's own set: no
         server panel, the client and the scenarios with their frame, no extra
         timings. */
      let custom = [
        'listeners', 'top.clock', 'top.counter', 'top.pause',
        'sender.ackFraming', 'sender.series', 'sender.options', 'sender.status', 'sender.details',
        'timeline.delta', 'timeline.bytes', 'timeline.conn', 'inspector.details', 'inspector.tools'
      ];

      const v = (keys) => ` data-v="${keys}"`;
      const hl7 = (line) => {
        const m = /^([A-Z0-9]{3})(.*)$/.exec(line);
        const body = esc(m ? m[2] : line)
          .replace(/\{\{(\w+)\}\}/g, '<em>{{$1}}</em>')
          .replace(/([|^~])/g, '<i>$1</i><wbr>');
        return `<div><b>${m ? m[1] : ''}</b>${body}<u>␍</u></div>`;
      };
      const MSG = [
        'MSH|^~\\&|HIS|SZPITAL_LODZ|BRAMKA|LAB_CENTRALNE|20261105170405||ADT^A01^ADT_A01|20261105170405398001|P|2.5|||AL|NE|PL|8859/2',
        'EVN|A01|20261105170405||||20261105170405',
        'PID|1||85010212345^^^SZPITAL_LODZ^PI~85010212345^^^PESEL^NNPOL||Zażółć^Gęślą^Jaźń||19850102|M|||ul. Piotrkowska 104^^Łódź^^90-926^PL||+48 000 000 001|||||85010212345|||||||||N',
        'NK1|1|Zażółć^Łucja^^^^^L|SPO^Małżonek^HL70063|ul. Piotrkowska 104^^Łódź^^90-926^PL|+48 000 000 004',
        'PV1|1|I|ODDZ_WEWN^SALA_3^LOZKO_2^SZPITAL_LODZ||||12345^Kowalski^Jan^^^dr n. med.||WEWN|||||1|||12345^Kowalski^Jan|V2026-000123',
        'DG1|1||I10^Nadciśnienie tętnicze samoistne^ICD10|||A',
        'AL1|1|DA|^Penicylina|Wysypka skórna',
        'IN1|1|NFZ^Narodowy Fundusz Zdrowia|NFZ|Narodowy Fundusz Zdrowia'
      ];
      const TEMPLATE = MSG.slice(0, 5).map((line) => line.replace(/20261105170405398001/, '{{controlId}}').replace(/20261105170405/g, '{{now}}'));
      const ROWS = [
        ['05.397', '+5.1 ms', '04 Polskie zn…', '', 'scenario.start', 'Scenariusz "04 Polskie znaki (ISO-8859-2)" rozpoczęty (1 krok)'],
        ['05.398', '+1.2 ms', 'default#3', 'in', 'conn.open', 'Nowe połączenie od 127.0.0.1:61894 na port 2595'],
        ['05.398', '+0.09 ms', 'sender#3', 'out', 'sender.connect', 'Połączono z 127.0.0.1:2595 w 0.71 ms', '0.71 ms'],
        ['05.410', '+11.8 ms', 'sender#3', 'out', 'msg.out', 'Wysłano ADT^A01 ctrl 20261105170405398001 (847 B)', '', '847 B'],
        ['05.412', '+1.6 ms', 'default#3', 'in', 'msg.in', 'Odebrano ADT^A01 ctrl 20261105170405398001 (847 B)', '0.00 ms', '847 B', 'sel'],
        ['05.455', '+42.6 ms', 'default#3', 'out', 'ack.out', 'Wysłano ACK AA po 44.2 ms, opóźnienie 40.0 ms (na 20261105170405398001)', '44.2 ms', '131 B'],
        ['05.455', '+0.41 ms', 'sender#3', 'in', 'ack.in', 'ACK AA otrzymano po 46.8 ms', '46.8 ms', '131 B'],
        ['05.456', '+0.32 ms', 'default#3', '', 'conn.close', 'Połączenie zamknięte po 58.1 ms: 1 wiad., 847 B in / 131 B out', '', '978 B'],
        ['05.456', '+0.11 ms', 'sender#3', '', 'conn.close', 'Połączenie zamknięte po 58.2 ms: 1 wiad., 131 B in / 847 B out', '', '978 B'],
        ['05.457', '+0.85 ms', '04 Polskie zn…', '', 'scenario.step', 'Krok 1 "ADT^A01 w ISO-8859-2": OK w 59.5 ms, asercje 3/3'],
        ['05.457', '+0.06 ms', '04 Polskie zn…', '', 'scenario.end', 'Scenariusz zakończony: OK, 1 OK / 0 błędów w 59.7 ms'],
        ['05.462', '+5.0 ms', '03 Hospitaliz…', '', 'scenario.start', 'Scenariusz "03 Hospitalizacja jednego pacjenta (A01, A08, A03)" rozpoczęty (3 kroki)'],
        ['05.463', '+1.1 ms', 'default#4', 'in', 'conn.open', 'Nowe połączenie od 127.0.0.1:61895 na port 2595'],
        ['05.463', '+0.10 ms', 'sender#4', 'out', 'sender.connect', 'Połączono z 127.0.0.1:2595 w 0.64 ms', '0.64 ms'],
        ['05.465', '+1.9 ms', 'sender#4', 'out', 'msg.out', 'Wysłano ADT^A01 ctrl 20261105170405463003 (234 B)', '', '234 B'],
        ['05.465', '+0.22 ms', 'default#4', 'in', 'msg.in', 'Odebrano ADT^A01 ctrl 20261105170405463003 (234 B)', '0.00 ms', '234 B'],
        ['05.515', '+50.1 ms', 'default#4', 'out', 'ack.out', 'Wysłano ACK AA po 50.5 ms, opóźnienie 40.0 ms (na 20261105170405463003)', '50.5 ms', '119 B'],
        ['05.516', '+0.79 ms', 'sender#4', 'in', 'ack.in', 'ACK AA otrzymano po 51.3 ms', '51.3 ms', '119 B'],
        ['05.516', '+0.12 ms', '03 Hospitaliz…', '', 'scenario.step', 'Krok 1 "Przyjęcie (A01)": OK w 53.9 ms, asercje 4/4'],
        ['05.518', '+1.8 ms', 'sender#4', 'out', 'msg.out', 'Wysłano ADT^A08 ctrl 20261105170405516005 (254 B)', '', '254 B'],
        ['05.518', '+0.20 ms', 'default#4', 'in', 'msg.in', 'Odebrano ADT^A08 ctrl 20261105170405516005 (254 B)', '0.00 ms', '254 B'],
        ['05.562', '+44.1 ms', 'default#4', 'out', 'ack.out', 'Wysłano ACK AA po 44.0 ms, opóźnienie 40.0 ms (na 20261105170405516005)', '44.0 ms', '119 B'],
        ['05.562', '+0.38 ms', 'sender#4', 'in', 'ack.in', 'ACK AA otrzymano po 44.4 ms', '44.4 ms', '119 B'],
        ['05.563', '+0.90 ms', '03 Hospitaliz…', '', 'scenario.step', 'Krok 2 "Zmiana danych (A08), nowy numer telefonu": OK w 46.7 ms, asercje 4/4'],
        ['05.564', '+0.19 ms', 'sender#4', 'out', 'msg.out', 'Wysłano ADT^A03 ctrl 20261105170405563007 (234 B)', '', '234 B'],
        ['05.564', '+0.21 ms', 'default#4', 'in', 'msg.in', 'Odebrano ADT^A03 ctrl 20261105170405563007 (234 B)', '0.00 ms', '234 B'],
        ['05.609', '+44.6 ms', 'default#4', 'out', 'ack.out', 'Wysłano ACK AA po 44.5 ms, opóźnienie 40.0 ms (na 20261105170405563007)', '44.5 ms', '119 B'],
        ['05.609', '+0.48 ms', 'sender#4', 'in', 'ack.in', 'ACK AA otrzymano po 45.1 ms', '45.1 ms', '119 B'],
        ['05.610', '+0.35 ms', 'default#4', '', 'conn.close', 'Połączenie zamknięte po 147 ms: 3 wiad., 722 B in / 357 B out', '', '1.1 KB'],
        ['05.610', '+0.10 ms', 'sender#4', '', 'conn.close', 'Połączenie zamknięte po 147 ms: 3 wiad., 357 B in / 722 B out', '', '1.1 KB'],
        ['05.610', '+0.07 ms', '03 Hospitaliz…', '', 'scenario.step', 'Krok 3 "Wypis (A03)": OK w 46.8 ms, asercje 4/4'],
        ['05.610', '+0.01 ms', '03 Hospitaliz…', '', 'scenario.end', 'Scenariusz zakończony: OK, 3 OK / 0 błędów w 148 ms'],
        ['05.615', '+5.3 ms', '09 Ramka ze z…', '', 'scenario.start', 'Scenariusz "09 Ramka ze złym sufiksem nie jest przyjmowana" rozpoczęty (1 krok)'],
        ['05.616', '+1.3 ms', 'default#5', 'in', 'conn.open', 'Nowe połączenie od 127.0.0.1:61896 na port 2595'],
        ['05.616', '+0.10 ms', 'sender#5', 'out', 'sender.connect', 'Połączono z 127.0.0.1:2595 w 0.78 ms', '0.78 ms'],
        ['05.617', '+0.33 ms', 'sender#5', 'out', 'msg.out', 'Wysłano ADT^A08 ctrl 20261105170405616009 (465 B)', '', '465 B'],
        ['07.118', '+1.50 s', 'sender#5', '', 'ack.timeout', 'Brak ACK po 1.50 s (ctrl 20261105170405616009), nie odebrano żadnych bajtów', 'timeout', '0 B', 'bad'],
        ['07.119', '+0.84 ms', 'default#5', 'in', 'frame.incomplete', 'Niekompletna ramka: 465 B bez sufiksu, przyczyna: zamknięcie połączenia · Suffix niezgodny: oczekiwano 1C 0D, otrzymano 0D 0A', '', '465 B', 'warn'],
        ['07.119', '+0.02 ms', 'default#5', '', 'conn.close', 'Połączenie zamknięte po 1.50 s: 0 wiad., 465 B in / 0 B out', '', '465 B'],
        ['07.119', '+0.16 ms', 'sender#5', '', 'conn.close', 'Połączenie zamknięte po 1.50 s: 1 wiad., 0 B in / 465 B out', '', '465 B'],
        ['07.119', '+0.12 ms', '09 Ramka ze z…', '', 'scenario.step', 'Krok 1 "ADT^A08 z sufiksem 0D0A": OK w 1.50 s, asercje 2/2'],
        ['07.119', '+0.02 ms', '09 Ramka ze z…', '', 'scenario.end', 'Scenariusz zakończony: OK, 1 OK / 0 błędów w 1.50 s'],
        ['07.125', '+5.5 ms', '06 Zlecenie d…', '', 'scenario.start', 'Scenariusz "06 Zlecenie do laboratorium i wynik zwrotny" rozpoczęty (2 kroki)'],
        ['07.127', '+1.6 ms', 'default#6', 'in', 'conn.open', 'Nowe połączenie od 127.0.0.1:61897 na port 2595'],
        ['07.127', '+0.10 ms', 'sender#6', 'out', 'sender.connect', 'Połączono z 127.0.0.1:2595 w 1.3 ms', '1.3 ms'],
        ['07.127', '+0.26 ms', 'sender#6', 'out', 'msg.out', 'Wysłano ORM^O01 ctrl 20261105170407125010 (726 B)', '', '726 B'],
        ['07.127', '+0.34 ms', 'default#6', 'in', 'msg.in', 'Odebrano ORM^O01 ctrl 20261105170407125010 (726 B)', '0.00 ms', '726 B'],
        ['07.181', '+53.3 ms', 'default#6', 'out', 'ack.out', 'Wysłano ACK AA po 53.3 ms, opóźnienie 40.0 ms (na 20261105170407125010)', '53.3 ms', '150 B'],
        ['07.181', '+0.33 ms', 'sender#6', 'in', 'ack.in', 'ACK AA otrzymano po 53.9 ms', '53.9 ms', '150 B']
      ];
      const CONN = ['conn.open', 'conn.close', 'sender.connect'];
      const row = ([time, delta, ep, dir, type, text, lat = '', bytes = '', cls = '']) => `
        <div class="tr${cls ? ' ' + cls : ''}"${CONN.includes(type) ? v('timeline.conn') : ''}>
          <span class="c-g${dir ? ' d-' + dir : ''}"></span><span class="c-time">17:04:${time}</span><span class="c-d"${v('timeline.delta')}>${delta}</span>
          <span class="c-ep"${v('timeline.endpoint')}>${esc(ep)}</span><span class="c-dir">${dir === 'out' ? '→' : dir === 'in' ? '←' : ''}</span>
          <span class="c-type"><i class="bd t-${type.replace('.', '-')}">${type}</i></span><span class="c-desc">${esc(text)}</span>
          <span class="c-lat">${lat ? `<i class="bd ${lat === 'timeout' ? 'lat-bad' : 'lat-ok'}">${lat}</i>` : ''}</span><span class="c-b"${v('timeline.bytes')}>${bytes}</span>
        </div>`;
      const SCEN = [
        ['01 Czy bramka odpowiada', '1 krok · 01_czy_bramka_odpowiada.yaml'],
        ['02 Przyjęcie pacjenta (ADT^A01)', '1 krok · 02_przyjecie_pacjenta_a01.yaml'],
        ['03 Hospitalizacja jednego pacjenta (A01, A08, A03)', '3 kroki · 03_hospitalizacja_a01_a08_a03.yaml'],
        ['04 Polskie znaki (ISO-8859-2)', '1 krok · 04_polskie_znaki_iso8859_2.yaml'],
        ['05 Błędna wiadomość jest odrzucana', '1 krok · 05_bledna_wiadomosc.yaml'],
        ['06 Zlecenie do laboratorium i wynik zwrotny', '2 kroki · 06_zlecenie_i_wynik.yaml']
      ];
      const field = (label, value, keys = '', cls = '') => `<label${keys ? v(keys) : ''}><span>${label}</span><b class="in${cls ? ' ' + cls : ''}">${value}</b></label>`;
      const stat = (label, value, keys = '', cls = '') => `<div${keys ? v(keys) : ''}><span>${label}</span><b${cls ? ` class="${cls}"` : ''}>${value}</b></div>`;
      const kv = (label, value, keys = '') => `<div${keys ? v(keys) : ''}><span>${label}</span>${value}</div>`;

      const MOCK = `
      <div class="ui" aria-hidden="true">
        <div class="ui-top">
          <span class="logo">HL7</span><b class="name">simple-hl7</b><span class="ver">v1.0.0</span>
          <span class="ws"><i></i>połączono</span>
          <span class="clock"${v('top.clock')}>17:04:08.852</span><span class="count"${v('top.counter')}>81 / 107</span>
          <span class="grow"></span>
          <span class="view">Widok <b class="in sel" data-ui-preset>Pełny</b></span>
          <span class="b"${v('top.pause')}>⏸ Autoprzewijanie</span><span class="b"${v('top.filters')}>Filtry</span><span class="b"${v('top.export')}>Eksport ▾</span>
          <span class="b danger"${v('top.clear')}>Wyczyść</span><span class="b">⚙ Ustawienia</span><span class="b on" data-ui-insp-btn>Inspektor</span>
        </div>
        <div class="ui-main">
          <div class="ui-left">
            <section class="panel"${v('listeners')}>
              <header><i class="chev"></i><b>Serwer</b><span>nasłuch MLLP, bramka łączy się do nas</span><span class="b sm">+ Dodaj</span></header>
              <div class="tile">
                <div class="tile-1"><i class="dot"></i><b>Bramka ADT (test)</b><span class="m dim">default</span><span class="pill">nasłuchuje</span></div>
                <div class="m dim">127.0.0.1:2595<span${v('listeners.framing')}> · 0B / 1C 0D · iso88592</span></div>
                <div class="dim"${v('listeners.ack')}>ACK: <i class="bd ok">AA</i> +40.0 ms · połączeń: 0 · utrzymuje połączenie</div>
                <div class="stats">
                  ${stat('Wiadomości', '6')}${stat('ACK', '6')}${stat('Błędy ramki', '1', 'listeners.stats', 'red')}
                  ${stat('Śmieci', '0 B', 'listeners.stats')}${stat('Przetw. śr.', '46.7 ms', 'listeners.stats', 'green')}${stat('Min / max', '43.8 / 53.3', 'listeners.stats', 'green')}
                </div>
                <div class="btns"><span class="b sm">Stop</span><span class="b sm">Edytuj</span><span class="b sm danger">Usuń</span><span class="b sm ghost"${v('top.filters')}>Zdarzenia</span></div>
              </div>
            </section>
            <section class="panel"${v('sender')}>
              <header><i class="chev"></i><b>Klient</b><span>łączymy się do bramki i wysyłamy</span></header>
              <div class="form">
                ${field('Host', '127.0.0.1')}${field('Port', '2595')}
                ${field('Prefix (hex)', '0B', 'sender.framing')}${field('Suffix (hex)', '1C0D', 'sender.framing')}
                ${field('Prefix ACK (hex)', 'jak wysyłka', 'sender.ackFraming', 'ph')}${field('Suffix ACK (hex)', 'jak wysyłka', 'sender.ackFraming', 'ph')}
                ${field('Kodowanie', 'ISO-8859-2 (Latin-2)', 'sender.encoding', 'sel')}${field('Timeout ACK (ms)', '5000', 'sender.timeouts')}
                ${field('Timeout połączenia (ms)', '5000', 'sender.timeouts')}${field('Powtórzenia', '1', 'sender.series')}
                ${field('Odstęp (ms)', '0', 'sender.series')}<label class="cb"${v('sender.series')}><i></i>Jedno połączenie (keepAlive)</label>
                <div class="cbs wide"${v('sender.options')}><span class="on"><i></i>Oczekuj ACK</span><span class="on"><i></i>Szablony {{…}}</span><span><i></i>Auto MSH-10</span><span class="on"><i></i>Normalizuj CR</span><span class="on"><i></i>Loguj bajty</span></div>
                <div class="pick wide"><span>Cel: <b class="in sel">wpisz ręcznie lub wybierz</b></span><span>Przykład: <b class="in sel">wybierz przykład…</b></span></div>
                <div class="editor wide">${TEMPLATE.map(hl7).join('')}</div>
                <div class="status wide"${v('sender.status')}>809 znaków · 8 seg. · MSH-9 ADT^A01^ADT_A01 · MSH-10 {{controlId}} · v2.5 · szablon: tak</div>
                <div class="btns wide"><span class="b pri">Wyślij</span><span class="b"${v('sender.preview')}>Podgląd</span><span class="b ghost">Wyczyść</span><span class="dim">Ctrl+Enter wysyła</span></div>
              </div>
            </section>
            <section class="panel"${v('scenarios')}>
              <header><i class="chev"></i><b>Scenariusze</b></header>
              <div class="form">
                <div class="cap wide">Bramka (adres dla kroków wysyłki)</div>
                ${field('Host', 'z pliku scenariusza', '', 'ph')}${field('Port', 'z pliku', '', 'ph')}
                <div class="cap wide row">Dostępne scenariusze <span class="b sm">Odśwież</span></div>
                ${SCEN.map(([name, meta]) => `<div class="scen wide"><b>${esc(name)}</b><span class="b sm pri">Uruchom</span><small>${esc(meta)}</small></div>`).join('')}
              </div>
            </section>
          </div>
          <div class="ui-center">
            <div class="filters"${v('top.filters')}><span class="b sm">Typy: wszystkie ▾</span><b class="in sel">wszystkie punkty</b><b class="in ph grow">Szukaj: control id, tekst HL7, adres, opis...</b><b class="in sel">wszystkie poziomy</b><span class="b sm">Wyczyść filtry</span></div>
            <div class="tl">
              <div class="tr th"><span class="c-g"></span><span class="c-time">Czas</span><span class="c-d"${v('timeline.delta')}>Δ</span><span class="c-ep"${v('timeline.endpoint')}>Punkt</span><span class="c-dir"></span><span class="c-type">Typ</span><span class="c-desc">Opis</span><span class="c-lat">Czas odp.</span><span class="c-b"${v('timeline.bytes')}>Bajty</span></div>
              ${ROWS.map(row).join('')}
            </div>
          </div>
          <div class="ui-insp">
            <div class="insp-top"><b>Inspektor</b><span>Ukryj</span></div>
            <div class="insp-body">
              <div class="insp-h"><i class="bd t-msg-in">msg.in</i><b>Wiadomość odebrana</b><span class="dim">#12</span></div>
              <div class="m dim sm">2026-11-05 17:04:05.412 · listener: default · default#3 · <span class="green">← przychodzące</span></div>
              <div class="insp-sum">Odebrano ADT^A01 ctrl 20261105170405398001 (847 B)</div>
              <div class="kv">
                ${kv('Typ (MSH-9)', '<b>ADT^A01</b>')}
                ${kv('Control ID (MSH-10)', '<b>20261105170405398001</b>')}
                ${kv('Nadawca (MSH-3 / MSH-4)', '<b>HIS / SZPITAL_LODZ</b>')}
                ${kv('Odbiorca (MSH-5 / MSH-6)', '<b>BRAMKA / LAB_CENTRALNE</b>')}
                ${kv('Wersja / tryb (MSH-12 / MSH-11)', '<b>2.5 / P</b>', 'inspector.details')}
                ${kv('Czas wiadomości (MSH-7)', '<b>20261105170405</b>', 'inspector.details')}
                ${kv('Kodowanie', '<b>iso88592</b>', 'inspector.details')}
                ${kv('Segmenty', '<b>MSH EVN PID NK1 PV1 DG1 AL1 IN1 (8)</b>', 'inspector.details')}
              </div>
              <div class="badges"${v('inspector.framing')}><i class="bd ok">Prefix OK 0B</i><i class="bd ok">Suffix OK 1C 0D</i><i class="bd ok">Separator CR</i><i class="bd ok">Końcowy CR OK</i><i class="bd info">Non-ASCII: 37</i><i class="bd">Wariant: standard MLLP (0B / 1C 0D)</i></div>
              <div class="resp">Odpowiedź: <i class="bd t-ack-out">ack.out</i> <span class="link">#14 (44.2 ms)</span></div>
              <div class="kv"${v('inspector.details')}>
                <div class="cap wide">Odbiór</div>
                ${kv('Czas odbioru ramki', '<i class="bd lat-ok">0.00 ms</i>')}${kv('Pierwszy bajt', '<b>2026-11-05 17:04:05.410</b>')}
              </div>
              <div class="btns"><span class="b sm">Kopiuj tekst</span><span class="b sm"${v('inspector.hex')}>Kopiuj hex</span><span class="b sm pri">Wyślij ponownie</span><span class="b sm"${v('inspector.tools')}>Podgląd ACK</span><span class="b sm"${v('inspector.tools')}>Kopiuj JSON</span></div>
              <div class="tabs"><span class="on">Czytelny</span><span>Drzewo</span><span${v('inspector.hex')}>Hex</span></div>
              <div class="msg">${MSG.map(hl7).join('')}</div>
            </div>
          </div>
        </div>
      </div>`;

      const shot = $('img', demo);
      const box = document.createElement('div');
      box.className = 'ui-box';
      box.innerHTML = MOCK;
      (shot || views).after(box);
      if (shot) shot.hidden = true;
      views.hidden = false;
      const ui = $('.ui', box);
      const rule = document.createElement('style');
      document.head.append(rule);
      const fit = () => box.style.setProperty('--s', String(box.clientWidth / 1280));
      fit();
      if ('ResizeObserver' in window) new ResizeObserver(fit).observe(box); else addEventListener('resize', fit);

      const presets = $$('[data-preset]', views);
      const parts = $$('[data-keys]', views);
      let hidden = new Set();
      let preset = 'full';
      let inspector = true;
      const glow = [{ boxShadow: 'inset 0 0 0 2px rgba(79, 140, 255, .95)' }, { boxShadow: 'inset 0 0 0 2px rgba(79, 140, 255, 0)' }];
      const apply = (keys, name, insp) => {
        const was = hidden;
        const wasInsp = inspector;
        hidden = new Set(keys);
        preset = name;
        inspector = insp;
        rule.textContent = hidden.size ? `${[...hidden].map((k) => `.ui [data-v~="${k}"]`).join(',\n')} { display: none !important; }` : '';
        ui.classList.toggle('no-insp', !inspector);
        $('[data-ui-insp-btn]', ui).classList.toggle('on', inspector);
        $('[data-ui-preset]', ui).textContent = NAMES[preset];
        presets.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === preset)));
        parts.forEach((b) => {
          const own = b.dataset.keys.split(' ');
          b.setAttribute('aria-pressed', String(own[0] === 'inspector' ? inspector : own.some((k) => !hidden.has(k))));
          const under = b.dataset.under;
          b.disabled = Boolean(under) && (under === 'inspector' ? !inspector : hidden.has(under));
        });
        if (reduced) return;
        const shown = [...was].filter((k) => !hidden.has(k));
        const els = shown.flatMap((k) => $$(`[data-v~="${k}"]`, ui)).filter((el) => el.getClientRects().length);
        if (inspector && !wasInsp) els.push($('.ui-insp', ui));
        els.forEach((el) => el.animate(glow, { duration: 1100, easing: 'ease-out' }));
      };
      presets.forEach((b) => b.addEventListener('click', () => {
        const name = b.dataset.preset;
        apply(name === 'custom' ? custom : PRESETS[name], name, inspector);
      }));
      parts.forEach((b) => b.addEventListener('click', () => {
        const own = b.dataset.keys.split(' ');
        const on = b.getAttribute('aria-pressed') === 'true';
        if (own[0] === 'inspector') { apply(hidden, preset, !on); return; }
        const next = new Set(hidden);
        own.forEach((k) => (on ? next.add(k) : next.delete(k)));
        custom = [...next];
        apply(next, 'custom', inspector);
      }));
      apply([], 'full', true);
    }
  }

  /* The record: the message goes out byte by byte, the time runs along the
     ruler, the ACK comes back, the checks pass and the verdict is stamped. */
  {
    const record = $('[data-record]');
    if (record && !reduced && record.animate) {
      /* Every animation is made now and held at its start, so nothing shows
         before it plays, and played when the record comes into view. */
      const held = [];
      const hold = (el, frames, opts) => { const a = el.animate(frames, opts); a.pause(); held.push(a); };
      const [sent, ack] = $$('.lane .bytes', record);
      const bar = $('.ruler-bar', record);
      const counter = $('[data-ms]', record);
      const total = 46.8;
      const fade = [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }];
      let t = 150;
      [...sent.children].forEach((el) => { hold(el, fade, { duration: 260, delay: t, fill: 'backwards', easing: 'ease-out' }); t += 45; });
      t += 120;
      const ruler = 1100;
      hold(bar, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: ruler, delay: t, fill: 'backwards', easing: 'cubic-bezier(.3,.1,.3,1)' });
      $$('.ruler-key li', record).forEach((el, i) => hold(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: t + i * (ruler / 4), fill: 'backwards' }));
      const rulerAt = t;
      counter.textContent = ms(0);
      t += ruler + 60;
      [...ack.children].forEach((el) => { hold(el, fade, { duration: 260, delay: t, fill: 'backwards', easing: 'ease-out' }); t += 45; });
      hold($$('.lane', record)[1].querySelector('.lane-name'), [{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: t - 200, fill: 'backwards' });
      t += 100;
      $$('.checks li', record).forEach((el) => { hold(el, fade, { duration: 240, delay: t, fill: 'backwards', easing: 'ease-out' }); t += 70; });
      hold($('.stamp', record),
        [{ opacity: 0, transform: 'rotate(-2deg) scale(1.6)' }, { opacity: 1, transform: 'rotate(-2deg) scale(.96)', offset: .75 }, { opacity: 1, transform: 'rotate(-2deg) scale(1)' }],
        { duration: 360, delay: t + 80, fill: 'backwards', easing: 'ease-in' }
      );
      once(record, () => {
        held.forEach((a) => a.play());
        const start = performance.now() + rulerAt;
        const count = (now) => {
          const p = Math.min(1, Math.max(0, (now - start) / ruler));
          counter.textContent = ms(total * (1 - Math.pow(1 - p, 2)));
          if (p < 1) requestAnimationFrame(count); else counter.textContent = ms(total);
        };
        requestAnimationFrame(count);
      }, 0.25);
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
      const g = (html) => `<span class="g">${html.replace(/([|^~])/g, '$1<wbr>')}</span>`;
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
        if (note) note.textContent = text.note || '';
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
