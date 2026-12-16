import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  base: "./", // lets the built site work from any folder, e.g. GitHub Pages
});
