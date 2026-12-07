/* ==========================================================================
   air — page behaviour. Plain JavaScript, no dependencies.
     1. helpers             4. terminal content (shared by the demo and the walkthrough)
     2. theme, nav, reveal  5. hero replay engine
     3. copy buttons        6. walkthrough   7. command builder
   ========================================================================== */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  /* ---------- 1. Helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const span = (cls, text) => `<span class="${cls}">${text}</span>`;
  const pad = (s, n) => { s = String(s); return s.length >= n ? s : s + ' '.repeat(n - s.length); };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /* ---------- 2. Theme, nav, reveal ---------- */
  const themeBtn = $('#theme-toggle');
  const syncThemeBtn = () => themeBtn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to the light theme' : 'Switch to the dark theme');
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('air-theme', next); } catch (e) { /* storage is unavailable */ }
    syncThemeBtn();
  });
  syncThemeBtn();

  const nav = $('#nav');
  const menuBtn = $('#menu-toggle');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('#nav-links a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // The underline follows the link of the section in the middle of the viewport.
  const indicator = $('.nav-indicator');
  const navLinks = $$('#nav-links a');
  let activeLink = null;
  const placeIndicator = () => {
    if (!activeLink) { indicator.classList.remove('is-ready'); return; }
    indicator.style.width = `${activeLink.offsetWidth}px`;
    indicator.style.transform = `translateX(${activeLink.offsetLeft}px)`;
    indicator.classList.add('is-ready');
  };
  const setActiveLink = (id) => {
    activeLink = id ? navLinks.find((a) => a.getAttribute('href') === `#${id}`) || null : null;
    navLinks.forEach((a) => a.classList.toggle('is-active', a === activeLink));
    placeIndicator();
  };
  const sectionSpy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) setActiveLink(entry.target.id); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach((a) => { const el = document.getElementById(a.getAttribute('href').slice(1)); if (el) sectionSpy.observe(el); });

  const onScroll = () => {
    nav.classList.toggle('is-scrolled', window.scrollY > 8);
    if (window.scrollY < 120) setActiveLink(null);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', placeIndicator);
  if (document.fonts) document.fonts.ready.then(placeIndicator);
  onScroll();

  // Reveal content once, as it enters the viewport.
  $$('.outcomes, .usage-grid, .ref-grid').forEach((group) =>
    $$('.reveal', group).forEach((el, i) => el.style.setProperty('--i', i)));
  if ('IntersectionObserver' in window) {
    const revealSpy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealSpy.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    $$('.reveal').forEach((el) => revealSpy.observe(el));
  } else {
    $$('.reveal').forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 3. Copy buttons ---------- */
  const fallbackCopy = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* the clipboard is unavailable */ }
    ta.remove();
  };
  $$('.copy').forEach((btn) => btn.addEventListener('click', async () => {
    const src = document.getElementById(btn.dataset.copy);
    if (!src) return;
    const text = src.dataset.copyText || src.textContent;
    try { await navigator.clipboard.writeText(text); } catch (e) { fallbackCopy(text); }
    const label = $('span', btn);
    btn.classList.add('is-done');
    if (label) label.textContent = 'Copied';
    clearTimeout(btn._timer);
    btn._timer = setTimeout(() => { btn.classList.remove('is-done'); if (label) label.textContent = 'Copy'; }, 1600);
  }));

  /* ---------- 4. Terminal content ----------
     A line is { html, wrap? } or { rule: true }. Everything shown inside a
     terminal is built here, so the demo and the walkthrough always agree. */
  const text = (html, wrap = false, cls = '') => ({ html, wrap, cls });
  const blank = () => text('');
  const rule = () => ({ rule: true });
  const col = (name, inner) => `<span data-col="${name}">${inner}</span>`;

  const BANNER = [
    '     .--.  .-..----.',
    '    / {} \\ | || {}  }',
    '   /  /\\  \\| || .-. \\',
    "   `-'  `-'`-'`-' `-'",
    '   air.inpriv.xyz',
    '   Wi-Fi PMF / WPA3 resilience auditor   v0.1.0',
  ];
  const bannerLines = () => BANNER.map((l) => text(span('c b', esc(l))));

  // The disclaimer is printed verbatim by air.py before anything else happens.
  const DISCLAIMER = [
    ['!! AUTHORIZED USE ONLY !!', 'r b'],
    ['', null],
    ['Sending deauthentication frames against networks you do not own or have', null],
    ['explicit written permission to test is illegal in most jurisdictions', null],
    ['(e.g. CFAA, Computer Misuse Act, GDPR-flavoured national laws, ...).', null],
    ['', null],
    ['By continuing you confirm that:', 'b'],
    ['', null],
    ['  - You own the target network, OR', null],
    ['  - You have explicit written authorisation to audit it.', null],
    ['', null],
    ["Type 'yes' to accept and continue, anything else to abort.", null],
  ];
  const disclaimerLines = () => DISCLAIMER.map(([l, cls]) => text(cls ? span(cls, esc(l)) : esc(l), true));

  // Same shape as core.utils.LOG_FORMAT: "21:04:17 INFO  air | message"
  const LEVEL_CLASS = { INFO: 'g', WARNING: 'y', ERROR: 'r' };
  const log = (time, level, msg) => text(`${span('d', time)} ${span(LEVEL_CLASS[level], pad(level, 5))} ${span('d', 'air |')} ${msg}`, true);

  // A prompt line with the answer the demo user types.
  const answered = (label, hint, value) =>
    text(`${span('b', esc(label))}${hint ? span('d', esc(hint)) : ''}: ${span('in', esc(value))}`);

  const IFACES = [
    ['wlan0', '8C:BF:EA:3A:7D:21', true],
    ['wlp3s0', 'A4:77:33:9B:12:5C', false],
  ];
  const ifaceLine = ([name, mac, ok], i) =>
    text(`  ${span('b', `${i + 1}.`)} ${pad(name, 10)} ${pad(mac, 18)} ${ok ? span('g', '[monitor-capable]') : span('y', '[managed only]')}`);

  const AP = { bssid: 'AC:86:74:1E:09:5D', ch: 36 };
  const APS = [
    ['HomeLab-5G', 'AC:86:74:1E:09:5D', 36, 'WPA2/WPA3', -43],
    ['HomeLab', 'AC:86:74:1E:09:5C', 6, 'WPA2/WPA3', -48],
    ['NETGEAR58', '9C:3D:CF:21:7B:04', 11, 'WPA2/WPA3', -61],
    ['TP-Link_A4F2', '50:C7:BF:88:A4:F2', 1, 'WPA2/WPA3', -66],
    ['<hidden>', 'D8:47:32:6E:B1:19', 44, 'WEP/WPA', -71],
    ['CornerCafe-Guest', '24:6F:28:19:E0:B3', 3, 'OPEN', -84],
  ];
  // Same layout as scanner.render_ap_table.
  const apLine = ([ssid, bssid, ch, enc, sig], i) => {
    const hidden = ssid === '<hidden>';
    const label = hidden ? `${ssid} [${bssid}]` : ssid;
    const after = hidden ? ' '.repeat(20) : ' ' + col('bssid', span('d', `[${bssid}]`));
    return text(`${span('b', `${i + 1}.`)} ${col('name', span('c b', esc(pad(label, 30))))}${after} ch ${col('ch', span('y', pad(ch, 3)))}  ${col('enc', span('m', pad(enc, 9)))} ${col('sig', `${pad(sig, 4)} dBm`)}`, false, 'table');
  };
  const apTable = () => [
    blank(),
    text(span('c b', 'Discovered access points:')),
    rule(),
    ...APS.map(apLine),
    rule(),
  ];

  const CLIENTS = [
    ['3C:22:FB:7A:91:C4', '192.168.10.23', 'Apple', -51],
    ['80:19:34:5E:D2:18', '192.168.10.44', 'Intel', -58],
    ['24:6F:28:19:E0:B3', '', 'Espressif', -64],
  ];
  // Same layout as scanner.render_client_table. "?" means no IP address was seen.
  const clientLine = ([mac, ip, vendor, sig], i) =>
    text(`${span('b', `${i + 1}.`)} ${col('mac', span('c', mac))}  ap ${col('bssid', span('d', `[${AP.bssid}]`))}  ip ${col('ip', ip ? pad(ip, 14) : span('d', pad('?', 14)))}  ${col('vendor', pad(vendor, 10))} ${col('sig', `${pad(sig, 4)} dBm`)}`, false, 'table');
  const clientTable = () => [
    blank(),
    text(span('c b', 'Connected clients:')),
    rule(),
    ...CLIENTS.map(clientLine),
    rule(),
  ];

  const MON = 'wlan0mon';
  const injectLine = () => text(span('r b', `&gt;&gt;&gt; Injecting deauths: AP=${AP.bssid}  client=ff:ff:ff:ff:ff:ff  reason=7 (class-3 from unassociated STA)  interval=0.1s`), true);
  const PROGRESS = [
    ['21:04:42', 10, '9.9'], ['21:04:43', 20, '9.8'], ['21:04:44', 29, '9.6'], ['21:04:45', 40, '9.8'],
  ];
  const progressLine = ([time, n, fps]) => log(time, 'INFO', `Deauth in progress  |  ${n} frames sent  |  ${fps} fps`);

  const paneLines = (n) => {
    switch (n) {
      case 1: return [...bannerLines(), blank(), ...disclaimerLines(), blank(),
        answered('I have authorisation to test this network ', '[y/N]', 'yes')];
      case 2: return [...IFACES.map(ifaceLine), answered('Select interface ', '[1]', '1'),
        log('21:04:17', 'INFO', 'Using interface wlan0')];
      case 3: return [log('21:04:17', 'INFO', 'Switching wlan0 into monitor mode via airmon-ng'),
        log('21:04:19', 'INFO', `wlan0 is now in monitor mode (using ${span('g b', MON)})`),
        log('21:04:19', 'INFO', `Listening for beacons on ${MON}...`)];
      case 4: return [text(span('d', `Sniffing beacons on ${MON} for 20s ${span('c', '/')}`)),
        ...apTable(),
        answered("Select AP [1-6] or 'q' to re-scan: ", '', '1')];
      case 5: return [text(span('d', `Watching ${AP.bssid} on ch ${AP.ch} for 15s ${span('c', '-')}`)),
        ...clientTable(),
        answered("Target client [1-3], 'b' for broadcast (all), or 'q' to abort: ", '', 'b')];
      case 6: return [blank(), injectLine(), answered('Proceed? ', '[Y/n]', 'y'),
        log('21:04:41', 'INFO', `Injecting 1 frame variants against ${AP.bssid} (reason=7) every 0.10s`),
        ...PROGRESS.map(progressLine),
        text(span('r', '^C')),
        log('21:04:45', 'INFO', 'Received signal 2; stopping injection'),
        log('21:04:45', 'INFO', 'Stopped  |  sent 40 frames in 4.1s')];
      default: return [log('21:04:45', 'INFO', 'Session complete: 40 frames sent'),
        answered('Run another audit? ', '[y/N]', 'n'),
        log('21:04:46', 'INFO', 'Cleaning up...'),
        log('21:04:46', 'INFO', `Restoring ${MON} to managed mode`),
        log('21:04:46', 'INFO', `airmon-ng stopped ${MON}; original wlan0 restored`),
        log('21:04:46', 'INFO', 'Goodbye.')];
    }
  };

  function renderLines(pre, lines) {
    const frag = document.createDocumentFragment();
    for (const l of lines) {
      const div = document.createElement('div');
      if (l.rule) {
        div.className = 'ln rule';
      } else {
        div.className = 'ln' + (l.wrap ? ' wrap' : '') + (l.cls ? ' ' + l.cls : '');
        div.innerHTML = l.html || '';
      }
      frag.append(div);
    }
    pre.textContent = '';
    pre.append(frag);
  }

  /* ---------- 5. Hero replay engine ---------- */
  const heroTerm = $('.term-hero');
  const heroBody = $('#hero-term');
  const toggleBtn = $('#demo-toggle');
  const replayBtn = $('#demo-replay');
  const ABORT = Symbol('abort');
  let token = 0;
  let paused = false;
  let inView = true;      // the terminal is on screen
  let tabVisible = true;  // the browser tab is in the foreground
  const idle = () => paused || !inView || !tabVisible;
  const speed = () => (reduceMotion.matches ? 0 : 1);

  const scrollDown = () => { heroBody.scrollTop = heroBody.scrollHeight; };
  const push = (l) => {
    const div = document.createElement('div');
    div.className = 'ln' + (l.rule ? ' rule' : '') + (l.wrap ? ' wrap' : '') + (l.cls ? ' ' + l.cls : '');
    if (!l.rule) div.innerHTML = l.html || '';
    heroBody.append(div);
    scrollDown();
    return div;
  };

  async function wait(ms, tok) {
    let left = ms;
    while (left > 0) {
      if (tok !== token) throw ABORT;
      if (idle()) { await sleep(100); continue; }
      const step = Math.min(left, 80);
      await sleep(step);
      left -= step;
    }
    if (tok !== token) throw ABORT;
  }

  async function typeInto(node, value, tok) {
    for (const ch of value) {
      node.textContent += ch;
      scrollDown();
      await wait(50 + Math.random() * 80, tok);
    }
  }

  // A prompt line: bold label, dim default, the typed answer and a caret.
  function prompt(label, hint) {
    const div = push(text(`${span('b', esc(label))}${hint ? span('d', esc(hint)) : ''}: `));
    const input = document.createElement('span');
    input.className = 'in';
    const caret = document.createElement('span');
    caret.className = 'caret';
    div.append(input, caret);
    scrollDown();
    return { input, done: () => caret.remove() };
  }

  async function answer(label, hint, value, thinkMs, tok) {
    const p = prompt(label, hint);
    await wait(thinkMs, tok);
    await typeInto(p.input, value, tok);
    p.done();
    await wait(320 * speed(), tok);
  }

  async function spin(message, ms, tok) {
    const div = push(text(`${esc(message)} ${span('c', '|')}`));
    const glyph = $('.c', div);
    const frames = '|/-\\';
    let left = ms;
    let i = 0;
    while (left > 0) {
      if (tok !== token) throw ABORT;
      if (idle()) { await sleep(100); continue; }
      await sleep(100);
      left -= 100;
      glyph.textContent = frames[++i % frames.length];
    }
    div.remove();
  }

  async function session(tok) {
    const S = speed();
    heroBody.textContent = '';

    // Printed at once so the panel is never empty. The animation starts at the gate.
    bannerLines().forEach(push);
    push(blank());
    disclaimerLines().forEach(push);
    push(blank());

    await answer('I have authorisation to test this network ', '[y/N]', 'yes', 1300 * S, tok);

    push(blank());
    IFACES.forEach((iface, i) => push(ifaceLine(iface, i)));
    await answer('Select interface ', '[1]', '1', 900 * S, tok);
    push(log('21:04:17', 'INFO', 'Using interface wlan0'));
    await wait(600 * S, tok);

    push(log('21:04:17', 'INFO', 'Switching wlan0 into monitor mode via airmon-ng'));
    await wait(1500 * S, tok);
    push(log('21:04:19', 'INFO', `wlan0 is now in monitor mode (using ${span('g b', MON)})`));
    await wait(420 * S, tok);
    push(log('21:04:19', 'INFO', `Listening for beacons on ${MON}...`));
    await spin(`Sniffing beacons on ${MON} for 20s`, 2600 * S, tok);

    for (const l of apTable()) {
      push(l);
      await wait(l.rule ? 160 * S : 120 * S, tok);
    }
    await answer("Select AP [1-6] or 'q' to re-scan: ", '', '1', 1300 * S, tok);

    await spin(`Watching ${AP.bssid} on ch ${AP.ch} for 15s`, 1900 * S, tok);
    for (const l of clientTable()) {
      push(l);
      await wait(l.rule ? 160 * S : 150 * S, tok);
    }
    await answer("Target client [1-3], 'b' for broadcast (all), or 'q' to abort: ", '', 'b', 1300 * S, tok);

    push(blank());
    push(injectLine());
    await answer('Proceed? ', '[Y/n]', 'y', 1500 * S, tok);
    push(log('21:04:41', 'INFO', `Injecting 1 frame variants against ${AP.bssid} (reason=7) every 0.10s`));
    for (const row of PROGRESS) {
      await wait(640 * S, tok);
      push(progressLine(row));
    }
    await wait(700 * S, tok);
    push(text(span('r', '^C')));
    push(log('21:04:45', 'INFO', 'Received signal 2; stopping injection'));
    await wait(280 * S, tok);
    push(log('21:04:45', 'INFO', 'Stopped  |  sent 40 frames in 4.1s'));
    await wait(500 * S, tok);
    push(log('21:04:45', 'INFO', 'Session complete: 40 frames sent'));
    await answer('Run another audit? ', '[y/N]', 'n', 1100 * S, tok);
    push(log('21:04:46', 'INFO', 'Cleaning up...'));
    await wait(420 * S, tok);
    push(log('21:04:46', 'INFO', `Restoring ${MON} to managed mode`));
    await wait(520 * S, tok);
    push(log('21:04:46', 'INFO', `airmon-ng stopped ${MON}; original wlan0 restored`));
    await wait(380 * S, tok);
    push(log('21:04:46', 'INFO', 'Goodbye.'));

    await wait(5200 * S, tok); // leave the finished session on screen before looping
  }

  function setPaused(next) {
    paused = next;
    heroTerm.classList.toggle('is-paused', next);
    toggleBtn.setAttribute('aria-pressed', String(next));
    toggleBtn.setAttribute('aria-label', next ? 'Play the demo' : 'Pause the demo');
  }
  toggleBtn.addEventListener('click', () => setPaused(!paused));

  async function replay() {
    const tok = ++token;
    setPaused(false);
    try {
      do { await session(tok); } while (!reduceMotion.matches);
    } catch (err) {
      if (err !== ABORT) throw err;
    }
  }
  replayBtn.addEventListener('click', replay);

  new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; }, { threshold: 0.05 }).observe(heroTerm);
  document.addEventListener('visibilitychange', () => { tabVisible = !document.hidden; });
  reduceMotion.addEventListener?.('change', replay);
  replay();

  /* ---------- 6. Walkthrough ---------- */
  const steps = $$('.step');
  const panesHost = $('#panes');
  const walkTitle = $('#walk-title');
  const walkHint = $('#walk-hint');
  const walk = $('.walk');
  const walkMQ = matchMedia('(max-width: 1080px)');
  let current = 0;

  const paneEls = steps.map((step, i) => {
    const pre = document.createElement('pre');
    pre.className = 'term-body pane';
    pre.setAttribute('aria-label', `Terminal output for step ${i + 1}`);
    renderLines(pre, paneLines(i + 1));
    // Hovering a column of a table highlights it across every row.
    pre.addEventListener('mouseover', (e) => {
      const cell = e.target.closest('[data-col]');
      if (!cell) return;
      const name = cell.dataset.col;
      if (pre.dataset.hl !== name) {
        pre.dataset.hl = name;
        $$('[data-col]', pre).forEach((c) => c.classList.toggle('is-hl', c.dataset.col === name));
      }
    });
    pre.addEventListener('mouseleave', () => {
      delete pre.dataset.hl;
      $$('[data-col].is-hl', pre).forEach((c) => c.classList.remove('is-hl'));
    });
    return pre;
  });

  const activate = (n) => {
    current = n;
    steps.forEach((s, i) => {
      s.classList.toggle('is-active', i === n);
      $('.step-btn', s).setAttribute('aria-pressed', String(i === n));
    });
    paneEls.forEach((p, i) => { p.hidden = walkMQ.matches ? false : i !== n; });
    walkTitle.textContent = `air · step ${n + 1} of ${steps.length}`;
    walkHint.hidden = walkMQ.matches || !(n === 3 || n === 4);
  };

  // Narrow screens show each snippet under its own step. Wide screens keep one sticky panel.
  const layoutWalk = () => {
    walk.classList.toggle('is-inline', walkMQ.matches);
    if (walkMQ.matches) {
      paneEls.forEach((p, i) => steps[i].append(p));
    } else {
      paneEls.forEach((p) => panesHost.append(p));
    }
    activate(current);
  };
  walkMQ.addEventListener?.('change', layoutWalk);
  layoutWalk();

  // The step crossing the middle of the viewport drives the panel.
  const stepSpy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) activate(+entry.target.dataset.step - 1); });
  }, { rootMargin: '-42% 0px -50% 0px' });
  steps.forEach((s, i) => {
    stepSpy.observe(s);
    s.addEventListener('click', () => activate(i));
  });

  /* ---------- 7. Command builder ---------- */
  const form = $('#builder-form');
  if (form) {
    const cmdPre = $('#builder-cmd');
    const summary = $('#builder-summary');
    const targets = $('#builder-targets');
    const MAC_RE = /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i;
    const REASONS = { 1: 'unspecified', 4: 'inactivity', 5: 'access point overload', 7: 'class 3 frame from a nonassociated station', 8: 'station is leaving' };
    const PLACEHOLDER_MAC = 'AA:BB:CC:DD:EE:FF';

    const update = () => {
      const f = form.elements;
      const interactive = f.mode.value === 'interactive';
      targets.hidden = interactive;
      f.client.disabled = f.broadcast.checked;

      const iface = f.iface.value.trim() || 'wlan0';
      // Each group stays on one line: the command itself, or one flag with its value.
      const groups = [['sudo', 'python', 'air.py'].map((w) => ({ t: w, c: 'k' })), [{ t: '-i', c: 'f' }, { t: iface, c: 'v' }]];

      const bssid = f.bssid.value.trim();
      const client = f.client.value.trim();
      const bssidOk = MAC_RE.test(bssid);
      const clientOk = MAC_RE.test(client);
      f.bssid.classList.toggle('is-invalid', !interactive && !bssidOk);
      f.client.classList.toggle('is-invalid', !interactive && !f.broadcast.checked && !clientOk);

      if (!interactive) {
        groups.push([{ t: '--bssid', c: 'f' }, { t: bssidOk ? bssid.toUpperCase() : PLACEHOLDER_MAC, c: 'v' }]);
        if (!f.broadcast.checked) groups.push([{ t: '--client', c: 'f' }, { t: clientOk ? client.toUpperCase() : '11:22:33:44:55:66', c: 'v' }]);
      }
      if (f.reason.value !== '7') groups.push([{ t: '--reason', c: 'f' }, { t: f.reason.value, c: 'v' }]);

      const number = (el) => { const v = parseFloat(el.value); return Number.isFinite(v) && v > 0 ? v : NaN; };
      const interval = number(f.interval);
      f.interval.classList.toggle('is-invalid', !Number.isFinite(interval));
      if (Number.isFinite(interval) && interval !== 0.1) groups.push([{ t: '--interval', c: 'f' }, { t: String(interval), c: 'v' }]);
      const scan = number(f.scantime); const sniff = number(f.clienttime);
      if (Number.isFinite(scan) && scan !== 20) groups.push([{ t: '--scan-time', c: 'f' }, { t: String(scan), c: 'v' }]);
      if (Number.isFinite(sniff) && sniff !== 15) groups.push([{ t: '--client-time', c: 'f' }, { t: String(sniff), c: 'v' }]);
      if (f.disassoc.checked) groups.push([{ t: '--disassoc', c: 'f' }]);
      if (f.nomonitor.checked) groups.push([{ t: '--no-monitor', c: 'f' }]);
      if (f.quiet.checked) groups.push([{ t: '--quiet', c: 'f' }]);
      if (f.loglevel.value !== 'INFO') groups.push([{ t: '--log-level', c: 'f' }, { t: f.loglevel.value, c: 'v' }]);

      // Wrap the command with shell continuations when it gets long.
      const MAX = 44;
      const lines = [[]];
      let width = 0;
      for (const g of groups) {
        const w = g.reduce((n, tk) => n + tk.t.length + 1, 0);
        if (width + w > MAX && lines[lines.length - 1].length) { lines.push([]); width = 4; }
        lines[lines.length - 1].push(g);
        width += w;
      }

      cmdPre.dataset.copyText = lines.map((l) => l.flat().map((tk) => tk.t).join(' ')).join(' \\\n    ');
      cmdPre.innerHTML = lines.map((l, i) =>
        `${span('d', i === 0 ? '$ ' : '    ')}${l.flat().map((tk) => span(tk.c, esc(tk.t))).join(' ')}${i < lines.length - 1 ? ' \\' : ''}`
      ).join('\n');

      // The same command in words.
      let sentence;
      if (interactive) {
        sentence = `Runs an interactive audit on ${iface}. You pick the access point and the client from the lists.`;
      } else {
        const target = f.broadcast.checked
          ? `every client of ${bssidOk ? bssid.toUpperCase() : 'the access point'}`
          : `${clientOk ? client.toUpperCase() : 'the client'} on ${bssidOk ? bssid.toUpperCase() : 'the access point'}`;
        const ms = Math.round(interval * 1000);
        const rate = !Number.isFinite(ms) ? '' : ms === 100 ? ' ten times a second' : ms % 1000 === 0 ? ` every ${ms / 1000} second${ms === 1000 ? '' : 's'}` : ` every ${ms} milliseconds`;
        sentence = `Sends deauthentication frames to ${target}${rate}, with reason code ${f.reason.value} (${REASONS[f.reason.value]}), until you press Ctrl+C.`;
      }
      if (f.disassoc.checked) sentence += ' Disassociation frames are sent as well.';
      if (f.nomonitor.checked) sentence += ' The adapter must already be in monitor mode.';
      summary.textContent = sentence;

      const problem = !interactive && !bssidOk ? 'Enter the access point address in the form AA:BB:CC:DD:EE:FF.'
        : !interactive && !f.broadcast.checked && !clientOk ? 'Enter the client address in the form AA:BB:CC:DD:EE:FF.'
        : !Number.isFinite(interval) ? 'The interval must be a number greater than zero.' : '';
      let hint = $('.builder-hint', summary.parentElement);
      if (problem) {
        if (!hint) { hint = document.createElement('p'); hint.className = 'builder-hint'; summary.after(hint); }
        hint.textContent = problem;
      } else if (hint) {
        hint.remove();
      }
    };

    form.addEventListener('input', update);
    form.addEventListener('change', update);
    update();
  }
})();
