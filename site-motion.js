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
      if (!smallScreen.matches && focusOnButton) nav.querySelector('a')?.focus();
    };

    menu.addEventListener('click', () => {
      const open = !header.hasAttribute('data-menu-open');
      setOpen(open);
      if (open) nav.querySelector('a')?.focus();
    });
    header.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.hasAttribute('data-menu-open')) {
        setOpen(false);
        menu.focus();
      }
    });
    smallScreen.addEventListener('change', syncMenu);
    syncMenu();
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const inFlight = new Set();
  const animateOnScroll = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      observer.unobserve(element);
      if (reducedMotion.matches || element.matches(':focus-within') || element.closest(':target')) continue;
      const siblings = Array.from(element.parentElement.children);
      const order = Math.min(siblings.indexOf(element), 4);
      const animation = element.animate(
        [{ opacity: 0.38, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 520, delay: order * 42, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' },
      );
      inFlight.add(animation);
      const stopAnimation = () => animation.finish();
      element.addEventListener('focusin', stopAnimation, { once: true });
      const cleanUp = () => {
        inFlight.delete(animation);
        element.removeEventListener('focusin', stopAnimation);
      };
      animation.addEventListener('finish', cleanUp, { once: true });
      animation.addEventListener('cancel', cleanUp, { once: true });
    }
  }, { threshold: 0.12 });

  document.querySelectorAll(`main :is(.section-intro, .section-title, .service-card, .service-detail,
    .handover-media, .handover-copy, .aud-card, .step, .move-box, .include-box, .faq-cat, .contact-sidebar)`)
    .forEach((element) => {
      if (element.getBoundingClientRect().top >= window.innerHeight) animateOnScroll.observe(element);
    });
  reducedMotion.addEventListener('change', (event) => {
    if (!event.matches) return;
    animateOnScroll.disconnect();
    for (const animation of inFlight) animation.cancel();
  });
})();
