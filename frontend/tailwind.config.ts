import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4f0',
          100: '#d9e5d6',
          200: '#b3cbb0',
          300: '#8db189',
          400: '#679763',
          500: '#5a8a55',  // Main moss green
          600: '#4a7246',
          700: '#3a5a37',
          800: '#2a4228',
          900: '#1a2a19',
        },
        accent: {
          DEFAULT: '#8B7355',  // Hollow brown
          light: '#A8927A',
          dark: '#6E5C44',
        }
      }
    },
  },
  plugins: [],
}
export default config