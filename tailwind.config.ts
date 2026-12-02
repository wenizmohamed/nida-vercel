import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Tajawal", "IBM Plex Sans Arabic", "system-ui", "sans-serif"],
        display: ["Noto Kufi Arabic", "Space Grotesk", "Tajawal", "sans-serif"],
        mono: ["Space Grotesk", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
