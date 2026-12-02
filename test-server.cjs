const { chromium } = require('playwright');
const { spawn } = require('child_process');

const server = spawn('npx', ['http-server', '-p', '8081'], { cwd: __dirname });

// Wait 2 seconds for server to start
setTimeout(async () => {
  try {
    const browser = await chromium.launch();
    
    // Mobile test
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }
    });
    
    page.on('console', msg => console.log('MOBILE LOG:', msg.text()));
    
    await page.goto('http://localhost:8081/index.html');
    await page.waitForTimeout(1000);
    
    console.log("Main nav before:", await page.evaluate(() => document.getElementById('main-nav').className));
    
    const btn = await page.$('.mobile-menu-btn');
    if (btn) {
      await btn.click({ force: true });
      await page.waitForTimeout(500);
      
      console.log("Main nav after menu click:", await page.evaluate(() => document.getElementById('main-nav').className));
      
      const ps = await page.$('.nav-item:nth-child(1) .nav-link');
      if (ps) {
        await ps.click({ force: true });
        await page.waitForTimeout(500);
        console.log("Nav item 1 class after click:", await page.evaluate(() => document.querySelector('.nav-item:nth-child(1)').className));
      }

      const ind = await page.$('.nav-item:nth-child(3) .nav-link');
      if (ind) {
        await ind.click({ force: true });
        await page.waitForTimeout(500);
        
        console.log("Nav item 1 class after ind click:", await page.evaluate(() => document.querySelector('.nav-item:nth-child(1)').className));
        console.log("Nav item 3 class after ind click:", await page.evaluate(() => document.querySelector('.nav-item:nth-child(3)').className));
        
        const banking = await page.$('.nav-item:nth-child(3) .dropdown-menu a:first-child');
        if (banking) {
          await banking.click({ force: true });
          await page.waitForTimeout(500);
          console.log("Main nav after banking click:", await page.evaluate(() => document.getElementById('main-nav').className));
          console.log("Hash:", await page.evaluate(() => window.location.hash));
        }
      }
    }
    
    await browser.close();
  } catch (e) {
    console.error(e);
  } finally {
    server.kill();
  }
}, 3000);
