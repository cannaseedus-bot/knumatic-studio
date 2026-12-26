import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 7620,
    open: "/studio",
    proxy: {
      "/mcp": {
        target: "https://mcp.kuhul.dev",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/mcp/, "/mcp"),
      },
    },
  },
});
