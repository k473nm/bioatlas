// BioAtlas UX layer: shared behavior for every page.
// It only adds things (header state, tab bar, progress, reveal), so nothing existing is replaced.
// It also loads the deep anatomy data, bio-enhance and page specific enhancements.

(() => {
  const page = location.pathname.split('/').pop() || 'index.html';
  const header = document.querySelector('.site-header');

  /* ---------- Load deep data + enhancements ---------- */
  if (!window.__bioBoot) {
    window.__bioBoot = true;
    if (!document.querySelector('link[href*="bio-enhance.css"]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'assets/css/bio-enhance.css?v=1';
      document.head.append(css);
    }
    const load = (src) => new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = resolve;
      s.onerror = resolve;
      document.head.append(s);
    });
    (async () => {
      if (!window.BIO_DATA) await load('assets/js/bio-data.js?v=1');
      if (!window.BIO_DATA || !window.BIO_DATA.structures || !window.BIO_DATA.structures.skull) await load('assets/js/bio-data2.js?v=1');
      try {
        const S = window.BIO_DATA.structures;
        if (S.teeth) S.teeth.d = S.teeth.d.replace(/membantu/g, 'کمک به');
        if (S.hip) S.hip.s = S.hip.s.replace(/گلوتئال/g, 'سرینی');
      } catch (e) { /* ignore */ }
      if (!window.BIO_ORGANS) await load('assets/js/bio-organs.js?v=1');
      if (!window.BioEnhance) await load('assets/js/bio-enhance.js?v=1');
      if (page === 'atlas.html') {
        await load('assets/js/atlas-organs-boot.js?v=1');
        if (!document.querySelector('script[src*="atlas-enhance.js"]')) await load('assets/js/atlas-enhance.js?v=1');
      }
    })();
  }

  /* Reading progress bar */
  const bar = document.createElement('div');
  bar.className = 'bio-progress';
  document.body.append(bar);

  /* Back to top */
  const top = document.createElement('button');
  top.type = 'button';
  top.className = 'bio-top';
  top.setAttribute('aria-label', 'بازگشت به بالا');
  top.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg>';
  top.addEventListener('click', () => window.scrollTo({ top: 0 }));
  document.body.append(top);

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      header?.classList.toggle('is-scrolled', y > 8);
      top.classList.toggle('show', y > 600);
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Highlight the current page in the header menu */
  document.querySelectorAll('.main-nav a').forEach((link) => {
    const target = (link.getAttribute('href') || '').split('#')[0] || 'index.html';
    link.classList.toggle('ux-active', target === page && !link.getAttribute('href').includes('#'));
  });

  /* Tab bar for phones */
  const icon = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
  const TABS = [
    ['index.html', 'خانه', icon('<path d="M3 11 12 3l9 8M5 9.5V21h14V9.5M10 21v-6h4v6"/>')],
    ['anatomy.html', 'آناتومی', icon('<circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M8 11l4-1 4 1M9 21l3-6 3 6"/>')],
    ['skeleton.html', 'اسکلت', icon('<path d="M7 7a2 2 0 1 1 3-1.7L18 13.5a2 2 0 1 1 1.7 3 2 2 0 1 1-3 1.7L8.5 10A2 2 0 1 1 7 7z"/>')],
    ['atlas.html', 'اطلس', icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 14 0 18M12 3c-3 3-3 14 0 18"/>')]
  ];

  const tabs = document.createElement('nav');
  tabs.className = 'bio-tabbar';
  tabs.setAttribute('aria-label', 'دسترسی سریع');
  tabs.innerHTML = TABS.map(([href, label, svg]) =>
    `<a href="${href}" class="${href === page ? 'on' : ''}"${href === page ? ' aria-current="page"' : ''}>${svg}<span>${label}</span></a>`
  ).join('');
  document.body.append(tabs);

  /* Soft entrance for cards as they scroll into view */
  const targets = document.querySelectorAll('.explore-card, .method-steps article, .layer-option, .home-intro, .section-heading, .viewer-panel');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('ux-in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    targets.forEach((el, i) => {
      el.classList.add('ux-reveal');
      el.style.transitionDelay = `${Math.min(i % 4, 3) * 60}ms`;
      observer.observe(el);
    });
  }
})();
