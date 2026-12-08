/**
 * 화이트보드 스타일과 어울리는 미니멀 SVG 아이콘 모음 (손그림 스트로크 느낌)
 */
export const WHITEBOARD_ICONS: Record<string, (color?: string) => string> = {
  person: (color = "#1E293B") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="32" cy="20" r="12" />
      <path d="M12 54 C12 38, 20 34, 32 34 C44 34, 52 38, 52 54" />
    </svg>
  `,

  brain: (color = "#2563EB") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M32 12 C24 12, 16 18, 16 26 C12 28, 10 34, 12 38 C10 42, 12 48, 18 50 C22 52, 28 50, 32 46 C36 50, 42 52, 46 50 C52 48, 54 42, 52 38 C54 34, 52 28, 48 26 C48 18, 40 12, 32 12 Z" />
      <path d="M32 14 L32 46" />
      <path d="M22 28 C26 30, 26 36, 22 38" />
      <path d="M42 28 C38 30, 38 36, 42 38" />
    </svg>
  `,

  database: (color = "#2563EB") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="32" cy="18" rx="20" ry="8" />
      <path d="M12 18 V32 C12 36.4, 21 40, 32 40 C43 40, 52 36.4, 52 32 V18" />
      <path d="M12 32 V46 C12 50.4, 21 54, 32 54 C43 54, 52 50.4, 52 46 V32" />
    </svg>
  `,

  document: (color = "#EA580C") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M18 10 H38 L48 20 V54 H18 Z" />
      <path d="M38 10 V20 H48" />
      <line x1="24" y1="28" x2="42" y2="28" />
      <line x1="24" y1="36" x2="42" y2="36" />
      <line x1="24" y1="44" x2="34" y2="44" />
    </svg>
  `,

  book: (color = "#2563EB") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M8 48 C16 44, 24 44, 32 48 C40 44, 48 44, 56 48 V16 C48 12, 40 12, 32 16 C24 12, 16 12, 8 16 Z" />
      <line x1="32" y1="16" x2="32" y2="48" />
    </svg>
  `,

  magnifier: (color = "#2563EB") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="28" cy="28" r="14" />
      <line x1="38" y1="38" x2="52" y2="52" />
    </svg>
  `,

  search: (color = "#2563EB") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="28" cy="28" r="14" />
      <line x1="38" y1="38" x2="52" y2="52" />
    </svg>
  `,

  sparkles: (color = "#F59E0B") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M32 8 C32 20, 36 24, 48 24 C36 24, 32 28, 32 40 C32 28, 28 24, 16 24 C28 24, 32 20, 32 8 Z" fill="#FEF3C7" />
      <path d="M48 40 C48 44, 50 46, 54 46 C50 46, 48 48, 48 52 C48 48, 46 46, 42 46 C46 46, 48 44, 48 40 Z" fill="#FEF3C7" />
    </svg>
  `,

  server: (color = "#64748B") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <rect x="12" y="12" width="40" height="16" rx="4" />
      <rect x="12" y="36" width="40" height="16" rx="4" />
      <circle cx="20" cy="20" r="2" fill="${color}" />
      <circle cx="20" cy="44" r="2" fill="${color}" />
    </svg>
  `,

  check: (color = "#10B981") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="32" cy="32" r="22" stroke-width="3" />
      <path d="M22 32 L29 39 L42 24" />
    </svg>
  `,

  cross: (color = "#DC2626") => `
    <svg viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="32" cy="32" r="22" stroke-width="3" />
      <line x1="24" y1="24" x2="40" y2="40" />
      <line x1="40" y1="24" x2="24" y2="40" />
    </svg>
  `
};

export function getWhiteboardIcon(name?: string, color?: string): string {
  if (!name) return "";
  const key = name.toLowerCase().trim();
  const iconFn = WHITEBOARD_ICONS[key] || WHITEBOARD_ICONS["document"];
  return iconFn(color);
}
