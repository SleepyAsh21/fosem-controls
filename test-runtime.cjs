const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
  
  // Need to replace # manually for file path parsing
  const url = 'file://' + __dirname.replace('#', '%23') + '/index.html';
  await page.goto(url);
  console.log("Page loaded");
  
  await page.waitForTimeout(1000);
  await browser.close();
})();
