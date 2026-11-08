// FlowMind AI Design System Tokens

export const colors = {
  // Backgrounds
  bg: {
    primary: '#0B0913',
    secondary: '#110D1A',
    card: '#171020',
    elevated: '#24142D',
    hover: '#2D1B38',
    input: '#1A0F25',
  },
  // Brand
  brand: {
    pink: '#E85CB9',
    magenta: '#BD45E8',
    violet: '#A66BFA',
    pinkHover: '#F06DC7',
    magentaHover: '#CA5BF0',
    violetHover: '#B57FFF',
  },
  // Text
  text: {
    primary: '#F7F0F8',
    secondary: '#B9ADBF',
    muted: '#8A7D91',
    accent: '#E85CB9',
  },
  // Borders
  border: {
    default: 'rgba(189, 69, 232, 0.15)',
    hover: 'rgba(232, 92, 185, 0.3)',
    active: 'rgba(232, 92, 185, 0.5)',
  },
  // Status
  status: {
    success: '#4ADE80',
    warning: '#FBBF24',
    error: '#F87171',
    info: '#60A5FA',
  },
  // Gradients (as CSS strings)
  gradient: {
    primary: 'linear-gradient(135deg, #E85CB9 0%, #BD45E8 50%, #A66BFA 100%)',
    subtle: 'linear-gradient(135deg, rgba(232, 92, 185, 0.1) 0%, rgba(189, 69, 232, 0.1) 100%)',
    card: 'linear-gradient(180deg, rgba(23, 16, 32, 0.8) 0%, rgba(17, 13, 26, 0.9) 100%)',
    glow: 'radial-gradient(circle, rgba(232, 92, 185, 0.15) 0%, transparent 70%)',
    text: 'linear-gradient(90deg, #E85CB9, #BD45E8, #A66BFA)',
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
  sm: '0 1px 2px rgba(0, 0, 0, 0.3)',
  md: '0 4px 6px rgba(0, 0, 0, 0.4)',
  lg: '0 10px 15px rgba(0, 0, 0, 0.5)',
  xl: '0 20px 25px rgba(0, 0, 0, 0.5)',
  glow: {
    pink: '0 0 20px rgba(232, 92, 185, 0.3)',
    magenta: '0 0 20px rgba(189, 69, 232, 0.3)',
    violet: '0 0 20px rgba(166, 107, 250, 0.3)',
  },
  card: '0 4px 24px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(189, 69, 232, 0.1)',
  elevated: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(189, 69, 232, 0.15)',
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
