import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17202a",
        line: "#d7dde4",
        panel: "#f7f9fb",
        critical: "#b42318",
        warning: "#b54708",
        ok: "#027a48"
      }
    }
  },
  plugins: []
};

export default config;
