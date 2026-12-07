/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sodimac: {
          red: '#DD0021',
          navy: '#003366',
          ink: '#12243A',
          mist: '#F3F6F9',
        },
      },
      boxShadow: {
        card: '0 12px 32px rgba(18, 36, 58, 0.07)',
      },
    },
  },
  plugins: [],
};
