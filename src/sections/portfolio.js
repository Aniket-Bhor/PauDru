import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { esc, hasText } from '../utils/dom.js';
import { openPortfolioModal } from './popups.js';

function renderTileFX(fx, smokeEnabled) {
  if (!smokeEnabled) return '';
  if (fx === 'perfume') {
    return `
      <div class="animate-smoke absolute bottom-16 left-1/4 w-44 h-44 rounded-full blur-2xl pointer-events-none" style="background-color: color-mix(in srgb, var(--color-gold) 15%, transparent)"></div>
      <div class="animate-smoke absolute bottom-24 right-1/4 w-36 h-36 rounded-full bg-amber-300/10 blur-xl pointer-events-none" style="animation-delay:1.8s"></div>
    `;
  }
  if (fx === 'billboard') {
    return `<div class="animate-billboard-glow absolute inset-x-10 top-6 h-1/2 rounded-full blur-2xl pointer-events-none" style="background-color: color-mix(in srgb, var(--color-gold) 20%, transparent)"></div>`;
  }
  if (fx === 'coffee') {
    return `<div class="animate-smoke absolute top-1/4 left-1/2 -translate-x-1/2 w-24 h-28 rounded-full bg-white/15 blur-xl pointer-events-none"></div>`;
  }
  if (fx === 'waveform') {
    return `
      <div class="absolute top-5 left-5 flex items-end gap-1 h-7 pointer-events-none" aria-hidden="true">
        ${[0.4, 0.9, 0.6, 1, 0.5, 0.85, 0.45]
          .map(
            (h, idx) =>
              `<span class="w-1 rounded-full origin-bottom" style="background-color: var(--color-gold); height:${Math.round(
                h * 24
              )}px; animation: waveBar 1.1s ease-in-out ${idx * 0.12}s infinite;"></span>`
          )
          .join('')}
      </div>
    `;
  }
  return '';
}

function renderCard(project, index, isFeatured, smokeEnabled) {
  const hasImg = hasText(project.image);
  const hasCat = hasText(project.category);
  const hasTitle = hasText(project.title);

  return `
    <article data-portfolio-idx="${index}" tabindex="0" role="button" aria-label="View ${esc(project.title || 'project')}"
      class="portfolio-card group relative overflow-hidden border border-white/10 ${
        isFeatured ? 'lg:row-span-2 min-h-[340px] sm:min-h-[380px] lg:min-h-[540px]' : 'min-h-[240px] lg:min-h-[258px]'
      } cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--color-gold)]" style="background-color: color-mix(in srgb, var(--color-black) 95%, white 5%)">
      ${
        hasImg
          ? `<img
              src="${esc(project.image)}"
              alt="${esc(project.title || '')}"
              loading="lazy"
              class="w-full h-full object-cover absolute inset-0"
            />`
          : ''
      }
      ${renderTileFX(project.fx, smokeEnabled)}
      <div class="absolute inset-0" style="background: linear-gradient(to top, var(--color-black), color-mix(in srgb, var(--color-black) 35%, transparent), transparent)"></div>

      <div class="relative z-10 h-full flex items-end justify-between p-6">
        <div>
          ${
            hasCat
              ? `<span class="inline-block text-xs font-semibold tracking-wider uppercase mb-1" style="color: var(--color-gold)">
                  ${esc(project.category)}
                </span>`
              : ''
          }
          ${
            hasTitle
              ? `<h3 class="text-xl sm:text-2xl font-bold leading-tight" style="color: var(--color-white)">
                  ${esc(project.title)}
                </h3>`
              : ''
          }
        </div>

        <span
          class="portfolio-arrow w-10 h-10 rounded-full border border-white/25 bg-black/40 backdrop-blur-sm flex items-center justify-center text-white text-lg shrink-0"
          aria-hidden="true"
        >
          ↗
        </span>
      </div>
    </article>
  `;
}

export function initPortfolio(data = {}, ctx = {}) {
  const section = document.getElementById('portfolio');
  if (!section) return;

  if (data.visible === false) {
    section.classList.add('hidden');
    section.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  section.style.backgroundColor = 'var(--color-black)';
  section.style.color = 'var(--color-white)';

  const items = Array.isArray(data.items)
    ? data.items.filter((i) => hasText(i.title) || hasText(i.category) || hasText(i.image))
    : [];
  const [featured, ...rest] = items;
  const hasLabel = hasText(data.label);
  const hasHeading = hasText(data.heading) || hasText(data.goldWord);
  const hasCta = hasText(data.ctaText);
  const ctaIsContact = !data.ctaLink || data.ctaLink === '#contact' || data.ctaLink === '#cta' || data.ctaLink.startsWith('mailto:');
  const smokeEnabled = ctx.effects?.smokeSteam !== false;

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
              ? `<h2 class="heading-tight text-4xl sm:text-5xl md:text-[52px]" style="color: var(--color-white)">
                  ${esc(data.heading)}
                  ${
                    hasText(data.goldWord)
                      ? `<span class="relative inline-block" style="color: var(--color-gold)">
                          ${esc(data.goldWord)}
                          <svg
                            class="absolute -bottom-2 left-0 w-full h-3 overflow-visible"
                            viewBox="0 0 140 12"
                            fill="none"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                          >
                            <path
                              id="portfolio-underline-path"
                              d="M2 9C40 3 95 2 138 8"
                              stroke="var(--color-gold)"
                              stroke-width="3"
                              stroke-linecap="round"
                            />
                          </svg>
                        </span>`
                      : ''
                  }
                </h2>`
              : ''
          }
        </div>

        ${
          hasCta
            ? `<a href="${esc(data.ctaLink || '#contact')}" ${ctaIsContact ? 'data-open-contact="true"' : ''} class="btn-pill btn-outline-gold self-start lg:self-auto px-6 py-3 text-sm">
                <span>${esc(data.ctaText)}</span>
                <span class="arrow-icon" aria-hidden="true">→</span>
              </a>`
            : ''
        }
      </div>

      ${
        items.length > 0
          ? `<div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
              ${
                featured
                  ? `<div class="${rest.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'} portfolio-featured-wrap">
                      ${renderCard(featured, 0, true, smokeEnabled)}
                    </div>`
                  : ''
              }
              ${
                rest.length > 0
                  ? `<div class="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                      ${rest.map((p, idx) => `<div class="portfolio-stack-item">${renderCard(p, idx + 1, false, smokeEnabled)}</div>`).join('')}
                    </div>`
                  : ''
              }
            </div>`
          : ''
      }
    </div>
  `;

  // Click or keyboard Enter/Space opens project popup
  section.querySelectorAll('[data-portfolio-idx]').forEach((card) => {
    const idx = Number(card.getAttribute('data-portfolio-idx'));
    const open = () => {
      if (items[idx]) openPortfolioModal(items[idx]);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });

  if (ctx.reducedMotion) return;

  const underlinePath = document.getElementById('portfolio-underline-path');
  if (underlinePath) {
    const len = underlinePath.getTotalLength();
    gsap.set(underlinePath, { strokeDasharray: len, strokeDashoffset: len });
    gsap.to(underlinePath, {
      strokeDashoffset: 0,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger: section, start: 'top 85%', once: true },
    });
  }

  const tl = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 85%', once: true } });
  const featEl = section.querySelector('.portfolio-featured-wrap');
  const stackEls = section.querySelectorAll('.portfolio-stack-item');
  if (featEl) tl.from(featEl, { y: 44, opacity: 0, duration: 0.8, ease: 'power3.out' });
  if (stackEls.length) {
    tl.from(stackEls, { y: 38, opacity: 0, duration: 0.65, stagger: 0.14, ease: 'power3.out' }, featEl ? '-=0.4' : 0);
  }
}
