process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
const path = require('node:path');
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')); }
const { chromium } = playwright;
const fs = require('node:fs');
const assert = require('node:assert/strict');
const username = process.env.INKOS_TEST_USERNAME || 'admin';
const password = process.env.INKOS_TEST_PASSWORD || 'admin123';
const base = 'http://localhost:4173';
const checks = [];
(async () => {
  fs.mkdirSync('artifacts/redesign', { recursive: true });
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  const errors = [];
  const attach = page => page.on('pageerror', error => errors.push(error.message));
  const capture = async (page, filename) => {
    await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, 0); if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
    await page.waitForTimeout(450);
    await page.screenshot({ path: filename, fullPage: true });
  };
  const login = async (page, origin, remember = false) => {
    await page.goto(`${origin}/console`);
    await page.waitForURL(url => url.pathname === '/login' && url.searchParams.has('redirect'));
    await page.getByLabel('账号', { exact: true }).fill(username);
    await page.getByLabel('密码', { exact: true }).fill(password);
    await page.getByLabel('在此设备上记住登录').setChecked(remember);
    const request = page.waitForRequest(req => req.url().endsWith('/auth/login') && req.method() === 'POST');
    await page.getByRole('button', { name: '进入工作台', exact: true }).click();
    const actual = await request;
    const headers = await actual.allHeaders();
    assert.equal(headers.origin, origin);
    assert.equal(headers.authorization, undefined);
    await page.waitForURL(url => url.pathname === '/console');
    await page.locator('.workspace-title').first().waitFor();
    assert.equal(await page.locator('.status-label').first().innerText(), '已发布');
  };
  const noOverflow = async page => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow: ${page.url()}`);
  try {
    // Actual backend and browser Origin, no interception in this section.
    for (const [origin, remember] of [[base, false], ['http://127.0.0.1:4173', true]]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
      const page = await context.newPage(); attach(page);
      await login(page, origin, remember);
      const storage = await page.evaluate(() => ({ local: !!localStorage.getItem('inkos_token'), session: !!sessionStorage.getItem('inkos_token') }));
      assert.deepEqual(storage, { local: remember, session: !remember });
      await page.reload(); await page.locator('.workspace-title').first().waitFor();
      await page.locator('.workspace-title button').first().click();
      await page.locator('#article-preview .article-content').waitFor();
      if (origin === base) {
        await capture(page, 'artifacts/redesign/console-desktop.png');
        await page.setViewportSize({ width: 375, height: 812 });
        await capture(page, 'artifacts/redesign/console-mobile.png');
        await noOverflow(page);
      }
      await page.getByRole('button', { name: '登出', exact: true }).click();
      await page.waitForURL(origin + '/');
      assert.ok(await page.evaluate(() => !sessionStorage.getItem('inkos_token') && !localStorage.getItem('inkos_token')));
      await context.close();
      checks.push(`real login / refresh / preview / logout: ${origin}, remember=${remember}`);
    }
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const page = await context.newPage(); attach(page);
    await page.goto(`${base}/login`);
    await page.getByRole('button', { name: '进入工作台', exact: true }).click();
    assert.equal(await page.getByText('请输入账号。', { exact: true }).count(), 1);
    assert.equal(await page.getByLabel('账号', { exact: true }).evaluate(el => el === document.activeElement), true);
    await page.getByLabel('账号', { exact: true }).fill(username);
    await page.getByLabel('密码', { exact: true }).fill('wrong-password');
    await page.getByRole('button', { name: '显示密码' }).click();
    assert.equal(await page.getByLabel('密码', { exact: true }).getAttribute('type'), 'text');
    await page.getByRole('button', { name: '隐藏密码' }).click();
    await page.getByRole('button', { name: '进入工作台', exact: true }).click();
    await page.locator('.form-error').waitFor();
    assert.ok(page.url().includes('/login'));
    await capture(page, 'artifacts/redesign/login-error.png');
    checks.push('required fields, focused error, password visibility, real wrong-password response');
    // Layout matrix on actual public data.
    for (const width of [375, 768, 1440, 1920, 2478]) {
      await page.setViewportSize({ width, height: width < 800 ? 900 : 1080 });
      for (const route of ['/', '/archive', '/login', '/missing-route']) {
        await page.goto(base + route);
        await page.locator('h1').waitFor();
        if (route === '/') await page.locator('.hero-latest a').waitFor();
        if (route === '/archive') await page.locator('.article-card').first().waitFor();
        await noOverflow(page);
        if (route === '/login') {
          const rect = await page.getByRole('button', { name: '进入工作台', exact: true }).boundingBox();
          assert.ok(rect.y + rect.height < (width < 800 ? 900 : 1080), `login submit below fold: ${width}`);
        }
        if ([375, 1440].includes(width)) await capture(page, `artifacts/redesign/${route === '/' ? 'home' : route.slice(1)}-${width}.png`);
      }
    }
    checks.push('375/768/1440/1920/2478 layout matrix and complete login first viewport');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(base + '/login');
    await page.evaluate(() => { document.documentElement.style.zoom = '1.25'; });
    await noOverflow(page);
    const zoomButton = await page.getByRole('button', { name: '进入工作台', exact: true }).boundingBox();
    assert.ok(zoomButton.y + zoomButton.height < 1080);
    await capture(page, 'artifacts/redesign/login-125percent.png');
    checks.push('125% zoom login');
    await page.goto(base + '/archive');
    await page.getByRole('searchbox').fill('my');
    assert.equal(await page.getByRole('button', { name: '清除搜索', exact: true }).count(), 1);
    const nativeAppearance = await page.getByRole('searchbox').evaluate(el => getComputedStyle(el).webkitAppearance);
    assert.equal(nativeAppearance, 'none');
    await capture(page, 'artifacts/redesign/archive-search.png');
    await page.getByRole('button', { name: '搜索', exact: true }).click();
    await page.waitForURL('**keyword=my');
    await page.getByRole('button', { name: '清除搜索', exact: true }).click();
    assert.equal(await page.getByRole('searchbox').evaluate(el => el === document.activeElement), true);
    await page.waitForFunction(() => !new URL(location.href).searchParams.has('keyword'));
    await page.locator('.article-card__title').first().click();
    await page.locator('.article-content').waitFor();
    await capture(page, 'artifacts/redesign/article-desktop.png');
    await page.setViewportSize({ width: 375, height: 812 }); await noOverflow(page);
    await capture(page, 'artifacts/redesign/article-mobile.png');
    checks.push('single clear button including native decoration, focused clear, real article reading');
    await context.close();
    // Deliberately intercepted failure cases, isolated from actual backend tests above.
    const failureContext = await browser.newContext();
    const failure = await failureContext.newPage(); attach(failure);
    await failure.goto(base + '/login');
    await failure.route('**/api/v1/auth/login', route => route.fulfill({ status: 403, contentType: 'text/plain', headers: { 'X-Request-Id': 'cors-probe' }, body: 'Invalid CORS request' }));
    await failure.getByLabel('账号', { exact: true }).fill(username);
    await failure.getByLabel('密码', { exact: true }).fill(password);
    await failure.getByRole('button', { name: '进入工作台', exact: true }).click();
    await failure.getByText('访问被拒绝，请检查访问权限或站点来源配置。', { exact: true }).waitFor();
    await failure.getByText('查看诊断信息').click();
    assert.ok((await failure.locator('.form-error').innerText()).includes('cors-probe'));
    await failure.unroute('**/api/v1/auth/login');
    await failure.addInitScript(() => sessionStorage.setItem('inkos_token', 'stale-token'));
    await failure.goto(base + '/console');
    await failure.waitForURL(url => url.pathname === '/login');
    assert.equal(await failure.evaluate(() => sessionStorage.getItem('inkos_token')), null);
    await failureContext.close();
    checks.push('non-JSON 403 diagnostics and actual expired-token redirect');
    const motion = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); attach(motion);
    await motion.goto(base + '/');
    await motion.locator('.intro-sequence').waitFor();
    await motion.keyboard.press('Escape');
    await motion.locator('.intro-sequence').waitFor({ state: 'detached' });
    await motion.reload();
    assert.equal(await motion.locator('.intro-sequence').count(), 0);
    assert.ok((await motion.locator('h1').innerText()).includes('写下所知'));
    await motion.locator('.pond-scene--ready').waitFor();
    await motion.getByRole('button', { name: '播放开场' }).click();
    await motion.locator('.intro-sequence').waitFor();
    await motion.keyboard.press('Escape');
    await motion.locator('.intro-sequence').waitFor({ state: 'detached' });
    assert.notEqual(await motion.evaluate(() => document.body.style.overflow), 'hidden');
    await motion.emulateMedia({ reducedMotion: 'reduce' });
    await motion.getByRole('link', { name: '翻开文章' }).click();
    await motion.waitForURL('**/archive');
    await motion.getByRole('link', { name: '返回砚知首页' }).click();
    await motion.locator('h1').waitFor();
    assert.ok((await motion.locator('h1').innerText()).includes('写下所知'));
    const fallback = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' }); attach(fallback);
    await fallback.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type, ...args) { if (type === 'webgl2' || type === 'webgl') return null; return original.call(this, type, ...args); }; });
    await fallback.goto(base + '/');
    await fallback.getByRole('link', { name: '翻开文章' }).waitFor();
    assert.equal(await fallback.locator('.pond-scene__fallback img').count(), 3);
    assert.equal(await fallback.locator('.pond-scene--ready').count(), 0);
    checks.push('session-first intro, WebGL, replay/Escape, reduced motion, repeated navigation, no-WebGL fallback');
    assert.deepEqual(errors, []);
    const report = { result: 'PASS', checks, pageErrors: errors };
    fs.writeFileSync('artifacts/redesign/verification.json', JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
