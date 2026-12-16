import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { esc, hasText, hexToRgb } from '../utils/dom.js';

function getStatIcon(type) {
  switch (type) {
    case 'rocket':
      return `<svg class="stat-icon-rocket w-8 h-8" style="color: var(--color-gold)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
        <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
        <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
        <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
      </svg>`;
    case 'people':
      return `<svg class="w-8 h-8" style="color: var(--color-gold)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>`;
    case 'play':
      return `<div class="relative flex items-center justify-center w-8 h-8">
        <span class="play-ring absolute inset-0 rounded-full" style="border: 1px solid color-mix(in srgb, var(--color-gold) 60%, transparent)"></span>
        <svg class="w-6 h-6" style="color: var(--color-gold)" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <polygon points="8,5 19,12 8,19" />
        </svg>
      </div>`;
    case 'trophy':
    default:
      return `<svg class="stat-icon-trophy w-8 h-8" style="color: var(--color-gold)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
      </svg>`;
  }
}

export function initStats(data = {}, ctx = {}) {
  const section = document.getElementById('stats');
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
    ? data.items.filter((s) => hasText(s.value) || hasText(s.label))
    : [];
  const hasBg = hasText(data.backgroundImage);

  section.innerHTML = `
    ${
      hasBg
        ? `<img
            src="${esc(data.backgroundImage)}"
            alt=""
            loading="lazy"
            class="absolute left-0 top-0 h-full w-full md:w-1/2 object-cover opacity-25 pointer-events-none select-none"
          />`
        : ''
    }
    <div class="absolute inset-0 pointer-events-none" style="background: linear-gradient(to right, color-mix(in srgb, var(--color-black) 40%, transparent), color-mix(in srgb, var(--color-black) 85%, transparent), var(--color-black))"></div>
    <canvas id="stats-canvas" class="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true"></canvas>

    <div class="container-paudru relative z-10">
      ${
        items.length > 0
          ? `<div class="grid grid-cols-2 lg:grid-cols-4 gap-8 md:gap-10">
              ${items
                .map(
                  (stat) => `
                <div class="stat-item flex flex-col items-center text-center p-6 rounded-[12px] border border-white/10 bg-white/[0.03] backdrop-blur-sm">
                  <div class="w-16 h-16 rounded-full flex items-center justify-center mb-5" style="background-color: color-mix(in srgb, var(--color-gold) 10%, transparent); border: 1px solid color-mix(in srgb, var(--color-gold) 30%, transparent); box-shadow: 0 0 24px color-mix(in srgb, var(--color-gold) 18%, transparent);">
                    ${getStatIcon(stat.iconType)}
                  </div>
                  ${
                    hasText(stat.value)
                      ? `<div class="text-4xl sm:text-5xl font-black tracking-tight mb-2" style="color: var(--color-white)">
                          <span class="stat-number" data-target="${Number(stat.value) || 0}">0</span><span style="color: var(--color-gold)">${esc(stat.suffix || '')}</span>
                        </div>`
                      : ''
                  }
                  ${
                    hasText(stat.label)
                      ? `<p class="text-sm font-medium" style="color: color-mix(in srgb, var(--color-white) 70%, transparent)">${esc(stat.label)}</p>`
                      : ''
                  }
                </div>
              `
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
  `;

  const showStars = ctx.effects?.stars !== false;
  const showParticles = ctx.effects?.particles !== false;
  const canvas = document.getElementById('stats-canvas');

  if (canvas && !ctx.reducedMotion && (showStars || showParticles)) {
    const c = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let rafId = null;
    let isVisible = false;

    const stars = Array.from({ length: 65 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.6 + 0.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.025,
    }));

    const trailParticles = Array.from({ length: 24 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: 0.0006 + Math.random() * 0.0008,
      vy: (Math.random() - 0.5) * 0.0003,
      size: 1.2 + (i % 3) * 0.7,
      alpha: 0.35 + Math.random() * 0.5,
    }));

    const resize = () => {
      width = canvas.width = section.clientWidth;
      height = canvas.height = section.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const goldRgb = hexToRgb(ctx.theme?.gold, '253, 185, 19');
    const whiteRgb = hexToRgb(ctx.theme?.white, '255, 255, 255');

    const draw = () => {
      if (!isVisible) return;
      c.clearRect(0, 0, width, height);

      if (showStars) {
        for (const s of stars) {
          s.phase += s.speed;
          const alpha = 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(s.phase));
          c.fillStyle = `rgba(${whiteRgb}, ${alpha.toFixed(3)})`;
          c.beginPath();
          c.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
          c.fill();
        }
      }

      if (showParticles) {
        for (const p of trailParticles) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x > 1.05) p.x = -0.05;
          if (p.y < 0 || p.y > 1) p.vy *= -1;
          c.fillStyle = `rgba(${goldRgb}, ${p.alpha})`;
          c.beginPath();
          c.arc(p.x * width, p.y * height, p.size, 0, Math.PI * 2);
          c.fill();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible && !rafId) rafId = window.requestAnimationFrame(draw);
          else if (!isVisible && rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
        });
      },
      { threshold: 0.05 }
    );
    observer.observe(section);
  }

  const numberEls = section.querySelectorAll('.stat-number');
  if (ctx.reducedMotion) {
    numberEls.forEach((el) => {
      el.textContent = el.getAttribute('data-target');
    });
    return;
  }

  const statItems = section.querySelectorAll('.stat-item');
  if (statItems.length) {
    gsap.from(statItems, {
      y: 36,
      opacity: 0,
      duration: 0.7,
      stagger: 0.12,
      ease: 'power3.out',
      scrollTrigger: { trigger: section, start: 'top 85%', once: true },
    });
  }

  ScrollTrigger.create({
    trigger: section,
    start: 'top 85%',
    once: true,
    onEnter: () => {
      numberEls.forEach((el) => {
        const target = Number(el.getAttribute('data-target')) || 0;
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 1.6,
          ease: 'power3.out',
          onUpdate: () => {
            el.textContent = Math.round(obj.val).toString();
          },
        });
      });

      const rockets = section.querySelectorAll('.stat-icon-rocket');
      if (rockets.length) {
        gsap.fromTo(rockets, { y: 6 }, { y: -4, duration: 1.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      }
      const rings = section.querySelectorAll('.play-ring');
      if (rings.length) {
        gsap.fromTo(rings, { scale: 0.85, opacity: 0.9 }, { scale: 1.55, opacity: 0, duration: 1.6, repeat: -1, ease: 'power2.out' });
      }
      const trophies = section.querySelectorAll('.stat-icon-trophy');
      if (trophies.length) {
        gsap.fromTo(
          trophies,
          { filter: 'drop-shadow(0 0 0px rgba(253,185,19,0))' },
          { filter: 'drop-shadow(0 0 12px rgba(253,185,19,0.75))', duration: 1.3, repeat: -1, yoyo: true, ease: 'sine.inOut' }
        );
      }
    },
  });
}
