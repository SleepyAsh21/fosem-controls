const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // iPhone 12 size
    isMobile: true
  });
  const page = await context.newPage();
  page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
  page.on('pageerror', err => console.log('BROWSER ERROR:', err));
  await page.goto('https://fosem-controls.netlify.app', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'mobile-view.png' });
  await browser.close();
})();
