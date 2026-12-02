const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1'
  });
  
  await page.goto('file://' + __dirname + '/index.html');
  console.log("Page loaded");
  
  await page.click('.mobile-menu-btn');
  console.log("Clicked mobile menu button");
  await page.waitForTimeout(500);
  
  const navItems = await page.$$('.nav-item');
  console.log(`Found ${navItems.length} nav items`);
  
  // Click Industries
  await page.click('.nav-item:nth-child(2) > .nav-link');
  console.log("Clicked Industries");
  await page.waitForTimeout(500);
  
  const activeClass = await page.$eval('.nav-item:nth-child(2)', el => el.className);
  console.log(`Industries class: ${activeClass}`);
  
  // Click first link in Industries
  await page.click('.nav-item:nth-child(2) .dropdown-menu a:first-child');
  console.log("Clicked first link in Industries");
  await page.waitForTimeout(500);
  
  const mainNavClass = await page.$eval('.main-nav', el => el.className);
  console.log(`Main nav class: ${mainNavClass}`);
  
  await browser.close();
})();
