/* Compare identical journeys against the before/after local preview servers. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

const base = process.argv[2] || 'http://127.0.0.1:5511';
const output = process.argv[3] || '/tmp/fosem-optimization-after';

(async () => {
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch();
  const report = {};
  try {
    for (const [name, viewport, mobile] of [
      ['desktop', { width: 1440, height: 900 }, false],
      ['mobile', { width: 390, height: 844 }, true],
    ]) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
      await page.addInitScript(() => {
        window.layoutReads = { rect: 0, computed: 0 };
        const rect = Element.prototype.getBoundingClientRect;
        Element.prototype.getBoundingClientRect = function (...args) {
          window.layoutReads.rect++;
          return rect.apply(this, args);
        };
        const computed = window.getComputedStyle;
        window.getComputedStyle = function (...args) {
          window.layoutReads.computed++;
          return computed.apply(this, args);
        };
      });
      const cdp = await context.newCDPSession(page);
      await cdp.send('Performance.enable');
      await page.goto(base, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1800);
      await page.screenshot({ path: `${output}/${name}-hero.png`, animations: 'disabled' });
      const sections = ['.mv-section', '.services-section', '.expertise-section', '.trust-section', '.why-us-section', '.parallax-section', '.site-footer'];
      const states = {};
      for (const selector of sections) {
        await page.locator(selector).evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await page.waitForTimeout(1550);
        // Visit each row: every one-time reveal should still run on arrival.
        const children = page.locator(`${selector} .motion-reveal`);
        for (let i = 0; i < await children.count(); i++) {
          await children.nth(i).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
          await page.waitForTimeout(50);
        }
        await page.waitForTimeout(1500);
        await page.locator(selector).evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
        states[selector] = await page.locator(selector).evaluate(el => ({
          text: el.innerText,
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height,
          reveals: [...el.querySelectorAll('.motion-reveal')].map(node => ({
            classes: node.className,
            delay: node.style.getPropertyValue('--motion-delay'),
            duration: getComputedStyle(node).transitionDuration,
            animation: getComputedStyle(node).animationName,
          })),
        }));
        await page.screenshot({ path: `${output}/${name}-${selector.slice(1)}.png`, animations: 'disabled' });
      }
      const metrics = await cdp.send('Performance.getMetrics');
      const resources = await page.evaluate(() => performance.getEntriesByType('resource').map(r => ({ path: new URL(r.name).pathname + new URL(r.name).search, bytes: r.decodedBodySize })));
      const reads = await page.evaluate(() => window.layoutReads);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      assert.equal(overflow, false, `${name}: horizontal overflow`);
      assert.deepEqual(errors, [], `${name}: runtime/resource errors`);
      report[name] = { states, reads, resources, metrics: Object.fromEntries(metrics.metrics.map(m => [m.name, m.value])) };
      console.log(`${name}: all sections, reveals, assets and overflow checked`);
      await context.close();
    }
    await fs.writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
