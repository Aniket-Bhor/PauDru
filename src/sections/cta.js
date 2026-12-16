import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { esc, hasText, hexToRgb } from '../utils/dom.js';

function getSocialSvg(platform) {
  switch ((platform || '').toLowerCase()) {
    case 'instagram':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>`;
    case 'youtube':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" /><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" /></svg>`;
    case 'linkedin':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg>`;
    case 'twitter':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" /></svg>`;
    case 'facebook':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>`;
    default:
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>`;
  }
}

export function initCTA(data = {}, ctx = {}) {
  const section = document.getElementById('cta');
  if (!section) return;

  if (data.visible === false) {
    section.classList.add('hidden');
    section.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  section.style.backgroundColor = 'var(--color-black)';
  section.style.color = 'var(--color-white)';

  const hasBg = hasText(data.backgroundImage);
  const hasLabel = hasText(data.label);
  const hasHeading = hasText(data.heading) || hasText(data.goldWord);
  const hasDesc = hasText(data.description);
  const hasBtn = hasText(data.buttonText);
  const btnIsContact = !data.buttonLink || data.buttonLink === '#contact' || data.buttonLink === '#cta' || data.buttonLink.startsWith('mailto:');
  const socials = Array.isArray(data.socials) ? data.socials.filter((s) => hasText(s.url)) : [];

  section.innerHTML = `
    ${
      hasBg
        ? `<img
            src="${esc(data.backgroundImage)}"
            alt=""
            loading="lazy"
            class="absolute left-0 top-0 h-full w-full md:w-1/2 object-cover opacity-35 pointer-events-none select-none"
          />`
        : ''
    }
    <div class="absolute inset-0 pointer-events-none" style="background: linear-gradient(to right, color-mix(in srgb, var(--color-black) 35%, transparent), color-mix(in srgb, var(--color-black) 85%, transparent), var(--color-black))"></div>
    ${
      ctx.effects?.clouds !== false
        ? `<div class="cta-clouds absolute -top-10 left-0 w-[130%] h-48 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent blur-3xl pointer-events-none"></div>`
        : ''
    }

    <div class="container-paudru relative z-10">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-12">
        <div class="max-w-2xl">
          ${
            hasLabel
              ? `<div class="section-label mb-5" style="color: var(--color-gold)">
                  <span class="section-label-line"></span>
                  <span>${esc(data.label)}</span>
                </div>`
              : ''
          }

          ${
            hasHeading
              ? `<h2 class="heading-tight text-4xl sm:text-5xl md:text-[52px] mb-5" style="color: var(--color-white)">
                  ${esc(data.heading)}
                  ${
                    hasText(data.goldWord)
                      ? `<span class="relative inline-block" style="color: var(--color-gold)">
                          ${esc(data.goldWord)}
                          <svg
                            class="absolute -bottom-2 left-0 w-full h-3 overflow-visible"
                            viewBox="0 0 260 12"
                            fill="none"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                          >
                            <path
                              id="cta-underline-path"
                              d="M2 9C75 2 185 2 258 8"
                              stroke="var(--color-gold)"
                              stroke-width="3.2"
                              stroke-linecap="round"
                            />
                          </svg>
                        </span>`
                      : ''
                  }
                </h2>`
              : ''
          }

          ${
            hasDesc
              ? `<p class="text-base sm:text-lg mb-9 max-w-lg" style="color: color-mix(in srgb, var(--color-white) 75%, transparent)">
                  ${esc(data.description)}
                </p>`
              : ''
          }

          ${
            hasBtn
              ? `<div class="relative inline-flex items-center justify-center">
                  ${ctx.effects?.sparkleTrail !== false ? `<canvas id="cta-sparkle-canvas" class="absolute -inset-6 pointer-events-none" aria-hidden="true"></canvas>` : ''}
                  <a href="${esc(data.buttonLink || '#contact')}" ${btnIsContact ? 'data-open-contact="true"' : ''} class="btn-pill btn-gold relative z-10 px-8 py-4 text-base shadow-xl">
                    <span>${esc(data.buttonText)}</span>
                    <span class="arrow-icon" aria-hidden="true">→</span>
                  </a>
                </div>`
              : ''
          }
        </div>

        ${
          socials.length > 0
            ? `<div class="flex items-center gap-4 lg:self-end">
                ${socials
                  .map(
                    (soc) => `
                  <a
                    href="${esc(soc.url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="${esc(soc.label || soc.platform || 'Social')}"
                    class="w-12 h-12 rounded-full border border-white/20 bg-white/5 flex items-center justify-center text-white hover:border-[var(--color-gold)] hover:text-[var(--color-gold)] hover:-translate-y-1 transition-all duration-300"
                  >
                    ${getSocialSvg(soc.platform)}
                  </a>
                `
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>
    </div>
  `;

  if (ctx.reducedMotion) return;

  if (ctx.effects?.clouds !== false) {
    const clouds = section.querySelector('.cta-clouds');
    if (clouds) gsap.to(clouds, { xPercent: -18, duration: 18, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }

  const underlinePath = document.getElementById('cta-underline-path');
  if (underlinePath) {
    const len = underlinePath.getTotalLength();
    gsap.set(underlinePath, { strokeDasharray: len, strokeDashoffset: len });
    gsap.to(underlinePath, {
      strokeDashoffset: 0,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger: section, start: 'top 72%', once: true },
    });
  }

  const canvas = document.getElementById('cta-sparkle-canvas');
  if (canvas && ctx.effects?.sparkleTrail !== false) {
    const c = canvas.getContext('2d');
    const w = (canvas.width = 240);
    const h = (canvas.height = 100);
    let angle = 0;
    let rafId = null;
    let isVisible = false;

    const sparkles = Array.from({ length: 10 }, (_, i) => ({
      offset: (i / 10) * Math.PI * 2,
      size: 1.4 + (i % 3) * 0.6,
    }));

    const goldRgb = hexToRgb(ctx.theme?.gold, '253, 185, 19');
    const renderSparkles = () => {
      if (!isVisible) return;
      c.clearRect(0, 0, w, h);
      angle += 0.032;

      for (const sp of sparkles) {
        const t = angle + sp.offset;
        const x = w / 2 + Math.cos(t) * (w * 0.42);
        const y = h / 2 + Math.sin(t) * (h * 0.34);
        const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2));
        c.fillStyle = `rgba(${goldRgb}, ${alpha.toFixed(3)})`;
        c.beginPath();
        c.arc(x, y, sp.size, 0, Math.PI * 2);
        c.fill();
      }
      rafId = window.requestAnimationFrame(renderSparkles);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible && !rafId) rafId = window.requestAnimationFrame(renderSparkles);
          else if (!isVisible && rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
        });
      },
      { threshold: 0.1 }
    );
    observer.observe(section);
  }
}
