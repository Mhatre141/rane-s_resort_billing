/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Coastal Luxury / Beachside Resort Palette
        sand: {
          50: '#FDFCF9',
          100: '#FAF6EF',
          200: '#F4EBDD', // Primary Sand
          300: '#EBDDC7',
          400: '#DEC9AA',
          500: '#CFB58D',
          DEFAULT: '#F4EBDD',
        },
        ivory: {
          50: '#FFFFFF',
          100: '#FCFBF8',
          200: '#FAF8F2', // Primary Ivory
          300: '#F3EFE3',
          DEFAULT: '#FAF8F2',
        },
        seafoam: {
          50: '#F2F8F8',
          100: '#E2F0F1',
          200: '#C7E4E5',
          300: '#A9D4D5',
          400: '#8DBFC0', // Primary Seafoam
          500: '#6FAAA9',
          600: '#529190',
          DEFAULT: '#8DBFC0',
        },
        ocean: {
          50: '#F0F6F7',
          100: '#D7E7EB',
          200: '#A9CFD7',
          300: '#75B0BE',
          400: '#478E9F',
          500: '#2F7483',
          600: '#245B68', // Primary Ocean
          700: '#1C4650',
          800: '#15343B',
          900: '#0E2227',
          DEFAULT: '#245B68',
        },
        driftwood: {
          50: '#FAF7F3',
          100: '#F2ECE2',
          200: '#E2D5C3',
          300: '#CFBDA1',
          400: '#B89570', // Primary Driftwood
          500: '#9E7A53',
          600: '#7E613F',
          DEFAULT: '#B89570',
        },
        charcoal: {
          DEFAULT: '#1E282A',
          700: '#354346',
          800: '#263235',
          900: '#1A2325',
        },
        muted: {
          300: '#94A3A6',
          400: '#76878A',
          DEFAULT: '#5A6B6E',
          600: '#485659',
        },
        warmgrey: {
          50: '#FAF8F4',
          100: '#F3EFE7',
          200: '#E8E1D5',
          DEFAULT: '#E8E1D5',
          300: '#D7CEBE',
          400: '#C2B8A5',
        },
        subtlegreen: {
          50: '#F2F7F4',
          100: '#E3EFE7',
          500: '#3D8B68',
          600: '#2F7354',
          700: '#235A41',
          DEFAULT: '#3D8B68',
        },
        mutedamber: {
          50: '#FDF8F0',
          100: '#FBF0DD',
          500: '#C78C32',
          600: '#A87122',
          DEFAULT: '#C78C32',
        },
        restrainedred: {
          50: '#FDF3F2',
          100: '#FBE4E2',
          500: '#C64D47',
          600: '#A93B35',
          DEFAULT: '#C64D47',
        },
      },

      fontFamily: {
        serif: ['Georgia', 'Cambria', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

