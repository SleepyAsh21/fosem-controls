const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }
  });
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
  
  // Use file url safely
  const url = 'file://' + path.resolve('index.html');
  await page.goto(url);
  console.log("Page loaded");
  
  await page.waitForTimeout(500);
  
  // click mobile menu button
  const btn = await page.$('.mobile-menu-btn');
  if (btn) {
    await btn.click({ force: true });
    console.log("Clicked mobile menu button");
    await page.waitForTimeout(500);
    
    // click Industries
    const ind = await page.$('.nav-item:nth-child(2) .nav-link');
    if (ind) {
      console.log("Industries link text:", await ind.textContent());
      await ind.click({ force: true });
      await page.waitForTimeout(500);
      console.log("Clicked Industries");
      
      const classes = await page.$eval('.nav-item:nth-child(2)', el => el.className);
      console.log("Industries classes:", classes);
      
      // click banking
      const banking = await page.$('.nav-item:nth-child(2) .dropdown-menu a:first-child');
      if (banking) {
        await banking.click({ force: true });
        await page.waitForTimeout(500);
        
        const mainNavClass = await page.$eval('#main-nav', el => el.className);
        console.log("Main nav class after click:", mainNavClass);
      } else {
        console.log("Banking link not found");
      }
    } else {
      console.log("Industries link not found");
    }
  } else {
    console.log("Mobile menu button not found");
  }
  
  await browser.close();
})();
