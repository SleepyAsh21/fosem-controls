const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 }, // mobile size
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  const page = await context.newPage();
  
  // Go to the Netlify app
  await page.goto('https://fosem-controls.netlify.app');
  
  // Wait a moment for rendering
  await page.waitForTimeout(2000);
  
  // Take screenshot
  await page.screenshot({ path: 'netlify_mobile.png', fullPage: true });
  
  // Print console logs from page
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  // Dump a bit of the DOM to see if it's there
  const bodyHeight = await page.evaluate(() => document.body.scrollHeight);
  console.log('Body height:', bodyHeight);
  
  await browser.close();
})();
