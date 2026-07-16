/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          dark: '#0a0a0f',
          darker: '#050508',
          blue: '#00f0ff',
          purple: '#bc13fe',
          green: '#00ff41',
          accent: '#1e1e2e',
          card: 'rgba(20, 20, 30, 0.7)',
        },
        nb: {
          cream: '#fdf9f0',
          ink: '#111111',
          pink: '#ff3d81',
          mint: '#3ddc97',
          canary: '#ffd23f',
          lilac: '#c8a2ff',
          coral: '#ff6b5e',
        }
      },
      fontFamily: {
        sans: ['Space Grotesk', 'Inter', 'sans-serif'],
        mono: ['Space Mono', 'Fira Code', 'monospace'],
        display: ['Archivo Black', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'cyber-grid': 'linear-gradient(to right, #1e1e2e 1px, transparent 1px), linear-gradient(to bottom, #1e1e2e 1px, transparent 1px)',
        'nb-grid': 'linear-gradient(to right, #111111 1px, transparent 1px), linear-gradient(to bottom, #111111 1px, transparent 1px)',
      },
      boxShadow: {
        'nb-sm': '4px 4px 0px 0px #111111',
        'nb-md': '6px 6px 0px 0px #111111',
        'nb-lg': '9px 9px 0px 0px #111111',
        'nb-none': '0px 0px 0px 0px #111111',
      },
      borderRadius: {
        'nb-card': '18px',
        'nb-btn': '8px',
      }
    },
  },
  plugins: [],
}
