/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Ink-wash painting aesthetic
        'ink-black': '#0a0a0a',
        'ink-deep': '#1a1a1a',
        'ink-gray': '#2a2a2a',
        'stone-gray': '#4a4a4a',
        'smoke-gray': '#6b6b6b',
        'mist-gray': '#8a8a8a',
        'paper-white': '#f8f5f0',
        'paper-cream': '#ebe8e0',
        
        // Accent colors - traditional Chinese ink painting
        'vermillion': '#c73e1d',    // 朱砂
        'jade': '#3d5a50',           // 翠竹
        'indigo': '#4a5f6d',         // 水墨蓝
        'amber': '#d4a574',          // 琥珀
        
        // Tier colors
        'gold': '#c9a961',
        'silver': '#b8b8b8',
        'bronze': '#cd7f32',
      },
      fontFamily: {
        title: ['"ZCOOL XiaoWei"', '"Noto Serif SC"', 'serif'],
        body: ['"Noto Sans SC"', 'sans-serif'],
        serif: ['"Noto Serif SC"', 'serif'],
      },
      backgroundImage: {
        'paper-texture': "url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27100%27 height=%27100%27%3E%3Cfilter id=%27noise%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27 numOctaves=%274%27 /%3E%3C/filter%3E%3Crect width=%27100%27 height=%27100%27 filter=%27url(%23noise)%27 opacity=%270.03%27/%3E%3C/svg%3E')",
        'ink-gradient': 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 50%, #2a2a2a 100%)',
      },
      boxShadow: {
        'paper': '0 2px 8px rgba(0, 0, 0, 0.1), 0 1px 3px rgba(0, 0, 0, 0.06)',
        'ink': '0 4px 12px rgba(199, 62, 29, 0.15)',
        'jade': '0 4px 12px rgba(61, 90, 80, 0.15)',
      },
    },
  },
  plugins: [],
}
