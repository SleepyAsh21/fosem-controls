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
  
  // Test Services & Support
  console.log("Opening Services & Support dropdown...");
  await page.click('.nav-item:nth-child(2) .nav-link');
  await page.waitForTimeout(500);
  
  const isServicesExpanded = await page.evaluate(() => document.querySelector('.nav-item:nth-child(2)').classList.contains('active'));
  console.log("Services dropdown expanded:", isServicesExpanded);
  
  console.log("Clicking System Design link inside Services...");
  await page.click('.nav-item:nth-child(2) .dropdown-menu a[href="index.html#service-design"]');
  await page.waitForTimeout(500);
  
  const isNavOpen1 = await page.evaluate(() => document.getElementById('main-nav').classList.contains('open'));
  console.log("Mobile nav still open after click?", isNavOpen1);

  // Test Industries
  console.log("Re-opening mobile menu btn...");
  await page.click('#mobile-menu-btn');
  await page.waitForTimeout(500);
  
  console.log("Opening Industries dropdown...");
  await page.click('.nav-item:nth-child(3) .nav-link');
  await page.waitForTimeout(500);
  
  const isIndustriesExpanded = await page.evaluate(() => document.querySelector('.nav-item:nth-child(3)').classList.contains('active'));
  console.log("Industries dropdown expanded:", isIndustriesExpanded);

  // Wait wait, I should check About Us too
  console.log("Opening About Us dropdown...");
  await page.click('.nav-item:nth-child(4) .nav-link');
  await page.waitForTimeout(500);
  
  const isAboutExpanded = await page.evaluate(() => document.querySelector('.nav-item:nth-child(4)').classList.contains('active'));
  console.log("About Us dropdown expanded:", isAboutExpanded);

  await browser.close();
})();
