export const HOME = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M10 30 L32 12 L54 30" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M16 28 V50 H48 V28" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M32 50 V38" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
  <path d="M32 34 C32 34 27 30 27 27.5 C27 25.8 28.4 24.6 30 25.2 C30.8 24.2 32 24.2 32 24.2 C32 24.2 33.2 24.2 34 25.2 C35.6 24.6 37 25.8 37 27.5 C37 30 32 34 32 34Z" fill="currentColor"/>
</svg>`;

/** A small wooden block, shown while the table is getting ready. */
export const MARK = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <ellipse cx="32" cy="52" rx="18" ry="5" fill="#5E4632" opacity="0.18"/>
  <rect x="14" y="24" width="36" height="26" rx="8" fill="#C9A77C"/>
  <rect x="14" y="16" width="36" height="24" rx="8" fill="#E6D5B8"/>
  <rect x="18" y="20" width="14" height="5" rx="2.5" fill="#ffffff" opacity="0.4"/>
  <path d="M18 30 Q32 27 46 30" fill="none" stroke="#5E4632" stroke-opacity="0.25" stroke-width="1.2"/>
</svg>`;

/** A quiet wooden pointer for the hint, not a sparkle. */
export const HINT = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <ellipse cx="32" cy="54" rx="14" ry="4" fill="#5E4632" opacity="0.16"/>
  <circle cx="32" cy="30" r="16" fill="none" stroke="#5E4632" stroke-width="5"/>
  <circle cx="32" cy="30" r="6" fill="#D4A857"/>
  <path d="M32 8 V16" stroke="#5E4632" stroke-width="5" stroke-linecap="round"/>
  <path d="M26 13 L32 6 L38 13" fill="none" stroke="#5E4632" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const STAR = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path fill="#D4A857" stroke="#5E4632" stroke-width="3" stroke-linejoin="round" d="M32 8 L37.2 22.4 L52 23.6 L40.6 33.4 L44 48 L32 40.2 L20 48 L23.4 33.4 L12 23.6 L26.8 22.4 Z"/>
  <ellipse cx="28" cy="22" rx="4" ry="2.4" fill="#ffffff" opacity="0.4"/>
</svg>`;

export const NEXT = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="32" r="20" fill="#E6D5B8" stroke="#5E4632" stroke-width="3"/>
  <path d="M26 32 H42 M36 24 L44 32 L36 40" fill="none" stroke="#5E4632" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const CROWN = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path fill="#D4A857" stroke="#5E4632" stroke-width="3" stroke-linejoin="round" d="M10 46 L8 22 L22 32 L32 14 L42 32 L56 22 L54 46 Z"/>
  <rect x="10" y="44" width="44" height="10" rx="4" fill="#C9A77C" stroke="#5E4632" stroke-width="3"/>
  <circle cx="32" cy="32" r="3.5" fill="#C98A6A"/>
</svg>`;

export const GIFT = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <ellipse cx="32" cy="56" rx="20" ry="4" fill="#5E4632" opacity="0.15"/>
  <rect x="12" y="28" width="40" height="26" rx="6" fill="#C9A77C" stroke="#5E4632" stroke-width="2.5"/>
  <rect x="10" y="20" width="44" height="12" rx="5" fill="#E6D5B8" stroke="#5E4632" stroke-width="2.5"/>
  <rect x="28" y="20" width="8" height="34" fill="#D4A857"/>
  <path d="M32 20 C24 8 14 12 18 18 C22 22 28 21 32 20 C36 21 42 22 46 18 C50 12 40 8 32 20Z" fill="#9DB08F" stroke="#5E4632" stroke-width="2" stroke-linejoin="round"/>
</svg>`;

const DECOR = {
  castle: (t) => `
    <rect x="58" y="22" width="16" height="30" rx="4" fill="${t.tower}" stroke="#5E4632" stroke-width="2"/>
    <polygon points="66,8 54,26 78,26" fill="${t.roof}" stroke="#5E4632" stroke-width="2" stroke-linejoin="round"/>
    <path d="M66 8 V2 L74 5 L66 8" fill="${t.flag}"/>
    <path d="M18 50 H50" stroke="#D4A857" stroke-width="6" stroke-linecap="round"/>
    <path d="M22 47 H46" stroke="#E6D5B8" stroke-width="2.4" stroke-linecap="round"/>`,
  garden: (t) => `
    <circle cx="26" cy="42" r="10" fill="#9DB08F" stroke="#5E4632" stroke-width="2"/>
    <circle cx="60" cy="30" r="9" fill="#C98A6A" stroke="#5E4632" stroke-width="2"/>
    <circle cx="60" cy="30" r="4" fill="#D4A857"/>
    <path d="M60 39 V52" stroke="#5E4632" stroke-width="3" stroke-linecap="round"/>
    <circle cx="23" cy="39" r="2.4" fill="${t.roof}"/>
    <circle cx="30" cy="44" r="2.4" fill="#D4A857"/>`,
  lake: (t) => `
    <ellipse cx="46" cy="74" rx="44" ry="8" fill="${t.water || '#93AAB7'}" opacity="0.85"/>
    <ellipse cx="54" cy="32" rx="16" ry="9" fill="#F5EFE4" stroke="${t.roof}" stroke-width="2"/>
    <ellipse cx="42" cy="36" rx="10" ry="7" fill="#E6D5B8"/>
    <circle cx="24" cy="44" r="8" fill="none" stroke="${t.roof}" stroke-width="4"/>
    <circle cx="24" cy="44" r="4.5" fill="#F5EFE4"/>`,
  stars: (t) => `
    <path d="M62 10 A14 14 0 1 0 74 32 A11 11 0 1 1 62 10Z" fill="#D4A857" stroke="#5E4632" stroke-width="1.6"/>
    <polygon points="26,18 28.6,25 36,25.4 30.2,30 32.2,37 26,33 19.8,37 21.8,30 16,25.4 23.4,25" fill="#D4A857" stroke="#5E4632" stroke-width="1.4"/>
    <rect x="44" y="30" width="10" height="22" rx="3" fill="${t.tower}" stroke="#5E4632" stroke-width="1.6"/>
    <polygon points="49,20 42,32 56,32" fill="${t.roof}" stroke="#5E4632" stroke-width="1.6" stroke-linejoin="round"/>`,
};

/** A tiny island in a world's colors for the picker. `t` holds CSS colors. */
export function worldIcon(t) {
  const decor = DECOR[t.decor] || DECOR.castle;
  return `
<svg viewBox="0 0 92 84" aria-hidden="true">
  <ellipse cx="46" cy="66" rx="34" ry="8" fill="#5E4632" opacity="0.16"/>
  <ellipse cx="46" cy="62" rx="38" ry="14" fill="${t.cliff}"/>
  <ellipse cx="46" cy="54" rx="40" ry="16" fill="${t.island}" stroke="#5E4632" stroke-width="2.4"/>
  ${decor(t)}
</svg>`;
}
