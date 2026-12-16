import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { esc, hasText } from '../utils/dom.js';

function getServiceIcon(type) {
  switch (type) {
    case 'camera':
      return `<svg class="service-svg w-11 h-11" viewBox="0 0 48 48" fill="none" stroke="var(--color-gold)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect class="svg-draw" x="6" y="14" width="36" height="24" rx="4" />
        <path class="svg-draw" d="M16 14L19 9H29L32 14" />
        <circle class="svg-draw" cx="24" cy="26" r="7" />
        <circle cx="35" cy="20" r="1.5" fill="var(--color-gold)" stroke="none" />
      </svg>`;
    case 'pen':
      return `<svg class="service-svg w-11 h-11" viewBox="0 0 48 48" fill="none" stroke="var(--color-gold)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path class="svg-draw" d="M12 36L20 12L36 28L12 36Z" />
        <path class="svg-draw-dotted" stroke-dasharray="3 4" d="M8 40C16 40 24 38 40 26" />
        <circle cx="23" cy="25" r="2" fill="var(--color-gold)" stroke="none" />
      </svg>`;
    case 'chart':
      return `<svg class="service-svg w-11 h-11" viewBox="0 0 48 48" fill="none" stroke="var(--color-gold)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect class="svg-bar" x="8" y="28" width="6" height="12" rx="1.5" />
        <rect class="svg-bar" x="18" y="21" width="6" height="19" rx="1.5" />
        <rect class="svg-bar" x="28" y="14" width="6" height="26" rx="1.5" />
        <path class="svg-rise-arrow" d="M10 19L21 11L29 15L40 7M40 7H33M40 7V14" />
      </svg>`;
    case 'clapper':
      return `<svg class="service-svg w-11 h-11" viewBox="0 0 48 48" fill="none" stroke="var(--color-gold)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect class="svg-draw" x="7" y="16" width="34" height="24" rx="3" />
        <path class="svg-draw" d="M7 16L14 8L41 12L34 16" />
        <path class="svg-draw" d="M16 10L20 16M26 11L30 16" />
        <polygon class="svg-draw" points="21,23 30,28 21,33" />
      </svg>`;
    case 'megaphone':
    default:
      return `<svg class="service-svg svg-megaphone w-11 h-11" viewBox="0 0 48 48" fill="none" stroke="var(--color-gold)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path class="svg-draw" d="M10 21V29L28 35V15L10 21Z" />
        <path class="svg-draw" d="M28 15L37 11V39L28 35" />
        <path class="svg-draw" d="M14 30L17 40H22L19 32" />
        <path class="svg-draw" d="M41 19C43 21 43 29 41 31" />
      </svg>`;
  }
}

export function initServices(data = {}, ctx = {}) {
  const section = document.getElementById('services');
  if (!section) return;

  if (data.visible === false) {
    section.classList.add('hidden');
    section.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  section.style.backgroundColor = 'var(--color-cream)';
  section.style.color = 'var(--color-black)';

  const items = Array.isArray(data.items)
    ? data.items.filter((i) => hasText(i.title) || hasText(i.subtitle) || hasText(i.image))
    : [];
  const hasLabel = hasText(data.label);
  const hasHeading = hasText(data.heading) || hasText(data.goldWord);
  const hasDesc = hasText(data.description);
  const hasCta = hasText(data.ctaText);

  section.innerHTML = `
    <div class="container-paudru relative z-10">
      <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
        <div>
          ${
            hasLabel
              ? `<div class="section-label mb-4" style="color: var(--color-gold)">
                  <span class="section-label-line"></span>
                  <span>${esc(data.label)}</span>
                </div>`
              : ''
          }
          ${
            hasHeading
              ? `<h2 class="services-heading heading-tight text-4xl sm:text-5xl md:text-[52px]">
                  ${esc(data.heading)} <span style="color: var(--color-gold)">${esc(data.goldWord)}</span>
                </h2>`
              : ''
          }
          ${
            hasDesc
              ? `<p class="services-subtext mt-4 text-base sm:text-lg max-w-xl transition-colors duration-500" style="color: var(--color-muted)">
                  ${esc(data.description)}
                </p>`
              : ''
          }
        </div>

        ${
          hasCta
            ? `<a href="${esc(data.ctaLink || '#portfolio')}" class="btn-pill btn-outline-gold services-cta-btn self-start lg:self-auto px-6 py-3 text-sm transition-colors duration-500" style="color: var(--color-black)">
                <span>${esc(data.ctaText)}</span>
                <span class="arrow-icon" aria-hidden="true">→</span>
              </a>`
            : ''
        }
      </div>

      ${
        items.length > 0
          ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              ${items
                .map(
                  (item) => `
                <article class="service-card relative overflow-hidden bg-white border border-black/10 p-6 flex flex-col justify-between min-h-[250px] shadow-sm">
                  ${
                    hasText(item.image)
                      ? `<img
                          src="${esc(item.image)}"
                          alt=""
                          loading="lazy"
                          class="service-bg-photo absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-700 pointer-events-none"
                        />`
                      : ''
                  }
                  <div class="relative z-10">
                    <div class="w-14 h-14 rounded-xl bg-black/5 flex items-center justify-center mb-6 service-icon-wrap transition-colors duration-500">
                      ${getServiceIcon(item.iconType)}
                    </div>
                    ${hasText(item.title) ? `<h3 class="text-lg font-bold leading-snug mb-2">${esc(item.title)}</h3>` : ''}
                  </div>
                  ${
                    hasText(item.subtitle)
                      ? `<p class="service-subtitle relative z-10 text-sm font-medium transition-all duration-500" style="color: var(--color-muted)">
                          ${esc(item.subtitle)}
                        </p>`
                      : ''
                  }
                </article>
              `
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
  `;

  const cards = section.querySelectorAll('.service-card');
  const subtext = section.querySelector('.services-subtext');
  const ctaBtn = section.querySelector('.services-cta-btn');
  const iconWraps = section.querySelectorAll('.service-icon-wrap');

  if (ctx.reducedMotion) {
    section.style.backgroundColor = 'var(--color-black)';
    section.style.color = 'var(--color-white)';
    cards.forEach((c) => c.classList.add('is-dark-active'));
    return;
  }

  ScrollTrigger.create({
    trigger: section,
    start: 'top 45%',
    end: 'bottom 20%',
    onEnter: () => {
      section.style.backgroundColor = 'var(--color-black)';
      section.style.color = 'var(--color-white)';
      if (subtext) subtext.style.color = 'color-mix(in srgb, var(--color-white) 72%, transparent)';
      if (ctaBtn) ctaBtn.style.color = 'var(--color-white)';
      cards.forEach((c) => c.classList.add('is-dark-active'));
      iconWraps.forEach((w) => {
        w.style.backgroundColor = 'color-mix(in srgb, var(--color-gold) 12%, transparent)';
        w.style.boxShadow = '0 0 20px color-mix(in srgb, var(--color-gold) 22%, transparent)';
      });
    },
    onLeaveBack: () => {
      section.style.backgroundColor = 'var(--color-cream)';
      section.style.color = 'var(--color-black)';
      if (subtext) subtext.style.color = 'var(--color-muted)';
      if (ctaBtn) ctaBtn.style.color = 'var(--color-black)';
      cards.forEach((c) => c.classList.remove('is-dark-active'));
      iconWraps.forEach((w) => {
        w.style.backgroundColor = 'rgba(13,11,9,0.05)';
        w.style.boxShadow = 'none';
      });
    },
  });

  if (cards.length) {
    gsap.from(cards, {
      y: 40,
      opacity: 0,
      duration: 0.75,
      stagger: 0.1,
      ease: 'power3.out',
      scrollTrigger: { trigger: section, start: 'top 72%', once: true },
    });
  }

  const drawPaths = section.querySelectorAll('.svg-draw');
  drawPaths.forEach((p) => {
    if (typeof p.getTotalLength === 'function') {
      const len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    }
  });
  const bars = section.querySelectorAll('.svg-bar');
  gsap.set(bars, { scaleY: 0, transformOrigin: 'bottom center' });
  const riseArrow = section.querySelector('.svg-rise-arrow');
  if (riseArrow && typeof riseArrow.getTotalLength === 'function') {
    const len = riseArrow.getTotalLength();
    gsap.set(riseArrow, { strokeDasharray: len, strokeDashoffset: len });
  }

  ScrollTrigger.create({
    trigger: section,
    start: 'top 55%',
    once: true,
    onEnter: () => {
      if (drawPaths.length) gsap.to(drawPaths, { strokeDashoffset: 0, duration: 1.1, stagger: 0.04, ease: 'power3.out' });
      if (bars.length) gsap.to(bars, { scaleY: 1, duration: 0.65, stagger: 0.12, ease: 'power3.out' });
      if (riseArrow) gsap.to(riseArrow, { strokeDashoffset: 0, duration: 0.85, delay: 0.25, ease: 'power3.out' });
      const meg = section.querySelectorAll('.svg-megaphone');
      if (meg.length) {
        gsap.fromTo(meg, { rotation: -6 }, { rotation: 6, duration: 0.14, repeat: 5, yoyo: true, ease: 'sine.inOut', clearProps: 'rotation' });
      }
    },
  });
}
