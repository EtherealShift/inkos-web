const { firefox } = require('playwright-core');
(async () => {
  const browser = await firefox.launch({ executablePath: '/home/hatch/.cache/ms-playwright/firefox-1497/firefox/firefox', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const json = (route, data) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, message: 'ok', data }) });
  await page.route('**/api/v1/**', route => {
    const url = new URL(route.request().url());
    const p = url.pathname;
    if (p === '/api/v1/public/stats') return json(route, { articleCount: 42, commentCount: 17, viewCount: 12800, likeCount: 236, categoryCount: 5, tagCount: 12 });
    if (p === '/api/v1/public/articles/hot') return json(route, [{ id: 1, title: '热读第一篇文章', slug: 'hot-1', categoryName: '技术', viewCount: 999, publishedAt: '2026-03-11 09:30:00' }, { id: 2, title: '热读第二篇', slug: 'hot-2', categoryName: '随笔', viewCount: 500, publishedAt: '2026-03-10 09:30:00' }]);
    if (p === '/api/v1/public/comments/recent') return json(route, [{ id: 9, content: '写得真好，受教了。', authorName: '读者甲', createTime: '2026-03-11 10:00:00', articleTitle: '热读第一篇文章', articleSlug: 'hot-1' }]);
    if (p === '/api/v1/public/articles/random') return json(route, { slug: 'hot-2' });
    if (p === '/api/v1/public/articles') return json(route, { records: [{ id: 1, title: '为什么我把智能博客做成了模块化单体', slug: 'why-modular-monolith', summary: '摘要', categoryName: '技术', tags: ['Java'], readingMinutes: 7, viewCount: 128, publishedAt: '2026-03-11 09:30:00' }, { id: 2, title: '第二篇', slug: 'two', summary: '摘要二', categoryName: '随笔', readingMinutes: 5, viewCount: 60, publishedAt: '2026-03-10 09:30:00' }, { id: 3, title: '第三篇', slug: 'three', summary: '摘要三', categoryName: '后端', readingMinutes: 4, viewCount: 30, publishedAt: '2026-03-09 09:30:00' }], total: 3, pageNum: 1, pageSize: 10, pages: 1 });
    if (p === '/api/v1/public/categories') return json(route, [{ id: 1, parentId: 0, name: '技术', slug: 'tech', articleCount: 2, children: [] }, { id: 2, parentId: 0, name: '随笔', slug: 'essay', articleCount: 1, children: [] }]);
    if (p === '/api/v1/public/tags') return json(route, [{ id: 1, name: 'Java', slug: 'java', articleCount: 2 }, { id: 2, name: '阅读', slug: 'read', articleCount: 1 }]);
    if (p === '/api/v1/public/quotes') return json(route, [{ id: 'q1', content: '把时间折进一页纸。', attribution: '砚知' }]);
    if (p.startsWith('/api/v1/public/articles/') && p.endsWith('/related')) return json(route, [{ id: 2, title: '相关一', slug: 'two', categoryName: '随笔', publishedAt: '2026-03-10 09:30:00' }, { id: 3, title: '相关二', slug: 'three', categoryName: '后端', publishedAt: '2026-03-09 09:30:00' }]);
    if (p.startsWith('/api/v1/public/articles/') && p.endsWith('/reactions')) return json(route, { likeCount: 3, favoriteCount: 1, commentCount: 2, liked: false, favorited: false });
    if (p.startsWith('/api/v1/public/articles/') && p.endsWith('/comments')) return json(route, []);
    if (p.startsWith('/api/v1/public/articles/')) return json(route, { id: 1, title: '为什么我把智能博客做成了模块化单体', slug: p.split('/').pop(), summary: '摘要', categoryName: '技术', tags: ['Java'], readingMinutes: 7, viewCount: 128, publishedAt: '2026-03-11 09:30:00', contentMd: '# 标题\n\n正文 **加粗** 内容，一二三四五六七八九十。\n\n## 小节\n\n更多内容。' });
    return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 404, message: 'not found' }) });
  });

  await page.goto('http://localhost:4179/');
  await page.waitForTimeout(1200);
  console.log('home stats items:', await page.locator('.stats-strip__item').count());
  console.log('home stats text:', (await page.locator('.stats-strip').innerText().catch(() => '')).replace(/\n/g, ' | '));
  console.log('hot items:', await page.locator('.hot-ranking__item').count());
  console.log('recent comments:', await page.locator('.recent-comments__item').count());
  await page.screenshot({ path: 'artifacts/smoke-home.png', fullPage: true });

  await page.goto('http://localhost:4179/article/why-modular-monolith');
  await page.waitForSelector('.article-content');
  console.log('article meta:', (await page.locator('.article-hero__meta').innerText()).replace(/\n/g, ' | '));
  console.log('article end:', (await page.locator('.article-end').innerText()).replace(/\n/g, ' | '));
  console.log('neighbors:', (await page.locator('.article-neighbors').innerText().catch(() => 'none')).replace(/\n/g, ' | '));
  await page.screenshot({ path: 'artifacts/smoke-article.png', fullPage: true });

  await page.locator('.article-end__random').click();
  await page.waitForTimeout(900);
  console.log('after random url:', page.url());
  await page.waitForSelector('.article-content');

  await page.locator('.site-header .theme-toggle').click();
  await page.waitForTimeout(400);
  console.log('theme:', await page.evaluate(() => document.documentElement.dataset.theme));
  await page.screenshot({ path: 'artifacts/smoke-night.png', fullPage: true });

  // night home
  await page.goto('http://localhost:4179/');
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'artifacts/smoke-home-night.png', fullPage: true });

  // day again for other pages
  await page.locator('.site-header .theme-toggle').click();
  await page.waitForTimeout(300);
  for (const [name, path] of [['archive','/archive'],['categories','/categories'],['tags','/tags'],['about','/about'],['search','/search'],['editor','/console/articles/new']]) {
    await page.goto('http://localhost:4179' + path);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `artifacts/smoke-${name}.png`, fullPage: true });
    console.log(name, 'h1:', await page.locator('h1,h2').first().innerText().catch(() => 'n/a'));
  }
  console.log('errors:', errors.slice(0, 10));
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
