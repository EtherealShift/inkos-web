const path = require('node:path');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))); }
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage();
    await page.goto('http://localhost:4173/login');
    const check = async (kind) => {
      await page.route('**/api/v1/diagnostic-probe', async route => {
        if (kind === 'offline') return route.abort('connectionrefused');
        if (kind === 'timeout') return;
        return route.fulfill({ status: kind === 'forbidden' ? 403 : 503, contentType: 'text/html', headers: { 'X-Request-Id': 'probe-request' }, body: '<h1>Failure</h1>' });
      });
      const result = await page.evaluate(async () => {
        const { session } = await import('/src/lib/session.ts');
        const { api } = await import('/src/api/client.ts');
        session.set('diagnostic-token', false);
        try { await api.get('/api/v1/diagnostic-probe'); } catch (error) {
          return { message: error.message, status: error.status, requestId: error.requestId, token: session.getToken() };
        }
      });
      assert.equal(result.token, 'diagnostic-token', `${kind} must retain session`);
      if (kind === 'forbidden') { assert.equal(result.status, 403); assert.equal(result.requestId, 'probe-request'); assert.match(result.message, /访问被拒绝/); }
      if (kind === 'server') { assert.equal(result.status, 503); assert.match(result.message, /暂时不可用/); }
      if (kind === 'offline') assert.match(result.message, /无法连接/);
      if (kind === 'timeout') assert.match(result.message, /超时/);
      await page.unroute('**/api/v1/diagnostic-probe');
    };
    for (const kind of ['forbidden', 'server', 'offline', 'timeout']) await check(kind);
    let authorization;
    await page.route('**/api/v1/auth/login', async route => { authorization = route.request().headers().authorization; await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ code: 401, message: '账号或密码不正确' }) }); });
    const paths = await page.evaluate(async () => {
      const { api } = await import('/src/api/client.ts');
      const { safeReturnPath } = await import('/src/lib/session.ts');
      try { await api.post('/api/v1/auth/login', { username: 'probe', password: 'wrong' }); } catch {}
      return ['https://evil.test', '//evil.test', '/\\evil.test', '/login', '/console?status=2'].map(safeReturnPath);
    });
    assert.equal(authorization, undefined);
    assert.deepEqual(paths, ['/console', '/console', '/console', '/console', '/console?status=2']);
    console.log('PASS: 403/503/offline/12s timeout preserve session; stale-token login excluded; local return paths enforced.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
