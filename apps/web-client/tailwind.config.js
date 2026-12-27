const {
  erva,
  cuia,
  neutral,
  semantic,
  portal,
} = require("../../packages/brand/tokens");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        primary: portal.green,
        portal: portal.sections,
        accent: cuia,
        gray: portal.neutral,
        success: semantic.success,
        warning: semantic.warning,
        danger: semantic.error,
      },
      fontFamily: {
        sans: ["Geist", "Arial", "sans-serif"],
        heading: ["Geist", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};
