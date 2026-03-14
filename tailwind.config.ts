import type { Config } from 'tailwindcss'

export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        morph: {
          DEFAULT: '#5B6EF5',
          light: '#7B8CF7',
          dark: '#4356E8',
        },
        canvas: {
          900: '#0e1117',
          800: '#161b27',
          700: '#1e2433',
          600: '#2a3347',
          500: '#374160',
        },
      },
    },
  },
  plugins: [],
} satisfies Config
