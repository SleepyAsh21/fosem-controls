const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');

const server = spawn('npx', ['http-server', '-p', '8080'], { cwd: __dirname });

setTimeout(async () => {
  try {
    const browser = await chromium.launch();
    
    // Mobile test
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }
    });
    
    await page.goto('http://localhost:8080/index.html');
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
  } finally {
    server.kill();
  }
}, 2000);
