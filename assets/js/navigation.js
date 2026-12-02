/**
 * FOSEM CONTROLS — Shared navigation controller
 * Keeps desktop, keyboard and mobile navigation in one deterministic state.
 */
document.addEventListener('DOMContentLoaded', () => {
  const navigation = document.getElementById('main-nav');
  const mobileButton = document.getElementById('mobile-menu-btn');
  document.querySelectorAll('.nav-item > .nav-link').forEach(trigger => {
    if (trigger.tagName === 'BUTTON') return;
    const control = document.createElement('button');
    control.type = 'button';
    control.className = trigger.className;
    control.innerHTML = trigger.innerHTML;
    trigger.replaceWith(control);
  });

  const items = Array.from(document.querySelectorAll('.nav-item'));
  const itemControls = new Map(items.map(item => [item, {
    trigger: item.querySelector(':scope > .nav-link'),
    menu: item.querySelector(':scope > .dropdown-menu'),
  }]));
  const pageSurfaces = [...new Set([
    document.querySelector('.skip-link'),
    document.querySelector('main'),
    document.getElementById('home-view'),
    document.getElementById('solutions-view'),
    document.querySelector('.site-footer'),
  ].filter(Boolean))];
  const desktopQuery = window.matchMedia('(min-width: 769px)');
  const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  let lastPointerType = '';
  let resizeFrame = 0;
  let dropdownCloseTimer = null;
  let previousPointer = { x: 0, y: 0 };
  let lastPointer = { x: 0, y: 0 };
  document.addEventListener('pointermove', event => {
    previousPointer = lastPointer;
    lastPointer = { x: event.clientX, y: event.clientY };
  }, { passive: true });

  // Restore the original brand description without making a logo tap compete
  // with navigation. Pointer hover and keyboard focus share the same state.
  const logo = document.getElementById('logo-container');
  const logoTagline = document.getElementById('logo-tagline');
  if (logo && logoTagline) {
    let pointerOverLogo = false;
    let taglineDismissed = false;
    const updateLogoTagline = () => {
      const visible = desktopQuery.matches && !taglineDismissed && (
        (hoverQuery.matches && pointerOverLogo) || logo.matches(':focus-visible')
      );
      logo.classList.toggle('is-tagline-visible', visible);
      logoTagline.setAttribute('aria-hidden', String(!visible));
    };

    logo.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      pointerOverLogo = true;
      taglineDismissed = false;
      updateLogoTagline();
    });
    logo.addEventListener('pointerleave', () => {
      pointerOverLogo = false;
      updateLogoTagline();
    });
    logo.addEventListener('focus', () => {
      taglineDismissed = false;
      updateLogoTagline();
    });
    logo.addEventListener('blur', updateLogoTagline);
    logo.addEventListener('click', () => {
      taglineDismissed = true;
      updateLogoTagline();
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !logo.classList.contains('is-tagline-visible')) return;
      taglineDismissed = true;
      updateLogoTagline();
    });
    desktopQuery.addEventListener('change', updateLogoTagline);
    hoverQuery.addEventListener('change', updateLogoTagline);
    updateLogoTagline();
  }

  const cancelDropdownClose = () => {
    if (dropdownCloseTimer) window.clearTimeout(dropdownCloseTimer);
    dropdownCloseTimer = null;
  };

  // Keep the selected inbox highlighted across both the home page and the
  // static service pages when a visitor opens their email application.
  const footerEmailLinks = document.querySelectorAll('.footer-contact a.footer-contact-block[href^="mailto:"]');
  footerEmailLinks.forEach(link => {
    link.addEventListener('click', () => {
      footerEmailLinks.forEach(emailLink => {
        emailLink.classList.toggle('is-selected', emailLink === link);
      });
    });
  });

  if (!navigation || !mobileButton || !items.length) return;

  items.forEach((item, index) => {
    const { trigger, menu } = itemControls.get(item);
    if (!trigger || !menu) return;

    const menuId = menu.id || `nav-menu-${index + 1}`;
    menu.id = menuId;
    // Keep the panel mounted so opacity/transform transitions can run. Inert
    // and aria-hidden preserve the same keyboard and screen-reader behavior as
    // the old hidden attribute without forcing display:none between frames.
    menu.hidden = false;
    menu.inert = true;
    menu.setAttribute('aria-hidden', 'true');
    trigger.setAttribute('aria-haspopup', 'true');
    trigger.setAttribute('aria-controls', menuId);
    trigger.setAttribute('aria-expanded', 'false');
  });

  const setItemOpen = (item, open) => {
    const { trigger, menu } = itemControls.get(item);
    // Repeated hover, outside-click and close events need no DOM work.
    if (trigger?.getAttribute('aria-expanded') === String(open) &&
        item.classList.contains('is-open') === open &&
        item.classList.contains('active') === open) return;
    item.classList.toggle('active', open);
    item.classList.toggle('is-open', open);
    trigger?.setAttribute('aria-expanded', String(open));
    menu?.classList.toggle('is-open', open);
    if (menu) {
      // The mobile panel animates its padding as well as its height. Give the
      // measured content a small buffer so the final row can never be clipped
      // while that padding interpolates or text reflows on a narrow screen.
      if (open) menu.style.setProperty('--menu-open-height', `${Math.ceil(menu.scrollHeight + 48)}px`);
      menu.inert = !open;
      menu.setAttribute('aria-hidden', String(!open));
    }
  };

  const syncOpenMenuHeights = () => {
    const measurements = items.map(item => itemControls.get(item).menu)
      .filter(menu => menu?.classList.contains('is-open'))
      .map(menu => ({ menu, height: Math.ceil(menu.scrollHeight + 48) }));
    measurements.forEach(({ menu, height }) => {
      menu.style.setProperty('--menu-open-height', `${height}px`);
    });
  };

  const closeDropdowns = ({ focusTrigger = false } = {}) => {
    cancelDropdownClose();
    const openItem = items.find(item => item.classList.contains('is-open') || item.classList.contains('active'));
    items.forEach(item => setItemOpen(item, false));
    if (focusTrigger) itemControls.get(openItem)?.trigger?.focus();
  };

  const scheduleDropdownClose = () => {
    cancelDropdownClose();
    dropdownCloseTimer = window.setTimeout(() => {
      dropdownCloseTimer = null;
      if (!items.some(item => item.matches(':hover'))) closeDropdowns();
    }, 130);
  };

  const openDropdown = item => {
    cancelDropdownClose();
    items.forEach(candidate => {
      if (candidate === item) {
        setItemOpen(candidate, true);
        return;
      }

      const { menu } = itemControls.get(candidate);
      const wasOpen = candidate.classList.contains('is-open') || candidate.classList.contains('active');
      if (wasOpen && menu) menu.classList.add('is-switching-out');
      setItemOpen(candidate, false);
      if (wasOpen && menu) {
        window.requestAnimationFrame(() => menu.classList.remove('is-switching-out'));
      }
    });
  };

  const setMobileOpen = (open, { returnFocus = false } = {}) => {
    navigation.classList.toggle('active', open);
    navigation.classList.toggle('open', open);
    mobileButton.classList.toggle('active', open);
    mobileButton.setAttribute('aria-expanded', String(open));
    mobileButton.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    document.body.classList.toggle('nav-open', open && !desktopQuery.matches);
    const mobileMenuHidden = !desktopQuery.matches && !open;
    const mobileMenuOpen = !desktopQuery.matches && open;
    navigation.inert = mobileMenuHidden;
    navigation.setAttribute('aria-hidden', String(mobileMenuHidden));
    pageSurfaces.forEach(surface => { surface.inert = mobileMenuOpen; });
    if (!open) closeDropdowns();
    if (returnFocus) mobileButton.focus();
  };

  const closeAll = ({ returnFocus = false } = {}) => {
    closeDropdowns();
    setMobileOpen(false, { returnFocus });
  };

  // Establish the correct accessibility state before the first interaction.
  setMobileOpen(false);

  mobileButton.setAttribute('aria-controls', navigation.id);
  mobileButton.setAttribute('aria-expanded', 'false');
  mobileButton.setAttribute('aria-label', 'Open navigation menu');
  mobileButton.addEventListener('click', () => {
    setMobileOpen(mobileButton.getAttribute('aria-expanded') !== 'true');
  });

  items.forEach(item => {
    const { trigger, menu } = itemControls.get(item);
    const links = Array.from(menu?.querySelectorAll('a') || []);
    if (!trigger || !menu) return;

    trigger.addEventListener('click', event => {
      event.preventDefault();
      if (desktopQuery.matches && hoverQuery.matches && lastPointerType !== 'touch' && event.detail > 0) {
        openDropdown(item);
        return;
      }
      const shouldOpen = trigger.getAttribute('aria-expanded') !== 'true';
      if (shouldOpen) openDropdown(item);
      else closeDropdowns();
    });

    trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        openDropdown(item);
        const target = event.key === 'ArrowDown' ? links[0] : links.at(-1);
        target?.focus();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeDropdowns({ focusTrigger: true });
      }
    });

    menu.addEventListener('keydown', event => {
      const currentIndex = links.indexOf(document.activeElement);
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDropdowns({ focusTrigger: true });
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const direction = event.key === 'ArrowDown' ? 1 : -1;
        const nextIndex = currentIndex < 0 ? 0 : (currentIndex + direction + links.length) % links.length;
        links[nextIndex]?.focus();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        (event.key === 'Home' ? links[0] : links.at(-1))?.focus();
      }
    });

    menu.addEventListener('pointerenter', cancelDropdownClose);

    item.addEventListener('pointerenter', event => {
      if (!desktopQuery.matches || !hoverQuery.matches || event.pointerType === 'touch') return;
      const currentItem = items.find(candidate => candidate.classList.contains('is-open'));
      if (!currentItem || currentItem === item) {
        openDropdown(item);
        return;
      }

      // Preserve a downward diagonal path into the current panel without
      // putting an opening timer on deliberate trigger changes.
      cancelDropdownClose();
      const current = itemControls.get(currentItem);
      const panel = current.menu.getBoundingClientRect();
      const currentTrigger = current.trigger.getBoundingClientRect();
      const movingIntoPanel = event.clientY > previousPointer.y &&
        event.clientY > currentTrigger.top + currentTrigger.height / 2 + 2 &&
        event.clientY <= panel.top && event.clientX >= panel.left && event.clientX <= panel.right;
      if (!movingIntoPanel) openDropdown(item);
    });

    item.addEventListener('pointerleave', event => {
      if (!desktopQuery.matches || !hoverQuery.matches || event.pointerType === 'touch') return;
      // Let pointerenter on another trigger swap immediately. Give the pointer
      // time to cross the small gap between the header and its wide mega-menu.
      if (event.relatedTarget instanceof Node && navigation.contains(event.relatedTarget)) return;
      scheduleDropdownClose();
    });

    item.addEventListener('focusout', () => {
      window.setTimeout(() => {
        if (!item.contains(document.activeElement)) setItemOpen(item, false);
      }, 0);
    });

    links.forEach(link => {
      const warmDestination = () => {
        const key = link.getAttribute('href')?.split('#')[1];
        if (key) window.fosemApp?.warmSolution?.(key);
      };
      link.addEventListener('pointerenter', warmDestination);
      link.addEventListener('focus', warmDestination);
      link.addEventListener('click', () => {
        // Close synchronously so a same-page route never leaves the menu covering content.
        closeAll();
        link.blur();
      });
    });
  });

  navigation.addEventListener('pointerleave', event => {
    if (!desktopQuery.matches || !hoverQuery.matches || event.pointerType === 'touch') return;
    if (event.relatedTarget instanceof Node && navigation.contains(event.relatedTarget)) return;
    scheduleDropdownClose();
  });

  document.addEventListener('pointerdown', event => {
    lastPointerType = event.pointerType;
    if (navigation.contains(event.target) || mobileButton.contains(event.target)) return;
    if (!desktopQuery.matches && mobileButton.getAttribute('aria-expanded') === 'true') closeAll();
    else closeDropdowns();
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (mobileButton.getAttribute('aria-expanded') === 'true') closeAll({ returnFocus: true });
    else closeDropdowns({ focusTrigger: true });
  });

  desktopQuery.addEventListener('change', event => {
    closeDropdowns();
    setMobileOpen(false);
  });

  window.addEventListener('resize', () => {
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(syncOpenMenuHeights);
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (!desktopQuery.matches) return;
    if (!items.some(item => item.classList.contains('is-open') || item.classList.contains('active'))) return;
    const focusedMenu = document.activeElement?.closest?.('.dropdown-menu');
    if (!focusedMenu) closeDropdowns();
  }, { passive: true });

  window.fosemNavigation = Object.freeze({
    closeAll,
    closeDropdowns,
    openDropdown,
    setMobileOpen
  });
});
