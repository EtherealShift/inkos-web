process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')); }
const base = process.env.INKOS_TEST_BASE || 'http://localhost:4173';
const output = 'artifacts/hero';
const checks = [], errors = [];
let token, quoteId;
async function api(method, uri, body) {
  const response = await fetch(base + '/api/v1/' + uri, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const payload = await response.json();
  assert.equal(response.status, 200, JSON.stringify(payload)); return payload.data;
}
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await playwright.chromium.launch({ headless: true, channel: 'msedge' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('pageerror', e => errors.push(e.message));
  const stage = page.locator('.hero-rotator__stage');
  const slide = () => page.locator('.hero-rotator').getAttribute('data-slide');
  const waitSlide = value => page.waitForFunction(v => document.querySelector('.hero-rotator')?.dataset.slide === String(v) && !document.querySelector('.ink-copy-enter-active,.ink-copy-leave-active'), value);
  const snapshot = async name => {
    await page.mouse.move(5, 5);
    // Trigger each scroll entrance before a full-page capture.
    for (let y = 0, total = await page.evaluate(() => document.body.scrollHeight); y < total; y += 650) {
      await page.evaluate(position => window.scrollTo(0, position), y); await page.waitForTimeout(100);
    }
    await page.waitForTimeout(1200);
    await page.evaluate(async () => { await document.fonts.ready; document.activeElement?.blur(); window.scrollTo(0, 0); });
    await page.waitForTimeout(450);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' overflows');
    await page.screenshot({ path: output + '/' + name + '.png', fullPage: true });
  };
  try {
    const quotes = await api('GET', 'public/quotes?limit=8');
    const configured = quotes.filter(q => q.headline && q.description);
    assert.ok(configured.length >= 2, 'Development database needs at least two configured hero themes');
    await page.goto(base);
    await page.locator('.intro-sequence').waitFor();
    assert.equal(await page.locator('.hero-rotator').getAttribute('data-running'), 'false');
    await page.keyboard.press('Escape');
    await page.locator('.intro-sequence').waitFor({ state: 'detached' });
    await page.waitForFunction(n => document.querySelectorAll('.hero-rotator__pages button').length === n, configured.length);
    await page.mouse.move(5, 5);
    await waitSlide(0);
    const height = (await stage.boundingBox()).height;
    await page.waitForFunction(() => document.querySelector('.hero-rotator')?.dataset.slide === '1', null, { timeout: 15000 });
    await waitSlide(1);
    assert.equal(await page.locator('h1').innerText(), configured[1].headline);
    assert.equal(await page.locator('.hero-rotator__copy .hero-copy__summary').innerText(), configured[1].description);
    assert.ok(Math.abs((await stage.boundingBox()).height - height) < 2, 'paired copy must reserve its height');
    checks.push('Real API: title and summary rotate together; no layout jump; intro pauses rotation');
    await page.getByRole('button', { name: '暂停主题轮换', exact: true }).click();
    const held = await slide();
    await page.waitForTimeout(8200);
    assert.equal(await slide(), held);
    await page.getByRole('button', { name: '下一组主题' }).click(); await waitSlide(2);
    await page.getByRole('button', { name: '上一组主题' }).click(); await waitSlide(1);
    await page.locator('.hero-rotator__pages button').first().focus(); await page.keyboard.press('Enter'); await waitSlide(0);
    await snapshot('home-desktop');
    await page.getByRole('button', { name: '继续主题轮换', exact: true }).click();
    await stage.hover();
    assert.equal(await page.locator('.hero-rotator').getAttribute('data-running'), 'false');
    await page.mouse.move(5, 5);
    await page.waitForFunction(() => document.querySelector('.hero-rotator')?.dataset.running === 'true');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(() => document.querySelector('.hero-rotator')?.dataset.running === 'false');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => document.querySelector('.hero-rotator')?.dataset.running === 'true');
    checks.push('Pause/resume, previous/next, keyboard selection, hover/offscreen suspension');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: '暂停主题轮换', exact: true }).waitFor({ state: 'detached' });
    await page.reload(); await page.locator('h1').waitFor();
    assert.equal(await page.locator('.intro-sequence').count(), 0);
    assert.equal(await page.locator('.hero-rotator').getAttribute('data-running'), 'false');
    await page.getByRole('button', { name: '下一组主题' }).click(); await waitSlide(1);
    for (const width of [375, 768]) { await page.setViewportSize({ width, height: 1000 }); await snapshot('home-' + width); }
    checks.push('Reduced motion: static by default, manual selection available; 375/768/1440 screenshots');
    await page.route('**/public/quotes?*', async route => {
      await new Promise(resolve => setTimeout(resolve, 900));
      await route.fulfill({ json: { code: 200, data: [] } });
    });
    await page.goto(base); await page.locator('h1').waitFor(); await page.waitForTimeout(1200);
    assert.equal(await page.locator('.hero-rotator__pages button').count(), 3);
    await page.unroute('**/public/quotes?*');
    await page.route('**/public/quotes?*', route => route.abort('failed'));
    await page.reload(); await page.locator('h1').waitFor();
    assert.ok((await page.locator('h1').innerText()).length > 0);
    await page.unroute('**/public/quotes?*');
    const longCopy = { id: 'probe', content: '独立随笔', headline: '文字'.repeat(40), description: '<img src=x onerror=alert(1)>' + '说明文字'.repeat(50) };
    await page.route('**/public/quotes?*', route => route.fulfill({ json: { code: 200, data: [longCopy] } }));
    await page.setViewportSize({ width: 375, height: 1000 }); await page.reload();
    await page.waitForFunction(() => document.querySelector('h1')?.textContent.includes('文字'));
    assert.equal(await page.locator('.hero-rotator__controls').count(), 0);
    assert.equal(await page.locator('.hero-rotator img').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.unroute('**/public/quotes?*');
    checks.push('Slow/empty/failed quote API fallback; single long theme wraps safely and escapes HTML');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(base + '/console/quotes');
    await page.getByLabel('账号', { exact: true }).fill(process.env.INKOS_TEST_USERNAME || 'admin');
    await page.getByLabel('密码', { exact: true }).fill(process.env.INKOS_TEST_PASSWORD || 'admin123');
    await page.getByRole('button', { name: '进入工作台', exact: true }).click();
    await page.waitForURL(url => url.pathname === '/console/quotes');
    await page.getByRole('button', { name: '新增语句' }).click();
    token = await page.evaluate(() => sessionStorage.getItem('inkos_token') || localStorage.getItem('inkos_token'));
    const marker = '轮换验收-' + Date.now();
    await page.getByLabel('语句内容', { exact: true }).fill(marker);
    await page.getByLabel('首屏标题', { exact: true }).fill('新的思考，\n从这里开始。');
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: '成组填写' }).waitFor();
    assert.equal(await page.getByLabel('语句内容', { exact: true }).inputValue(), marker);
    await page.getByLabel('首屏说明', { exact: true }).fill('记下此刻，\n也珍藏每一次相遇。');
    await snapshot('quotes-editor-desktop');
    await page.setViewportSize({ width: 375, height: 1000 }); await snapshot('quotes-editor-mobile');
    const saved = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/admin/quotes'));
    await page.getByRole('button', { name: '保存', exact: true }).click();
    quoteId = (await (await saved).json()).data;
    const published = (await api('GET', 'public/quotes?limit=8')).find(q => q.id === quoteId);
    assert.equal(published?.headline, '新的思考，\n从这里开始。');
    const row = page.locator('.taxonomy-row').filter({ hasText: marker });
    await row.getByRole('button', { name: '编辑' }).click();
    assert.equal(await page.getByLabel('首屏说明', { exact: true }).inputValue(), '记下此刻，\n也珍藏每一次相遇。');
    await page.getByLabel('首屏标题', { exact: true }).fill('');
    await page.getByLabel('首屏说明', { exact: true }).fill('');
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await page.locator('.taxonomy-editor').waitFor({ state: 'detached' });
    assert.equal((await api('GET', 'public/quotes?limit=8')).find(q => q.id === quoteId)?.headline, '');
    checks.push('Workspace: paired validation retains input, save/read back/public cache refresh, explicit clear');
    assert.deepEqual(errors, []);
    for (const filename of ['failure.json', 'failure.png']) fs.rmSync(path.join(output, filename), { force: true });
    fs.writeFileSync(output + '/report.json', JSON.stringify({ passed: true, checks, errors }, null, 2));
    console.log(JSON.stringify({ passed: true, checks }, null, 2));
  } catch (error) {
    await page.screenshot({ path: output + '/failure.png', fullPage: true }).catch(() => {});
    fs.writeFileSync(output + '/failure.json', JSON.stringify({ message: error.message, stack: error.stack, checks, errors }, null, 2));
    throw error;
  } finally {
    if (quoteId) await api('DELETE', 'admin/quotes/' + quoteId);
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
