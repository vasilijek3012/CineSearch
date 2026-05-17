/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        surface: {
          950: '#07070a',
          900: '#0b0b10',
          850: '#101019',
          800: '#151521',
          700: '#1f1f2e',
        },
      },
      boxShadow: {
        lift: '0 12px 40px rgba(0,0,0,.55)',
      },
    },
  },
  plugins: [],
}

