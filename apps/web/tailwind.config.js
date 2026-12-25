const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  future: { hoverOnlyWhenSupported: true },
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: token('paper'),
        surface: token('surface'),
        sunken: token('sunken'),
        line: token('line'),
        ink: token('ink'),
        muted: token('muted'),
        marker: token('marker'),
        danger: token('danger'),
      },
      fontSize: {
        xs: ['0.6875rem', '1rem'],
        sm: ['0.8125rem', '1.25rem'],
        base: ['0.875rem', '1.375rem'],
        lg: ['1rem', '1.5rem'],
        xl: ['1.125rem', '1.625rem'],
        '2xl': ['1.3125rem', '1.75rem'],
        '3xl': ['1.625rem', '2.125rem'],
        '4xl': ['2rem', '2.5rem'],
        '5xl': ['2.625rem', '1.15'],
      },
      borderRadius: { DEFAULT: '2px', md: '2px', lg: '2px', xl: '2px', '2xl': '2px' },
      fontWeight: { bold: '600' },
      minHeight: { 11: 'var(--control)' },
      size: { 11: 'var(--control)' },
      screens: { 'pointer-coarse': { raw: '(pointer: coarse)' } },
      fontFamily: {
        sans: ['"Noto Sans TC"', 'system-ui', 'sans-serif'],
        figure: ['"Barlow Semi Condensed"', '"Noto Sans TC"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
