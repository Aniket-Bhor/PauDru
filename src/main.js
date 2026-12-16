import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { initNavbar } from './sections/navbar.js';
import { initHero } from './sections/hero.js';
import { initServices } from './sections/services.js';
import { initPortfolio } from './sections/portfolio.js';
import { initReviews } from './sections/reviews.js';
import { initStats } from './sections/stats.js';
import { initCTA } from './sections/cta.js';
import { initFooter } from './sections/footer.js';
import { initPopupsAndWhatsApp, openContactModal } from './sections/popups.js';

gsap.registerPlugin(ScrollTrigger);

function applyTheme(theme = {}) {
  const root = document.documentElement;
  if (theme.gold) root.style.setProperty('--color-gold', theme.gold);
  if (theme.black) root.style.setProperty('--color-black', theme.black);
  if (theme.cream) root.style.setProperty('--color-cream', theme.cream);
  if (theme.white) root.style.setProperty('--color-white', theme.white);
  if (theme.muted) root.style.setProperty('--color-muted', theme.muted);
  if (theme.headingFont) {
    root.style.setProperty('--font-heading', `"${theme.headingFont}", system-ui, -apple-system, sans-serif`);
  }
  if (theme.bodyFont) {
    root.style.setProperty('--font-body', `"${theme.bodyFont}", system-ui, -apple-system, sans-serif`);
  }
}

function applySiteSettings(settings = {}) {
  if (settings.pageTitle) document.title = settings.pageTitle;
  const metaDesc = document.getElementById('site-description');
  if (metaDesc && typeof settings.metaDescription === 'string') {
    metaDesc.setAttribute('content', settings.metaDescription);
  }
  const favicon = document.getElementById('site-favicon');
  if (favicon && settings.favicon) {
    favicon.setAttribute('href', settings.favicon);
  }
}

function reorderSections(order = []) {
  const main = document.getElementById('main-sections');
  if (!main || !Array.isArray(order)) return;
  const valid = ['hero', 'services', 'portfolio', 'reviews', 'stats', 'cta'];
  const finalOrder = [...order.filter((id) => valid.includes(id))];
  valid.forEach((id) => {
    if (!finalOrder.includes(id)) finalOrder.push(id);
  });
  finalOrder.forEach((id) => {
    const el = document.getElementById(id);
    if (el) main.appendChild(el);
  });
}

async function bootstrap() {
  const res = await fetch('/api/content', { cache: 'no-store' });
  const content = await res.json();

  applyTheme(content.theme);
  applySiteSettings(content.settings);
  reorderSections(content.sectionOrder);

  const systemReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = content.effects || {};
  const animationsEnabled = !systemReduced && fx.allAnimations !== false;
  const ctx = {
    reducedMotion: !animationsEnabled,
    effects: {
      lightSweep: animationsEnabled && fx.lightSweep !== false,
      parallax: animationsEnabled && fx.parallax !== false,
      particles: animationsEnabled && fx.particles !== false,
      stars: animationsEnabled && fx.stars !== false,
      smokeSteam: animationsEnabled && fx.smokeSteam !== false,
      clouds: animationsEnabled && fx.clouds !== false,
      sparkleTrail: animationsEnabled && fx.sparkleTrail !== false,
    },
    theme: content.theme || {},
    settings: content.settings || {},
  };

  let lenis = null;
  if (!ctx.reducedMotion) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  initNavbar(content.navbar, ctx);
  initHero(content.hero, ctx);
  initServices(content.services, ctx);
  initPortfolio(content.portfolio, ctx);
  initReviews(content.reviews, ctx);
  initStats(content.stats, ctx);
  initCTA(content.cta, ctx);
  initFooter(content.footer, ctx, content.cta?.socials);
  initPopupsAndWhatsApp(content.settings);

  // Reveal main without FOUC / layout jump
  const main = document.getElementById('main-sections');
  if (main) main.classList.remove('opacity-0');

  // Wire anchor links + #contact popup triggers
  document.querySelectorAll('a[href^="#"], a[href^="mailto:"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId) return;
      if (targetId === '#contact' || anchor.hasAttribute('data-open-contact')) {
        e.preventDefault();
        openContactModal();
        return;
      }
      if (targetId === '#' || !targetId.startsWith('#')) return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl || targetEl.classList.contains('hidden')) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(targetEl, { offset: 0 });
      } else {
        targetEl.scrollIntoView({ behavior: 'auto' });
      }
    });
  });

  ScrollTrigger.refresh();
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  if ('EventSource' in window) {
    const es = new EventSource('/api/events');
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'reload') window.location.reload();
      } catch {
        // ignore
      }
    };
    es.onerror = () => es.close();
  }

  if ('BroadcastChannel' in window) {
    const bc = new BroadcastChannel('paudru_reload');
    bc.onmessage = (event) => {
      if (event.data?.type === 'reload') window.location.reload();
    };
  }
}

bootstrap();
