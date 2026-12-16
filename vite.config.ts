import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves the site from this folder. It must match the repository name.
  base: "/stellar-x402-tracker/",
});
