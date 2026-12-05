/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // The product is a phone app: no wider breakpoints, so every screen keeps its mobile layout.
    screens: {},
    extend: {
      colors: {
        brand: { DEFAULT: '#087F5B', 600: '#087F5B', 500: '#16A36A', 50: '#E8F5EE', 700: '#066847' },
        canvas: '#F5F8F6', ink: '#18221D', muted: '#727C75', line: '#E4E9E5',
        success: '#21865B', warning: '#E7A83E', danger: '#D9534F',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { md: '10px', lg: '14px', xl: '18px', '2xl': '22px' },
      boxShadow: { card: '0 1px 2px rgba(10,60,40,.04), 0 8px 20px -10px rgba(10,60,40,.14)', pop: '0 18px 40px -12px rgba(10,60,40,.22)' },
    },
  },
  plugins: [],
}
