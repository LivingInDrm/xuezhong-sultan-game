/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Chinese style color palette
        'ink-black': '#1a1a1a',
        'ink-gray': '#3a3a3a',
        'stone-gray': '#5a5a5a',
        'mist-gray': '#8a8a8a',
        'jade-green': '#3a6a5a',
        'crimson-red': '#8a2a2a',
        'gold': '#c9a961',
        'silver': '#b8b8b8',
        'bronze': '#cd7f32',
      },
      fontFamily: {
        chinese: ['"Noto Serif SC"', 'serif'],
      },
    },
  },
  plugins: [],
}
