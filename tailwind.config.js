/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Inter', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        trigger: { light: '#EFF6FF', border: '#BFDBFE', text: '#1D4ED8', dot: '#3B82F6' },
        condition: { light: '#FFFBEB', border: '#FDE68A', text: '#B45309', dot: '#F59E0B' },
        action: { light: '#F0FDF4', border: '#BBF7D0', text: '#15803D', dot: '#22C55E' },
        otherwise: { light: '#FAF5FF', border: '#E9D5FF', text: '#7E22CE', dot: '#A855F7' },
      }
    },
  },
  plugins: [],
}
