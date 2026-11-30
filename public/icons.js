const paths = {
  wallet:
    '<path d="M20 8V5H6a3 3 0 0 0 0 6h15v10H6a3 3 0 0 1-3-3V8"/><path d="M21 13h-5a2 2 0 0 0 0 4h5"/><path d="M17 15h.01"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  chart: '<path d="M4 3v17h17M8 15l4-5 4 2 5-7"/>',
  'credit-card':
    '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  'arrow-up-right': '<path d="M6 18 18 6M6 6h12v12"/>',
  'arrow-down-left': '<path d="M18 6 6 18M6 6v12h12"/>',
  'arrow-right': '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-right': '<path d="m9 5 7 7-7 7"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off':
    '<path d="m3 3 18 18M9.9 5.2A10 10 0 0 1 12 5c6 0 10 7 10 7a19 19 0 0 1-3.1 3.7M6.2 6.3A21 21 0 0 0 2 12s4 7 10 7a13 13 0 0 0 5.1-1.2M10 10a3 3 0 0 0 4 4"/>',
  scan: '<path d="M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m8 0h4a1 1 0 0 0 1-1v-4M3 12h18"/><path d="M8 8h2v2H8zm6 6h2v2h-2z"/>',
  receipt: '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Zm4 5h6m-6 4h6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  'shield-check':
    '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m8 11 3 3 5-5"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
  'log-in': '<path d="M14 3h6v18h-6M3 12h13m-5-5 5 5-5 5"/>',
  'log-out': '<path d="M10 3H4v18h6m2-9h9m-4-4 4 4-4 4"/>',
  umbrella:
    '<path d="M3 12a9 9 0 0 1 18 0ZM12 12v7a2 2 0 0 0 4 0M12 3v-1"/><path d="M7 12c0-5 2-9 5-9s5 4 5 9"/>',
  plane: '<path d="m22 2-7 20-4-9-9-4ZM11 13 22 2"/>',
  bag: '<path d="M5 7h14l2 14H3ZM8 7V6a4 4 0 0 1 8 0v1"/>',
  coffee:
    '<path d="M4 8h12v9a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Zm12 0h2a3 3 0 0 1 0 6h-2M7 2v2m4-2v2"/>',
  briefcase:
    '<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V3h8v4M3 12a25 25 0 0 0 18 0M12 12v3"/>',
  car: '<path d="m5 5-2 8v5h18v-5l-2-8ZM3 13h18M6 18v3m12-3v3M7 16h.01M17 16h.01"/>',
  music:
    '<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="18" cy="16" rx="3" ry="3"/>',
  sparkles:
    '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM20 2v4m-2-2h4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2l-1.5 1V14m0 3h.01"/>',
  target:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  contactless:
    '<path d="M15 3a17 17 0 0 1 0 18M11 6a12 12 0 0 1 0 12M7 9a6 6 0 0 1 0 6"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/>',
  refresh: '<path d="M20 8a9 9 0 1 0 1 8M20 3v5h-5"/>',
};
export function icon(name, className = '') {
  return `<svg class="icon ${className}" aria-hidden="true" viewBox="0 0 24 24"><use href="#icon-${name}"></use></svg>`;
}
export function mountIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    el.innerHTML = icon(el.dataset.icon);
    el.removeAttribute('data-icon');
  });
}
export function installIcons() {
  const symbols = Object.entries(paths)
    .map(
      ([name, path]) =>
        `<symbol id="icon-${name}" viewBox="0 0 24 24">${path}</symbol>`,
    )
    .join('');
  document.body.insertAdjacentHTML(
    'afterbegin',
    `<svg class="icon-library" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${symbols}</defs></svg>`,
  );
  mountIcons();
}
