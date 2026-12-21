const { erva, cuia, neutral, semantic } = require('../../packages/brand/tokens');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: erva,
        accent: cuia,
        gray: neutral,
        success: semantic.success,
        warning: semantic.warning,
        danger: semantic.error,
        sidebar: {
          DEFAULT: neutral[900],
          hover: neutral[800],
          active: neutral[950],
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
