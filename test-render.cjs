const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  await page.goto('http://localhost:5500', { waitUntil: 'networkidle' });
  
  const bodyBox = await page.evaluate(() => {
    return {
      width: document.body.clientWidth,
      height: document.body.clientHeight,
      htmlLength: document.body.innerHTML.length,
      mainNavDisplay: window.getComputedStyle(document.querySelector('.main-nav')).display,
      carouselHeight: document.querySelector('.carousel-wrapper') ? window.getComputedStyle(document.querySelector('.carousel-wrapper')).height : 'missing'
    };
  });
  console.log('BODY BOX:', bodyBox);
  
  await browser.close();
})();
