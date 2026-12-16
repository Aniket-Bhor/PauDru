import { esc, hasText } from '../utils/dom.js';

export function initNavbar(data = {}, ctx = {}) {
  const header = document.getElementById('navbar');
  if (!header) return;

  if (data.visible === false) {
    header.classList.add('hidden');
    header.innerHTML = '';
    return;
  }
  header.classList.remove('hidden');

  const navLinks = Array.isArray(data.links) ? data.links.filter((l) => hasText(l.label)) : [];
  const hasLogoImg = hasText(ctx.settings?.logo);
  const hasBrand = hasLogoImg || hasText(data.brandMain) || hasText(data.brandGold) || hasText(data.brandSub);
  const hasCta = hasText(data.ctaText);
  const ctaIsContact = !data.ctaLink || data.ctaLink === '#contact' || data.ctaLink === '#cta' || data.ctaLink.startsWith('mailto:');

  const logoGraphic = hasLogoImg
    ? `<img src="${esc(ctx.settings.logo)}" alt="${esc(data.brandMain || 'Logo')}" class="h-9 w-auto object-contain" />`
    : `<svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true" class="transition-transform duration-300 group-hover:scale-105 shrink-0">
        <path d="M18 3L33 30H3L18 3Z" stroke="var(--color-gold)" stroke-width="2.5" stroke-linejoin="round" />
        <path d="M18 11L25 25H11L18 11Z" fill="var(--color-gold)" />
      </svg>`;

  header.innerHTML = `
    <nav class="container-paudru flex items-center justify-between h-20" aria-label="Primary Navigation">
      ${
        hasBrand
          ? `<a href="#hero" class="flex items-center gap-3 group focus:outline-none shrink-0">
              ${logoGraphic}
              <div class="leading-none">
                ${
                  hasText(data.brandMain) || hasText(data.brandGold)
                    ? `<span class="block text-xl font-extrabold tracking-tight" style="color: var(--color-white)">${esc(data.brandMain)}<span style="color: var(--color-gold)">${esc(data.brandGold)}</span></span>`
                    : ''
                }
                ${
                  hasText(data.brandSub)
                    ? `<span class="block text-[9px] font-semibold tracking-[0.26em] uppercase mt-1" style="color: color-mix(in srgb, var(--color-white) 65%, transparent)">${esc(data.brandSub)}</span>`
                    : ''
                }
              </div>
            </a>`
          : '<span></span>'
      }

      ${
        navLinks.length > 0
          ? `<ul class="hidden lg:flex items-center gap-8 text-sm font-medium">
              ${navLinks
                .map(
                  (link, idx) => `
                <li>
                  <a
                    href="${esc(link.href || '#')}"
                    data-nav-link="${esc(link.href || '#')}"
                    class="nav-item relative py-1 transition-colors duration-200 ${idx === 0 ? 'font-semibold' : ''}"
                    style="color: ${idx === 0 ? 'var(--color-gold)' : 'color-mix(in srgb, var(--color-white) 80%, transparent)'}"
                  >
                    ${esc(link.label)}
                    <span class="nav-underline absolute left-0 -bottom-0.5 h-[2px] transition-all duration-300 ${
                      idx === 0 ? 'w-full' : 'w-0'
                    }" style="background-color: var(--color-gold)"></span>
                  </a>
                </li>
              `
                )
                .join('')}
            </ul>`
          : ''
      }

      ${
        hasCta
          ? `<div class="hidden lg:flex items-center">
              <a href="${esc(data.ctaLink || '#contact')}" ${ctaIsContact ? 'data-open-contact="true"' : ''} class="btn-pill btn-outline-gold px-5 py-2.5 text-sm">
                <span>${esc(data.ctaText)}</span>
                <span class="arrow-icon" aria-hidden="true">→</span>
              </a>
            </div>`
          : ''
      }

      ${
        navLinks.length > 0 || hasCta
          ? `<button
              id="mobile-menu-btn"
              type="button"
              aria-label="Toggle Menu"
              aria-expanded="false"
              class="lg:hidden w-10 h-10 rounded-full border border-white/20 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-gold)] transition-colors cursor-pointer"
            >
              <span class="hamburger-line w-5 h-[2px] bg-white transition-transform duration-300"></span>
              <span class="hamburger-line w-5 h-[2px] bg-white transition-opacity duration-300"></span>
              <span class="hamburger-line w-5 h-[2px] bg-white transition-transform duration-300"></span>
            </button>`
          : ''
      }
    </nav>

    <div id="mobile-menu" class="lg:hidden hidden backdrop-blur-xl border-t border-white/10 px-6 py-6" style="background-color: color-mix(in srgb, var(--color-black) 95%, transparent)">
      ${
        navLinks.length > 0
          ? `<ul class="flex flex-col gap-4 text-base font-medium">
              ${navLinks
                .map(
                  (link, idx) => `
                <li>
                  <a href="${esc(link.href || '#')}" class="mobile-nav-link block py-1.5 ${idx === 0 ? 'font-semibold' : ''}" style="color: ${idx === 0 ? 'var(--color-gold)' : 'var(--color-white)'}">
                    ${esc(link.label)}
                  </a>
                </li>
              `
                )
                .join('')}
            </ul>`
          : ''
      }
      ${
        hasCta
          ? `<div class="mt-5 pt-5 border-t border-white/10">
              <a href="${esc(data.ctaLink || '#contact')}" ${ctaIsContact ? 'data-open-contact="true"' : ''} class="mobile-nav-link btn-pill btn-outline-gold w-full justify-center py-3 text-sm">
                <span>${esc(data.ctaText)}</span>
                <span class="arrow-icon">→</span>
              </a>
            </div>`
          : ''
      }
    </div>
  `;

  const onScroll = () => header.classList.toggle('navbar-scrolled', window.scrollY > 32);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const sections = navLinks.map((l) => (l.href?.startsWith('#') ? document.querySelector(l.href) : null)).filter(Boolean);
  const linkEls = header.querySelectorAll('[data-nav-link]');

  const setActive = (id) => {
    linkEls.forEach((el) => {
      const isMatch = el.getAttribute('data-nav-link') === `#${id}`;
      const underline = el.querySelector('.nav-underline');
      el.style.color = isMatch ? 'var(--color-gold)' : 'color-mix(in srgb, var(--color-white) 80%, transparent)';
      el.classList.toggle('font-semibold', isMatch);
      if (underline) {
        underline.classList.toggle('w-full', isMatch);
        underline.classList.toggle('w-0', !isMatch);
      }
    });
  };

  if ('IntersectionObserver' in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const lines = menuBtn?.querySelectorAll('.hamburger-line');

  const toggleMenu = (forceClose = false) => {
    if (!mobileMenu || !menuBtn) return;
    const isOpen = forceClose ? true : !mobileMenu.classList.contains('hidden');
    mobileMenu.classList.toggle('hidden', isOpen);
    menuBtn.setAttribute('aria-expanded', String(!isOpen));
    if (lines && lines.length === 3) {
      lines[0].style.transform = !isOpen ? 'translateY(5px) rotate(45deg)' : '';
      lines[1].style.opacity = !isOpen ? '0' : '1';
      lines[2].style.transform = !isOpen ? 'translateY(-5px) rotate(-45deg)' : '';
    }
  };

  menuBtn?.addEventListener('click', () => toggleMenu(false));
  mobileMenu?.querySelectorAll('.mobile-nav-link').forEach((a) => {
    a.addEventListener('click', () => toggleMenu(true));
  });
}
