// vite.config.js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // proxy all /api requests to your backend
      "/api": {
        target: "https://localhost:7068", // set to your backend origin
        changeOrigin: true,
        secure: false
      }
    }
  }
});
