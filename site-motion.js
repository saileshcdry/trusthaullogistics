/* Enhancement only: navigation and content are visible if this script cannot load. */
(() => {
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#site-navigation');
  const header = document.querySelector('.header-inner');
  const smallScreen = window.matchMedia('(max-width: 820px)');

  if (menu && nav && header) {
    const setOpen = (open) => {
      header.toggleAttribute('data-menu-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    };
    const syncMenu = () => {
      const focusInMenu = nav.contains(document.activeElement);
      const focusOnButton = document.activeElement === menu;
      menu.hidden = !smallScreen.matches;
      header.toggleAttribute('data-menu-ready', smallScreen.matches);
      setOpen(smallScreen.matches && focusInMenu);
      if (!smallScreen.matches && focusOnButton) nav.querySelector('a')?.focus({ preventScroll: true });
    };

    menu.addEventListener('click', () => {
      const open = !header.hasAttribute('data-menu-open');
      setOpen(open);
      if (open) nav.querySelector('a')?.focus({ preventScroll: true });
    });
    header.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.hasAttribute('data-menu-open')) {
        setOpen(false);
        menu.focus({ preventScroll: true });
      }
    });
    smallScreen.addEventListener('change', syncMenu);
    syncMenu();
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const progress = document.querySelector('.reading-progress');
  let frame = 0;
  const paintProgress = () => {
    frame = 0;
    if (!progress || reducedMotion.matches) return;
    const root = document.scrollingElement;
    const distance = root.scrollHeight - root.clientHeight;
    const fraction = distance > 0 ? Math.max(0, Math.min(1, root.scrollTop / distance)) : 0;
    progress.style.transform = `scaleX(${fraction})`;
  };
  const scheduleProgress = () => {
    if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(paintProgress);
  };

  if (progress) {
    window.addEventListener('scroll', scheduleProgress, { passive: true });
    window.addEventListener('resize', scheduleProgress);
    window.addEventListener('pageshow', scheduleProgress);
    scheduleProgress();
  }

  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const inFlight = new Set();
  const stagger = new Map();
  const elements = document.querySelectorAll(`
    main :is(.section-intro, .section-title, .section-sub, .trust-item, .service-card,
    .service-detail, .handover-media, .handover-copy, .aud-card, .step, .move-box,
    .include-box, .faq-cat > h2, .faq details, .contact-sidebar, .form-row,
    .form-section-label, .quote-form > .btn-primary, .route-table, .prose > h2,
    .prose > p, .cta-copy, .cta-band .btn-invert, .thanks-wrap > h1, .thanks-wrap > p),
    .site-footer .foot-col, .footer-bottom
  `);
  for (const element of elements) {
    const parent = element.parentElement;
    const index = stagger.get(parent) ?? 0;
    element.dataset.revealOrder = String(index % 4);
    stagger.set(parent, index + 1);
  }

  const animateOnScroll = new IntersectionObserver((entries, observer) => {
    for (const { isIntersecting, target: element } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(element);
      if (reducedMotion.matches || element.matches(':focus-within, :target')) continue;
      const lift = element.matches('.service-card, .step, .aud-card, .handover-media') ? 24 : 13;
      element.dataset.revealed = '';
      const animation = element.animate(
        [{ opacity: 0.18, transform: `translateY(${lift}px)` }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 620, delay: Number(element.dataset.revealOrder) * 55, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' },
      );
      inFlight.add(animation);
      const stopAnimation = () => animation.cancel();
      element.addEventListener('focusin', stopAnimation, { once: true });
      const cleanUp = () => {
        inFlight.delete(animation);
        element.removeEventListener('focusin', stopAnimation);
      };
      animation.addEventListener('finish', cleanUp, { once: true });
      animation.addEventListener('cancel', cleanUp, { once: true });
    }
  }, { threshold: 0.10 });

  const syncMotion = () => {
    if (reducedMotion.matches) {
      animateOnScroll.disconnect();
      for (const animation of inFlight) animation.cancel();
      return;
    }
    scheduleProgress();
    for (const element of elements) {
      if (!element.hasAttribute('data-revealed') && element.getBoundingClientRect().top >= innerHeight - 72) {
        animateOnScroll.observe(element);
      }
    }
  };
  reducedMotion.addEventListener('change', syncMotion);
  syncMotion();
})();
