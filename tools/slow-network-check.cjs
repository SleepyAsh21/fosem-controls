/* Verify navigation does not wait for images, including failure and rapid clicks. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const base = process.argv[2] || 'http://127.0.0.1:5511';
const baseline = process.argv[3];
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      if (baseline) await page.route('**/assets/js/main.js*', route => fs.readFile(baseline, 'utf8').then(body => route.fulfill({ body, contentType: 'application/javascript' })));
      await page.goto(base);
      await page.waitForFunction(() => window.fosemApp?.loadSolution);
      let releaseImage;
      const heldImage = new Promise(resolve => { releaseImage = resolve; });
      await page.route('**/*automation-system*', async route => { await heldImage; await route.abort(); });
      const start = Date.now();
      await page.evaluate(() => { window.fosemApp.loadSolution('building-systems'); });
      if (baseline) {
        await page.waitForTimeout(1500);
        assert.equal(await page.locator('.sol-hero-title').count(), 0);
        console.log(`${width}px baseline: still waiting for image after 1500ms`);
      } else {
        await page.locator('.sol-hero-title').waitFor({ state: 'visible', timeout: 1500 });
        const elapsed = Date.now() - start;
        assert.equal(await page.locator('.sol-hero-title').textContent(), 'Building Systems');
        assert(await page.locator('.sol-hero-image').evaluate(img => img.width > 0 && img.height > 0));
        console.log(`${width}px: solution visible in ${elapsed}ms while image is blocked`);
        await page.evaluate(() => { window.fosemApp.loadSolution('energy'); window.fosemApp.loadSolution('security-solutions'); });
        await page.waitForFunction(() => document.querySelector('.sol-hero-title')?.textContent === 'Security Solutions');
      }
      releaseImage();
      await page.waitForTimeout(300);
      if (!baseline) {
        assert.equal(await page.locator('.sol-hero-title').textContent(), 'Security Solutions');
        await page.evaluate(() => window.fosemApp.goHome());
        await page.waitForFunction(() => !document.getElementById('home-view').classList.contains('view-hidden'));
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
