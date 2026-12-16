/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Near-black deep navy layered surface depth system
        surface: {
          DEFAULT: '#07090d',
          base: '#07090d',
          panel: '#0d1117',
          elevated: '#131920',
          overlay: '#161e28',
          hover: '#1a212b',
          border: '#1f2835',
          subtle: '#11161e',
        },
        ink: {
          primary: '#eef2f7',
          secondary: '#b4becb',
          muted: '#7a8699', // muted monochrome command-center labels
          telemetry: '#8beee0', // restrained teal-tinted technical values
        },
        navy: {
          950: '#07090d',
          900: '#0d1117',
          850: '#131920',
          800: '#1a212b',
          700: '#242e3d',
          600: '#313e52',
        },
        ocean: {
          950: '#05080d',
          900: '#0a1019',
          800: '#101a29',
          700: '#18283e',
          600: '#233b59',
          500: '#31547d',
          400: '#537ea8',
          300: '#8fb4d8',
        },
        coastal: {
          teal: '#00e5c7',     // Primary accent: live data, active states, key numbers ONLY
          cyan: '#00e5c7',
          sky: '#5cebd8',
          emerald: '#00e5c7',
          amber: '#ffb020',    // Secondary accent: warnings ONLY
          violet: '#7a8699',   // Neutralized to maintain disciplined monochrome chrome
          crimson: '#ff4d4d',  // Critical accent: critical alerts ONLY
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        sm: '0.375rem',
        md: '0.5rem',
        lg: '0.625rem',
        xl: '0.75rem',
        '2xl': '1rem',
      },
      boxShadow: {
        'elevation-1': '0 2px 12px -2px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
        'elevation-2': '0 12px 28px -6px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
        'elevation-3': '0 24px 52px -12px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        glass: '0 16px 36px -8px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
        'glow-cyan': '0 0 24px -6px rgba(0, 229, 199, 0.28)',
        'glow-teal': '0 0 24px -6px rgba(0, 229, 199, 0.28)',
        'glow-amber': '0 0 20px -6px rgba(255, 176, 32, 0.28)',
        'glow-crimson': '0 0 22px -6px rgba(255, 77, 77, 0.30)',
        'glow-violet': '0 0 20px -6px rgba(122, 134, 153, 0.2)',
      },
      transitionDuration: {
        150: '150ms',
        180: '180ms',
      },
    },
  },
  plugins: [],
}
