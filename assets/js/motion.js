/** Shared, one-time reveals. Hover feedback stays in CSS and remains interruptible. */
document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pending = new Set();
  const revealSelector = '.fade-up, .fade-left, .fade-right, .scale-in, .service-new-card, .motion-heading, .footer-identity, .footer-explore, .footer-partnerships, .footer-bottom';
  const headingSelector = '.mv-headline, .parallax-title, .services-header-title, .expertise-title, .why-us-title, #contact-heading, .subpage-section-title';

  document.querySelectorAll(headingSelector).forEach(heading => {
    if (heading.querySelector('.motion-heading-text')) return;
    const text = document.createElement('span');
    text.className = 'motion-heading-text';
    text.append(...heading.childNodes);
    heading.append(text);
    heading.classList.add('motion-heading');
  });

  const measureDelay = (element, grids) => {
    // Measure each current grid once per batch, before changing any classes.
    // This preserves responsive row ordering without forcing layout per card.
    const parent = element.parentElement;
    const isGrid = parent?.matches('.services-new-grid, .why-us-grid, .subpage-grid, .footer-main');
    let delay = Math.min(300, Math.max(0, parseFloat(element.style.getPropertyValue('--stagger')) || 0));
    if (isGrid) {
      if (!grids.has(parent)) {
        grids.set(parent, {
          columns: getComputedStyle(parent).gridTemplateColumns.split(' ').length,
          children: Array.from(parent.children),
        });
      }
      const { columns, children } = grids.get(parent);
      const index = children.indexOf(element);
      const column = index % columns;
      const reverse = parent.matches('.services-new-grid') && Math.floor(index / columns) % 2 === 1;
      delay = (reverse ? columns - 1 - column : column) * 110;
    }
    return delay;
  };

  const reveal = (element, immediate = false, delay = 0) => {
    element.style.setProperty('--motion-delay', `${immediate || reducedMotion.matches ? 0 : delay}ms`);
    if (immediate) element.classList.add('motion-instant');
    element.classList.add('animate-in');
    pending.delete(element);
    observer?.unobserve(element);
  };

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    const grids = new Map();
    const arrivals = entries.filter(entry => entry.isIntersecting && entry.target.isConnected)
      .map(({ target }) => ({ target, delay: measureDelay(target, grids) }));
    arrivals.forEach(({ target, delay }) => reveal(target, false, delay));
  }, { threshold: 0, rootMargin: '0px 0px -24px 0px' }) : null;

  const observe = element => {
    element.classList.add('motion-reveal');
    if (element.classList.contains('animate-in')) return;
    pending.add(element);
    if (reducedMotion.matches || !observer) reveal(element, true);
    else observer.observe(element);
  };

  document.body.classList.add('motion-ready');
  document.querySelectorAll(revealSelector).forEach(observe);
  window.fosemApp = window.fosemApp || {};
  // The solution router registers newly rendered cards through this same interface.
  window.fosemApp.animationObserver = {
    observe,
    // Release pending elements before a solution replaces its content.
    unobserveWithin(container) {
      pending.forEach(element => {
        if (!container.contains(element)) return;
        observer?.unobserve(element);
        pending.delete(element);
      });
    },
  };

  reducedMotion.addEventListener('change', event => {
    if (event.matches) Array.from(pending).forEach(element => reveal(element, true));
  });

  // Keyboard navigation must never land inside an invisible, pending reveal.
  document.addEventListener('focusin', event => {
    let element = event.target;
    while (element && element !== document.body) {
      if (pending.has(element)) reveal(element, true);
      element = element.parentElement;
    }
  });
});
