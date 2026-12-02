const { chromium } = require('playwright');
const path = require('path');

setTimeout(async () => {
  try {
    const browser = await chromium.launch();
    
    // Desktop test
    let page = await browser.newPage();
    page.on('console', msg => console.log('DESKTOP LOG:', msg.text()));
    page.on('pageerror', error => console.log('DESKTOP ERROR:', error.message));
    
    const fileUrl = 'file:///Users/m1chip/Desktop/%2330/index.html';
    
    await page.goto(fileUrl);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'desktop-home.png' });
    await page.close();
    
    // Mobile test
    page = await browser.newPage({
      viewport: { width: 390, height: 844 }
    });
    page.on('console', msg => console.log('MOBILE LOG:', msg.text()));
    page.on('pageerror', error => console.log('MOBILE ERROR:', error.message));
    
    await page.goto(fileUrl);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'mobile-home.png' });
    
    const btn = await page.$('.mobile-menu-btn');
    if (btn) {
      await btn.click({ force: true });
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'mobile-menu-open.png' });
      
      const ind = await page.$('.nav-item:nth-child(2) .nav-link');
      if (ind) {
        await ind.click({ force: true });
        await page.waitForTimeout(500);
        await page.screenshot({ path: 'mobile-menu-industries.png' });
        
        const banking = await page.$('.nav-item:nth-child(2) .dropdown-menu a:first-child');
        if (banking) {
          await banking.click({ force: true });
          await page.waitForTimeout(500);
          await page.screenshot({ path: 'mobile-menu-after-click.png' });
        }
      }
    }
    
    await browser.close();
  } catch (e) {
    console.error(e);
  }
}, 0);
