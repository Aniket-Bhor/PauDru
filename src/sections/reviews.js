import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { esc, hasText } from '../utils/dom.js';

function renderStars(count) {
  const n = Math.max(0, Math.min(5, Number(count) || 0));
  if (n === 0) return '';
  return Array.from({ length: n })
    .map(
      () => `
      <svg class="review-star w-4 h-4" style="color: var(--color-gold)" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.5L14.9 8.4L21.4 9.3L16.7 13.9L17.8 20.4L12 17.3L6.2 20.4L7.3 13.9L2.6 9.3L9.1 8.4L12 2.5Z" />
      </svg>
    `
    )
    .join('');
}

export function initReviews(data = {}, ctx = {}) {
  const section = document.getElementById('reviews');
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
    ? data.items.filter((r) => hasText(r.quote) || hasText(r.name) || hasText(r.role))
    : [];
  const hasLabel = hasText(data.label);
  const hasHeading = hasText(data.heading) || hasText(data.goldWord);

  section.innerHTML = `
    <div class="container-paudru relative z-10">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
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
              ? `<h2 class="heading-tight text-4xl sm:text-5xl md:text-[52px]" style="color: var(--color-black)">
                  ${esc(data.heading)} <span style="color: var(--color-gold)">${esc(data.goldWord)}</span>
                </h2>`
              : ''
          }
        </div>

        ${
          items.length > 1
            ? `<div class="flex items-center gap-3">
                <button
                  id="review-prev"
                  type="button"
                  aria-label="Previous review"
                  class="w-11 h-11 rounded-full border border-black/20 bg-white hover:border-[var(--color-gold)] hover:bg-[var(--color-gold)] transition-all duration-300 flex items-center justify-center text-lg cursor-pointer shadow-sm"
                  style="color: var(--color-black)"
                >
                  ←
                </button>
                <button
                  id="review-next"
                  type="button"
                  aria-label="Next review"
                  class="w-11 h-11 rounded-full border border-black/20 bg-white hover:border-[var(--color-gold)] hover:bg-[var(--color-gold)] transition-all duration-300 flex items-center justify-center text-lg cursor-pointer shadow-sm"
                  style="color: var(--color-black)"
                >
                  →
                </button>
              </div>`
            : ''
        }
      </div>

      ${
        items.length > 0
          ? `<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              ${items
                .map((rev, idx) => {
                  const starsHtml = renderStars(rev.stars ?? 5);
                  const hasAuthor = hasText(rev.image) || hasText(rev.name) || hasText(rev.role);
                  return `
                  <article class="review-card bg-white border border-black/10 p-7 flex flex-col justify-between shadow-sm ${
                    idx === 0 ? 'is-highlighted' : ''
                  }">
                    <div class="review-sweep" aria-hidden="true"></div>
                    <div>
                      ${starsHtml ? `<div class="flex items-center gap-1 mb-5" aria-label="${Number(rev.stars ?? 5)} out of 5 stars">${starsHtml}</div>` : ''}
                      ${
                        hasText(rev.quote)
                          ? `<p class="italic text-base sm:text-lg leading-relaxed mb-8" style="color: color-mix(in srgb, var(--color-black) 90%, transparent)">
                              “${esc(rev.quote)}”
                            </p>`
                          : ''
                      }
                    </div>

                    ${
                      hasAuthor
                        ? `<div class="flex items-center gap-4 pt-5 border-t border-black/10">
                            ${
                              hasText(rev.image)
                                ? `<img
                                    src="${esc(rev.image)}"
                                    alt="${esc(rev.name || '')}"
                                    loading="lazy"
                                    class="w-12 h-12 rounded-full object-cover shrink-0"
                                    style="border: 2px solid color-mix(in srgb, var(--color-gold) 60%, transparent)"
                                  />`
                                : ''
                            }
                            <div>
                              ${hasText(rev.name) ? `<h3 class="font-bold text-sm" style="color: var(--color-black)">${esc(rev.name)}</h3>` : ''}
                              ${hasText(rev.role) ? `<p class="text-xs" style="color: var(--color-muted)">${esc(rev.role)}</p>` : ''}
                            </div>
                          </div>`
                        : ''
                    }
                  </article>
                `;
                })
                .join('')}
            </div>`
          : ''
      }
    </div>
  `;

  const cards = Array.from(section.querySelectorAll('.review-card'));
  if (cards.length === 0) return;

  let activeIndex = 0;
  const setHighlight = (idx) => {
    activeIndex = (idx + cards.length) % cards.length;
    cards.forEach((c, i) => {
      c.classList.toggle('is-highlighted', i === activeIndex);
    });
  };

  document.getElementById('review-prev')?.addEventListener('click', () => setHighlight(activeIndex - 1));
  document.getElementById('review-next')?.addEventListener('click', () => setHighlight(activeIndex + 1));

  if (ctx.reducedMotion) return;

  gsap.from(cards, {
    y: 42,
    opacity: 0,
    duration: 0.75,
    stagger: 0.14,
    ease: 'power3.out',
    scrollTrigger: { trigger: section, start: 'top 85%', once: true },
  });

  const starEls = section.querySelectorAll('.review-star');
  if (starEls.length) {
    gsap.from(starEls, {
      scale: 0,
      opacity: 0,
      duration: 0.4,
      stagger: 0.04,
      ease: 'back.out(1.7)',
      scrollTrigger: { trigger: section, start: 'top 85%', once: true },
    });
  }

  let intervalId = null;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (!intervalId) intervalId = window.setInterval(() => setHighlight(activeIndex + 1), 3600);
        } else if (intervalId) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
      });
    },
    { threshold: 0.25 }
  );
  observer.observe(section);
}
