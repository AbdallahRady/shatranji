/* أيقونات SVG مضمّنة — بديل الإيموجي، بتتلوّن مع النص (currentColor) */

const P = (d, extra = '') =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${extra}</svg>`;

export const ICONS = {
  // واجهة عامة
  sun: P('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.6 12h2.2M19.2 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"/>'),
  moon: P('<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2z"/>'),
  sound: P('<path d="M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4z"/><path d="M15.6 9a4 4 0 0 1 0 6"/><path d="M18.2 6.4a7.6 7.6 0 0 1 0 11.2"/>'),
  mute: P('<path d="M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4z"/><path d="M16.2 9.6l4.2 4.8M20.4 9.6l-4.2 4.8"/>'),
  medal: P('<circle cx="12" cy="15" r="5"/><path d="M8.4 10.6 6 3h4l2 5 2-5h4l-2.4 7.6"/>'),
  flame: P('<path d="M12 3s5.4 4.4 5.4 9.2A5.4 5.4 0 0 1 12 17.6a5.4 5.4 0 0 1-5.4-5.4C6.6 7.4 12 3 12 3z"/>'),
  book: P('<path d="M4 5.2A2.2 2.2 0 0 1 6.2 3H19v15.4H6.2A2.2 2.2 0 0 0 4 20.6z"/><path d="M4 5.2v15.4"/><path d="M8 7.4h7"/>'),
  cap: P('<path d="M2.6 8.6 12 4.2l9.4 4.4L12 13z"/><path d="M6.4 10.8v5.1c0 1.6 2.5 2.9 5.6 2.9s5.6-1.3 5.6-2.9v-5.1"/><path d="M21.4 8.6v5.6"/>'),
  target: P('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>'),
  chart: P('<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16.4v-4.2M12.6 16.4V7.6M17.2 16.4v-6.6"/>'),
  puzzle: P('<path d="M9.2 4.6a2 2 0 1 1 4 0v1.2h2.4a1 1 0 0 1 1 1v2.4h1.2a2 2 0 1 1 0 4h-1.2v2.4a1 1 0 0 1-1 1h-2.4v1.2a2 2 0 1 1-4 0v-1.2H6.8a1 1 0 0 1-1-1v-2.4H4.6a2 2 0 1 1 0-4h1.2V6.8a1 1 0 0 1 1-1h2.4z"/>'),
  bot: P('<rect x="4.2" y="7.6" width="15.6" height="11.2" rx="3"/><path d="M12 3.4v4.2"/><circle cx="9" cy="13" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1.2" fill="currentColor" stroke="none"/><path d="M2.6 11.6v3.6M21.4 11.6v3.6"/>'),
  search: P('<circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.4 20.4"/>'),
  eye: P('<path d="M2.4 12S5.8 6 12 6s9.6 6 9.6 6-3.4 6-9.6 6-9.6-6-9.6-6z"/><circle cx="12" cy="12" r="2.6"/>'),
  bulb: P('<path d="M9.4 18h5.2"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.4 10.9c.5.4.8 1 .8 1.6v.5h5.2v-.5c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3z"/>'),
  undo: P('<path d="M4.4 9.6h9.2a5.4 5.4 0 0 1 0 10.8H8"/><path d="M8 5.2 3.8 9.6 8 14"/>'),
  flag: P('<path d="M6 21V4"/><path d="M6 4.6h10.4l-1.6 4 1.6 4H6z"/>'),
  refresh: P('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.4 4.4v4.2h-4.2"/>'),
  dice: P('<rect x="4" y="4" width="16" height="16" rx="3.4"/><circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r="1.2" fill="currentColor" stroke="none"/>'),
  trophy: P('<path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.2a3.4 3.4 0 0 0 3.4 3.4"/><path d="M16 5.4h2.8a3.4 3.4 0 0 1-3.4 3.4"/><path d="M12 13.4V17"/><path d="M8.6 20.4h6.8"/>'),
  star: P('<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z"/>'),
  play: P('<path d="M7.6 4.8 19 12 7.6 19.2z" fill="currentColor" stroke="none"/>'),
  pause: P('<path d="M8.6 5v14M15.4 5v14"/>'),
  stop: P('<rect x="6.4" y="6.4" width="11.2" height="11.2" rx="1.6" fill="currentColor" stroke="none"/>'),
  check: P('<path d="m4.6 12.6 4.6 4.6L19.4 6.8"/>'),
  arrowRight: P('<path d="M4.6 12h14.2"/><path d="M13.4 6.4 19.2 12l-5.8 5.6"/>'),
  arrowLeft: P('<path d="M19.4 12H5.2"/><path d="M10.6 6.4 4.8 12l5.8 5.6"/>'),
  handshake: P('<path d="M3 12.4 6.4 9l3.2 3.2 2.4-2.4 3 3-2.4 2.4"/><path d="M12 6.6 9.6 9"/><path d="M21 12.4 17.6 9"/>'),
  user: P('<circle cx="12" cy="8.4" r="3.6"/><path d="M4.8 20.4a7.2 7.2 0 0 1 14.4 0"/>'),
  crown: P('<path d="M4 17.6 3 7.4l4.6 3.2L12 5.2l4.4 5.4L21 7.4l-1 10.2z"/><path d="M4 20.4h16"/>'),
  sprout: P('<path d="M12 21v-7.4"/><path d="M12 13.6C12 9.8 9 7.6 5 7.6c0 4.2 3 6 7 6z"/><path d="M12 13.6c0-3.4 2.6-5.4 6.4-5.4 0 3.8-2.8 5.4-6.4 5.4z"/>'),
  bolt: P('<path d="M13.4 3 5.6 13.4h5l-1.4 7.6 7.8-10.4h-5z"/>'),
  clock: P('<circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3.2 2"/>'),
  settings: P('<circle cx="12" cy="12" r="3"/><path d="M12 3.2v2M12 18.8v2M4.6 12h-2M21.4 12h-2M6.6 6.6 5.2 5.2M18.8 18.8l-1.4-1.4M17.4 6.6l1.4-1.4M5.2 18.8l1.4-1.4"/>'),
};

export function icon(name, cls = '') {
  const svg = ICONS[name] || ICONS.star;
  return cls ? svg.replace('class="ico"', `class="ico ${cls}"`) : svg;
}

const EMOJI_MAP = {
  '🗺': 'target', '♟': 'play', '♞': 'puzzle', '♝': 'target', '♛': 'crown', '⚔': 'bolt', '🚨': 'bolt',
  '👑': 'crown', '⭐': 'star', '🍴': 'bolt', '🏰': 'crown', '🚀': 'bolt', '⚡': 'bolt', '🎯': 'target',
  '🐣': 'sprout', '🔥': 'flame', '🤖': 'bot', '💻': 'bot', '📕': 'book', '📗': 'book', '📘': 'book',
  '🎩': 'cap', '📖': 'book',
};
export function em(ch) {
  const key = String(ch || '').replace(/\uFE0F/g, '');
  return icon(EMOJI_MAP[key] || 'star');
}
