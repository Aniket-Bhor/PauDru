export function esc(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function hasText(val) {
  return typeof val === 'string' ? val.trim().length > 0 : val !== null && val !== undefined && String(val).trim().length > 0;
}
