const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)'
  });
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  
  await page.goto('http://localhost:5500/');
  
  console.log("Clicking mobile menu btn...");
  await page.click('#mobile-menu-btn');
  await page.waitForTimeout(500);
  
  console.log("Clicking products & solutions nav-link...");
  await page.click('.nav-item:nth-child(1) .nav-link');
  await page.waitForTimeout(500);
  
  const hash = await page.evaluate(() => window.location.hash);
  console.log("Current hash after clicking Products & Solutions:", hash);
  
  const detailActive1 = await page.evaluate(() => document.querySelector('.sol-layout-wrapper')?.classList.contains('detail-active'));
  console.log("Detail active (should be false for list):", detailActive1);
  
  console.log("Clicking security solutions from list...");
  await page.click('.sol-nav-btn[data-sol="security-solutions"]');
  await page.waitForTimeout(1000);
  
  const detailActive2 = await page.evaluate(() => document.querySelector('.sol-layout-wrapper')?.classList.contains('detail-active'));
  console.log("Detail active (should be true for detail):", detailActive2);
  
  console.log("Clicking mobile back button...");
  await page.click('#sol-mobile-back');
  await page.waitForTimeout(1000);
  
  const detailActive3 = await page.evaluate(() => document.querySelector('.sol-layout-wrapper')?.classList.contains('detail-active'));
  console.log("Detail active (should be false for list):", detailActive3);
  
  await browser.close();
})();
