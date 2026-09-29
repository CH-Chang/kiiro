/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        kinari: {
          DEFAULT: '#F6F5F1',
          card: '#FFFFFF',
          border: '#E5E3DC',
          muted: '#8C8A84',
        },
        charcoal: {
          DEFAULT: '#161618',
          card: '#202023',
          border: '#2E2E33',
          muted: '#8E8E93',
        },
        acid: {
          DEFAULT: '#EAFF00',
          dark: '#D4E600',
          hover: '#F2FF4D',
        },
        stone: {
          750: '#34302d',
          850: '#211e1c',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans TC"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
