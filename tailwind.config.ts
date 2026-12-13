import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#090d12",
        panel: "#11171f",
        lime: "#c8ff4a",
        cyan: "#66d9ff"
      }
    }
  },
  plugins: []
} satisfies Config;
