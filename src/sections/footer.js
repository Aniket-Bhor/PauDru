import { esc, hasText } from '../utils/dom.js';

export function initFooter(data = {}, ctx = {}, socials = []) {
  const footer = document.getElementById('footer');
  if (!footer) return;

  if (data.visible === false) {
    footer.classList.add('hidden');
    footer.innerHTML = '';
    return;
  }
  footer.classList.remove('hidden');
  footer.style.backgroundColor = 'var(--color-black)';
  footer.style.color = 'var(--color-white)';

  const links = Array.isArray(data.links) ? data.links.filter((l) => hasText(l.label)) : [];
  const hasLogoImg = hasText(ctx.settings?.logo);
  const hasBrand = hasLogoImg || hasText(data.brandMain) || hasText(data.brandGold) || hasText(data.brandSub);
  const hasCopy = hasText(data.copyright);

  const biz = ctx.settings?.business || {};
  const hasEmail = hasText(biz.email);
  const hasPhone = hasText(biz.phone);
  const hasAddress = hasText(biz.address);
  const hasBiz = hasEmail || hasPhone || hasAddress;
  const activeSocials = Array.isArray(socials) ? socials.filter((s) => hasText(s.url)) : [];

  const logoGraphic = hasLogoImg
    ? `<img src="${esc(ctx.settings.logo)}" alt="${esc(data.brandMain || 'Logo')}" class="h-8 w-auto object-contain" />`
    : `<svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <path d="M18 3L33 30H3L18 3Z" stroke="var(--color-gold)" stroke-width="2.5" stroke-linejoin="round" />
        <path d="M18 11L25 25H11L18 11Z" fill="var(--color-gold)" />
      </svg>`;

  footer.innerHTML = `
    <div class="container-paudru py-12 space-y-6">
      <div class="flex flex-col md:flex-row items-center justify-between gap-8">
        ${
          hasBrand
            ? `<a href="#hero" class="flex items-center gap-3">
                ${logoGraphic}
                <div class="leading-none">
                  ${
                    hasText(data.brandMain) || hasText(data.brandGold)
                      ? `<span class="block text-lg font-extrabold tracking-tight" style="color: var(--color-white)">${esc(data.brandMain)}<span style="color: var(--color-gold)">${esc(data.brandGold)}</span></span>`
                      : ''
                  }
                  ${
                    hasText(data.brandSub)
                      ? `<span class="block text-[9px] font-semibold tracking-[0.24em] uppercase mt-1" style="color: color-mix(in srgb, var(--color-white) 60%, transparent)">${esc(data.brandSub)}</span>`
                      : ''
                  }
                </div>
              </a>`
            : '<span></span>'
        }

        ${
          links.length > 0
            ? `<nav aria-label="Footer Navigation" class="flex flex-wrap items-center justify-center gap-y-2 text-sm" style="color: color-mix(in srgb, var(--color-white) 75%, transparent)">
                ${links
                  .map(
                    (link, idx) => `
                  <a href="${esc(link.href || '#')}" class="hover:text-[var(--color-gold)] transition-colors px-2">${esc(link.label)}</a>
                  ${idx < links.length - 1 ? '<span class="text-xs" style="color: var(--color-gold)" aria-hidden="true">•</span>' : ''}
                `
                  )
                  .join('')}
              </nav>`
            : ''
        }

        ${
          hasCopy
            ? `<p class="text-xs text-center md:text-right" style="color: color-mix(in srgb, var(--color-white) 55%, transparent)">
                ${esc(data.copyright)}
              </p>`
            : '<span></span>'
        }
      </div>

      ${
        hasBiz || activeSocials.length > 0
          ? `<div class="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs" style="color: color-mix(in srgb, var(--color-white) 60%, transparent)">
              ${
                hasBiz
                  ? `<div class="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2">
                      ${hasEmail ? `<a href="mailto:${esc(biz.email)}" class="hover:text-[var(--color-gold)] transition-colors">${esc(biz.email)}</a>` : ''}
                      ${hasPhone ? `<a href="tel:${esc(biz.phone.replace(/\s+/g, ''))}" class="hover:text-[var(--color-gold)] transition-colors">${esc(biz.phone)}</a>` : ''}
                      ${hasAddress ? `<span>${esc(biz.address)}</span>` : ''}
                    </div>`
                  : '<span></span>'
              }
              ${
                activeSocials.length > 0
                  ? `<div class="flex items-center gap-4">
                      ${activeSocials
                        .map(
                          (s) =>
                            `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" class="hover:text-[var(--color-gold)] transition-colors capitalize">${esc(s.label || s.platform)}</a>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>`
          : ''
      }
    </div>
  `;
}
