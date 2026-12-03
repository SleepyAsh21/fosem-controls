/* Browser regression checks; form requests are intercepted and never sent. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:5511';

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1440]) {
      const mobile = width < 769;
      const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: mobile, hasTouch: mobile });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => {
        const NativeObserver = window.IntersectionObserver;
        window.observedElements = new Map();
        window.IntersectionObserver = class extends NativeObserver {
          constructor(...args) { super(...args); window.observedElements.set(this, new Set()); }
          observe(element) { window.observedElements.get(this).add(element); super.observe(element); }
          unobserve(element) { window.observedElements.get(this).delete(element); super.unobserve(element); }
          disconnect() { window.observedElements.get(this).clear(); super.disconnect(); }
        };
      });
      await page.goto(base, { waitUntil: 'networkidle' });

      // Every carousel slide remains reachable, with its image and entrance.
      for (let index = 1; index < 9; index++) {
        await page.locator('.carousel-dot').nth(index).click();
        await page.waitForFunction(i => document.querySelectorAll('.carousel-slide')[i].classList.contains('active'), index);
        assert(await page.locator('.carousel-slide.active img').evaluate(img => img.complete && img.naturalWidth > 0));
      }
      const stepCarousel = async direction => {
        if (!mobile) return page.locator(direction === 'next' ? '#carousel-next' : '#carousel-prev').click();
        await page.locator('#carousel-track').evaluate((track, direction) => {
          for (const [type, screenX] of [['touchstart', 200], ['touchend', direction === 'next' ? 100 : 300]]) {
            const event = new Event(type, { bubbles: true });
            Object.defineProperty(event, 'changedTouches', { value: [{ screenX }] });
            track.dispatchEvent(event);
          }
        }, direction);
      };
      await stepCarousel('next');
      await page.waitForFunction(() => document.querySelector('.carousel-slide.active').dataset.index === '0');
      await stepCarousel('prev');
      await page.waitForFunction(() => document.querySelector('.carousel-slide.active').dataset.index === '8');

      const triggers = page.locator('.nav-item > .nav-link');
      if (mobile) await page.locator('#mobile-menu-btn').click();
      for (let index = 0; index < await triggers.count(); index++) {
        if (mobile) await triggers.nth(index).click();
        else await triggers.nth(index).hover();
        assert.equal(await triggers.nth(index).getAttribute('aria-expanded'), 'true');
        assert.equal(await page.locator('.nav-item.is-open').count(), 1);
      }
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.nav-item.is-open').count(), 0);
      if (mobile) assert.equal(await page.locator('#mobile-menu-btn').getAttribute('aria-expanded'), 'false');
      else {
        await triggers.first().focus();
        await page.keyboard.press('ArrowDown');
        assert(await page.evaluate(() => document.activeElement.matches('.dropdown-menu a')));
        await page.keyboard.press('Escape');
      }

      const stats = page.locator('.mv-stats');
      const statTargets = await page.locator('.mv-stat-number').evaluateAll(nodes => nodes.map(node => Number(node.dataset.target)));
      await stats.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1800);
      assert.deepEqual(await page.locator('.mv-stat-number').evaluateAll(nodes => nodes.map(node => ({
        target: node.dataset.target,
        tracks: node.querySelectorAll('.mv-stat-track').length,
        end: node.querySelector('.mv-stat-track')?.style.transform,
      }))), statTargets.map(value => ({ target: String(value), tracks: 2, end: `translateY(-${value}em)` })));
      if (!mobile) {
        await page.locator('.mv-stat').first().hover();
        await page.waitForTimeout(350);
        const midway = await page.locator('.mv-stat').first().evaluate(el => parseFloat(getComputedStyle(el).getPropertyValue('--stat-fill-progress')));
        assert(midway > 0 && midway < 100, 'original stat fill still interpolates');
        await page.waitForTimeout(1100);
        assert.equal(await page.locator('.mv-stat').first().evaluate(el => getComputedStyle(el).getPropertyValue('--stat-fill-progress').trim()), '100%');
      }
      for (const button of await page.locator('.expandable-card .read-more-label').all()) {
        await button.scrollIntoViewIfNeeded();
        await page.waitForTimeout(1500);
        if (!mobile) {
          await button.hover();
          await page.waitForTimeout(200);
        }
        await button.click();
        assert.equal(await button.getAttribute('aria-expanded'), 'true');
        await button.click();
        assert.equal(await button.getAttribute('aria-expanded'), 'false');
      }

      // Repeated SPA routes must release observers for the previous content.
      const keys = await page.locator('.sol-nav-btn').evaluateAll(nodes => nodes.map(node => node.dataset.sol));
      for (const key of keys) {
        await page.evaluate(key => window.fosemApp.loadSolution(key), key);
        await page.waitForFunction(() => document.querySelector('#solutions-view').getAttribute('aria-busy') !== 'true' && document.querySelector('.sol-hero-title'));
        await page.waitForTimeout(900);
        await page.waitForFunction(() => { const img = document.querySelector('.sol-hero-image'); return img?.complete && img.naturalWidth > 0; });
      }
      assert.equal(await page.evaluate(() => [...window.observedElements.values()].flatMap(set => [...set]).filter(element => !element.isConnected).length), 0);
      await page.evaluate(() => window.fosemApp.goHome());
      await page.waitForTimeout(900);

      const form = page.locator('#contact-enquiry-form');
      await form.scrollIntoViewIfNeeded();
      assert.equal(await form.evaluate(el => el.checkValidity()), false);
      await form.locator('[name="name"]').fill('Test User');
      await form.locator('[name="phone"]').fill('0200000000');
      await form.locator('[name="email"]').fill('test@example.com');
      await form.locator('[name="company"]').fill('Browser verification');
      await form.locator('[name="message"]').fill('Local verification only; no message sent.');
      await page.route(`${base}/`, async route => {
        assert.equal(route.request().method(), 'POST');
        await route.fulfill({ status: 200, body: 'OK' });
      });
      await form.locator('[type="submit"]').click();
      await page.waitForFunction(() => document.querySelector('#contact-enquiry-status').textContent.includes('successfully'));
      await page.unroute(`${base}/`);

      for (const file of ['security-solutions.html', 'building-systems.html', 'energy.html', 'infrastructure.html', 'mep.html']) {
        await page.goto(`${base}/${file}`, { waitUntil: 'networkidle' });
        await page.locator('.site-footer').scrollIntoViewIfNeeded();
        await page.waitForTimeout(700);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, file);
        if (mobile) {
          await page.locator('#mobile-menu-btn').click();
          await page.locator('.nav-item > .nav-link').first().click();
          assert.equal(await page.locator('.nav-item.is-open').count(), 1);
        }
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(base, { waitUntil: 'networkidle' });
      assert.equal(await page.locator('.motion-reveal:not(.animate-in)').count(), 0);
      assert.deepEqual(errors, []);
      console.log(`${width}px: 9 slides, menus/keyboard, counters/fill, expansions, ${keys.length} solution routes, observer cleanup, mocked form, 5 static pages, reduced motion passed`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
