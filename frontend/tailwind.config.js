/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#333333', // Dark Gray
          dark: '#1a1a1a',   // Very Dark Gray
          light: '#4d4d4d',  // Medium Dark Gray
        },
        secondary: {
          DEFAULT: '#666666', // Medium Gray
          dark: '#4d4d4d',    // Medium Dark Gray
          light: '#808080',   // Light Medium Gray
        },
        success: {
          DEFAULT: '#4CAF50', // Green (can keep a subtle green for success)
          dark: '#388E3C',
          light: '#81C784',
        },
        warning: {
          DEFAULT: '#FFC107', // Yellow (can keep a subtle yellow for warning)
          dark: '#FFA000',
          light: '#FFD54F',
        },
        danger: {
          DEFAULT: '#F44336', // Red (can keep a subtle red for danger)
          dark: '#D32F2F',
          light: '#E57373',
        },
        info: {
          DEFAULT: '#2196F3', // Blue (can keep a subtle blue for info)
          dark: '#1976D2',
          light: '#64B5F6',
        },
        // 白黒ベースのインダストリアルデザインに合わせたカスタムカラー
        'dark-bg': '#1a1a1a',
        'dark-card': '#2a2a2a',
        'dark-border': '#444444',
        'light-text': '#e0e0e0',
        'medium-text': '#b0b0b0',
        'dark-text': '#808080',
        'accent-gray': '#666666',
        'accent-color': '#cac292', // rgb(202 194 146)に近い色
        'accent-color-light': '#e0d8b0', // より明るいバージョン
        'accent-color-dark': '#8b8460', // より暗いバージョン
        'link-DEFAULT': '#cac292', // accent-color
        'link-hover': '#e0d8b0',   // accent-color-light
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Merriweather', 'serif'],
        mono: ['Fira Code', 'monospace'],
      },
      spacing: {
        '72': '18rem',
        '84': '21rem',
        '96': '24rem',
      },
      screens: {
        'xs': '480px',
      },
    },
  },
  safelist: [
    'text-success-DEFAULT',
    'border-success-DEFAULT',
    'hover:bg-success-light',
    'text-danger-DEFAULT',
    'border-danger-DEFAULT',
    'hover:bg-danger-light',
    'text-info-DEFAULT',
    'border-info-DEFAULT',
    'hover:bg-info-light',
    'text-warning-DEFAULT',
    'border-warning-DEFAULT',
    'hover:bg-warning-light',
    'text-primary-DEFAULT',
    'border-primary-DEFAULT',
    'hover:bg-primary-light',
    'text-secondary-DEFAULT',
    'border-secondary-DEFAULT',
    'hover:bg-secondary-light',
    'text-link-DEFAULT',
    'hover:text-link-hover',
  ],
  plugins: [],
}
