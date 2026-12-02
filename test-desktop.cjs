const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
  
  await page.goto('file://' + __dirname + '/index.html');
  console.log("Page loaded");
  
  await page.hover('.nav-item:nth-child(2)'); // Hover Industries
  console.log("Hovered Industries");
  await page.waitForTimeout(1000);
  
  await browser.close();
})();
