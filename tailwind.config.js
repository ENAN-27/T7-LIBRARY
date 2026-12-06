/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          primary: 'var(--brand-primary, #0f766e)',
          secondary: 'var(--brand-secondary, #0d9488)',
          accent: 'var(--brand-accent, #e11d48)'
        }
      },
      fontFamily: {
        sans: ['Inter', 'Hind Siliguri', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};