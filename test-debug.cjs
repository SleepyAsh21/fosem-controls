const { chromium } = require('playwright');

setTimeout(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }
  });
  
  page.on('console', msg => console.log('LOG:', msg.text()));
  
  await page.goto('file:///Users/m1chip/Desktop/%2330/index.html');
  
  await page.evaluate(() => {
    const a = document.querySelector('.nav-item:nth-child(2) .dropdown-menu a');
    console.log("Link found:", a ? a.outerHTML : "no");
    console.log("Main nav initial:", document.getElementById('main-nav').className);
    
    // Open menu
    document.getElementById('mobile-menu-btn').click();
    console.log("Main nav after menu click:", document.getElementById('main-nav').className);
    
    // Click Industries
    document.querySelector('.nav-item:nth-child(2) .nav-link').click();
    console.log("Nav item after industries click:", document.querySelector('.nav-item:nth-child(2)').className);
    
    // Click Banking
    a.click();
    console.log("Main nav after banking click:", document.getElementById('main-nav').className);
  });
  
  await browser.close();
}, 0);
