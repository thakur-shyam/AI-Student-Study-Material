import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2563EB",
          dark: "#172554",
          light: "#EFF6FF",
        },
        surface: "#FFFFFF",
        canvas: "#F8FAFC",
        border: "#E2E8F0",
        ink: {
          primary: "#1E293B",
          secondary: "#64748B",
        },
      },
    },
  },
  plugins: [],
};

export default config;
