/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#087F5B', 600: '#087F5B', 500: '#16A36A', 50: '#E8F5EE', 700: '#066847' },
        canvas: '#F7F8F6', ink: '#18221D', muted: '#727C75', line: '#E4E9E5',
        success: '#21865B', warning: '#E7A83E', danger: '#D9534F',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { md: '8px', lg: '10px', xl: '12px' },
      boxShadow: { card: '0 1px 2px rgba(24,34,29,.05)', pop: '0 8px 24px rgba(24,34,29,.10)' },
    },
  },
  plugins: [],
}
