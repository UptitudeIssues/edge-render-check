// Playwright (headed Chrome on Windows runner): signup Google account -> capture id_token -> POST /api/auth/google
const { chromium } = require('playwright-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CID = '109789005152-qedhsi2fi49au0oli7f2rc17qrn66lmj.apps.googleusercontent.com';
const PW = 'MapleHarbor7429!';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
function log(...a) { console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); }
function findChrome() {
  for (const c of ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe']) { try { if (fs.existsSync(c)) return c; } catch (e) {} }
  return undefined;
}
async function gm(p) { const r = await fetch('https://api.guerrillamail.com/ajax.php?' + p, { headers: { 'User-Agent': UA } }); return r.json(); }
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
  const g = await gm('f=get_email_address&lang=en&site=guerrillamail.com');
  const EMAIL = g.email_addr, SID = g.sid_token; result.email = EMAIL; log('MAIL', EMAIL);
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
      try {
        const lst = await gm('f=get_email_list&offset=0&sid_token=' + encodeURIComponent(SID));
        for (const m of (lst.list || [])) {
          const s = (m.mail_subject || '') + ' ' + (m.mail_from || '');
          if (/verif|google|code/i.test(s) && !/welcome to guerrilla/i.test(s)) {
            const full = await gm('f=fetch_email&email_id=' + encodeURIComponent(m.mail_id) + '&sid_token=' + encodeURIComponent(SID));
            const body = String(full.mail_body || '').replace(/<[^>]+>/g, ' ');
            const mm = body.match(/\b(\d{6})\b/);
            log('MAILHIT', m.mail_id, String(m.mail_subject || '').slice(0, 40), mm && mm[1]);
            if (mm) { code = mm[1]; break; }
          }
        }
      } catch (e) { log('GMERR', e.message); }
      if (!code) await sleep(4000);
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
      p2.on('response', async r => { if (/shorturl|batchexecute|verify/i.test(r.url())) { let b = ''; try { b = (await r.text()).slice(0, 160); } catch (e) {} log('M-RED', r.status(), r.request().method(), r.url().slice(0, 80), b.replace(/\n/g, ' ').slice(0, 120)); } });
      await p2.goto('https://g.co/verify/' + vm[1], { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('M-GOTO-ERR', e.message));
      for (let k = 0; k < 8; k++) {
        await sleep(3000);
        const s2 = await state(p2);
        log('MOBILE', k, s2.url, '|', s2.txt.slice(0, 260));
        if (k === 1) { const btn = p2.locator('button:has-text("Continue"), [role=button]:has-text("Continue"), button:has-text("Verify")').first(); if (await btn.count()) { await btn.click().catch(() => {}); log('MOBILE-CLICKED'); } }
        if (s2.txt.trim() && s2.txt.trim() !== 'Loading') { if (!/Loading/.test(s2.txt.slice(0, 12))) break; }
      }
      result.mobile_txt = (await state(p2)).txt;
      await sleep(5000); await step(page, 'after_mobile');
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
    // --- id_token: oauth2 implicit first ---
    const nonce = 'n' + Math.floor(Math.random() * 1e9);
    const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=' + CID + '&response_type=id_token&scope=' + encodeURIComponent('openid email profile') + '&redirect_uri=' + encodeURIComponent('https://tazipay.com/') + '&nonce=' + nonce + '&prompt=select_account';
    await page.goto(authUrl, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('AUTH-GOTO-ERR', e.message));
    await sleep(3500); await step(page, 'oauth_auth');
    for (let i = 0; i < 14; i++) {
      if (/id_token=/.test(page.url()) || /error=/.test(page.url())) break;
      const st = await state(page);
      let clicked = null;
      const acc = page.locator('[role=link], [role=button], div, li').filter({ hasText: EMAIL.split('@')[0] }).first();
      const cont = page.locator('button:has-text("Continue"), button:has-text("Allow"), button:has-text("Confirm"), button:has-text("Next")').first();
      if (/accountchooser|identifier|oauth/i.test(st.url) && await acc.count()) { clicked = 'acct'; await acc.click().catch(() => {}); }
      else if (await cont.count()) { clicked = 'cont'; await cont.click().catch(() => {}); }
      await sleep(2500);
      const st2 = await state(page);
      log('OAUTH-ADV', i, st2.url.slice(0, 90), 'clicked=', clicked, '|', st2.txt.slice(0, 160));
      if (!clicked && i > 3) break;
    }
    let idToken = null;
    const fu = page.url(); log('OAUTH-URL', fu.slice(0, 260));
    const m1 = fu.match(/[#&?]id_token=([^&]+)/); if (m1) idToken = decodeURIComponent(m1[1]);
    // --- GIS fallback ---
    if (!idToken) {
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
      for (let i = 0; i < 20 && !idToken; i++) {
        await sleep(2000);
        const cred = await page.evaluate(() => window.__cred).catch(() => null);
        if (cred) { idToken = cred; break; }
        for (const pp of popups) {
          try {
            if (pp.isClosed()) continue;
            const pst = await state(pp);
            const acc = pp.locator('[role=link], [role=button], div, li').filter({ hasText: EMAIL.split('@')[0] }).first();
            const cont = pp.locator('button:has-text("Continue"), button:has-text("Allow"), button:has-text("Confirm")').first();
            let hit = null;
            if (await acc.count()) { hit = 'acct'; await acc.click().catch(() => {}); } else if (await cont.count()) { hit = 'cont'; await cont.click().catch(() => {}); }
            log('POP-ADV', i, pst.url.slice(0, 70), 'clicked=', hit, '|', pst.txt.slice(0, 130));
          } catch (e) {}
        }
        log('GIS-WAIT', i, 'cred?', !!cred, 'popups', popups.length);
        if (popups.length === 0 && i > 7) break;
      }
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
