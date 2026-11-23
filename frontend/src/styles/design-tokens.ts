// FlowMind AI Design System Tokens — Emerald / Forest Graphite Theme

export const colors = {
  // Backgrounds: Dark graphite with deep forest undertones
  bg: {
    primary: '#0C0F0D',
    secondary: '#111613',
    card: '#161D19',
    elevated: '#1D2621',
    hover: '#26332C',
    input: '#121814',
  },
  // Brand: Deep forest green, emerald accents, and muted mint
  brand: {
    emerald: '#10B981',
    forest: '#059669',
    mint: '#6EE7B7',
    emeraldHover: '#34D399',
    forestHover: '#10B981',
    mintHover: '#A7F3D0',
    // Backward compatibility aliases
    pink: '#10B981',
    magenta: '#059669',
    violet: '#6EE7B7',
    pinkHover: '#34D399',
    magentaHover: '#10B981',
    violetHover: '#A7F3D0',
  },
  // Text: Muted mint and graphite neutrals
  text: {
    primary: '#ECFDF5',
    secondary: '#A7BFA9',
    muted: '#6B8071',
    accent: '#10B981',
  },
  // Borders: Subtle emerald-tinted translucent lines
  border: {
    default: 'rgba(16, 185, 129, 0.15)',
    hover: 'rgba(52, 211, 153, 0.3)',
    active: 'rgba(52, 211, 153, 0.5)',
  },
  // Semantic Status
  status: {
    success: '#34D399',
    warning: '#FBBF24',
    error: '#F87171',
    info: '#38BDF8',
  },
  // Gradients
  gradient: {
    primary: 'linear-gradient(135deg, #10B981 0%, #059669 50%, #047857 100%)',
    emeraldMint: 'linear-gradient(135deg, #34D399 0%, #10B981 50%, #059669 100%)',
    subtle: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)',
    card: 'linear-gradient(180deg, rgba(22, 29, 25, 0.85) 0%, rgba(17, 22, 19, 0.95) 100%)',
    glow: 'radial-gradient(circle, rgba(16, 185, 129, 0.15) 0%, transparent 70%)',
    text: 'linear-gradient(90deg, #6EE7B7, #10B981, #34D399)',
  },
} as const;

export const typography = {
  fontFamily: {
    sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    mono: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
  },
  fontSize: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
    '5xl': '3rem',
    '6xl': '3.75rem',
  },
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
} as const;

export const spacing = {
  px: '1px',
  0: '0',
  0.5: '0.125rem',
  1: '0.25rem',
  1.5: '0.375rem',
  2: '0.5rem',
  2.5: '0.625rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem',
} as const;

export const borderRadius = {
  sm: '0.375rem',
  md: '0.5rem',
  lg: '0.75rem',
  xl: '1rem',
  '2xl': '1.25rem',
  full: '9999px',
} as const;

export const shadows = {
  sm: '0 1px 2px rgba(0, 0, 0, 0.4)',
  md: '0 4px 6px rgba(0, 0, 0, 0.5)',
  lg: '0 10px 15px rgba(0, 0, 0, 0.6)',
  xl: '0 20px 25px rgba(0, 0, 0, 0.7)',
  glow: {
    emerald: '0 0 20px rgba(16, 185, 129, 0.3)',
    forest: '0 0 20px rgba(5, 150, 105, 0.3)',
    mint: '0 0 20px rgba(110, 231, 183, 0.3)',
    pink: '0 0 20px rgba(16, 185, 129, 0.3)',
    magenta: '0 0 20px rgba(5, 150, 105, 0.3)',
    violet: '0 0 20px rgba(110, 231, 183, 0.3)',
  },
  card: '0 4px 24px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(16, 185, 129, 0.1)',
  elevated: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(16, 185, 129, 0.15)',
} as const;

export const animation = {
  duration: {
    fast: '150ms',
    normal: '250ms',
    slow: '350ms',
    slower: '500ms',
  },
  easing: {
    default: 'cubic-bezier(0.4, 0, 0.2, 1)',
    in: 'cubic-bezier(0.4, 0, 1, 1)',
    out: 'cubic-bezier(0, 0, 0.2, 1)',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
} as const;

export const zIndex = {
  dropdown: 1000,
  sticky: 1020,
  overlay: 1040,
  modal: 1060,
  popover: 1080,
  tooltip: 1100,
} as const;
