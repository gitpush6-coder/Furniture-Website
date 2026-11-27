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
          DEFAULT: '#244B3C',
          dark: '#19352A',
          light: '#326551',
          50: '#F1F6F4',
          100: '#DFECE6',
          200: '#BFDACD',
          800: '#1D3D31',
          900: '#12261E',
        },
        secondary: {
          DEFAULT: '#EAE4D8',
          dark: '#D5CBB9',
          light: '#F6F3ED',
          50: '#FBF9F6',
        },
        brandBg: '#FAF9F6',
        brandText: {
          DEFAULT: '#252525',
          muted: '#626262',
          light: '#8E8E8E',
        },
        accent: {
          DEFAULT: '#B99A62',
          hover: '#9E814E',
          light: '#DECDB0',
          50: '#FBF7F0',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(36, 75, 60, 0.06)',
        'card': '0 10px 30px -4px rgba(36, 75, 60, 0.08)',
        'elevated': '0 20px 40px -6px rgba(36, 75, 60, 0.12)',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
    },
  },
  plugins: [],
}
