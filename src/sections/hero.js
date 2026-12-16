import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { esc, hasText } from '../utils/dom.js';
import { getEmbedUrl } from '../utils/video.js';

export function initHero(data = {}, ctx = {}) {
  const hero = document.getElementById('hero');
  if (!hero) return;

  if (data.visible === false) {
    hero.classList.add('hidden');
    hero.innerHTML = '';
    return;
  }
  hero.classList.remove('hidden');
  hero.style.backgroundColor = 'var(--color-black)';

  const hasBg = hasText(data.backgroundImage);
  const hasLabel = hasText(data.label);
  const hasLine1 = hasText(data.line1);
  const hasLine2 = hasText(data.line2);
  const hasGold = hasText(data.goldWord);
  const hasHeading = hasLine1 || hasLine2 || hasGold;
  const hasDesc = hasText(data.description);
  const hasPrimary = hasText(data.primaryBtnText);
  const hasSecondary = hasText(data.secondaryBtnText);
  const hasHandwritten = hasText(data.handwrittenText);
  const embedUrl = getEmbedUrl(data.showreelVideoUrl);

  const handwrittenHtml = hasHandwritten ? esc(data.handwrittenText).replace(/\n/g, '<br />') : '';

  hero.innerHTML = `
    <div class="hero-bg-wrap absolute inset-0 overflow-hidden pointer-events-none">
      ${
        hasBg
          ? `<img
              src="${esc(data.backgroundImage)}"
              alt=""
              class="hero-bg-img w-full h-[114%] -top-[7%] relative object-cover object-center opacity-75"
            />`
          : ''
      }
      <div class="absolute inset-0" style="background: linear-gradient(to right, var(--color-black), color-mix(in srgb, var(--color-black) 78%, transparent), color-mix(in srgb, var(--color-black) 35%, transparent));"></div>
      <div class="absolute inset-0" style="background: linear-gradient(to top, var(--color-black), transparent, color-mix(in srgb, var(--color-black) 55%, transparent));"></div>
      ${
        ctx.effects?.lightSweep
          ? `<div class="hero-light-sweep absolute inset-y-0 w-1/3 blur-2xl" style="background: linear-gradient(to right, transparent, color-mix(in srgb, var(--color-gold) 22%, transparent), transparent);"></div>`
          : ''
      }
    </div>

    <div
      class="hidden md:block absolute -right-16 top-1/4 w-44 h-[140%] -rotate-12 pointer-events-none"
      style="background: linear-gradient(to bottom, color-mix(in srgb, var(--color-gold) 22%, transparent), color-mix(in srgb, var(--color-gold) 10%, transparent), transparent); border-left: 1px solid color-mix(in srgb, var(--color-gold) 30%, transparent);"
      aria-hidden="true"
    ></div>

    ${
      hasHandwritten
        ? `<div
            class="hero-handwritten hidden md:block absolute top-28 right-8 lg:right-24 -rotate-6 text-right pointer-events-none select-none z-10"
            aria-hidden="true"
          >
            <p class="font-[Caveat] text-2xl lg:text-3xl leading-tight" style="color: color-mix(in srgb, var(--color-gold) 90%, transparent);">
              ${handwrittenHtml}
            </p>
          </div>`
        : ''
    }

    <div class="container-paudru relative z-10 pt-28 pb-20 md:py-28">
      <div class="max-w-2xl">
        ${
          hasLabel
            ? `<div class="hero-fade section-label mb-5" style="color: var(--color-gold)">
                <span class="section-label-line"></span>
                <span>${esc(data.label)}</span>
              </div>`
            : ''
        }

        ${
          hasHeading
            ? `<h1 class="heading-tight text-4xl sm:text-6xl md:text-7xl lg:text-[74px] mb-7" style="color: var(--color-white)">
                ${hasLine1 ? `<span class="block overflow-hidden"><span class="hero-line block">${esc(data.line1)}</span></span>` : ''}
                ${hasLine2 ? `<span class="block overflow-hidden"><span class="hero-line block">${esc(data.line2)}</span></span>` : ''}
                ${
                  hasGold
                    ? `<span class="block overflow-hidden">
                        <span class="hero-line inline-block relative" style="color: var(--color-gold)">
                          ${esc(data.goldWord)}
                          <svg
                            class="absolute -bottom-2 left-0 w-full h-3 overflow-visible"
                            viewBox="0 0 220 14"
                            fill="none"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                          >
                            <path
                              id="hero-underline-path"
                              d="M3 10C55 3 145 2 217 9"
                              stroke="var(--color-gold)"
                              stroke-width="3.5"
                              stroke-linecap="round"
                            />
                          </svg>
                        </span>
                      </span>`
                    : ''
                }
              </h1>`
            : ''
        }

        ${
          hasDesc
            ? `<p class="hero-fade text-base sm:text-lg max-w-xl leading-relaxed mb-9" style="color: color-mix(in srgb, var(--color-white) 78%, transparent)">
                ${esc(data.description)}
              </p>`
            : ''
        }

        ${
          hasPrimary || hasSecondary
            ? `<div class="hero-fade flex flex-wrap items-center gap-4 sm:gap-6">
                ${
                  hasPrimary
                    ? `<a href="${esc(data.primaryBtnLink || '#portfolio')}" class="btn-pill btn-gold px-7 py-3.5 text-sm sm:text-base shadow-lg">
                        <span>${esc(data.primaryBtnText)}</span>
                        <span class="arrow-icon" aria-hidden="true">→</span>
                      </a>`
                    : ''
                }
                ${
                  hasSecondary
                    ? `<button
                        id="watch-showreel-btn"
                        type="button"
                        class="group inline-flex items-center gap-3 text-sm sm:text-base font-semibold transition-colors cursor-pointer"
                        style="color: var(--color-white)"
                      >
                        <span class="w-12 h-12 rounded-full flex items-center justify-center group-hover:scale-105 transition-all duration-300" style="border: 1px solid color-mix(in srgb, var(--color-gold) 70%, transparent); background-color: color-mix(in srgb, var(--color-black) 60%, transparent); color: var(--color-gold);">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <polygon points="7,4 20,12 7,20" />
                          </svg>
                        </span>
                        <span>${esc(data.secondaryBtnText)}</span>
                      </button>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>
    </div>
  `;

  const modal = document.getElementById('showreel-modal');
  const openBtn = document.getElementById('watch-showreel-btn');

  const renderShowreelModal = (playing) => {
    if (!modal) return;
    modal.innerHTML = `
      <div class="relative w-full max-w-3xl rounded-[12px] p-5 sm:p-8 shadow-2xl" style="background-color: color-mix(in srgb, var(--color-black) 95%, white 5%); border: 1px solid color-mix(in srgb, var(--color-gold) 40%, transparent);">
        <button id="close-showreel" type="button" aria-label="Close showreel" class="absolute top-4 right-4 z-10 w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white hover:border-[var(--color-gold)] transition-colors cursor-pointer">
          ✕
        </button>
        ${
          hasText(data.showreelLabel)
            ? `<div class="section-label mb-3" style="color: var(--color-gold)"><span class="section-label-line"></span><span>${esc(data.showreelLabel)}</span></div>`
            : ''
        }
        ${
          hasText(data.showreelTitle) || hasText(data.showreelGoldWord)
            ? `<h3 class="heading-tight text-2xl md:text-3xl mb-4" style="color: var(--color-white)">${esc(data.showreelTitle)} <span style="color: var(--color-gold)">${esc(data.showreelGoldWord)}</span></h3>`
            : ''
        }
        <div class="relative aspect-video rounded-[12px] overflow-hidden bg-black border border-white/10 flex items-center justify-center">
          ${
            playing && embedUrl
              ? `<iframe src="${esc(embedUrl)}" title="PauDru Showreel" class="w-full h-full" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>`
              : `${hasBg ? `<img src="${esc(data.backgroundImage)}" alt="" class="w-full h-full object-cover opacity-50" />` : ''}
                 <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col items-center justify-center text-center p-6">
                   ${
                     hasText(data.showreelDescription)
                       ? `<p class="text-sm md:text-base text-white/85 max-w-md">${esc(data.showreelDescription)}</p>`
                       : ''
                   }
                 </div>`
          }
        </div>
      </div>
    `;
    document.getElementById('close-showreel')?.addEventListener('click', closeModal);
  };

  const openModal = () => {
    if (!modal) return;
    renderShowreelModal(true);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  };

  const closeModal = () => {
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    modal.innerHTML = '';
  };

  openBtn?.addEventListener('click', openModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  if (ctx.reducedMotion) return;

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  const lines = hero.querySelectorAll('.hero-line');
  const fades = hero.querySelectorAll('.hero-fade');
  if (lines.length) tl.from(lines, { y: 72, opacity: 0, duration: 0.9, stagger: 0.12 });
  if (fades.length) tl.from(fades, { y: 22, opacity: 0, duration: 0.75, stagger: 0.1 }, lines.length ? '-=0.55' : 0);
  if (hasHandwritten) tl.from('.hero-handwritten', { opacity: 0, y: -12, rotation: -12, duration: 0.8 }, '-=0.6');

  const underlinePath = document.getElementById('hero-underline-path');
  if (underlinePath) {
    const len = underlinePath.getTotalLength();
    gsap.set(underlinePath, { strokeDasharray: len, strokeDashoffset: len });
    tl.to(underlinePath, { strokeDashoffset: 0, duration: 0.9, ease: 'power3.out' }, '-=0.5');
  }

  if (ctx.effects?.parallax && hasBg) {
    gsap.to('.hero-bg-img', {
      yPercent: 14,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
  }
}
