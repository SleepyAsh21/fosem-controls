/**
 * FOSEM CONTROLS — Main Application Logic
 * --------------------------------------
 * Handles:
 * - Header scroll transparency & shadow
 * - Hero carousel with preloading support
 * - Animated stat counters
 * - Solution routing, contact form and globe rendering
 * Shared navigation lives in navigation.js; shared reveals live in motion.js.
 */

const FOSEM_ASSET_VERSION = '41.0';
const FOSEM_HOME_TITLE = document.title;
const fosemScrollBehavior = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
const versionLocalAsset = (url) => {
  if (typeof url !== 'string' || !/^(?:\.\/)?assets\//.test(url)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}v=${FOSEM_ASSET_VERSION}`;
};

document.addEventListener('DOMContentLoaded', () => {
  const contactSeal = document.querySelector('.parallax-seal');
  if (contactSeal) {
    contactSeal.addEventListener('click', () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      contactSeal.classList.remove('is-clicked');
      void contactSeal.offsetWidth;
      contactSeal.classList.add('is-clicked');
    });
    contactSeal.addEventListener('animationend', (event) => {
      if (event.animationName === 'fosem-seal-click-pop') {
        contactSeal.classList.remove('is-clicked');
      }
    });
  }

  /* --- Header --- */
  const header = document.getElementById('site-header');
  if (!window.fosemApp) window.fosemApp = {};

  // Scroll transparency & shadow
  let headerScrollFrame = 0;
  let headerIsScrolled = header?.classList.contains('scrolled');
  const syncHeader = () => {
    headerScrollFrame = 0;
    const scrolled = window.scrollY > 20;
    if (scrolled === headerIsScrolled) return;
    header?.classList.toggle('scrolled', scrolled);
    headerIsScrolled = scrolled;
  };
  window.addEventListener('scroll', () => {
    if (!headerScrollFrame) headerScrollFrame = requestAnimationFrame(syncHeader);
  }, { passive: true });

  /* --- Hero Carousel --- */
  const track = document.getElementById('carousel-track');
  const slides = Array.from(document.querySelectorAll('.carousel-slide'));
  const dots = Array.from(document.querySelectorAll('.carousel-dot'));
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  
  let currentSlideIndex = 0;
  let carouselInterval = null;
  let carouselPreloadTimer = null;
  let carouselIsVisible = true;
  let carouselRequestId = 0;
  let carouselTransitionTimer = null;
  const totalSlides = slides.length;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function hydrateSlide(index, priority = 'auto') {
    if (!totalSlides) return null;
    const normalizedIndex = (index + totalSlides) % totalSlides;
    const image = slides[normalizedIndex]?.querySelector('img');
    if (!image) return null;
    image.fetchPriority = priority;
    if (image.dataset.src) {
      if (image.dataset.srcset) image.srcset = image.dataset.srcset;
      image.src = image.dataset.src;
      image.removeAttribute('data-src');
      image.removeAttribute('data-srcset');
    }
    return image;
  }

  function waitForImage(image) {
    if (!image) return Promise.resolve(false);
    if (image.complete && image.naturalWidth > 0) return Promise.resolve(true);

    return new Promise(resolve => {
      let settled = false;
      const finish = (ready) => {
        if (settled) return;
        settled = true;
        image.removeEventListener('load', onLoad);
        image.removeEventListener('error', onError);
        resolve(ready);
      };
      const onLoad = () => finish(image.naturalWidth > 0);
      const onError = () => finish(false);
      image.addEventListener('load', onLoad, { once: true });
      image.addEventListener('error', onError, { once: true });
      const decodePromise = image.decode?.();
      decodePromise?.then(() => finish(image.naturalWidth > 0)).catch(() => {});
    });
  }

  async function updateCarousel(index) {
    if (!totalSlides) return false;
    if (index < 0) index = totalSlides - 1;
    if (index >= totalSlides) index = 0;

    const requestId = ++carouselRequestId;
    const image = hydrateSlide(index, 'high');
    if (index !== currentSlideIndex) {
      const ready = await waitForImage(image);
      if (!ready || requestId !== carouselRequestId) return false;
    }

    const previousIndex = currentSlideIndex;
    const isChanging = index !== previousIndex;
    const outgoingSlide = isChanging ? slides[previousIndex] : null;
    const incomingSlide = isChanging ? slides[index] : null;

    if (isChanging) {
      if (carouselTransitionTimer) clearTimeout(carouselTransitionTimer);
      slides.forEach(slide => {
        slide.classList.remove('is-leaving');
        slide.style.removeProperty('--carousel-enter-x');
        slide.style.removeProperty('--carousel-exit-x');
      });

      const forwardDistance = (index - previousIndex + totalSlides) % totalSlides;
      const isForward = forwardDistance <= totalSlides / 2;
      incomingSlide.style.setProperty('--carousel-enter-x', isForward ? '28px' : '-28px');
      outgoingSlide.style.setProperty('--carousel-exit-x', isForward ? '-28px' : '28px');
      outgoingSlide.classList.add('is-leaving');
      // Resolve the incoming slide's hidden start position before revealing it,
      // so its directional offset animates instead of being skipped.
      void incomingSlide.offsetWidth;
    }

    currentSlideIndex = index;

    // Update active states
    slides.forEach((slide, i) => {
      const isActive = i === currentSlideIndex;
      slide.classList.toggle('active', isActive);
      slide.setAttribute('aria-hidden', String(!isActive));
    });
    
    dots.forEach((dot, i) => {
      const isActive = i === currentSlideIndex;
      dot.classList.toggle('active', isActive);
      if (isActive) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });

    if (isChanging) {
      carouselTransitionTimer = window.setTimeout(() => {
        outgoingSlide.classList.remove('is-leaving');
        outgoingSlide.style.removeProperty('--carousel-exit-x');
        incomingSlide.style.removeProperty('--carousel-enter-x');
        carouselTransitionTimer = null;
      }, 1990);
    }

    return true;
  }

  async function selectCarouselSlide(index) {
    stopAuto();
    const didCommit = await updateCarousel(index);
    if (didCommit) startAuto();
  }

  function startAuto() {
    stopAuto();
    if (totalSlides <= 1 || reducedMotionQuery.matches || document.hidden || !carouselIsVisible) return;
    const nextIndex = (currentSlideIndex + 1) % totalSlides;
    carouselPreloadTimer = window.setTimeout(() => hydrateSlide(nextIndex, 'low'), 2500);
    carouselInterval = window.setTimeout(async () => {
      const didCommit = await updateCarousel(nextIndex);
      if (didCommit) startAuto();
    }, 4500);
  }

  function stopAuto() {
    if (carouselInterval) clearTimeout(carouselInterval);
    if (carouselPreloadTimer) clearTimeout(carouselPreloadTimer);
    carouselInterval = null;
    carouselPreloadTimer = null;
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      void selectCarouselSlide(currentSlideIndex + 1);
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      void selectCarouselSlide(currentSlideIndex - 1);
    });
  }

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      void selectCarouselSlide(i);
    });
    dot.addEventListener('pointerenter', () => hydrateSlide(i, 'high'), { passive: true });
    dot.addEventListener('focus', () => hydrateSlide(i, 'high'));
  });

  // Swipe Support
  let touchStartX = 0;
  let touchEndX = 0;

  if (track) {
    track.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) > 50) {
        const targetIndex = diff > 0 ? currentSlideIndex + 1 : currentSlideIndex - 1;
        void selectCarouselSlide(targetIndex);
      }
    }, { passive: true });
  }

  const carouselWrapper = document.querySelector('.carousel-wrapper');
  if (carouselWrapper && totalSlides > 1) {
    carouselWrapper.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        void selectCarouselSlide(currentSlideIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        void selectCarouselSlide(currentSlideIndex + 1);
      }
    });

    const carouselVisibilityObserver = new IntersectionObserver(([entry]) => {
      carouselIsVisible = entry.isIntersecting;
      if (carouselIsVisible) startAuto();
      else stopAuto();
    }, { threshold: 0.05 });
    carouselVisibilityObserver.observe(carouselWrapper);
  }

  document.addEventListener('visibilitychange', () => document.hidden ? stopAuto() : startAuto());
  reducedMotionQuery.addEventListener?.('change', () => reducedMotionQuery.matches ? stopAuto() : startAuto());
  void updateCarousel(0);
  const warmAdjacentSlide = () => {
    const warm = () => hydrateSlide(1, 'low');
    if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout: 1800 });
    else window.setTimeout(warm, 250);
  };
  if (document.readyState === 'complete') warmAdjacentSlide();
  else window.addEventListener('load', warmAdjacentSlide, { once: true });
  startAuto();

  /* --- Defer decorative, below-fold media until it is useful --- */
  const trustSection = document.querySelector('.trust-section');
  const trustLogoImages = Array.from(document.querySelectorAll('.trust-logo-img'));
  const wakeTrustLogos = () => {
    trustLogoImages.forEach(image => {
      image.fetchPriority = 'low';
      image.loading = 'eager';
    });
  };

  if (trustSection && trustLogoImages.length && 'IntersectionObserver' in window) {
    const trustMediaObserver = new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      wakeTrustLogos();
      observer.disconnect();
    }, { rootMargin: '1400px 0px', threshold: 0 });
    trustMediaObserver.observe(trustSection);
  } else {
    wakeTrustLogos();
  }

  const parallaxSection = document.querySelector('.parallax-section');
  if (parallaxSection) {
    // The browser holds this plane fixed to the viewport. The section clips
    // it in CSS, so scrolling never moves or resizes the photograph in JS.
    const imagePlane = document.createElement('div');
    imagePlane.className = 'parallax-image-plane';
    imagePlane.setAttribute('aria-hidden', 'true');
    parallaxSection.prepend(imagePlane);
    parallaxSection.classList.add('has-image-plane');

    let parallaxRequested = false;
    const requestParallaxImage = () => {
      if (parallaxRequested) return;
      parallaxRequested = true;

      const image = new Image();
      image.decoding = 'async';
      image.fetchPriority = 'low';
      const applyBackground = () => {
        if (image.naturalWidth > 0) parallaxSection.classList.add('is-background-ready');
      };
      image.addEventListener('load', applyBackground, { once: true });
      // Match the CSS URL exactly so preload and background share one request.
      image.src = 'assets/images/responsive/control-room-optimized.webp?v=32.0';
      const decodePromise = image.decode?.();
      decodePromise?.then(applyBackground).catch(() => {});
    };
    const requestParallaxWhenIdle = () => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(requestParallaxImage, { timeout: 1200 });
      else window.setTimeout(requestParallaxImage, 200);
    };

    if ('IntersectionObserver' in window) {
      const parallaxObserver = new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        // Start just before arrival; no scroll-time layout reads are needed.
        requestParallaxImage();
      }, { rootMargin: '800px 0px', threshold: 0 });
      parallaxObserver.observe(parallaxSection);
    } else if (document.readyState === 'complete') {
      requestParallaxWhenIdle();
    } else {
      window.addEventListener('load', requestParallaxWhenIdle, { once: true });
    }
  }

  // Scroll reveals are shared with the solution pages in motion.js.

  document.querySelectorAll('.expandable-card .read-more-label').forEach(button => {
    button.addEventListener('click', () => {
      const card = button.closest('.expandable-card');
      if (!card) return;
      const nextExpanded = !card.classList.contains('expanded');
      card.classList.toggle('expanded', nextExpanded);
      button.setAttribute('aria-expanded', String(nextExpanded));
      button.textContent = nextExpanded ? 'Show less' : 'Read more';
    });
  });

  /* --- Stat Counter Observer --- */
  const statNumbers = document.querySelectorAll('.mv-stat-number');
  let statsStarted = false;
  function animateStats() {
    if (statsStarted) return;
    statsStarted = true;
    statNumbers.forEach((num, index) => {
      const target = Number.parseInt(num.dataset.target, 10);
      if (!Number.isFinite(target)) return;
      if (reducedMotionQuery.matches) {
        num.textContent = target;
        return;
      }
      const track = document.createElement('span');
      track.className = 'mv-stat-track';
      track.setAttribute('aria-hidden', 'true');

      for (let value = 0; value <= target; value += 1) {
        const step = document.createElement('span');
        step.className = 'mv-stat-step';
        step.textContent = String(value);
        track.append(step);
      }

      const highlight = document.createElement('span');
      highlight.className = 'mv-stat-number-highlight';
      highlight.setAttribute('aria-hidden', 'true');

      const highlightTrack = track.cloneNode(true);
      highlightTrack.classList.add('mv-stat-track-highlight');
      highlight.append(highlightTrack);
      num.replaceChildren(track, highlight);
      num.classList.add('has-hover-highlight');
      window.setTimeout(() => {
        requestAnimationFrame(() => {
          const targetTransform = `translateY(-${target}em)`;
          track.style.transform = targetTransform;
          highlightTrack.style.transform = targetTransform;
        });
      }, index * 120);
    });
  }

  const statsContainer = document.querySelector('.mv-stats');
  if (statsContainer && statNumbers.length) {
    const statCards = Array.from(statNumbers, number => ({ number, card: number.closest('.mv-stat') }))
      .filter(({ card }) => card);
    let statsResizeFrame = 0;
    const syncStatNumberHighlight = () => {
      statsResizeFrame = 0;
      const measurements = statCards.map(({ card, number }) => ({
        card,
        cardRect: card.getBoundingClientRect(),
        numberRect: number.getBoundingClientRect(),
      }));
      measurements.forEach(({ card, cardRect, numberRect }) => {
        if (!cardRect.height || !numberRect.height) return;

        const entry = Math.max(0, Math.min(100,
          ((cardRect.bottom - numberRect.bottom) / cardRect.height) * 100
        ));
        const complete = Math.max(entry + 0.01, Math.min(100,
          ((cardRect.bottom - numberRect.top) / cardRect.height) * 100
        ));
        const span = Math.max(complete - entry, 0.01);

        const entryValue = `${entry.toFixed(4)}%`;
        const scaleValue = (100 / span).toFixed(4);
        if (card.style.getPropertyValue('--stat-number-entry') !== entryValue) {
          card.style.setProperty('--stat-number-entry', entryValue);
        }
        if (card.style.getPropertyValue('--stat-number-scale') !== scaleValue) {
          card.style.setProperty('--stat-number-scale', scaleValue);
        }
      });
    };
    const scheduleStatNumberHighlight = () => {
      if (!statsResizeFrame) statsResizeFrame = requestAnimationFrame(syncStatNumberHighlight);
    };

    syncStatNumberHighlight();
    window.addEventListener('resize', scheduleStatNumberHighlight, { passive: true });
    if ('ResizeObserver' in window) {
      const statsResizeObserver = new ResizeObserver(scheduleStatNumberHighlight);
      statsResizeObserver.observe(statsContainer);
      statNumbers.forEach(number => statsResizeObserver.observe(number));
    }

    if ('IntersectionObserver' in window) {
      const statsObserver = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        animateStats();
        statsObserver.disconnect();
      }, { threshold: 0.25 });
      statsObserver.observe(statsContainer);
    } else {
      animateStats();
    }
  }

  /* --- Mission statement progressive disclosure --- */
  const missionToggle = document.querySelector('.mv-read-more');
  const missionCard = document.getElementById('mv-card-mission');
  const missionStatement = document.getElementById('mission-statement');

  if (missionToggle && missionCard && missionStatement) {
    const syncMissionExpandedHeight = () => {
      missionStatement.style.setProperty('--mission-expanded-height', `${missionStatement.scrollHeight}px`);
    };

    missionToggle.addEventListener('click', () => {
      const isExpanded = missionToggle.getAttribute('aria-expanded') === 'true';
      const nextExpandedState = !isExpanded;

      syncMissionExpandedHeight();
      missionToggle.setAttribute('aria-expanded', String(nextExpandedState));
      missionCard.classList.toggle('is-expanded', nextExpandedState);
      missionStatement.classList.toggle('is-expanded', nextExpandedState);
      missionToggle.querySelector('span').textContent = nextExpandedState ? 'Read less' : 'Read more';
    });

    let missionResizeFrame;
    window.addEventListener('resize', () => {
      if (missionToggle.getAttribute('aria-expanded') !== 'true') return;
      cancelAnimationFrame(missionResizeFrame);
      missionResizeFrame = requestAnimationFrame(syncMissionExpandedHeight);
    });
  }

});





/* ============================================
   FOSEM CONTROLS — SPA Navigation & Content Logic
   ============================================ */

const solutionsData = {
  'security-solutions': {
    title: 'Security Solutions',
    desc: 'Integrated security solutions bring surveillance, access control, alarms, and related systems together for clear oversight and dependable day-to-day operation.',
    heroImage: 'assets/images/security-integrated-solutions-2026.jpg',
    how: 'We begin by understanding the site, entry points, and operating requirements. Fosem can coordinate surveillance, access control, intercoms, alarms, and related security systems into a practical solution. Installation, configuration, and testing are planned around the selected equipment and site needs. At handover, clients receive guidance on the system, with maintenance and technical support available to help keep it operating reliably.',
    deliverables: [
{ title: 'Video Surveillance', desc: 'High-definition IP camera networks with AI-driven analytics.' },
      { title: 'Access Control', desc: 'Biometric and credential-based physical access management.' },
      { title: 'Intrusion Detection', desc: 'Perimeter and interior sensors linked to central command.' },
      { title: 'Visitor Management', desc: 'Automated tracking and auditing for facility guests.' },
      { title: 'Command Centre Integration', desc: 'Single-pane-of-glass platforms aggregating all security data.' },
      { title: 'Preventive Maintenance', desc: 'Scheduled servicing and immediate incident response SLA.' }
    ],
    gallery: [
      'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1600&q=80'
    ]
  },
  'building-systems': {
    title: 'Building Systems',
    desc: 'Building management and automation systems bring relevant building services into a coordinated, practical control environment.',
    heroImage: 'assets/images/automation-system-2026.jpg',
    how: 'We review the facility systems and operating needs, then plan a control approach that brings relevant building services into a coordinated management environment. Depending on project scope, this can include mechanical, electrical, lighting, and energy systems. Configuration, integration, testing, handover, and ongoing support are coordinated with the client and site team.',
    deliverables: [
      { title: 'Building Management Systems', desc: 'Centralized platforms for complete facility oversight.' },
      { title: 'HVAC Automation', desc: 'Dynamic climate control based on live occupancy metrics.' },
      { title: 'Lighting Control', desc: 'Automated daylight harvesting and scheduled illumination.' },
      { title: 'Energy Monitoring', desc: 'Granular tracking of power consumption across all zones.' },
      { title: 'Environmental Controls', desc: 'Precision temperature and humidity regulation for critical areas.' },
      { title: 'Centralised Monitoring', desc: 'Real-time alerting for mechanical faults and inefficiencies.' }
    ],
    gallery: [
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1600&q=80'
    ]
  },
  'infrastructure': {
    title: 'Infrastructure',
    desc: 'IT infrastructure and structured cabling provide an organised foundation for the technology systems used across a facility.',
    heroImage: 'assets/images/it-structural-cabling-2026.jpg',
    how: 'We survey the site and its connectivity needs, then plan structured cable routes, equipment locations, and clear identification for future maintenance. Installation, termination, testing, and documentation are completed in line with the agreed project scope. Where required, the work can coordinate with network equipment and other building systems before handover.',
    deliverables: [
      { title: 'Data Center Buildouts', desc: 'Complete facility engineering including power and cooling.' },
      { title: 'Structured Cabling', desc: 'Certified copper and fiber-optic backbone installations.' },
      { title: 'Core Switching', desc: 'High-throughput, redundant enterprise network distribution.' },
      { title: 'Secure Architecture', desc: 'Micro-segmented networks designed with zero-trust principles.' },
      { title: 'Wireless LAN', desc: 'High-density, low-latency wireless coverage for large campuses.' },
      { title: 'Performance Certification', desc: 'Rigorous testing and documentation of all physical links.' }
    ],
    gallery: [
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1600&q=80'
    ]
  },
  'energy': {
    title: 'Energy',
    desc: 'Renewable energy solutions are planned around the site, its energy needs, and the agreed project scope.',
    heroImage: 'assets/images/renewable-energy-2026.jpg',
    how: 'We review the facility and its energy requirements, then develop a renewable-energy solution suited to the site and project scope. Installation and system integration are planned with the relevant building infrastructure, followed by operational checks, handover guidance, and support options agreed with the client.',
    deliverables: [
      { title: 'Hybrid Power Integration', desc: 'Seamless synchronization of grid, solar, and generator power.' },
      { title: 'Battery Storage (BESS)', desc: 'Industrial-scale energy storage for peak shaving and backup.' },
      { title: 'Solar PV Arrays', desc: 'Commercial solar generation designed for maximum yield.' },
      { title: 'Uninterruptible Power', desc: 'Enterprise UPS systems protecting mission-critical assets.' },
      { title: 'Load Profiling', desc: 'Precision engineering based on exact facility power draw.' },
      { title: 'Remote Telemetry', desc: 'Live monitoring of generation, storage, and consumption.' }
    ],
    gallery: [
      'https://images.unsplash.com/photo-1497440001374-f26997328c1b?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1600&q=80'
    ]
  },
  'mep': {
    title: 'MEP',
    desc: 'Professional MEP systems covering mechanical, electrical, and plumbing needs for commercial and institutional facilities.',
    heroImage: 'assets/images/engineering_airport.webp',
    how: 'We coordinate mechanical, electrical, and plumbing systems to suit each facility and project scope. Design, installation, integration, and testing are planned with the client and relevant site teams, with handover information and support provided for the systems delivered.',
    deliverables: [
      { title: 'Mechanical Systems', desc: 'Centralized heating, cooling, and ventilation designs.' },
      { title: 'Electrical Engineering', desc: 'Secure power distribution, wiring, and safety grids.' },
      { title: 'Plumbing & Sanitation', desc: 'Efficient water supply, drainage, and waste management.' },
      { title: 'Code Compliance', desc: 'Strict adherence to local building and safety codes.' },
      { title: 'Preventive Maintenance', desc: 'Regular inspections and servicing of mechanical units.' },
      { title: 'Facility Management Integration', desc: 'Connecting mechanical systems to building automation.' }
    ],
    gallery: [
      'assets/images/service-installation.webp',
      'assets/images/service-commissioning.webp'
    ]
  },
  'access-control': {
    title: 'Access Control',
    desc: 'Access control and intercom systems help manage movement through entrances and other restricted areas.',
    heroImage: 'assets/images/solutions/access-control.webp',
    how: 'We review the site’s entry points and operating requirements, then plan an access-control system around the appropriate credentials, readers, doors, and barriers. Where required, access control can be coordinated with intercom, surveillance, and other security systems. The installation is configured and tested before user guidance and handover.',
    deliverables: [
      { title: 'Biometric Readers', desc: 'Fingerprint, facial recognition, and iris credential scanners.' },
      { title: 'Mobile Credentials', desc: 'Secure smartphone-based Bluetooth and NFC access.' },
      { title: 'Physical Barriers', desc: 'High-throughput optical turnstiles and security speed gates.' },
      { title: 'Visitor Management', desc: 'Self-service kiosks and automated digital guest badging.' },
      { title: 'Unified Control Software', desc: 'Centralized management dashboards with instant activity logs.' },
      { title: 'Compliance & Audits', desc: 'Ensuring life safety, ADA compliance, and data privacy audits.' }
    ],
    gallery: [
      'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1600&q=80'
    ]
  },
  'fire-safety': {
    title: 'Fire Safety',
    desc: 'Fire detection, notification, and suppression systems can be coordinated for safe building operation.',
    heroImage: 'assets/images/solutions/fire-detection-safety.webp',
    how: 'We plan fire detection and suppression systems to suit the building, its occupants, and the agreed project scope. Detection, notification, and relevant system integrations are installed and tested with the site team. Handover includes operating guidance and information on maintenance requirements.',
    deliverables: [
      { title: 'Addressable Panels', desc: 'Pinpoint device location mapping for fast hazard response.' },
      { title: 'Aspirating Detection', desc: 'VESDA air sampling networks for ultra-early warning.' },
      { title: 'HVAC & Vent Control', desc: 'Automatic fan and smoke damper actuation controls.' },
      { title: 'Suppression Integration', desc: 'Clean agent gaseous fire extinguishing triggers.' },
      { title: 'Emergency Audio Evac', desc: 'Voice evacuation and public address announcement feeds.' },
      { title: 'SLA Inspections', desc: 'Routine preventative testing conforming to local regulations.' }
    ],
    gallery: [
      'https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1620023647180-60b13d50f7ff?auto=format&fit=crop&w=1600&q=80'
    ]
  },
  'automation-systems': {
    title: 'Automation Systems',
    desc: 'Building automation and control systems coordinate relevant facility services and provide clear operating status.',
    heroImage: 'assets/images/solutions/automation-system.webp',
    how: 'We review the processes and equipment to be controlled, then design and configure an automation approach suited to the facility. System interfaces are organised for clear operation and status visibility. Integration and functional testing are completed before operator guidance and handover.',
    deliverables: [
      { title: 'PLC Development', desc: 'Custom logic control scripts engineered for industrial hardware.' },
      { title: 'SCADA Telemetry', desc: 'Rich visualization screens mapping facility sensor nodes.' },
      { title: 'Motor & Drive Control', desc: 'VFD calibration to balance motor loads and save power.' },
      { title: 'Industrial Gateways', desc: 'Secure communication conversion bridging legacy protocols.' },
      { title: 'Process Optimisation', desc: 'Tuning feedback loops (PID) to reduce system wear.' },
      { title: 'Routine Diagnostics', desc: 'Periodic firmware updates and input-output loop validation.' }
    ],
    gallery: [
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1600&q=80'
    ]
  },
  'cctv-surveillance': {
    title: 'CCTV & Surveillance',
    desc: 'CCTV and intelligent surveillance systems support visibility across entrances, shared areas, and other priority locations.',
    heroImage: 'assets/images/solutions/cctv-surveillance.webp',
    how: 'We review the site, operating needs, and priority areas to plan camera locations and surveillance coverage. Systems are configured with suitable recording and viewing arrangements, and can include analytics where specified. Installation, testing, and user guidance are completed before handover.',
    deliverables: [
      { title: 'Ultra-HD IP Cameras', desc: 'Low-light, 4K, and thermal cameras for extreme conditions.' },
      { title: 'Edge AI Analytics', desc: 'Intelligent filters for motion, intrusion, and facial logs.' },
      { title: 'Network Recording', desc: 'Redundant high-capacity storage servers with hot-swaps.' },
      { title: 'Control Room Video Walls', desc: 'High-density displays integrated into central desks.' },
      { title: 'Video Encription', desc: 'Zero-trust stream encryption preventing stream hijacking.' },
      { title: 'SLA Support', desc: 'Immediate lens cleaning, re-focus checks, and storage health audits.' }
    ],
    gallery: [
      'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1600&q=80'
    ]
  }
};

/* Product catalogue presented in the Products & Solutions navigation. */
solutionsData['security-integrated-solutions'] = {
  ...solutionsData['security-solutions'],
  title: 'Security Integrated Solutions',
  desc: 'Unified physical-security architecture connecting surveillance, access control, alarms, intercoms, analytics, and command-centre operations into one accountable system.',
  heroImage: 'assets/images/integrated_security_ecosystem.webp',
  how: 'Fosem begins with a site-wide threat and operational assessment, then develops a coordinated security architecture with clear device, network, control-room, and response requirements. We integrate surveillance, access control, perimeter detection, alarm monitoring, visitor management, and communications on resilient infrastructure. Each subsystem is tested independently and as part of the complete operating workflow before handover, documentation, training, and ongoing maintenance support.'
};

solutionsData['cctv-surveillance'] = {
  ...solutionsData['cctv-surveillance'],
  title: 'CCTV and Surveillance'
};

solutionsData['fire-detection-safety-systems'] = {
  ...solutionsData['fire-safety'],
  title: 'Fire Detection and Safety Systems',
  desc: 'Fire detection, notification, and suppression systems integrated for coordinated building safety.'
};

solutionsData['automation-system'] = {
  ...solutionsData['automation-systems'],
  title: 'Automation System',
  desc: 'Centralised automation for building, electrical, mechanical, and operational systems, providing coordinated control and clear status visibility.'
};

solutionsData['alarm-systems'] = {
  title: 'Alarm Systems',
  desc: 'Intrusion, perimeter, and critical-event alarm systems configured to suit site requirements and operating needs.',
  heroImage: 'assets/images/solutions/alarm-systems.webp',
  how: 'We assess the facility, identify protected zones and response priorities, and design an alarm architecture around the actual operating risk. Detection devices, panic controls, control panels, communications paths, and monitoring software are configured with clear alarm priorities and escalation procedures. Every zone is commissioned through activation testing, signal verification, backup-power checks, user training, and documented maintenance schedules.',
  deliverables: [
    { title: 'Intrusion Detection', desc: 'Door, window, motion, vibration, and glass-break detection for protected areas.' },
    { title: 'Perimeter Alarms', desc: 'Early warning for fences, gates, external approaches, and restricted zones.' },
    { title: 'Panic & Duress', desc: 'Fixed and wireless emergency controls for staff and high-risk locations.' },
    { title: 'Central Monitoring', desc: 'Prioritised alarm events, audit trails, and operator response workflows.' },
    { title: 'Resilient Communications', desc: 'Multi-path IP and cellular signalling with supervised backup power.' },
    { title: 'Testing & Maintenance', desc: 'Routine device testing, battery checks, reporting, and corrective support.' }
  ],
  gallery: [
    'assets/images/integrated_security_ecosystem.webp',
    'assets/images/slide2-surveillance-new.webp'
  ]
};

solutionsData['renewable-energy'] = {
  ...solutionsData['energy'],
  title: 'Renewable Energy',
  desc: 'Renewable-energy solutions designed around the facility and its project requirements.',
  heroImage: 'assets/images/slide5-renewable-energy.webp'
};

solutionsData['vehicles-management-system'] = {
  title: 'Vehicles Management System',
  desc: 'Integrated fleet visibility, vehicle access, driver accountability, route monitoring, and security controls for safer and more efficient transport operations.',
  heroImage: 'assets/images/engineering_airport.webp',
  how: 'Fosem maps each fleet workflow—from dispatch and authorised use to site entry, route activity, and incident review—before selecting the required telematics and security controls. GPS devices, driver identification, geofencing, vehicle access, cameras, and management software are integrated into a single operational view. The system is configured with practical alerts and reports, then validated through live route, communication, and exception testing before operator training and handover.',
  deliverables: [
    { title: 'Live Vehicle Tracking', desc: 'Real-time fleet location, route history, geofencing, and movement alerts.' },
    { title: 'Vehicle Access Control', desc: 'Authorised entry using tags, ANPR, barriers, and registered vehicle records.' },
    { title: 'Driver Monitoring', desc: 'Driver identification, behaviour events, utilisation, and accountability reporting.' },
    { title: 'Mobile Video', desc: 'On-vehicle cameras and event footage for safety and incident investigation.' },
    { title: 'Operational Alerts', desc: 'Speed, route, idle-time, unauthorised-use, and maintenance notifications.' },
    { title: 'Fleet Reporting', desc: 'Central dashboards for trip, utilisation, incident, and compliance records.' }
  ],
  gallery: [
    'assets/images/engineering_airport.webp',
    'assets/images/engineering_soc.webp'
  ]
};

solutionsData['it-structural-cabling'] = {
  ...solutionsData['infrastructure'],
  title: 'IT and Structural Cabling',
  desc: 'Structured cabling and IT infrastructure organised to provide reliable connectivity across modern facilities.',
  heroImage: 'assets/images/engineering_datacenter.webp',
  how: 'We survey the facility and connectivity needs, then plan cable routes, equipment locations, and clear identification for future maintenance. Teams install and terminate the specified copper and fibre links, configure relevant network equipment, and test connections according to the project scope. Handover includes relevant test information, schedules, and as-built records.',
  deliverables: [
    { title: 'Server & Network Rooms', desc: 'Organised racks, cabinets, patching, power, cooling coordination, and monitoring.' },
    { title: 'Copper Cabling', desc: 'Standards-compliant Category 6 and Category 6A voice-data installations.' },
    { title: 'Fibre Backbone', desc: 'Single-mode and multimode fibre installation, splicing, termination, and testing.' },
    { title: 'Pathways & Labelling', desc: 'Managed containment, identification, schedules, and maintainable cable routing.' },
    { title: 'Wireless Infrastructure', desc: 'Access-point cabling and network foundations for reliable facility coverage.' },
    { title: 'Certification & Records', desc: 'Link certification, as-built drawings, port schedules, and handover documentation.' }
  ],
  gallery: [
    'assets/images/engineering_datacenter.webp',
    'assets/images/service-installation.webp'
  ]
};

/* Curated solution photography gives each service a clear, real-world context. */
const solutionHeroImages = {
  'security-integrated-solutions': 'assets/images/security-integrated-solutions-2026.jpg',
  'mep': 'assets/images/mep-2026.jpg',
  'renewable-energy': 'assets/images/renewable-energy-2026.jpg',
  'automation-system': 'assets/images/automation-system-2026.jpg',
  'alarm-systems': 'assets/images/alarm-systems-2026.jpg',
  'vehicles-management-system': 'assets/images/vehicles-management-system-2026.jpg',
  'it-structural-cabling': 'assets/images/it-structural-cabling-2026.jpg'
};

Object.entries(solutionHeroImages).forEach(([solutionKey, imageUrl]) => {
  if (solutionsData[solutionKey]) solutionsData[solutionKey].heroImage = imageUrl;
});

if (!window.fosemApp) window.fosemApp = {};

// A destination receives one brief lift cue after smooth scrolling; no animated borders.
const serviceCardLift = (() => {
  let target = null;

  const hide = () => {
    target?.classList.remove('focus-highlight-lift');
    target = null;
  };

  const show = (nextTarget) => {
    hide();
    target = nextTarget;
    target?.classList.add('focus-highlight-lift');
  };

  return Object.freeze({ show, hide });
})();

// Generated delivery metadata: preserve image geometry before the download completes.
const solutionImages = {
  "assets/images/automation-system-2026.jpg": {
    "src": "assets/images/responsive/automation-system-2026-solution.webp",
    "width": 938,
    "height": 1280
  },
  "assets/images/engineering_airport.webp": {
    "src": "assets/images/engineering_airport.webp",
    "width": 1024,
    "height": 1024
  },
  "assets/images/engineering_datacenter.webp": {
    "src": "assets/images/engineering_datacenter.webp",
    "width": 1024,
    "height": 1024
  },
  "assets/images/integrated_security_ecosystem.webp": {
    "src": "assets/images/integrated_security_ecosystem.webp",
    "width": 1024,
    "height": 1024
  },
  "assets/images/it-structural-cabling-2026.jpg": {
    "src": "assets/images/responsive/it-structural-cabling-2026-solution.webp",
    "width": 1024,
    "height": 576
  },
  "assets/images/renewable-energy-2026.jpg": {
    "src": "assets/images/responsive/renewable-energy-2026-solution.webp",
    "width": 1200,
    "height": 1200
  },
  "assets/images/security-integrated-solutions-2026.jpg": {
    "src": "assets/images/security-integrated-solutions-2026.jpg",
    "width": 1080,
    "height": 720
  },
  "assets/images/slide5-renewable-energy.webp": {
    "src": "assets/images/slide5-renewable-energy.webp",
    "width": 1440,
    "height": 736
  },
  "assets/images/solutions/access-control.webp": {
    "src": "assets/images/solutions/access-control.webp",
    "width": 1048,
    "height": 686
  },
  "assets/images/solutions/alarm-systems.webp": {
    "src": "assets/images/solutions/alarm-systems.webp",
    "width": 756,
    "height": 1080
  },
  "assets/images/solutions/automation-system.webp": {
    "src": "assets/images/solutions/automation-system.webp",
    "width": 854,
    "height": 1280
  },
  "assets/images/solutions/cctv-surveillance.webp": {
    "src": "assets/images/solutions/cctv-surveillance.webp",
    "width": 724,
    "height": 483
  },
  "assets/images/solutions/fire-detection-safety.webp": {
    "src": "assets/images/solutions/fire-detection-safety.webp",
    "width": 1080,
    "height": 720
  }
};
const solutionImage = data => solutionImages[data.heroImage];
const solutionImageUrl = data => versionLocalAsset(solutionImage(data)?.src || data.heroImage);

let solutionLoadRequestId = 0;
const solutionHeroCache = new Map();

const preloadSolutionHero = (url) => {
  if (solutionHeroCache.has(url)) return solutionHeroCache.get(url);

  const promise = new Promise(resolve => {
    const image = new Image();
    let settled = false;
    const finish = (ready) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve({
        ready,
        width: ready ? image.naturalWidth : 0,
        height: ready ? image.naturalHeight : 0
      });
    };
    const timeoutId = window.setTimeout(() => finish(false), 8000);
    image.decoding = 'async';
    image.fetchPriority = 'high';
    image.addEventListener('load', () => finish(image.naturalWidth > 0), { once: true });
    image.addEventListener('error', () => finish(false), { once: true });
    image.src = url;
    const decodePromise = image.decode?.();
    decodePromise?.then(() => finish(image.naturalWidth > 0)).catch(() => {});
  });

  solutionHeroCache.set(url, promise);
  promise.then(result => {
    if (!result.ready) solutionHeroCache.delete(url);
  });
  return promise;
};

let currentViewTransition = null;
const swapPrimaryView = (update, { solution = false } = {}) => {
  currentViewTransition?.skipTransition();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const transition = {
    animations: [],
    cancelled: false,
    finished: null,
    skipTransition() {
      this.cancelled = true;
      this.animations.forEach(animation => animation.cancel());
      if (currentViewTransition === this) {
        currentViewTransition = null;
        document.documentElement.classList.remove('is-routing');
      }
    }
  };
  currentViewTransition = transition;
  document.documentElement.classList.add('is-routing');
  const animate = (element, frames, duration, delay = 0) => {
    if (!element || transition.cancelled) return Promise.resolve();
    const animation = element.animate(frames, {
      duration, delay, fill: 'both', easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
    });
    transition.animations.push(animation);
    return animation.finished.catch(() => {});
  };
  transition.finished = (async () => {
    const previous = document.querySelector('#solutions-view:not(.view-hidden) .solutions-content, #home-view:not(.view-hidden)');
    await animate(previous, [{ opacity: 1 }, { opacity: 0 }], reducedMotion ? 80 : 140);
    if (transition.cancelled) return;
    update();
    if (transition.cancelled) return;
    const surface = document.querySelector('#solutions-view:not(.view-hidden) .solutions-content, #home-view:not(.view-hidden)');
    if (solution && !reducedMotion) {
      const hero = surface?.querySelector('.sol-hero');
      const text = surface?.querySelector('.sol-hero-text');
      const image = surface?.querySelector('.sol-hero-image-wrapper');
      const supportingSections = surface?.querySelectorAll('.sol-section, .sol-consultation') || [];
      const animations = [
        animate(hero, [{ opacity: 0, transform: 'translateX(40px)' }, { opacity: 1, transform: 'translateX(0)' }], 720),
        animate(text, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }], 640, 100),
        animate(image, [{ opacity: 0, transform: 'translateX(20px) scale(0.97)' }, { opacity: 1, transform: 'translateX(0) scale(1)' }], 780, 160)
      ];
      supportingSections.forEach((section, index) => {
        if (section.getBoundingClientRect().top >= window.innerHeight) return;
        animations.push(animate(section, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0)' }], 640, 240 + index * 60));
      });
      await Promise.all(animations);
    } else {
      await animate(surface, [{ opacity: 0 }, { opacity: 1 }], reducedMotion ? 160 : 360);
    }
  })().finally(() => {
    transition.animations.forEach(animation => animation.cancel());
    if (currentViewTransition !== transition) return;
    currentViewTransition = null;
    document.documentElement.classList.remove('is-routing');
  });
  return transition;
};

Object.assign(window.fosemApp, {
  warmSolution: function(key) {
    if (solutionsData[key]) preloadSolutionHero(solutionImageUrl(solutionsData[key]));
  },
  scrollDocumentToTop: function() {
    // Solution pages share this document with the home page and footer. Reset
    // the document scroll before swapping views so the old footer position is
    // never carried into a newly opened product or solution.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  },

  renderContent: function(data, isInitialLoad, preloadedImage = null) {
    const container = document.getElementById('solutions-content');
    const requestId = solutionLoadRequestId;
    
    const applyHtml = () => {
      if (requestId !== solutionLoadRequestId) return;
      let html = `
        <!-- 1. Solution brief -->
        <section class="sol-hero sol-hero--editorial fade-up" data-image-shape="balanced">
          <div class="sol-hero-text fade-left" style="--stagger: 100ms">
            <p class="sol-hero-kicker">Integrated systems expertise</p>
            <h1 class="sol-hero-title">${data.title}</h1>
            <p class="sol-hero-desc">${data.desc}</p>
          </div>
          <div class="sol-hero-image-wrapper scale-in" style="--stagger: 200ms">
            <div class="sol-hero-image-viewport">
              <img src="${solutionImageUrl(data)}" alt="${data.title}" class="sol-hero-image" loading="eager" fetchpriority="high" decoding="async">
            </div>
          </div>
        </section>

        <!-- 2. How Fosem Delivers -->
        <section class="sol-section sol-section--split fade-up">
          <div class="sol-section-intro">
            <p class="sol-section-label">Project approach</p>
            <h2 class="sol-section-title">How Fosem Delivers This Solution</h2>
          </div>
          <div class="sol-how">
            <p>${data.how}</p>
          </div>
        </section>

        <!-- 3. Consultation -->
        <section class="sol-consultation fade-up">
          <div class="sol-consultation-copy">
            <h2 class="sol-consultation-title">Ready to discuss your project?</h2>
            <p>Bring us your brief. Our engineering team will shape it into a coordinated solution tailored to your requirements.</p>
          </div>
          <div class="sol-consultation-actions">
            <a href="#contact" class="sol-btn-primary">Request Consultation<span class="sol-arrow-icon" aria-hidden="true">→</span></a>
          </div>
        </section>
      `;

      window.fosemApp.animationObserver?.unobserveWithin(container);
      container.innerHTML = html;

      const hero = container.querySelector('.sol-hero--editorial');
      const heroImage = container.querySelector('.sol-hero-image');
      const fitHeroFrame = (width, height) => {
        if (!hero || !heroImage || !width || !height) return;
        const ratio = width / height;
        const shape = ratio < 0.84
          ? 'portrait'
          : ratio < 1.16
            ? 'square'
            : ratio > 1.85
              ? 'panorama'
              : 'landscape';

        hero.dataset.imageShape = shape;
        hero.style.setProperty('--sol-image-ratio', `${width} / ${height}`);
        heroImage.width = width;
        heroImage.height = height;
      };
      const fitHeroFrameToImage = () => fitHeroFrame(heroImage?.naturalWidth, heroImage?.naturalHeight);

      const dimensions = solutionImage(data) || preloadedImage;
      if (dimensions?.width) fitHeroFrame(dimensions.width, dimensions.height);
      else if (heroImage?.complete) fitHeroFrameToImage();
      else heroImage?.addEventListener('load', fitHeroFrameToImage, { once: true });

      document.querySelector('.sol-content-area').scrollTo({ top: 0, behavior: 'instant' });
      
      // Observe all dynamic fade-up/scale-in elements inside solutions-content
      if (window.fosemApp.animationObserver) {
        container.querySelectorAll('.fade-up, .fade-left, .fade-right, .scale-in').forEach(el => {
          window.fosemApp.animationObserver.observe(el);
        });
      }

      // Check visible elements immediately
      setTimeout(() => {
        container.querySelectorAll('.fade-up, .fade-left, .fade-right, .scale-in').forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) {
            el.classList.add('animate-in');
          }
        });
      }, 100);

      container.classList.remove('animating-out', 'animating-in');
    };

    applyHtml();
  },

  updateSidebarState: function(solutionKey) {
    const buttons = document.querySelectorAll('.sol-nav-btn');
    buttons.forEach(btn => {
      const isCurrent = btn.getAttribute('data-sol') === solutionKey;
      btn.classList.toggle('active', isCurrent);
      if (isCurrent) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  },

  loadSolution: async function(solutionKey) {
    const data = solutionsData[solutionKey];
    if (!data) return;

    const homeView = document.getElementById('home-view');
    const solView = document.getElementById('solutions-view');

    // If we are on a static subpage, redirect to index.html with hash
    if (!homeView || !solView) {
      window.location.href = `index.html#${solutionKey}`;
      return;
    }

    const requestId = ++solutionLoadRequestId;
    currentViewTransition?.skipTransition();
    this.currentSolution = solutionKey;
    document.title = `${data.title} | Fosem Controls`;
    document.querySelector('.skip-link')?.setAttribute('href', '#solutions-view');
    window.fosemNavigation?.closeAll();

    this.updateSidebarState(solutionKey);

    // Update location hash silently for deep linking
    if (window.location.hash !== `#${solutionKey}`) {
      window.history.pushState(null, '', `#${solutionKey}`);
    }

    solView.setAttribute('aria-busy', 'true');
    // Start the image request, but show the page without waiting on the network.
    // Reserved image geometry keeps the transition stable on slow connections.
    preloadSolutionHero(solutionImageUrl(data));
    const preloadedImage = solutionImage(data);
    if (requestId !== solutionLoadRequestId) return;
    solView.removeAttribute('aria-busy');

    // Fade out before changing content, layout and scroll position together.
    // A product opened from the previous page's bottom starts at its own top.
    const transition = swapPrimaryView(() => {
      if (requestId !== solutionLoadRequestId) return;
      this.renderContent(data, true, preloadedImage);
      homeView.classList.add('view-hidden');
      homeView.setAttribute('aria-hidden', 'true');
      solView.classList.remove('view-hidden');
      solView.setAttribute('aria-hidden', 'false');
      document.querySelector('.sol-layout-wrapper')?.classList.add('detail-active');
      this.scrollDocumentToTop();
      solView.querySelectorAll('.fade-up, .fade-left, .fade-right, .scale-in').forEach(element => {
        const rect = element.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) element.classList.add('animate-in');
      });
    }, { solution: true });
    const focusSolution = () => {
      if (requestId !== solutionLoadRequestId) return;
      const solutionHeading = solView.querySelector('.sol-hero-title');
      solutionHeading?.setAttribute('tabindex', '-1');
      solutionHeading?.focus({ preventScroll: true });
    };
    if (transition?.finished) transition.finished.then(focusSolution).catch(focusSolution);
    else window.requestAnimationFrame(focusSolution);

  },

  goHome: function({ preserveHash = false, targetId = null } = {}) {
    const requestId = ++solutionLoadRequestId;
    currentViewTransition?.skipTransition();
    const homeView = document.getElementById('home-view');
    const solView = document.getElementById('solutions-view');
    this.currentSolution = null;
    document.querySelector('.skip-link')?.setAttribute('href', '#home-view');
    document.title = FOSEM_HOME_TITLE;
    window.fosemNavigation?.closeAll();
    solView?.removeAttribute('aria-busy');
    
    // Clear hash silently
    if (!preserveHash && window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    
    if (solView && !solView.classList.contains('view-hidden')) {
      const transition = swapPrimaryView(() => {
        if (requestId !== solutionLoadRequestId) return;
        solView.classList.add('view-hidden');
        solView.setAttribute('aria-hidden', 'true');
        document.querySelector('.sol-layout-wrapper')?.classList.remove('detail-active');
        if (homeView) {
          homeView.classList.remove('view-hidden');
          homeView.setAttribute('aria-hidden', 'false');
        }
        // Set the destination before fading in the home page so a consultation
        // opens directly at the enquiry form.
        const target = targetId && document.getElementById(targetId);
        const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().bottom || 80;
        const destination = target ? target.getBoundingClientRect().top + window.scrollY - headerHeight - 32 : 0;
        window.scrollTo({ top: Math.max(0, destination), behavior: 'instant' });
      });
      const finishHomeRoute = () => {
        if (requestId !== solutionLoadRequestId) return;
        if (targetId) this.scrollToAndFocus(targetId);
        else homeView?.focus({ preventScroll: true });
      };
      if (transition?.finished) transition.finished.then(finishHomeRoute).catch(finishHomeRoute);
      else window.requestAnimationFrame(finishHomeRoute);
    } else if (targetId) {
      homeView?.classList.remove('view-hidden');
      homeView?.setAttribute('aria-hidden', 'false');
      window.requestAnimationFrame(() => {
        if (requestId === solutionLoadRequestId) this.scrollToAndFocus(targetId);
      });
    } else {
      this.scrollDocumentToTop();
      homeView?.focus({ preventScroll: true });
    }
  },

  triggerCardFocus: function(targetId) {
    const targetEl = document.getElementById(targetId);
    if (!targetEl) return;

    // Industry navigation highlights only the title and supporting text.
    // Keeping their inner spans separate prevents the generic card treatment
    // from moving or decorating the surrounding expertise layout.
    if (targetEl.matches('.expertise-row, .expertise-sub-item')) {
      serviceCardLift.hide();
      document.querySelectorAll('.focus-highlight-lift, .focus-highlight-reduced').forEach(el => {
        el.classList.remove('focus-highlight-lift', 'focus-highlight-reduced');
      });
      document.querySelectorAll('.industry-text-focus-active').forEach(el => {
        el.classList.remove('industry-text-focus-active');
      });

      if (window.fosemApp.industryFocusTimeoutId) {
        clearTimeout(window.fosemApp.industryFocusTimeoutId);
      }

      const focusTexts = targetEl.matches('.expertise-row')
        ? targetEl.querySelectorAll(':scope > .expertise-row-header .industry-highlight-text')
        : targetEl.querySelectorAll(':scope > h4 .industry-highlight-text, :scope > p .industry-highlight-text');
      if (!focusTexts.length) return;
      void focusTexts[0].offsetWidth;
      focusTexts.forEach(text => text.classList.add('industry-text-focus-active'));
      window.fosemApp.industryFocusTimeoutId = setTimeout(() => {
        focusTexts.forEach(text => text.classList.remove('industry-text-focus-active'));
        window.fosemApp.industryFocusTimeoutId = null;
      }, 1250);
      return;
    }

    // Section navigation should position the content without lifting an entire
    // page section. The destination cue belongs only to individual service cards.
    if (!targetEl.matches('.service-new-card')) return;

    // Clear any active focus cleanup timeout to prevent interruption conflicts
    if (window.fosemApp.focusTimeoutId) {
      clearTimeout(window.fosemApp.focusTimeoutId);
      window.fosemApp.focusTimeoutId = null;
    }
    serviceCardLift.hide();

    // Remove focus highlights from any existing elements first
    document.querySelectorAll('.focus-highlight-lift, .focus-highlight-reduced').forEach(el => {
      el.classList.remove('focus-highlight-lift', 'focus-highlight-reduced');
    });

    const isPrefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isPrefersReduced) {
      targetEl.classList.add('focus-highlight-reduced');
      window.fosemApp.focusTimeoutId = setTimeout(() => {
        targetEl.classList.remove('focus-highlight-reduced');
        window.fosemApp.focusTimeoutId = null;
      }, 1200);
      return;
    }

    // Check if element is already 60% visible in the viewport
    const rect = targetEl.getBoundingClientRect();
    const elemHeight = rect.height;
    const elemWidth = rect.width;
    const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
    const visibleWidth = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
    const isAlreadyVisible = (visibleHeight * visibleWidth) / (elemHeight * elemWidth) >= 0.60;

    const animClass = 'focus-highlight-lift';
    const duration = isAlreadyVisible ? 650 : 900;

    // Force a fresh animation cycle when the same service is selected twice.
    void targetEl.offsetWidth;
    targetEl.classList.add(animClass);
    serviceCardLift.show(targetEl, duration);
    
    // Store the timeout ID so we can cancel it if another card is focused
    window.fosemApp.focusTimeoutId = setTimeout(() => {
      targetEl.classList.remove('focus-highlight-lift', 'focus-highlight-reduced');
      serviceCardLift.hide();
      window.fosemApp.focusTimeoutId = null;
    }, duration);
  },

  scrollTargetIntoSafeView: function(targetCard, dropdownPanel, header) {
    if (!targetCard) return;

    // Measure bounding rectangles
    const cardRect = targetCard.getBoundingClientRect();
    const headerRect = header ? header.getBoundingClientRect() : { bottom: 80 };
    
    // Determine the active dropdown bottom boundary in viewport coordinates
    let dropdownBottom = headerRect.bottom;
    if (dropdownPanel) {
      const dropdownRect = dropdownPanel.getBoundingClientRect();
      if (dropdownRect.height > 0) {
        dropdownBottom = dropdownRect.bottom;
      }
    }

    const safeOffset = dropdownBottom + 32; // 32px safety clearance below the dropdown panel

    // Check if the card is already fully visible in the viewport and not blocked by the dropdown/header
    const isBelowDropdown = cardRect.top >= safeOffset;
    const isAboveViewportBottom = cardRect.bottom <= window.innerHeight;
    const isAlreadyFullyVisible = isBelowDropdown && isAboveViewportBottom;

    const slug = targetCard.id;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isAlreadyFullyVisible) {
      setTimeout(() => {
        this.triggerCardFocus(slug);
      }, prefersReducedMotion ? 0 : 90);
    } else {
      // Scroll to position the top of the card exactly at safeOffset
      const cardDocTop = cardRect.top + window.pageYOffset;
      const targetScrollY = cardDocTop - safeOffset;

      window.scrollTo({
        top: targetScrollY,
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });

      if (prefersReducedMotion) {
        this.triggerCardFocus(slug);
        return;
      }

      // Synchronize the cue with the actual end of scrolling. The timeout is a
      // compatibility fallback for browsers that do not yet emit scrollend.
      let focusTriggered = false;
      let fallbackId = 0;
      const finishFocus = () => {
        if (focusTriggered) return;
        focusTriggered = true;
        window.clearTimeout(fallbackId);
        window.removeEventListener('scrollend', finishFocus);
        this.triggerCardFocus(slug);
      };
      window.addEventListener('scrollend', finishFocus, { once: true });
      fallbackId = window.setTimeout(finishFocus, 1150);
    }
  },

  scrollToAndFocus: function(targetId) {
    const targetEl = document.getElementById(targetId);
    if (!targetEl) return;
    const focusTarget = targetEl.querySelector('h1, h2') || targetEl;
    focusTarget.setAttribute('tabindex', '-1');
    focusTarget.focus({ preventScroll: true });
    const header = document.querySelector('.site-header');
    this.scrollTargetIntoSafeView(targetEl, null, header);
  }
});

// Intercept Clicks, Sidebar Navigation and Back to Home
document.addEventListener('DOMContentLoaded', () => {
  // The page swaps between two primary views under one URL. Native history
  // scroll restoration can otherwise run after hashchange and override the
  // explicit target positioning used by the router.
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

  // Handle click on any dropdown link with smooth scroll and zero-lag tab switching
  const dropdownLinks = document.querySelectorAll('.nav-item .dropdown-menu a');
  let isNavigating = false;

  dropdownLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.includes('#')) {
        const slug = href.split('#')[1];
        const homeView = document.getElementById('home-view');
        const solView = document.getElementById('solutions-view');

        const isIndustryOption = slug.startsWith('industry-') || slug.startsWith('expertise-');
        window.fosemNavigation?.closeAll();

        // Resolve a product choice before changing the menu state. This makes
        // the first product item as reliable as every other product link.
        if (solutionsData[slug]) {
          e.preventDefault();
          const solutionView = document.getElementById('solutions-view');
          const homeIsShowing = !homeView?.classList.contains('view-hidden');
          const solutionIsHidden = solutionView?.classList.contains('view-hidden');
          if (window.fosemApp.currentSolution !== slug || homeIsShowing || solutionIsHidden) {
            window.fosemApp.loadSolution(slug);
          }

          return;
        }

        // Case A: Services & Support key
        if (slug.startsWith('service-')) {
          if (homeView && solView) {
            e.preventDefault();

            if (isNavigating) return;
            isNavigating = true;
            setTimeout(() => { isNavigating = false; }, 400);

            const performScrollAndFocus = () => {
              setTimeout(() => {
                const targetEl = document.getElementById(slug);
                if (!targetEl) return;

                window.history.replaceState(null, '', `#${slug}`);
                targetEl.setAttribute('tabindex', '-1');
                targetEl.focus({ preventScroll: true });
                const header = document.querySelector('.site-header');
                window.fosemApp.scrollTargetIntoSafeView(targetEl, null, header);
              }, 60);
            };

            // Transition from solutions view back to home first
            if (!solView.classList.contains('view-hidden')) {
              window.fosemApp.goHome();
              setTimeout(performScrollAndFocus, 350);
            } else {
              performScrollAndFocus();
            }
          }
        }
        // Case B: Industries directory item
        else if (isIndustryOption) {
          e.preventDefault();

          const performIndustryFocus = () => {
            const targetEl = document.getElementById(slug);
            if (!targetEl) return;

            document.querySelectorAll('.industry-text-focus-active').forEach(el => {
              el.classList.remove('industry-text-focus-active');
            });

            if (window.fosemApp.industryFocusTimeoutId) {
              clearTimeout(window.fosemApp.industryFocusTimeoutId);
              window.fosemApp.industryFocusTimeoutId = null;
            }

            window.history.replaceState(null, '', `#${slug}`);
            targetEl.setAttribute('tabindex', '-1');
            targetEl.focus({ preventScroll: true });
            const header = document.querySelector('.site-header');
            window.fosemApp.scrollTargetIntoSafeView(targetEl, null, header);
          };

          if (homeView && solView && !solView.classList.contains('view-hidden')) {
            window.fosemApp.goHome();
            setTimeout(performIndustryFocus, 350);
          } else {
            setTimeout(performIndustryFocus, 120);
          }
        }
      }
    });
  });

  // Delegate section links so dynamically rendered consultation buttons use the
  // same route as the logo, footer and home-page links. Routing also cancels a
  // pending solution image load before it can reopen the previous destination.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const href = link.getAttribute('href');
    if (!href.startsWith('#') && !href.startsWith('index.html#')) return;

    const targetId = href.split('#')[1];
    if (!targetId || solutionsData[targetId] || targetId.startsWith('service-') || targetId.startsWith('industry-') || targetId.startsWith('expertise-')) return;
    const homeView = document.getElementById('home-view');
    const targetEl = document.getElementById(targetId);
    if (!homeView || !targetEl || !homeView.contains(targetEl)) return;

    event.preventDefault();
    if (window.location.hash !== `#${targetId}`) {
      window.history.pushState(null, '', `#${targetId}`);
    }
    window.fosemApp.goHome({ preserveHash: true, targetId });
  });
  
  // Sidebar navigation
  const sidebarButtons = document.querySelectorAll('.sol-nav-btn');
  sidebarButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const solKey = btn.getAttribute('data-sol');
      window.fosemApp.loadSolution(solKey);
    });
  });

  // Back to Home button in Sidebar
  const backBtn = document.getElementById('sol-btn-back');
  if (backBtn) {
    backBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.fosemApp.goHome();
    });
  }

  // Mobile Back to List button
  const mobileBackBtn = document.getElementById('sol-mobile-back');
  if (mobileBackBtn) {
    mobileBackBtn.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelector('.sol-layout-wrapper')?.classList.remove('detail-active');
      window.history.pushState(null, '', '#solutions-list');
      window.setTimeout(() => document.querySelector('.sol-nav-btn.active')?.focus(), 0);
    });
  }

  // Deep linking: load solution or scroll to service if hash is present on load
  const routeToHomeTarget = (targetId, delay = 0) => {
    const expectedHash = window.location.hash;
    window.setTimeout(() => {
      if (window.location.hash !== expectedHash) return;
      window.fosemApp.goHome({ preserveHash: true, targetId });
    }, delay);
  };

  const loadHashSolution = () => {
    const hash = window.location.hash;
    if (hash) {
      const solutionKey = hash.substring(1);
      if (solutionKey === 'solutions-list') {
        const requestId = ++solutionLoadRequestId;
        const homeView = document.getElementById('home-view');
        const solView = document.getElementById('solutions-view');
        if (homeView && solView) {
          document.querySelector('.skip-link')?.setAttribute('href', '#solutions-view');
          const transition = swapPrimaryView(() => {
            if (requestId !== solutionLoadRequestId) return;
            homeView.classList.add('view-hidden');
            homeView.setAttribute('aria-hidden', 'true');
            solView.classList.remove('view-hidden');
            solView.setAttribute('aria-hidden', 'false');
            window.fosemApp.scrollDocumentToTop();
            document.querySelector('.sol-layout-wrapper')?.classList.remove('detail-active');
            window.fosemNavigation?.closeAll();
          });
          const focusSolutionList = () => {
            if (requestId === solutionLoadRequestId) solView.focus({ preventScroll: true });
          };
          if (transition?.finished) transition.finished.then(focusSolutionList).catch(focusSolutionList);
          else window.requestAnimationFrame(focusSolutionList);
        }
      } else if (solutionsData[solutionKey]) {
        window.fosemApp.loadSolution(solutionKey);
      } else if (document.getElementById(solutionKey)) {
        // A history restoration can arrive while the solution view is still
        // mounted. Reveal home before resolving any section/service target.
        routeToHomeTarget(solutionKey, 300);
      } else {
        window.fosemApp.goHome({ preserveHash: true });
      }
    }
  };

  setTimeout(loadHashSolution, 150);

  // Listen for browser back/forward buttons or manual hash changes
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash;
    if (hash) {
      const solutionKey = hash.substring(1);
      if (solutionKey === 'solutions-list') {
        loadHashSolution(); // Reuse the same logic
      } else if (solutionsData[solutionKey]) {
        window.fosemApp.loadSolution(solutionKey);
      } else if (document.getElementById(solutionKey)) {
        routeToHomeTarget(solutionKey);
      } else {
        window.fosemApp.goHome({ preserveHash: true });
      }
    } else {
      window.fosemApp.goHome();
    }
  });

  /* --- Project Enquiry Form Handler --- */
  const contactEnquiryForm = document.getElementById('contact-enquiry-form');
  if (contactEnquiryForm) {
    contactEnquiryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = document.getElementById('contact-enquiry-status');
      const submitButton = contactEnquiryForm.querySelector('[type="submit"]');

      if (!contactEnquiryForm.checkValidity()) {
        contactEnquiryForm.reportValidity();
        if (status) status.textContent = 'Please complete all required fields correctly.';
        return;
      }

      if (status) status.textContent = 'Sending your enquiry…';
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.setAttribute('aria-busy', 'true');
      }

      try {
        const formData = new FormData(contactEnquiryForm);
        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(formData).toString()
        });
        if (!response.ok) throw new Error(`Form submission failed with ${response.status}`);
        contactEnquiryForm.reset();
        if (status) status.textContent = 'Thank you. Your enquiry has been sent successfully.';
      } catch (error) {
        if (status) status.textContent = 'We could not send your enquiry. Please email sales@fosemcontrols.com instead.';
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.removeAttribute('aria-busy');
        }
      }
    });
  }

  /* --- 3D Rotating Earth Canvas Loop --- */
  const initGlobeCanvas = () => {
    const canvas = document.querySelector('.globe-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Scale for high-DPI Retina screens
    const width = 220;
    const height = 220;
    canvas.width = width * 2;
    canvas.height = height * 2;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    
    const scale = 2;
    const cx = 100;
    const cy = 100;
    const R = 92;
    
    // Camera settings (tilted by 8 degrees)
    const phi_0 = 8 * Math.PI / 180;
    const cosP = Math.cos(phi_0);
    const sinP = Math.sin(phi_0);
    
    // Reference database
    const data = window.fosemGlobeData;
    if (!data || !data.particles || !data.nodes) return;
    
    // Rotation state
    let theta = 0;
    let globeFrameId = null;
    let globeIsVisible = false;
    const reduceGlobeMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    // active Ripples (waves expanding on laser impact)
    const activeRipples = [];
    
    // Bouncing Beams (45 active laser travelers constantly bouncing between connected nodes)
    const activeBeams = [];
    const beamCount = 45;
    
    for (let i = 0; i < beamCount; i++) {
      // Pick a random starting node
      const startNode = data.nodes[Math.floor(Math.random() * data.nodes.length)];
      // Find neighbors
      const connected = data.links.filter(l => l.id1 === startNode.id || l.id2 === startNode.id);
      let targetNode = null;
      let activeLink = null;
      
      if (connected.length > 0) {
        activeLink = connected[Math.floor(Math.random() * connected.length)];
        const nextId = activeLink.id1 === startNode.id ? activeLink.id2 : activeLink.id1;
        targetNode = data.nodes.find(n => n.id === nextId);
      } else {
        targetNode = data.nodes[Math.floor(Math.random() * data.nodes.length)];
      }
      
      activeBeams.push({
        currentNode: startNode,
        targetNode: targetNode,
        link: activeLink,
        lastNodeId: startNode.id,
        progress: Math.random(),
        speed: 0.007 + Math.random() * 0.007
      });
    }
    
    // 3D coordinate rotation & projection helper
    const project = (x_l, y_l, z_l) => {
      // Y-axis rotation (spin)
      const xRot = x_l * Math.cos(theta) - z_l * Math.sin(theta);
      const zRot = x_l * Math.sin(theta) + z_l * Math.cos(theta);
      const y_temp = y_l;
      
      // X-axis tilt (pitch)
      const y3d = cosP * y_temp - sinP * zRot;
      const z3d = sinP * y_temp + cosP * zRot;
      
      const px = cx + xRot;
      const py = cy - y3d;
      return { px, py, z3d };
    };
    
    // Render loop
    const render = () => {
      globeFrameId = null;
      // Increment rotation
      theta += 0.0022;
      if (theta > 2 * Math.PI) theta -= 2 * Math.PI;
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // 1. Draw Latitudes (14 curves)
      ctx.strokeStyle = 'rgba(120, 200, 255, 0.16)';
      ctx.lineWidth = 0.8 * scale;
      const latitudes = [-72, -60, -48, -36, -24, -12, 0, 12, 24, 36, 48, 60, 72];
      latitudes.forEach(latDeg => {
        const lat = latDeg * Math.PI / 180;
        const r_lat = R * Math.cos(lat);
        const y_lat = R * Math.sin(lat);
        
        ctx.beginPath();
        let first = true;
        for (let deg = 0; deg <= 360; deg += 6) {
          const theta_pt = deg * Math.PI / 180;
          const x_l = r_lat * Math.sin(theta_pt);
          const z_l = r_lat * Math.cos(theta_pt);
          
          const pt = project(x_l, y_lat, z_l);
          if (pt.z3d >= -10) {
            if (first) {
              ctx.moveTo(pt.px * scale, pt.py * scale);
              first = false;
            } else {
              ctx.lineTo(pt.px * scale, pt.py * scale);
            }
          } else {
            first = true;
          }
        }
        ctx.stroke();
      });
      
      // 2. Draw Longitudes (20 curves)
      for (let i = 0; i < 20; i++) {
        const lonDeg = (i * 18);
        const lon = lonDeg * Math.PI / 180;
        
        ctx.beginPath();
        let first = true;
        for (let latDeg = -85; latDeg <= 85; latDeg += 5) {
          const lat = latDeg * Math.PI / 180;
          const x_l = R * Math.cos(lat) * Math.sin(lon);
          const y_l = R * Math.sin(lat);
          const z_l = R * Math.cos(lat) * Math.cos(lon);
          
          const pt = project(x_l, y_l, z_l);
          if (pt.z3d >= -10) {
            if (first) {
              ctx.moveTo(pt.px * scale, pt.py * scale);
              first = false;
            } else {
              ctx.lineTo(pt.px * scale, pt.py * scale);
            }
          } else {
            first = true;
          }
        }
        ctx.stroke();
      }
      
      // 3. Draw Continent Particles (32,896 coordinates rendered at 60fps using rects)
      const len = data.particles.length;
      for (let i = 0; i < len; i += 3) {
        const px_val = data.particles[i];
        const py_val = data.particles[i+1];
        const pz_val = data.particles[i+2];
        
        const pt = project(px_val, py_val, pz_val);
        if (pt.z3d >= -5) {
          // Sharp spherical contrast depth-fade
          let alpha = pt.z3d / R;
          if (alpha < 0) alpha = 0;
          if (alpha > 1) alpha = 1;
          alpha = Math.pow(alpha, 3); // cubic falloff for deep volumetric feel
          
          ctx.fillStyle = `rgba(142, 216, 255, ${alpha * 0.85})`;
          // Draw rect for maximum raw drawing performance at 60fps
          ctx.fillRect(pt.px * scale - 0.45 * scale, pt.py * scale - 0.45 * scale, 0.9 * scale, 0.9 * scale);
        }
      }
      
      // 4. Draw Connection Links (Subtle background paths)
      data.links.forEach(link => {
        const n1 = data.nodes.find(n => n.id === link.id1);
        const n2 = data.nodes.find(n => n.id === link.id2);
        if (!n1 || !n2) return;
        
        const xm = (n1.x + n2.x) / 2;
        const ym = (n1.y + n2.y) / 2;
        const zm = (n1.z + n2.z) / 2;
        let length_mid = Math.sqrt(xm*xm + ym*ym + zm*zm);
        if (length_mid < 1) length_mid = 1;
        
        const factor = (156 / length_mid) - 1;
        const xc = xm + xm * factor;
        const yc = ym + ym * factor;
        const zc = zm + zm * factor;
        
        const ptCtrl = project(xc, yc, zc);
        
        // Midpoint depth visibility determines base opacity
        let alpha = (ptCtrl.z3d + R) / (2 * R);
        if (alpha < 0) alpha = 0;
        if (alpha > 1) alpha = 1;
        
        if (alpha > 0.05) {
          ctx.strokeStyle = `rgba(142, 216, 255, ${alpha * 0.12})`;
          ctx.lineWidth = 0.5 * scale;
          ctx.beginPath();
          
          const steps = 15;
          let first = true;
          for (let k = 0; k <= steps; k++) {
            const t = k / steps;
            const x_t = (1-t)*(1-t)*n1.x + 2*(1-t)*t*xc + t*t*n2.x;
            const y_t = (1-t)*(1-t)*n1.y + 2*(1-t)*t*yc + t*t*n2.y;
            const z_t = (1-t)*(1-t)*n1.z + 2*(1-t)*t*zc + t*t*n2.z;
            
            const pt = project(x_t, y_t, z_t);
            if (pt.z3d >= -15) { // Visible threshold slightly behind horizon
              if (first) {
                ctx.moveTo(pt.px * scale, pt.py * scale);
                first = false;
              } else {
                ctx.lineTo(pt.px * scale, pt.py * scale);
              }
            } else {
              first = true; // Break path when it goes behind the globe
            }
          }
          ctx.stroke();
        }
      });
      
      // 5. Draw Active Bouncing Beams (Lasers)
      activeBeams.forEach(beam => {
        // Increment progress
        beam.progress += beam.speed;
        if (beam.progress >= 1.0) {
          // Landing node reached! Trigger ripple
          activeRipples.push({
            x: beam.targetNode.x,
            y: beam.targetNode.y,
            z: beam.targetNode.z,
            progress: 0,
            speed: 0.08 // Faster, more punchy impact ripple
          });
          
          const prevId = beam.lastNodeId;
          beam.lastNodeId = beam.currentNode.id;
          beam.currentNode = beam.targetNode;
          
          // Find neighbors
          const connected = data.links.filter(l => l.id1 === beam.currentNode.id || l.id2 === beam.currentNode.id);
          
          // Exclude backtrack path AND avoid traffic (links currently targeted by other active beams)
          let choices = connected.filter(l => {
            const destId = l.id1 === beam.currentNode.id ? l.id2 : l.id1;
            if (destId === prevId) return false;
            
            // Avoid traffic: check if another beam is already heading to this target node
            const isTargeted = activeBeams.some(b => b !== beam && b.targetNode && b.targetNode.id === destId);
            return !isTargeted;
          });
          
          // Fallback 1: If all paths are targeted, just exclude backtracking
          if (choices.length === 0) {
            choices = connected.filter(l => {
              const destId = l.id1 === beam.currentNode.id ? l.id2 : l.id1;
              return destId !== prevId;
            });
          }
          
          // Fallback 2: Choose any choice if blocked completely
          if (choices.length === 0 && connected.length > 0) {
            choices = connected;
          }
          
          if (choices.length > 0) {
            beam.link = choices[Math.floor(Math.random() * choices.length)];
            const nextId = beam.link.id1 === beam.currentNode.id ? beam.link.id2 : beam.link.id1;
            beam.targetNode = data.nodes.find(n => n.id === nextId);
          } else {
            // Safe fallback to random land node
            beam.targetNode = data.nodes[Math.floor(Math.random() * data.nodes.length)];
            beam.link = null;
          }
          
          beam.progress = 0;
          beam.speed = 0.005 + Math.random() * 0.005; // Smooth travel speed
        }
        
        const n1 = beam.currentNode;
        const n2 = beam.targetNode;
        if (!n1 || !n2) return;
        
        // Calculate control point for 3D Arc (peaks strictly hover outside the globe body)
        const xm = (n1.x + n2.x) / 2;
        const ym = (n1.y + n2.y) / 2;
        const zm = (n1.z + n2.z) / 2;
        let length_mid = Math.sqrt(xm*xm + ym*ym + zm*zm);
        if (length_mid < 1) length_mid = 1;
        
        const factor = (156 / length_mid) - 1;
        const xc = xm + xm * factor;
        const yc = ym + ym * factor;
        const zc = zm + zm * factor;
        
        const ptCtrl = project(xc, yc, zc);
        
        // Midpoint depth visibility determines base opacity
        let alpha = (ptCtrl.z3d + R) / (2 * R);
        if (alpha < 0) alpha = 0;
        if (alpha > 1) alpha = 1;
        
        if (alpha > 0.05) {
          // Draw the flowing arc line smoothly with no glow, just a solid clean bold colored segment (5x longer)
          const steps = 25; // More steps for smooth long curve
          const startT = Math.max(0, beam.progress - 0.72); // 5x longer flowing path (72% of link length)
          const endT = Math.min(1.0, beam.progress);
          
          ctx.beginPath();
          let first = true;
          for (let k = 0; k <= steps; k++) {
            const t = startT + (endT - startT) * (k / steps);
            const x_t = (1-t)*(1-t)*n1.x + 2*(1-t)*t*xc + t*t*n2.x;
            const y_t = (1-t)*(1-t)*n1.y + 2*(1-t)*t*yc + t*t*n2.y;
            const z_t = (1-t)*(1-t)*n1.z + 2*(1-t)*t*zc + t*t*n2.z;
            
            const pt = project(x_t, y_t, z_t);
            if (pt.z3d >= -15) {
              if (first) {
                ctx.moveTo(pt.px * scale, pt.py * scale);
                first = false;
              } else {
                ctx.lineTo(pt.px * scale, pt.py * scale);
              }
            } else {
              first = true; // Break path when it goes behind the globe
            }
          }
          ctx.strokeStyle = `rgba(160, 225, 255, ${alpha * 0.95})`;
          ctx.lineWidth = 2.4 * scale; // Increased thickness (bolder visual presence)
          ctx.lineCap = 'round';
          ctx.stroke();
          
          // Add a subtle white hot-core segment on top of it for visual punch!
          ctx.beginPath();
          first = true;
          for (let k = 3; k <= steps - 3; k++) { // tapered white core
            const t = startT + (endT - startT) * (k / steps);
            const x_t = (1-t)*(1-t)*n1.x + 2*(1-t)*t*xc + t*t*n2.x;
            const y_t = (1-t)*(1-t)*n1.y + 2*(1-t)*t*yc + t*t*n2.y;
            const z_t = (1-t)*(1-t)*n1.z + 2*(1-t)*t*zc + t*t*n2.z;
            
            const pt = project(x_t, y_t, z_t);
            if (pt.z3d >= -15) {
              if (first) {
                ctx.moveTo(pt.px * scale, pt.py * scale);
                first = false;
              } else {
                ctx.lineTo(pt.px * scale, pt.py * scale);
              }
            } else {
              first = true; // Break path when it goes behind the globe
            }
          }
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
          ctx.lineWidth = 1.1 * scale; // Increased white core thickness
          ctx.stroke();
        }
      });
      
      // 6. Draw active expanding ripples (impact rings)
      for (let i = activeRipples.length - 1; i >= 0; i--) {
        const rip = activeRipples[i];
        rip.progress += rip.speed;
        if (rip.progress >= 1.0) {
          activeRipples.splice(i, 1);
          continue;
        }
        
        const pt = project(rip.x, rip.y, rip.z);
        if (pt.z3d >= 0) {
          let alpha = pt.z3d / R;
          if (alpha < 0) alpha = 0;
          const opacity = (1.0 - rip.progress) * alpha;
          const radius = (2 + rip.progress * 12) * scale;
          
          ctx.strokeStyle = `rgba(160, 225, 255, ${opacity * 0.6})`;
          ctx.lineWidth = 0.8 * scale;
          ctx.beginPath();
          ctx.arc(pt.px * scale, pt.py * scale, radius, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      
      // 7. Draw Nodes (Tiny ring dots ON the globe)
      data.nodes.forEach(node => {
        const pt = project(node.x, node.y, node.z);
        if (pt.z3d >= -5) {
          let alpha = pt.z3d / R;
          if (alpha < 0) alpha = 0;
          if (alpha > 1) alpha = 1;
          
          // Draw base landing ring
          ctx.strokeStyle = `rgba(160, 225, 255, ${alpha * 0.75})`;
          ctx.lineWidth = 0.8 * scale;
          ctx.beginPath();
          ctx.arc(pt.px * scale, pt.py * scale, 2.2 * scale, 0, 2 * Math.PI);
          ctx.stroke();
          
          // Draw inner center dot
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
          ctx.beginPath();
          ctx.arc(pt.px * scale, pt.py * scale, 0.8 * scale, 0, 2 * Math.PI);
          ctx.fill();
        }
      });
      
      if (globeIsVisible && !document.hidden && !reduceGlobeMotion.matches) {
        globeFrameId = requestAnimationFrame(render);
      }
    };

    const startGlobe = () => {
      if (!globeIsVisible || document.hidden || globeFrameId !== null) return;
      globeFrameId = requestAnimationFrame(render);
    };

    const globeObserver = new IntersectionObserver(([entry]) => {
      globeIsVisible = entry.isIntersecting;
      if (!globeIsVisible && globeFrameId !== null) {
        cancelAnimationFrame(globeFrameId);
        globeFrameId = null;
      } else if (globeIsVisible) {
        startGlobe();
      }
    }, { rootMargin: '120px 0px', threshold: 0.01 });

    globeObserver.observe(canvas);
    document.addEventListener('visibilitychange', startGlobe);
    reduceGlobeMotion.addEventListener?.('change', () => {
      if (reduceGlobeMotion.matches && globeFrameId !== null) {
        cancelAnimationFrame(globeFrameId);
        globeFrameId = null;
        render();
      } else {
        startGlobe();
      }
    });
  };
  
  initGlobeCanvas();
});
