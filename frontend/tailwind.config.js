/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#eef7f2',
          100: '#d5ebde',
          200: '#aed7c0',
          300: '#7bbb99',
          400: '#499870',
          500: '#2a7b53',
          600: '#1c6140',
          700: '#154d33',
          800: '#113d29',
          900: '#0d3121',
          950: '#071d13',
        },
        gold: {
          50: '#fdf9ec',
          100: '#f9efca',
          200: '#f2dd90',
          300: '#ebc656',
          400: '#e3b02e',
          500: '#d4af37',
          600: '#b6891f',
          700: '#91661b',
          800: '#78521c',
          900: '#66441d',
        },
        cream: {
          DEFAULT: '#FAF7F0',
          50: '#FDFCF9',
          100: '#FAF7F0',
          200: '#F2EBDC',
          300: '#E5D8BF',
        },
        leaf: {
          500: '#2E7D32',
          600: '#1B5E20',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 8px 30px -6px rgba(212, 175, 55, 0.25)',
        forest: '0 12px 35px -8px rgba(13, 49, 33, 0.22)',
      },
    },
  },
  plugins: [],
}
