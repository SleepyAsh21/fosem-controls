const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }
  });
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
  
  await page.goto('file://' + __dirname + '/index.html');
  console.log("Page loaded");
  
  // wait for .mobile-menu-btn
  const btn = await page.$('.mobile-menu-btn');
  const isVisible = await btn.isVisible();
  console.log("mobile-menu-btn is visible?", isVisible);
  
  if (isVisible) {
    await btn.click({ force: true });
    console.log("Clicked mobile menu button");
    await page.waitForTimeout(500);
    
    // click Industries (.nav-item span)
    const ind = await page.$('.nav-item:nth-child(2) .nav-link');
    console.log("Industries link text:", await ind.textContent());
    await ind.click({ force: true });
    
    await page.waitForTimeout(500);
    console.log("Clicked Industries");
    
    // check classes
    const classes = await page.$eval('.nav-item:nth-child(2)', el => el.className);
    console.log("Industries classes:", classes);
    
    // click banking
    const banking = await page.$('.nav-item:nth-child(2) .dropdown-menu a:first-child');
    await banking.click({ force: true });
    await page.waitForTimeout(500);
    
    const mainNavClass = await page.$eval('#main-nav', el => el.className);
    console.log("Main nav class after click:", mainNavClass);
  }
  
  await browser.close();
})();
