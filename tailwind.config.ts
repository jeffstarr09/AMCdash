import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Amazon Ads brand
        squid: {
          DEFAULT: "#161D26",
          900: "#0F141C",
          800: "#1B232E",
          700: "#222C39",
          600: "#2C3745",
          500: "#3A4555",
        },
        smile: {
          DEFAULT: "#FF6200",
          600: "#E55700",
          400: "#FF8A3D",
          100: "#FFE0CC",
        },
        offwhite: "#F5F3EF",
        cobalt: {
          DEFAULT: "#A3AAB5",
          dark: "#7B828D",
          light: "#C7CCD3",
        },
        // Tertiary
        echo: "#00A8E1",
        ocean: "#146EB4",
        forest: "#007185",
        plum: "#7A5195",
        coral: "#E47911",
        leaf: "#3FA34D",
      },
      fontFamily: {
        display: [
          "Amazon Ember Display",
          "Ember Modern Display",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        sans: [
          "Amazon Ember",
          "Amazon Ember Regular",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
