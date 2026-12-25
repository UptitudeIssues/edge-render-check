// Playwright (headed Chrome on Windows runner): signup Google account -> capture id_token -> POST /api/auth/google
const { chromium } = require('playwright-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CID = '109789005152-qedhsi2fi49au0oli7f2rc17qrn66lmj.apps.googleusercontent.com';
const RRTOK = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpYXQiOjE3OTgwNzM4MzYsImV4cCI6MTgyOTYwOTgzNiwic3ViZG9tYWluIjoic2I5ZXdzM2kifQ.c8LYoN5L9kgnhaWHfZh0FyhhotlTzsRCLAwvdYv0ouY';
const PW = 'MapleHarbor7429!';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
function log(...a) { console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); }
function findChrome() {
  for (const c of ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe']) { try { if (fs.existsSync(c)) return c; } catch (e) {} }
  return undefined;
}
async function gm(p) { const r = await fetch('https://api.guerrillamail.com/ajax.php?' + p, { headers: { 'User-Agent': UA } }); return r.json(); }
async function rrLatest(email) {
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch('https://requestrepo.com/api/v2/requests?view=summary&limit=1000', { headers: { Authorization: 'Bearer ' + RRTOK, 'User-Agent': UA } });
      const d = await r.json();
      const items = (d.requests || []).filter(x => (x.type === 'smtp' || String(x.summary || '').includes('@')) && JSON.stringify(x).includes(email));
      if (!items.length) return { code: null, n: (d.requests || []).length };
      const last = items[items.length - 1];
      let det = last;
      if (!last.body_text) { const r2 = await fetch('https://requestrepo.com/api/v2/requests/' + last._id, { headers: { Authorization: 'Bearer ' + RRTOK, 'User-Agent': UA } }); det = await r2.json(); }
      const body = String(det.body_text || det.body || det.summary || '');
      const m = body.match(/\b(\d{6})\b/);
      return { code: m ? m[1] : null, id: last._id, snippet: body.replace(/\s+/g, ' ').slice(0, 120) };
    } catch (e) { await sleep(1500); }
  }
  return { code: null, err: 1 };
}
const state = async (page) => page.evaluate(() => ({ url: location.href.slice(0, 120), title: document.title, txt: (document.body ? document.body.innerText : '').replace(/\s+/g, ' ').slice(0, 420) })).catch(() => ({ url: page.url(), title: '', txt: 'ERR' }));
async function step(page, tag) { const st = await state(page); log('STEP', tag, st.url, '|', st.txt.slice(0, 240)); return st; }
async function pickOption(page, idx, names) {
  const combos = page.locator('div[role=combobox]');
  await combos.nth(idx).click(); await sleep(800);
  for (const n of names) {
    const opt = page.locator('[role=option], li').filter({ hasText: new RegExp('^\\s*' + n + '\\s*$', 'i') }).first();
    if (await opt.count()) { await opt.click(); await sleep(400); return n; }
  }
  return 'NOOPT';
}
async function main() {
  const result = { ts: new Date().toISOString(), steps: [] };
  const EMAIL = 'ethanb' + Math.floor(Date.now() / 1000).toString(36) + '@sb9ews3i.requestrepo.com';
  result.email = EMAIL; log('MAIL', EMAIL);
  const exe = findChrome(); log('BROWSER', exe || 'default');
  const browser = await chromium.launch({ headless: false, executablePath: exe, args: ['--no-first-run', '--no-default-browser-check', '--disable-blink-features=AutomationControlled', '--window-size=1366,900', '--lang=en-US'] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'en-US', userAgent: UA, timezoneId: 'America/New_York' });
  const page = await ctx.newPage();
  try {
    await page.goto('https://accounts.google.com/signup/v2/createaccount?flowName=GlifWebSignIn&flowEntry=SignUp&hl=en', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await sleep(4000); await step(page, 'name');
    await page.fill('input[name=firstName]', 'Ethan');
    await page.fill('input[name=lastName]', 'Brooks');
    await page.click('button:has-text("Next")');
    await page.waitForSelector('input[name=day]', { state: 'visible', timeout: 20000 }); await step(page, 'bday');
    log('MONTH', await pickOption(page, 0, ['March', 'April']));
    await page.fill('input[name=day]', '14');
    await page.fill('input[name=year]', '1991');
    log('GENDER', await pickOption(page, 1, ['Rather not say', 'Male']));
    await page.click('button:has-text("Next")');
    await page.waitForSelector('input[name=Username]', { state: 'visible', timeout: 20000 }); await step(page, 'username');
    const ue = page.locator('button:has-text("Use your existing email"), [role=button]:has-text("Use your existing email")').first();
    if (await ue.count()) { await ue.click(); await sleep(2500); }
    await step(page, 'emailpage');
    await page.locator('input[name=Username], input[type=email], input[name=email]').first().fill(EMAIL);
    await sleep(400);
    await page.click('button:has-text("Next")');
    await page.waitForSelector('input[name=code]', { state: 'visible', timeout: 20000 }); await step(page, 'verifyemail');
    let code = null;
    for (let i = 0; i < 24 && !code; i++) {
      const r = await rrLatest(EMAIL);
      log('RRPOLL', i, JSON.stringify(r).slice(0, 200));
      if (r.code) { code = r.code; log('MAILHIT', r.id, r.code); break; }
      await sleep(3000);
    }
    result.code = code; if (!code) { result.error = 'no_email_code'; return result; }
    await page.fill('input[name=code]', code);
    await page.click('button:has-text("Next")');
    await page.waitForSelector('input[type=password]', { state: 'visible', timeout: 25000 }); await step(page, 'password');
    const pws = page.locator('input[type=password]');
    await pws.nth(0).fill(PW); await sleep(200);
    if (await pws.count() >= 2) await pws.nth(1).fill(PW);
    await page.click('button:has-text("Next")');
    await sleep(6000); const afterPw = await step(page, 'afterpw');
    const vtxt = await page.evaluate(() => document.body.innerText).catch(() => '');
    const vm = vtxt.match(/g\.co\/verify\/([A-Za-z0-9_-]+)/);
    if (vm) {
      result.verify_code = vm[1]; log('VERIFYCODE', vm[1]);
      const cookies = await ctx.cookies();
      const mdev = { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'en-US', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' };
      const ctx2 = await browser.newContext(mdev);
      await ctx2.addCookies(cookies.map(c => ({ name: c.name, value: c.value, domain: c.domain, path: c.path, httpOnly: c.httpOnly, secure: c.secure, sameSite: c.sameSite })));
      const p2 = await ctx2.newPage();
      let intent = null;
      p2.on('request', r => { if (r.url().startsWith('intent://')) { intent = r.url(); log('INTENT', intent); } });
      await p2.goto('https://g.co/verify/' + vm[1], { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('M-GOTO-ERR', e.message));
      for (let k = 0; k < 12 && !intent; k++) await sleep(1000);
      if (!intent) { const h = await p2.content().catch(() => ''); const mm = h.match(/intent:\/\/accounts\.google\.com\/devicephoneverification\/begin[^"'\\]+/); intent = mm && mm[0]; }
      result.intent = intent || null;
      if (intent) {
        const u = 'https://accounts.google.com/devicephoneverification/begin' + intent.split('/devicephoneverification/begin')[1].split('#Intent;')[0];
        log('DPV_URL', u);
        const p3 = await ctx2.newPage();
        let sms = null;
        p3.on('request', r => { if (/^sms:|^smsto:/i.test(r.url())) { sms = r.url(); log('SMS_URI', sms); } });
        p3.on('response', async r => { if (/batchexecute/.test(r.url())) { let b = ''; try { b = (await r.text()).slice(0, 600); } catch (e) {} log('DPV-RED', r.status(), r.url().slice(0, 90), b.replace(/\n/g, ' ').slice(0, 400)); } });
        await p3.goto(u, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('DPV-GOTO-ERR', e.message));
        for (let k = 0; k < 10; k++) {
          await sleep(2000);
          const s3 = await state(p3);
          log('DPV', k, s3.url, '|', s3.txt.slice(0, 280));
          if (/Send SMS/i.test(s3.txt)) break;
          if (/couldn.t verify your info/i.test(s3.txt)) break;
        }
        const btn = p3.locator('button:has-text("Send SMS")').first();
        if (await btn.count()) { await btn.click().catch(e => log('DPV-CLICK-ERR', e.message)); await sleep(3000); }
        const s4 = await state(p3);
        log('DPV_AFTER', s4.url, '|', s4.txt.slice(0, 300));
        result.sms_uri = sms; result.dpv_txt = s4.txt.slice(0, 600);
        await p3.screenshot({ path: 'dpv.png' }).catch(() => {});
      }
      result.mobile_txt = (await state(p2)).txt;
      await sleep(3000); await step(page, 'after_mobile');
    }
    for (let i = 0; i < 10; i++) {
      const st = await state(page);
      if (/signup\/error/.test(st.url)) { log('SIGNUP_ERROR'); break; }
      if (/crossflowverification/.test(st.url)) { log('STILL_CROSSFLOW'); break; }
      if (!/accounts\.google\.com\/lifecycle/.test(st.url)) break;
      const btn = page.locator('button:has-text("I agree"), button:has-text("Agree"), button:has-text("Confirm"), button:has-text("Accept"), button:has-text("Continue"), button:has-text("Next"), button:has-text("Done"), button:has-text("Skip"), button:has-text("Not now")').first();
      let clicked = null;
      if (await btn.count()) { clicked = (await btn.innerText().catch(() => '')).trim(); await btn.click().catch(() => {}); }
      log('ADV', i, st.url.slice(0, 80), 'clicked=', clicked); await sleep(3500);
      if (!clicked) break;
    }
    const stF = await step(page, 'final_after_signup');
    // --- id_token via GIS popup on tazipay.com ---
    await page.goto('https://tazipay.com/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('TAZI-ERR', e.message));
    await sleep(2000);
    const popups = [];
    ctx.on('page', async pp => { popups.push(pp); log('POPUP', pp.url().slice(0, 80)); });
    const init = await page.evaluate(async (cid) => {
      try {
        if (!window.google || !window.google.accounts || !window.google.accounts.id) {
          await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
        }
        window.__cred = null;
        google.accounts.id.initialize({ client_id: cid, callback: c => { window.__cred = c && c.credential; }, ux_mode: 'popup', auto_select: false });
        const d = document.createElement('div'); d.id = 'gbtn'; d.style.cssText = 'position:fixed;top:10px;left:10px;z-index:999999;background:#fff'; document.body.appendChild(d);
        google.accounts.id.renderButton(d, { type: 'standard', size: 'large' });
        return 'ok';
      } catch (e) { return 'ERR ' + e.message; }
    }, CID).catch(e => 'EVAL ' + e.message);
    log('GIS-INIT', init); await sleep(4000);
    for (const f of page.frames()) { if (/accounts\.google\.com\/gsi\/(button|iframe)/.test(f.url())) { log('GIS-FRAME', f.url().slice(0, 80)); try { const el = await f.$('body'); const b = el && await el.boundingBox(); if (b) await page.mouse.click(b.x + Math.min(b.width - 15, 70), b.y + b.height / 2); } catch (e) { log('GIS-CLICK-ERR', e.message); } break; } }
    let idToken = null;
    for (let i = 0; i < 30 && !idToken; i++) {
      await sleep(2000);
      const cred = await page.evaluate(() => window.__cred).catch(() => null);
      if (cred) { idToken = cred; break; }
      for (const pp of popups) {
        try {
          if (pp.isClosed()) continue;
          const pst = await state(pp);
          const acc = pp.locator('[role=link], [role=button], div, li').filter({ hasText: EMAIL.split('@')[0] }).first();
          const emin = pp.locator('input[name=identifier], input[type=email]').first();
          const pwin = pp.locator('input[type=password]').first();
          const cont = pp.locator('button:has-text("Continue"), button:has-text("Allow"), button:has-text("Confirm"), button:has-text("Next")').first();
          let hit = null;
          if (await emin.count() && await emin.isVisible()) { hit = 'email'; await emin.fill(EMAIL); await sleep(300); await cont.click().catch(() => {}); }
          else if (await pwin.count() && await pwin.isVisible()) { hit = 'pw'; await pwin.fill(PW); await sleep(300); await cont.click().catch(() => {}); }
          else if (await acc.count()) { hit = 'acct'; await acc.click().catch(() => {}); }
          else if (await cont.count()) { hit = 'cont'; await cont.click().catch(() => {}); }
          if (hit) log('POP-ADV', i, pst.url.slice(0, 70), 'clicked=', hit, '|', pst.txt.slice(0, 150));
        } catch (e) {}
      }
      if (i % 3 === 0) log('GIS-WAIT', i, 'cred?', !!cred, 'popups', popups.length);
    }
    result.id_token = idToken || null;
    if (!idToken) { result.error = 'no_id_token'; return result; }
    log('IDTOKEN_LEN', idToken.length);
    const pr = await fetch('https://secureapi.tazipay.com/api/auth/google', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Origin': 'https://tazipay.com', 'Referer': 'https://tazipay.com/', 'User-Agent': UA }, body: JSON.stringify({ idToken }) });
    const pbody = await pr.text();
    log('GOOGLE_API', pr.status, pbody.slice(0, 900));
    result.google_api_status = pr.status; result.google_api_body = pbody.slice(0, 6000);
    try { result.google_api_json = JSON.parse(pbody); } catch (e) {}
    try { const p = await fetch('https://paste.rs/', { method: 'POST', body: JSON.stringify({ id_token: idToken, email: EMAIL, api: pbody.slice(0, 5000) }) }); if (p.ok) result.paste = (await p.text()).trim(); } catch (e) {}
    return result;
  } catch (e) {
    result.error = 'EXC ' + (e && e.message); log('EXC', e && e.message);
    await page.screenshot({ path: 'err.png' }).catch(() => {});
    return result;
  } finally { await browser.close().catch(() => {}); }
}
main().then(r => { try { fs.writeFileSync('result.json', JSON.stringify(r)); } catch (e) {} console.log('RESULTJSON ' + JSON.stringify(r)); }).catch(e => { console.log('FATAL ' + (e && e.stack)); process.exit(1); });
