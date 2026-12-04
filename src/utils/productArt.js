/**
 * Generates clean, self-contained SVG data-URI product illustrations
 * so every product image renders reliably offline and on GitHub Pages.
 */

const THEME_MAP = {
  electronics: { bg1: '#0f172a', bg2: '#1e3a8a', accent: '#38bdf8', icon: 'laptop' },
  clothing: { bg1: '#31102f', bg2: '#701a75', accent: '#f472b6', icon: 'shirt' },
  books: { bg1: '#1e293b', bg2: '#0f766e', accent: '#5eead4', icon: 'book' },
  groceries: { bg1: '#14532d', bg2: '#15803d', accent: '#86efac', icon: 'basket' },
  'home-appliances': { bg1: '#1f2937', bg2: '#9a3412', accent: '#fdba74', icon: 'home' },
};

function getIconPaths(iconType, accent) {
  switch (iconType) {
    case 'laptop':
      return `
        <rect x="65" y="58" width="110" height="72" rx="8" fill="none" stroke="${accent}" stroke-width="4"/>
        <path d="M52 138H188L196 150H44L52 138Z" fill="${accent}" opacity="0.9"/>
        <circle cx="120" cy="94" r="14" stroke="#f8fafc" stroke-width="3" fill="none"/>
      `;
    case 'shirt':
      return `
        <path d="M84 56L104 66C114 72 126 72 136 66L156 56L182 78L168 104L154 96V154H86V96L72 104L58 78L84 56Z" fill="none" stroke="${accent}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M104 66C112 78 128 78 136 66" stroke="#f8fafc" stroke-width="3" fill="none"/>
      `;
    case 'book':
      return `
        <path d="M62 62C62 56 67 52 73 52H116V146H73C67 146 62 150 62 156V62Z" fill="none" stroke="${accent}" stroke-width="4"/>
        <path d="M178 62C178 56 173 52 167 52H124V146H167C173 146 178 150 178 156V62Z" fill="none" stroke="${accent}" stroke-width="4"/>
        <line x1="78" y1="76" x2="104" y2="76" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>
        <line x1="78" y1="92" x2="104" y2="92" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>
        <line x1="136" y1="76" x2="162" y2="76" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>
      `;
    case 'basket':
      return `
        <path d="M64 88H176L164 148H76L64 88Z" fill="none" stroke="${accent}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M88 88L104 54M152 88L136 54" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>
        <circle cx="102" cy="116" r="8" fill="${accent}"/>
        <circle cx="136" cy="118" r="10" fill="#f8fafc" opacity="0.85"/>
      `;
    default:
      return `
        <rect x="74" y="54" width="92" height="102" rx="10" fill="none" stroke="${accent}" stroke-width="4"/>
        <circle cx="120" cy="110" r="24" fill="none" stroke="#f8fafc" stroke-width="3.5"/>
        <circle cx="92" cy="70" r="4" fill="${accent}"/>
        <circle cx="106" cy="70" r="4" fill="${accent}"/>
      `;
  }
}

export function createProductArtwork(categorySlug = 'electronics', label = 'Product') {
  const theme = THEME_MAP[categorySlug] || THEME_MAP.electronics;
  const safeLabel = String(label)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .slice(0, 26);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="480" height="400">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${theme.bg1}"/>
        <stop offset="100%" stop-color="${theme.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="240" height="200" fill="url(#g)"/>
    <circle cx="205" cy="30" r="45" fill="${theme.accent}" opacity="0.12"/>
    <circle cx="30" cy="175" r="55" fill="#ffffff" opacity="0.06"/>
    ${getIconPaths(theme.icon, theme.accent)}
    <text x="120" y="182" text-anchor="middle" fill="#e2e8f0" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600">${safeLabel}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
