process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
const path = require('node:path');
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')); }
const { chromium } = playwright;
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async()=>{
 const browser = await chromium.launch({headless:true,channel:'msedge'});
 const page = await browser.newPage({viewport:{width:1440,height:1000}});
 const errors=[]; page.on('pageerror', e=>errors.push(e.message));
 await page.goto('http://localhost:4173',{waitUntil:'domcontentloaded'});
 await page.locator('.intro-sequence').waitFor();
 await page.waitForTimeout(2800);
 assert.equal(await page.locator('.typewriter-text').innerText(),'');
 await page.screenshot({path:'artifacts/intro-title.png'});
 await page.locator('.intro-sequence').waitFor({state:'detached'});
 assert.notEqual(await page.evaluate(()=>document.body.style.overflow),'hidden');
 await page.waitForTimeout(1800);
 assert.ok((await page.locator('.typewriter-text').innerText()).length>0);
 await page.getByRole('button',{name:'暂停轮换语句'}).click();
 const paused=await page.locator('.typewriter-text').innerText();
 await page.waitForTimeout(500);
 assert.equal(await page.locator('.typewriter-text').innerText(),paused);
 await page.getByRole('button',{name:'继续轮换语句'}).click();
 await page.waitForTimeout(2900);
 assert.notEqual(await page.locator('.typewriter-text').innerText(),paused);
 await page.locator('.pond-scene--ready').waitFor();
 await page.mouse.move(1150,420); await page.waitForTimeout(500);
 await page.mouse.move(820,550); await page.waitForTimeout(500);
 await page.getByRole('button',{name:'重看开场'}).click();
 await page.locator('.intro-sequence').waitFor();
 await page.keyboard.press('Escape');
 await page.locator('.intro-sequence').waitFor({state:'detached'});
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('.intro-sequence').count(),0);
 const widths=[];
 for(const width of [320,375,414,768,1024,1440]){
  await page.setViewportSize({width,height:900}); await page.waitForTimeout(150);
  const size = await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(size.scroll<=size.width,JSON.stringify(size)); widths.push(size);
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForTimeout(100);
 assert.equal(await page.getByRole('button',{name:'暂停轮换语句'}).count(),0);
 assert.ok((await page.locator('.typewriter-text').innerText()).length>0);
 await page.screenshot({path:'artifacts/home-desktop.png',fullPage:true});
 await page.setViewportSize({width:375,height:812}); await page.waitForTimeout(700);
 await page.screenshot({path:'artifacts/home-mobile.png',fullPage:true});
 await page.getByRole('button',{name:'打开导航'}).click();
 await page.getByRole('navigation').getByRole('link',{name:'文章档案'}).click();
 await page.waitForURL('**/archive');
 await page.waitForTimeout(800);
 assert.equal(await page.getByRole('button',{name:'打开导航'}).getAttribute('aria-expanded'),'false');
 await page.locator('.article-card__title').first().click();
 await page.waitForURL('**/article/**'); await page.waitForTimeout(700);
 assert.ok((await page.locator('.article-content').innerText()).length>0);
 await page.screenshot({path:'artifacts/article-mobile.png',fullPage:true});
 const fallback=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl2'||type==='webgl')return null; return original.call(this,type,...args)};});
 await fallback.goto('http://localhost:4173',{waitUntil:'networkidle'});
 assert.equal(await fallback.locator('.pond-scene--ready').count(),0);
 assert.equal(await fallback.locator('.pond-scene__fallback img').count(),3);
 await fallback.screenshot({path:'artifacts/webgl-fallback.png'});
 assert.deepEqual(errors,[]);
 const report={result:'PASS',widths,checks:['first-visit intro','diagonal title screenshot','typing waits for intro','scroll unlock','pause/resume typing','WebGL render','replay and Escape skip','session skip','320–1440 no horizontal overflow','live reduced-motion change','mobile menu and archive navigation','article reading','WebGL fallback'],pageErrors:errors};
 fs.writeFileSync('artifacts/verification.json',JSON.stringify(report,null,2)); console.log(JSON.stringify(report,null,2));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});



