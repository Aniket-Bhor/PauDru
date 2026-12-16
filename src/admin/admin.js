import { createIcons, LayoutDashboard, Layers, Mail, Palette, Settings, ExternalLink, LogOut, ArrowUp, ArrowDown, Trash2, Check, Eye, EyeOff, RotateCcw } from 'lucide';
import { esc } from '../utils/dom.js';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
  { id: 'sections', label: 'Page Sections', icon: 'layers' },
  { id: 'enquiries', label: 'Enquiries', icon: 'mail' },
  { id: 'design', label: 'Design', icon: 'palette' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

const SECTION_LABELS = {
  navbar: 'Navbar',
  hero: 'Hero',
  services: 'Services',
  portfolio: 'Portfolio',
  reviews: 'Reviews',
  stats: 'Stats',
  cta: 'CTA',
  footer: 'Footer',
};

const FONTS = ['Inter', 'Montserrat', 'Poppins', 'Space Grotesk', 'DM Sans', 'Playfair Display', 'Syne'];

let content = null;
let enquiries = [];
let activeNav = 'dashboard';
let activeSection = 'hero';
let isDirty = false;
let statusMsg = null;

const root = document.getElementById('admin-root');

function markDirty() {
  isDirty = true;
  document.getElementById('unsaved-badge')?.classList.remove('hidden');
}

function clearDirty() {
  isDirty = false;
  document.getElementById('unsaved-badge')?.classList.add('hidden');
}

window.addEventListener('beforeunload', (e) => {
  if (isDirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});

async function api(url, options = {}) {
  const res = await fetch(url, { credentials: 'same-origin', ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function getOrderedSections() {
  const mid = Array.isArray(content?.sectionOrder) ? content.sectionOrder : ['hero', 'services', 'portfolio', 'reviews', 'stats', 'cta'];
  return ['navbar', ...mid, 'footer'];
}

function setByPath(obj, path, value) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cur[parts[i]] === undefined) cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function getByPath(obj, path) {
  return path.split('.').reduce((acc, k) => (acc ? acc[k] : undefined), obj);
}

async function init() {
  try {
    await api('/api/auth/me');
    await loadAll();
  } catch {
    renderLogin();
  }
}

async function loadAll() {
  const [c, enq] = await Promise.all([
    api('/api/content', { cache: 'no-store' }),
    api('/api/enquiries', { cache: 'no-store' }).catch(() => []),
  ]);
  content = c;
  enquiries = Array.isArray(enq) ? enq : [];
  clearDirty();
  renderApp();
}

function renderLogin(errorText = '') {
  clearDirty();
  root.innerHTML = `
    <div class="min-h-screen flex items-center justify-center px-4 py-12 bg-[#0D0B09]">
      <div class="w-full max-w-md rounded-[12px] bg-[#161310] border border-white/10 p-8 shadow-2xl">
        <div class="flex items-center gap-3 mb-7">
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path d="M18 3L33 30H3L18 3Z" stroke="#FDB913" stroke-width="2.5" stroke-linejoin="round" />
            <path d="M18 11L25 25H11L18 11Z" fill="#FDB913" />
          </svg>
          <div>
            <h1 class="text-xl font-extrabold tracking-tight text-white">Pau<span class="text-[#FDB913]">Dru</span> Admin</h1>
            <p class="text-xs text-white/55">Sign in to manage your website</p>
          </div>
        </div>
        ${errorText ? `<div class="mb-5 rounded-lg bg-red-500/15 border border-red-500/40 px-4 py-3 text-sm text-red-200">${esc(errorText)}</div>` : ''}
        <form id="login-form" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1.5" for="login-email">Email</label>
            <input id="login-email" type="email" required autocomplete="email"
              class="w-full rounded-lg bg-[#0D0B09] border border-white/15 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FDB913]" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1.5" for="login-password">Password</label>
            <input id="login-password" type="password" required autocomplete="current-password"
              class="w-full rounded-lg bg-[#0D0B09] border border-white/15 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FDB913]" />
          </div>
          <button type="submit" class="w-full rounded-full bg-[#FDB913] text-[#0D0B09] font-bold py-3 text-sm hover:brightness-105 transition cursor-pointer">
            Sign In
          </button>
        </form>
      </div>
    </div>
  `;
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: document.getElementById('login-email').value,
          password: document.getElementById('login-password').value,
        }),
      });
      await loadAll();
    } catch (err) {
      renderLogin(err.message);
    }
  });
}

// Reusable Field Builders
function fieldGroup(title, bodyHtml) {
  return `
    <div class="rounded-[12px] bg-[#100E0C] border border-white/10 p-5 space-y-4">
      <h3 class="text-xs font-bold uppercase tracking-widest text-[#FDB913]">${esc(title)}</h3>
      ${bodyHtml}
    </div>
  `;
}

function fieldText(path, label, value = '', help = '') {
  return `
    <div>
      <label class="block text-sm font-medium text-white/90 mb-1">${esc(label)}</label>
      ${help ? `<p class="text-xs text-white/45 mb-1.5">${esc(help)}</p>` : ''}
      <input type="text" data-path="${esc(path)}" value="${esc(value)}"
        class="admin-input w-full rounded-lg bg-[#181512] border border-white/15 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FDB913]" />
    </div>
  `;
}

function fieldTextarea(path, label, value = '', rows = 3, help = '') {
  return `
    <div>
      <label class="block text-sm font-medium text-white/90 mb-1">${esc(label)}</label>
      ${help ? `<p class="text-xs text-white/45 mb-1.5">${esc(help)}</p>` : ''}
      <textarea rows="${rows}" data-path="${esc(path)}"
        class="admin-input w-full rounded-lg bg-[#181512] border border-white/15 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FDB913]">${esc(value)}</textarea>
    </div>
  `;
}

function fieldToggle(path, label, checked = true, help = '') {
  return `
    <label class="flex items-center justify-between gap-4 rounded-lg bg-[#181512] border border-white/10 px-4 py-3.5 cursor-pointer">
      <div>
        <span class="block text-sm font-medium text-white">${esc(label)}</span>
        ${help ? `<span class="block text-xs text-white/50 mt-0.5">${esc(help)}</span>` : ''}
      </div>
      <input type="checkbox" data-path="${esc(path)}" ${checked ? 'checked' : ''}
        class="admin-input w-5 h-5 accent-[#FDB913] cursor-pointer shrink-0" />
    </label>
  `;
}

function fieldImage(path, label, value = '', help = 'JPG, PNG, or WebP (max 5 MB). Auto-converted to WebP.') {
  return `
    <div class="rounded-lg bg-[#181512] border border-white/10 p-4">
      <div class="flex items-center justify-between gap-2 mb-2">
        <span class="text-sm font-medium text-white/90">${esc(label)}</span>
        ${value ? `<button type="button" data-clear-image="${esc(path)}" class="text-xs text-red-300 hover:text-red-200 cursor-pointer">Remove</button>` : ''}
      </div>
      <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        ${
          value
            ? `<img src="${esc(value)}" alt="" class="w-24 h-16 rounded-lg object-cover border border-white/15 bg-black shrink-0" />`
            : `<div class="w-24 h-16 rounded-lg border border-dashed border-white/20 flex items-center justify-center text-xs text-white/40 shrink-0">No image</div>`
        }
        <div class="flex-1 w-full">
          <input type="file" accept="image/jpeg,image/png,image/webp" data-upload-path="${esc(path)}"
            class="block w-full text-xs text-white/75 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#FDB913] file:text-[#0D0B09] hover:file:brightness-105 cursor-pointer" />
          <p class="text-xs text-white/45 mt-1.5">${esc(help)}</p>
        </div>
      </div>
    </div>
  `;
}

function fieldSelect(path, label, value, options) {
  return `
    <div>
      <label class="block text-sm font-medium text-white/90 mb-1.5">${esc(label)}</label>
      <select data-path="${esc(path)}"
        class="admin-input w-full rounded-lg bg-[#181512] border border-white/15 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FDB913]">
        ${options.map((o) => `<option value="${esc(o.value)}" ${o.value === value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
      </select>
    </div>
  `;
}

function fieldColor(path, label, value = '#FDB913') {
  return `
    <div class="flex items-center justify-between gap-4 rounded-lg bg-[#181512] border border-white/10 px-4 py-3">
      <span class="text-sm font-medium text-white">${esc(label)}</span>
      <div class="flex items-center gap-3">
        <span class="text-xs font-mono text-white/65">${esc(value)}</span>
        <input type="color" data-path="${esc(path)}" value="${esc(value)}"
          class="admin-input w-10 h-8 rounded border border-white/20 bg-transparent cursor-pointer" />
      </div>
    </div>
  `;
}

function listControls(arrayPath, index, length) {
  return `
    <div class="flex items-center gap-1.5">
      <button type="button" data-move="${esc(arrayPath)}|${index}|-1" ${index === 0 ? 'disabled' : ''}
        class="p-1.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 cursor-pointer" title="Move Up"><i data-lucide="arrow-up" class="w-3.5 h-3.5"></i></button>
      <button type="button" data-move="${esc(arrayPath)}|${index}|1" ${index === length - 1 ? 'disabled' : ''}
        class="p-1.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 cursor-pointer" title="Move Down"><i data-lucide="arrow-down" class="w-3.5 h-3.5"></i></button>
      <button type="button" data-delete="${esc(arrayPath)}|${index}"
        class="p-1.5 rounded bg-red-500/20 text-red-200 hover:bg-red-500/35 cursor-pointer" title="Delete"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
    </div>
  `;
}

function renderSectionEditor(secId) {
  const s = content[secId] || {};

  if (secId === 'navbar') {
    const links = s.links || [];
    return `
      <div class="space-y-5">
        ${fieldGroup('Text', `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            ${fieldText('navbar.brandMain', 'Brand Name (White)', s.brandMain)}
            ${fieldText('navbar.brandGold', 'Brand Name (Gold)', s.brandGold)}
            ${fieldText('navbar.brandSub', 'Subtitle', s.brandSub)}
          </div>
        `)}
        ${fieldGroup('Buttons', `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText('navbar.ctaText', 'Button Text', s.ctaText)}
            ${fieldText('navbar.ctaLink', 'Button Link', s.ctaLink, 'Use #contact to open the Contact popup')}
          </div>
          <div class="pt-2">
            <div class="flex items-center justify-between mb-3">
              <span class="text-sm font-semibold text-white">Menu Links</span>
              <button type="button" data-add="navbar.links" class="px-3 py-1.5 rounded-full bg-[#FDB913] text-[#0D0B09] text-xs font-bold cursor-pointer">+ Add Link</button>
            </div>
            <div class="space-y-3">
              ${links.map((l, i) => `
                <div class="rounded-lg bg-[#181512] border border-white/10 p-3.5 space-y-3">
                  <div class="flex items-center justify-between"><span class="text-xs font-bold text-[#FDB913]">Link #${i + 1}</span>${listControls('navbar.links', i, links.length)}</div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    ${fieldText(`navbar.links.${i}.label`, 'Label', l.label)}
                    ${fieldText(`navbar.links.${i}.href`, 'Target (#section or URL)', l.href)}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `)}
      </div>
    `;
  }

  if (secId === 'hero') {
    return `
      <div class="space-y-5">
        ${fieldGroup('Text', `
          ${fieldText('hero.label', 'Top Label', s.label)}
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            ${fieldText('hero.line1', 'Heading Line 1', s.line1)}
            ${fieldText('hero.line2', 'Heading Line 2', s.line2)}
            ${fieldText('hero.goldWord', 'Gold Word', s.goldWord)}
          </div>
          ${fieldTextarea('hero.description', 'Paragraph', s.description, 3)}
          ${fieldTextarea('hero.handwrittenText', 'Handwritten Corner Words', s.handwrittenText, 3, 'One word per line')}
        `)}
        ${fieldGroup('Images', `
          ${fieldImage('hero.backgroundImage', 'Hero Background Image', s.backgroundImage)}
        `)}
        ${fieldGroup('Buttons', `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            ${fieldText('hero.primaryBtnText', 'Primary Button Text', s.primaryBtnText)}
            ${fieldText('hero.primaryBtnLink', 'Primary Button Link', s.primaryBtnLink)}
            ${fieldText('hero.secondaryBtnText', 'Showreel Button Text', s.secondaryBtnText)}
          </div>
          ${fieldText('hero.showreelVideoUrl', 'Showreel Video Link (YouTube or Vimeo)', s.showreelVideoUrl, 'Paste a YouTube or Vimeo link for the Watch Showreel popup')}
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            ${fieldText('hero.showreelLabel', 'Showreel Label', s.showreelLabel)}
            ${fieldText('hero.showreelTitle', 'Showreel Heading', s.showreelTitle)}
            ${fieldText('hero.showreelGoldWord', 'Showreel Gold Word', s.showreelGoldWord)}
          </div>
          ${fieldTextarea('hero.showreelDescription', 'Showreel Description (if no video)', s.showreelDescription, 2)}
        `)}
      </div>
    `;
  }

  if (secId === 'services') {
    const items = s.items || [];
    return `
      <div class="space-y-5">
        ${fieldGroup('Text', `
          ${fieldText('services.label', 'Section Label', s.label)}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText('services.heading', 'Heading', s.heading)}
            ${fieldText('services.goldWord', 'Gold Word', s.goldWord)}
          </div>
          ${fieldTextarea('services.description', 'Paragraph', s.description, 2)}
        `)}
        ${fieldGroup('Buttons', `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText('services.ctaText', 'Button Text', s.ctaText)}
            ${fieldText('services.ctaLink', 'Button Link', s.ctaLink)}
          </div>
        `)}
        ${fieldGroup('Images & Service Cards', `
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm text-white/75">Add, edit, or reorder your services</span>
            <button type="button" data-add="services.items" class="px-3 py-1.5 rounded-full bg-[#FDB913] text-[#0D0B09] text-xs font-bold cursor-pointer">+ Add Service</button>
          </div>
          <div class="space-y-4">
            ${items.map((item, i) => `
              <div class="rounded-lg bg-[#181512] border border-white/10 p-4 space-y-3">
                <div class="flex items-center justify-between"><span class="text-xs font-bold text-[#FDB913]">Service #${i + 1}</span>${listControls('services.items', i, items.length)}</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  ${fieldText(`services.items.${i}.title`, 'Title', item.title)}
                  ${fieldText(`services.items.${i}.subtitle`, 'Tagline', item.subtitle)}
                  ${fieldSelect(`services.items.${i}.iconType`, 'Icon', item.iconType, [
                    { value: 'camera', label: 'Camera' },
                    { value: 'pen', label: 'Design Pen' },
                    { value: 'chart', label: 'Growth Chart' },
                    { value: 'clapper', label: 'Clapperboard' },
                    { value: 'megaphone', label: 'Megaphone' },
                  ])}
                </div>
                ${fieldImage(`services.items.${i}.image`, 'Card Background Photo', item.image)}
              </div>
            `).join('')}
          </div>
        `)}
      </div>
    `;
  }

  if (secId === 'portfolio') {
    const items = s.items || [];
    return `
      <div class="space-y-5">
        ${fieldGroup('Text', `
          ${fieldText('portfolio.label', 'Section Label', s.label)}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText('portfolio.heading', 'Heading', s.heading)}
            ${fieldText('portfolio.goldWord', 'Gold Word', s.goldWord)}
          </div>
        `)}
        ${fieldGroup('Buttons', `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText('portfolio.ctaText', 'Button Text', s.ctaText)}
            ${fieldText('portfolio.ctaLink', 'Button Link', s.ctaLink, 'Use #contact to open the Contact popup')}
          </div>
        `)}
        ${fieldGroup('Images & Projects', `
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm text-white/75">First project appears as the large featured tile</span>
            <button type="button" data-add="portfolio.items" class="px-3 py-1.5 rounded-full bg-[#FDB913] text-[#0D0B09] text-xs font-bold cursor-pointer">+ Add Project</button>
          </div>
          <div class="space-y-4">
            ${items.map((item, i) => `
              <div class="rounded-lg bg-[#181512] border border-white/10 p-4 space-y-3">
                <div class="flex items-center justify-between"><span class="text-xs font-bold text-[#FDB913]">Project #${i + 1}${i === 0 ? ' (Featured)' : ''}</span>${listControls('portfolio.items', i, items.length)}</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  ${fieldText(`portfolio.items.${i}.title`, 'Project Title', item.title)}
                  ${fieldText(`portfolio.items.${i}.category`, 'Category', item.category)}
                  ${fieldSelect(`portfolio.items.${i}.fx`, 'Ambient Effect', item.fx || 'none', [
                    { value: 'none', label: 'None' },
                    { value: 'perfume', label: 'Warm Mist' },
                    { value: 'billboard', label: 'Billboard Glow' },
                    { value: 'coffee', label: 'Coffee Steam' },
                    { value: 'waveform', label: 'Audio Waveform' },
                  ])}
                </div>
                ${fieldTextarea(`portfolio.items.${i}.description`, 'Project Description (shown in popup)', item.description || '', 2)}
                ${fieldText(`portfolio.items.${i}.videoUrl`, 'Optional Video Link (YouTube or Vimeo)', item.videoUrl || '', 'Leave blank to show the large photo in the popup')}
                ${fieldImage(`portfolio.items.${i}.image`, 'Project Image', item.image)}
              </div>
            `).join('')}
          </div>
        `)}
      </div>
    `;
  }

  if (secId === 'reviews') {
    const items = s.items || [];
    return `
      <div class="space-y-5">
        ${fieldGroup('Text', `
          ${fieldText('reviews.label', 'Section Label', s.label)}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText('reviews.heading', 'Heading', s.heading)}
            ${fieldText('reviews.goldWord', 'Gold Word', s.goldWord)}
          </div>
        `)}
        ${fieldGroup('Images & Client Reviews', `
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm text-white/75">Client testimonials</span>
            <button type="button" data-add="reviews.items" class="px-3 py-1.5 rounded-full bg-[#FDB913] text-[#0D0B09] text-xs font-bold cursor-pointer">+ Add Review</button>
          </div>
          <div class="space-y-4">
            ${items.map((item, i) => `
              <div class="rounded-lg bg-[#181512] border border-white/10 p-4 space-y-3">
                <div class="flex items-center justify-between"><span class="text-xs font-bold text-[#FDB913]">Review #${i + 1}</span>${listControls('reviews.items', i, items.length)}</div>
                ${fieldTextarea(`reviews.items.${i}.quote`, 'Quote', item.quote, 2)}
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  ${fieldText(`reviews.items.${i}.name`, 'Client Name', item.name)}
                  ${fieldText(`reviews.items.${i}.role`, 'Company / Role', item.role)}
                  ${fieldSelect(`reviews.items.${i}.stars`, 'Stars', String(item.stars ?? 5), [
                    { value: '5', label: '5 Stars' }, { value: '4', label: '4 Stars' }, { value: '3', label: '3 Stars' },
                    { value: '2', label: '2 Stars' }, { value: '1', label: '1 Star' }, { value: '0', label: 'Hide Stars' },
                  ])}
                </div>
                ${fieldImage(`reviews.items.${i}.image`, 'Client Photo', item.image)}
              </div>
            `).join('')}
          </div>
        `)}
      </div>
    `;
  }

  if (secId === 'stats') {
    const items = s.items || [];
    return `
      <div class="space-y-5">
        ${fieldGroup('Images', `
          ${fieldImage('stats.backgroundImage', 'Left Lens Background Image', s.backgroundImage)}
        `)}
        ${fieldGroup('Text & Numbers', `
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm text-white/75">Agency numbers</span>
            <button type="button" data-add="stats.items" class="px-3 py-1.5 rounded-full bg-[#FDB913] text-[#0D0B09] text-xs font-bold cursor-pointer">+ Add Stat</button>
          </div>
          <div class="space-y-3">
            ${items.map((item, i) => `
              <div class="rounded-lg bg-[#181512] border border-white/10 p-4 space-y-3">
                <div class="flex items-center justify-between"><span class="text-xs font-bold text-[#FDB913]">Stat #${i + 1}</span>${listControls('stats.items', i, items.length)}</div>
                <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  ${fieldText(`stats.items.${i}.value`, 'Number', item.value)}
                  ${fieldText(`stats.items.${i}.suffix`, 'Suffix', item.suffix)}
                  ${fieldText(`stats.items.${i}.label`, 'Label', item.label)}
                  ${fieldSelect(`stats.items.${i}.iconType`, 'Icon', item.iconType, [
                    { value: 'rocket', label: 'Rocket' }, { value: 'people', label: 'People' },
                    { value: 'play', label: 'Play Button' }, { value: 'trophy', label: 'Trophy' },
                  ])}
                </div>
              </div>
            `).join('')}
          </div>
        `)}
      </div>
    `;
  }

  if (secId === 'cta') {
    const socials = s.socials || [];
    return `
      <div class="space-y-5">
        ${fieldGroup('Text', `
          ${fieldText('cta.label', 'Section Label', s.label)}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText('cta.heading', 'Heading', s.heading)}
            ${fieldText('cta.goldWord', 'Gold Word', s.goldWord)}
          </div>
          ${fieldTextarea('cta.description', 'Paragraph', s.description, 2)}
        `)}
        ${fieldGroup('Images', `
          ${fieldImage('cta.backgroundImage', 'Left Background Image', s.backgroundImage)}
        `)}
        ${fieldGroup('Buttons & Social Links', `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText('cta.buttonText', 'Button Text', s.buttonText)}
            ${fieldText('cta.buttonLink', 'Button Link', s.buttonLink, 'Use #contact to open the Contact popup')}
          </div>
          <div class="pt-2">
            <div class="flex items-center justify-between mb-3">
              <span class="text-sm font-semibold text-white">Social Icons</span>
              <button type="button" data-add="cta.socials" class="px-3 py-1.5 rounded-full bg-[#FDB913] text-[#0D0B09] text-xs font-bold cursor-pointer">+ Add Social</button>
            </div>
            <div class="space-y-3">
              ${socials.map((soc, i) => `
                <div class="rounded-lg bg-[#181512] border border-white/10 p-3.5 space-y-3">
                  <div class="flex items-center justify-between"><span class="text-xs font-bold text-[#FDB913]">Social #${i + 1}</span>${listControls('cta.socials', i, socials.length)}</div>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    ${fieldSelect(`cta.socials.${i}.platform`, 'Platform', soc.platform, [
                      { value: 'instagram', label: 'Instagram' }, { value: 'youtube', label: 'YouTube' },
                      { value: 'linkedin', label: 'LinkedIn' }, { value: 'twitter', label: 'Twitter / X' },
                      { value: 'facebook', label: 'Facebook' }, { value: 'globe', label: 'Website' },
                    ])}
                    ${fieldText(`cta.socials.${i}.label`, 'Label', soc.label)}
                    ${fieldText(`cta.socials.${i}.url`, 'Profile URL', soc.url)}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `)}
      </div>
    `;
  }

  if (secId === 'footer') {
    const links = s.links || [];
    return `
      <div class="space-y-5">
        ${fieldGroup('Text', `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            ${fieldText('footer.brandMain', 'Brand Name (White)', s.brandMain)}
            ${fieldText('footer.brandGold', 'Brand Name (Gold)', s.brandGold)}
            ${fieldText('footer.brandSub', 'Subtitle', s.brandSub)}
          </div>
          ${fieldText('footer.copyright', 'Copyright Text', s.copyright)}
        `)}
        ${fieldGroup('Buttons & Links', `
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm font-semibold text-white">Footer Links</span>
            <button type="button" data-add="footer.links" class="px-3 py-1.5 rounded-full bg-[#FDB913] text-[#0D0B09] text-xs font-bold cursor-pointer">+ Add Link</button>
          </div>
          <div class="space-y-3">
            ${links.map((l, i) => `
              <div class="rounded-lg bg-[#181512] border border-white/10 p-3.5 space-y-3">
                <div class="flex items-center justify-between"><span class="text-xs font-bold text-[#FDB913]">Link #${i + 1}</span>${listControls('footer.links', i, links.length)}</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  ${fieldText(`footer.links.${i}.label`, 'Label', l.label)}
                  ${fieldText(`footer.links.${i}.href`, 'Target', l.href)}
                </div>
              </div>
            `).join('')}
          </div>
        `)}
      </div>
    `;
  }

  return '';
}

function renderMainArea() {
  if (activeNav === 'dashboard') {
    const unread = enquiries.filter((e) => !e.read);
    return `
      <div class="space-y-6">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="rounded-[12px] bg-[#100E0C] border border-white/10 p-5">
            <p class="text-xs font-semibold uppercase tracking-wider text-white/55">Unread Enquiries</p>
            <p class="text-4xl font-black text-[#FDB913] mt-2">${unread.length}</p>
            <button type="button" data-nav="enquiries" class="mt-3 text-xs font-semibold text-white/80 hover:text-[#FDB913] cursor-pointer">Open Enquiries →</button>
          </div>
          <div class="rounded-[12px] bg-[#100E0C] border border-white/10 p-5">
            <p class="text-xs font-semibold uppercase tracking-wider text-white/55">Visible Sections</p>
            <p class="text-4xl font-black text-white mt-2">${getOrderedSections().filter((id) => content[id]?.visible !== false).length} / 8</p>
            <button type="button" data-nav="sections" class="mt-3 text-xs font-semibold text-white/80 hover:text-[#FDB913] cursor-pointer">Edit Page Sections →</button>
          </div>
          <div class="rounded-[12px] bg-[#100E0C] border border-white/10 p-5">
            <p class="text-xs font-semibold uppercase tracking-wider text-white/55">Quick Shortcuts</p>
            <div class="flex flex-col gap-2 mt-3">
              <button type="button" data-nav="design" class="text-left text-xs font-semibold text-white/80 hover:text-[#FDB913] cursor-pointer">• Customize Colors &amp; Effects</button>
              <button type="button" data-nav="settings" class="text-left text-xs font-semibold text-white/80 hover:text-[#FDB913] cursor-pointer">• Logo, WhatsApp &amp; Business Info</button>
              <a href="/" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-[#FDB913] hover:underline">• Open Live Website ↗</a>
            </div>
          </div>
        </div>

        <div class="rounded-[12px] bg-[#100E0C] border border-white/10 p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-bold text-white">Recent Unread Enquiries</h3>
            <button type="button" data-nav="enquiries" class="text-xs text-[#FDB913] hover:underline cursor-pointer">View All (${enquiries.length})</button>
          </div>
          ${
            unread.length === 0
              ? `<p class="text-sm text-white/50">No unread enquiries right now.</p>`
              : `<div class="space-y-3">
                  ${unread.slice(0, 5).map((e) => `
                    <div class="rounded-lg bg-[#181512] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p class="text-sm font-bold text-white">${esc(e.name)} <span class="text-xs font-normal text-white/50">(${esc(e.email)})</span></p>
                        <p class="text-xs text-white/70 mt-1 line-clamp-1">${esc(e.message)}</p>
                      </div>
                      <button type="button" data-nav="enquiries" class="shrink-0 px-3 py-1.5 rounded-full bg-white/10 text-xs font-semibold hover:bg-[#FDB913] hover:text-[#0D0B09] transition cursor-pointer">Review</button>
                    </div>
                  `).join('')}
                </div>`
          }
        </div>
      </div>
    `;
  }

  if (activeNav === 'sections') {
    const ordered = getOrderedSections();
    const midOrder = Array.isArray(content.sectionOrder) ? content.sectionOrder : [];
    const isVisible = content[activeSection]?.visible !== false;

    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Website Order Section List -->
        <div class="lg:col-span-4 space-y-2">
          <p class="text-xs font-bold uppercase tracking-widest text-white/50 mb-3">Website Order (click to edit)</p>
          ${ordered.map((secId) => {
            const vis = content[secId]?.visible !== false;
            const midIdx = midOrder.indexOf(secId);
            const canReorder = midIdx !== -1;
            const isActive = secId === activeSection;
            return `
              <div class="flex items-center gap-1.5 rounded-lg border p-2 transition ${
                isActive ? 'bg-[#FDB913]/15 border-[#FDB913]' : 'bg-[#100E0C] border-white/10 hover:border-white/25'
              }">
                <button type="button" data-select-section="${secId}" class="flex-1 text-left px-2 py-1 text-sm font-semibold cursor-pointer ${
                  isActive ? 'text-[#FDB913]' : 'text-white'
                } ${!vis ? 'opacity-50 line-through' : ''}">
                  ${esc(SECTION_LABELS[secId] || secId)}
                </button>
                <button type="button" data-toggle-section="${secId}" title="${vis ? 'Hide section' : 'Show section'}"
                  class="p-1.5 rounded bg-white/5 hover:bg-white/15 text-white/75 cursor-pointer">
                  <i data-lucide="${vis ? 'eye' : 'eye-off'}" class="w-3.5 h-3.5"></i>
                </button>
                ${
                  canReorder
                    ? `<button type="button" data-reorder-section="${secId}|-1" ${midIdx === 0 ? 'disabled' : ''} title="Move Up"
                        class="p-1.5 rounded bg-white/5 hover:bg-white/15 disabled:opacity-25 cursor-pointer">
                        <i data-lucide="arrow-up" class="w-3.5 h-3.5"></i>
                      </button>
                      <button type="button" data-reorder-section="${secId}|1" ${midIdx === midOrder.length - 1 ? 'disabled' : ''} title="Move Down"
                        class="p-1.5 rounded bg-white/5 hover:bg-white/15 disabled:opacity-25 cursor-pointer">
                        <i data-lucide="arrow-down" class="w-3.5 h-3.5"></i>
                      </button>`
                    : ''
                }
              </div>
            `;
          }).join('')}
        </div>

        <!-- Selected Section Editor -->
        <div class="lg:col-span-8 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 class="text-lg font-extrabold text-white">${esc(SECTION_LABELS[activeSection])} Section</h3>
              <p class="text-xs text-white/50">${isVisible ? 'Currently visible on website' : 'Currently hidden on website'}</p>
            </div>
            <button type="button" data-reset-key="${activeSection}" class="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white/75 hover:border-red-400 hover:text-red-300 cursor-pointer">
              <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
              <span>Reset Section</span>
            </button>
          </div>
          ${renderSectionEditor(activeSection)}
        </div>
      </div>
    `;
  }

  if (activeNav === 'enquiries') {
    return `
      <div class="space-y-4">
        ${
          enquiries.length === 0
            ? `<div class="rounded-[12px] bg-[#100E0C] border border-white/10 p-8 text-center text-sm text-white/55">No enquiries received yet.</div>`
            : enquiries.map((e) => `
              <div class="rounded-[12px] bg-[#100E0C] border ${e.read ? 'border-white/10 opacity-75' : 'border-[#FDB913]/50'} p-5 space-y-3">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-bold text-white">${esc(e.name)}</span>
                      ${!e.read ? `<span class="rounded-full bg-[#FDB913] text-[#0D0B09] px-2 py-0.5 text-[10px] font-bold uppercase">New</span>` : ''}
                    </div>
                    <p class="text-xs text-white/60 mt-0.5">${esc(e.email)} • ${esc(e.phone)} • ${new Date(e.createdAt).toLocaleString()}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <button type="button" data-mark-read="${e.id}|${!e.read}"
                      class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 text-xs font-semibold hover:bg-[#FDB913] hover:text-[#0D0B09] transition cursor-pointer">
                      <i data-lucide="check" class="w-3.5 h-3.5"></i>
                      <span>${e.read ? 'Mark Unread' : 'Mark Read'}</span>
                    </button>
                    <button type="button" data-delete-enquiry="${e.id}"
                      class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-500/20 text-red-200 text-xs font-semibold hover:bg-red-500/35 transition cursor-pointer">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
                <p class="text-sm text-white/85 bg-[#181512] rounded-lg p-3.5 border border-white/5">${esc(e.message)}</p>
              </div>
            `).join('')
        }
      </div>
    `;
  }

  if (activeNav === 'design') {
    const t = content.theme || {};
    const fx = content.effects || {};
    return `
      <div class="space-y-6">
        ${fieldGroup('Colours & Fonts', `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${fieldColor('theme.gold', 'Gold Accent', t.gold || '#FDB913')}
            ${fieldColor('theme.black', 'Dark Background', t.black || '#0D0B09')}
            ${fieldColor('theme.cream', 'Cream Background', t.cream || '#F5F0E8')}
            ${fieldColor('theme.white', 'White Text / Card', t.white || '#FFFFFF')}
            ${fieldColor('theme.muted', 'Muted Text', t.muted || '#5A554E')}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            ${fieldSelect('theme.headingFont', 'Heading Font', t.headingFont || 'Inter', FONTS.map((f) => ({ value: f, label: f })))}
            ${fieldSelect('theme.bodyFont', 'Body Font', t.bodyFont || 'Inter', FONTS.map((f) => ({ value: f, label: f })))}
          </div>
        `)}
        ${fieldGroup('Animations & Visual Effects', `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${fieldToggle('effects.allAnimations', 'All Animations', fx.allAnimations !== false, 'Master switch')}
            ${fieldToggle('effects.lightSweep', 'Hero Light Sweep', fx.lightSweep !== false)}
            ${fieldToggle('effects.parallax', 'Hero Parallax', fx.parallax !== false)}
            ${fieldToggle('effects.particles', 'Gold Particle Trail', fx.particles !== false)}
            ${fieldToggle('effects.stars', 'Twinkling Stars', fx.stars !== false)}
            ${fieldToggle('effects.smokeSteam', 'Smoke, Glow & Waveform', fx.smokeSteam !== false)}
            ${fieldToggle('effects.clouds', 'Drifting Clouds', fx.clouds !== false)}
            ${fieldToggle('effects.sparkleTrail', 'Button Sparkle Trail', fx.sparkleTrail !== false)}
          </div>
        `)}
      </div>
    `;
  }

  if (activeNav === 'settings') {
    const st = content.settings || {};
    const biz = st.business || {};
    return `
      <div class="space-y-6">
        ${fieldGroup('Text & SEO', `
          ${fieldText('settings.pageTitle', 'Page Title', st.pageTitle)}
          ${fieldTextarea('settings.metaDescription', 'Meta Description', st.metaDescription, 2, 'Shown in search engine results')}
        `)}
        ${fieldGroup('Images (Logo & Favicon)', `
          ${fieldImage('settings.logo', 'Site Logo', st.logo, 'Leave blank to use the default PauDru triangle icon.')}
          ${fieldImage('settings.favicon', 'Browser Tab Favicon', st.favicon, 'Square PNG or WebP icon.')}
        `)}
        ${fieldGroup('Floating WhatsApp Button', `
          ${fieldToggle('settings.whatsappEnabled', 'Show Floating WhatsApp Button', st.whatsappEnabled !== false)}
          ${fieldText('settings.whatsappNumber', 'WhatsApp Number (with country code)', st.whatsappNumber, 'Example: +91 98765 43210')}
        `)}
        ${fieldGroup('Business Details (shown in Footer if filled)', `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            ${fieldText('settings.business.email', 'Business Email', biz.email)}
            ${fieldText('settings.business.phone', 'Business Phone', biz.phone)}
            ${fieldText('settings.business.address', 'Business Address', biz.address)}
          </div>
        `)}
      </div>
    `;
  }

  return '';
}

function renderApp() {
  const unreadCount = enquiries.filter((e) => !e.read).length;
  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeNav)?.label || '';
  const showSaveBar = activeNav !== 'dashboard' && activeNav !== 'enquiries';

  root.innerHTML = `
    <div class="min-h-screen flex flex-col bg-[#0D0B09]">
      <!-- Top Header -->
      <header class="sticky top-0 z-40 bg-[#14110E]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <svg width="26" height="26" viewBox="0 0 36 36" fill="none" aria-hidden="true" class="shrink-0">
            <path d="M18 3L33 30H3L18 3Z" stroke="#FDB913" stroke-width="2.5" stroke-linejoin="round" />
            <path d="M18 11L25 25H11L18 11Z" fill="#FDB913" />
          </svg>
          <span class="font-extrabold text-base sm:text-lg truncate">Pau<span class="text-[#FDB913]">Dru</span></span>
          <span id="unsaved-badge" class="${isDirty ? '' : 'hidden'} rounded-full bg-amber-500/20 border border-amber-400/50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 shrink-0">
            Unsaved
          </span>
        </div>

        <div class="flex items-center gap-2 sm:gap-3">
          <!-- Mobile Dropdown Nav -->
          <select id="mobile-nav-select" aria-label="Admin Navigation" class="lg:hidden rounded-lg bg-[#0D0B09] border border-white/20 px-3 py-1.5 text-xs font-semibold text-white">
            ${NAV_ITEMS.map((n) => `<option value="${n.id}" ${n.id === activeNav ? 'selected' : ''}>${n.label}${n.id === 'enquiries' && unreadCount ? ` (${unreadCount})` : ''}</option>`).join('')}
          </select>

          <a href="/" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white/85 hover:border-[#FDB913] hover:text-[#FDB913] transition">
            <span class="hidden sm:inline">View Website</span>
            <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
          </a>
          <button id="logout-btn" type="button" class="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white/85 hover:border-red-400 hover:text-red-300 transition cursor-pointer">
            <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
            <span class="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <div class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
        <!-- Desktop Left Sidebar -->
        <aside class="hidden lg:block w-56 shrink-0">
          <nav class="sticky top-22 space-y-1.5" aria-label="Admin Navigation">
            ${NAV_ITEMS.map((item) => `
              <button type="button" data-nav="${item.id}"
                class="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  item.id === activeNav
                    ? 'bg-[#FDB913] text-[#0D0B09]'
                    : 'bg-[#161310] text-white/80 hover:bg-white/10 hover:text-white'
                }">
                <span class="flex items-center gap-3">
                  <i data-lucide="${item.icon}" class="w-4 h-4"></i>
                  <span>${item.label}</span>
                </span>
                ${
                  item.id === 'enquiries' && unreadCount > 0
                    ? `<span class="rounded-full px-2 py-0.5 text-[11px] font-bold ${item.id === activeNav ? 'bg-[#0D0B09] text-[#FDB913]' : 'bg-[#FDB913] text-[#0D0B09]'}">${unreadCount}</span>`
                    : ''
                }
              </button>
            `).join('')}
          </nav>
        </aside>

        <!-- Main Content -->
        <main class="flex-1 min-w-0 flex flex-col gap-5 pb-20">
          <div class="flex items-center justify-between">
            <h1 class="text-2xl font-extrabold text-white">${esc(activeNavLabel)}</h1>
          </div>

          ${
            statusMsg
              ? `<div class="rounded-lg px-4 py-3 text-sm font-medium ${
                  statusMsg.type === 'success'
                    ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-200'
                    : 'bg-red-500/15 border border-red-500/40 text-red-200'
                }">${esc(statusMsg.text)}</div>`
              : ''
          }

          <div class="rounded-[12px] bg-[#161310] border border-white/10 p-5 sm:p-7">
            ${renderMainArea()}
          </div>
        </main>
      </div>

      <!-- Sticky Save Changes Bar -->
      ${
        showSaveBar
          ? `<div class="sticky bottom-0 z-40 bg-[#14110E]/95 backdrop-blur-md border-t border-white/10 px-4 sm:px-6 py-3.5">
              <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
                <a href="/" target="_blank" rel="noopener noreferrer" class="text-xs sm:text-sm font-semibold text-white/75 hover:text-[#FDB913]">View Website ↗</a>
                <button id="save-all-btn" type="button" class="rounded-full bg-[#FDB913] text-[#0D0B09] px-7 py-2.5 text-sm font-bold hover:brightness-105 transition cursor-pointer shadow-lg">
                  Save Changes
                </button>
              </div>
            </div>`
          : ''
      }
    </div>
  `;

  createIcons({
    icons: { LayoutDashboard, Layers, Mail, Palette, Settings, ExternalLink, LogOut, ArrowUp, ArrowDown, Trash2, Check, Eye, EyeOff, RotateCcw },
  });

  bindEvents();
}

function switchNav(nextNav) {
  if (nextNav === activeNav) return;
  if (isDirty && !window.confirm('You have unsaved changes. Discard them and switch?')) {
    const sel = document.getElementById('mobile-nav-select');
    if (sel) sel.value = activeNav;
    return;
  }
  if (isDirty) {
    loadAll().then(() => {
      activeNav = nextNav;
      statusMsg = null;
      renderApp();
    });
    return;
  }
  activeNav = nextNav;
  statusMsg = null;
  renderApp();
}

function bindEvents() {
  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    if (isDirty && !window.confirm('You have unsaved changes. Log out anyway?')) return;
    await api('/api/auth/logout', { method: 'POST' });
    renderLogin();
  });

  document.getElementById('mobile-nav-select')?.addEventListener('change', (e) => {
    switchNav(e.target.value);
  });

  root.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => switchNav(btn.getAttribute('data-nav')));
  });

  root.querySelectorAll('[data-select-section]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSection = btn.getAttribute('data-select-section');
      statusMsg = null;
      renderApp();
    });
  });

  root.querySelectorAll('[data-toggle-section]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = btn.getAttribute('data-toggle-section');
      if (!content[sec]) content[sec] = {};
      content[sec].visible = content[sec].visible === false;
      markDirty();
      renderApp();
    });
  });

  root.querySelectorAll('[data-reorder-section]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [sec, dirStr] = btn.getAttribute('data-reorder-section').split('|');
      const order = [...(content.sectionOrder || [])];
      const idx = order.indexOf(sec);
      const next = idx + Number(dirStr);
      if (idx === -1 || next < 0 || next >= order.length) return;
      [order[idx], order[next]] = [order[next], order[idx]];
      content.sectionOrder = order;
      markDirty();
      renderApp();
    });
  });

  root.querySelectorAll('.admin-input').forEach((el) => {
    const handler = () => {
      const path = el.getAttribute('data-path');
      if (!path) return;
      let val = el.type === 'checkbox' ? el.checked : el.value;
      if (path.endsWith('.stars') || path.endsWith('.value')) {
        val = val === '' ? '' : Number(val);
      }
      setByPath(content, path, val);
      markDirty();
      if (el.type === 'color' && el.previousElementSibling) el.previousElementSibling.textContent = val;
    };
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
  });

  root.querySelectorAll('[data-upload-path]').forEach((input) => {
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        statusMsg = { type: 'error', text: 'Image must be 5 MB or smaller.' };
        renderApp();
        return;
      }
      const path = input.getAttribute('data-upload-path');
      const form = new FormData();
      form.append('image', file);
      try {
        const res = await api('/api/upload', { method: 'POST', body: form });
        setByPath(content, path, res.url);
        markDirty();
        statusMsg = { type: 'success', text: 'Image uploaded & converted to WebP. Click Save Changes to publish.' };
        renderApp();
      } catch (err) {
        statusMsg = { type: 'error', text: err.message };
        renderApp();
      }
    });
  });

  root.querySelectorAll('[data-clear-image]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setByPath(content, btn.getAttribute('data-clear-image'), '');
      markDirty();
      renderApp();
    });
  });

  root.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const arrayPath = btn.getAttribute('data-add');
      const arr = getByPath(content, arrayPath);
      if (!Array.isArray(arr)) return;
      if (arrayPath.endsWith('.links')) arr.push({ label: 'New Link', href: '#hero' });
      else if (arrayPath === 'services.items') arr.push({ title: 'New Service', subtitle: 'Tagline here.', image: '', iconType: 'camera' });
      else if (arrayPath === 'portfolio.items') arr.push({ title: 'New Project', category: 'Campaign', description: '', image: '', videoUrl: '', fx: 'none' });
      else if (arrayPath === 'reviews.items') arr.push({ quote: 'Great experience!', name: 'Client Name', role: 'Company', image: '', stars: 5 });
      else if (arrayPath === 'stats.items') arr.push({ value: 50, suffix: '+', label: 'New Metric', iconType: 'rocket' });
      else if (arrayPath === 'cta.socials') arr.push({ platform: 'instagram', label: 'Instagram', url: 'https://instagram.com' });
      markDirty();
      renderApp();
    });
  });

  root.querySelectorAll('[data-move]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [arrayPath, idxStr, dirStr] = btn.getAttribute('data-move').split('|');
      const arr = getByPath(content, arrayPath);
      const idx = Number(idxStr);
      const next = idx + Number(dirStr);
      if (!Array.isArray(arr) || next < 0 || next >= arr.length) return;
      [arr[idx], arr[next]] = [arr[next], arr[idx]];
      markDirty();
      renderApp();
    });
  });

  root.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [arrayPath, idxStr] = btn.getAttribute('data-delete').split('|');
      const arr = getByPath(content, arrayPath);
      const idx = Number(idxStr);
      if (!Array.isArray(arr)) return;
      arr.splice(idx, 1);
      markDirty();
      renderApp();
    });
  });

  root.querySelectorAll('[data-reset-key]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const key = btn.getAttribute('data-reset-key');
      if (!window.confirm(`Reset ${SECTION_LABELS[key] || key} back to original defaults?`)) return;
      try {
        const res = await api(`/api/content/${key}/reset`, { method: 'POST' });
        content[key] = res.data;
        clearDirty();
        statusMsg = { type: 'success', text: `${SECTION_LABELS[key] || key} reset to original.` };
        renderApp();
      } catch (err) {
        statusMsg = { type: 'error', text: err.message };
        renderApp();
      }
    });
  });

  root.querySelectorAll('[data-mark-read]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [id, readStr] = btn.getAttribute('data-mark-read').split('|');
      try {
        await api(`/api/enquiries/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ read: readStr === 'true' }),
        });
        await loadAll();
      } catch (err) {
        statusMsg = { type: 'error', text: err.message };
        renderApp();
      }
    });
  });

  root.querySelectorAll('[data-delete-enquiry]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!window.confirm('Delete this enquiry?')) return;
      const id = btn.getAttribute('data-delete-enquiry');
      try {
        await api(`/api/enquiries/${id}`, { method: 'DELETE' });
        await loadAll();
      } catch (err) {
        statusMsg = { type: 'error', text: err.message };
        renderApp();
      }
    });
  });

  document.getElementById('save-all-btn')?.addEventListener('click', async () => {
    try {
      await api('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(content),
      });
      clearDirty();
      if ('BroadcastChannel' in window) {
        const bc = new BroadcastChannel('paudru_reload');
        bc.postMessage({ type: 'reload' });
        bc.close();
      }
      statusMsg = { type: 'success', text: 'Saved! Open website tabs have been updated.' };
      renderApp();
    } catch (err) {
      statusMsg = { type: 'error', text: err.message };
      renderApp();
    }
  });
}

init();
