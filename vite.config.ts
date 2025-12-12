import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    mode === "development"
      ? {
          name: "inject-chef-dev",
          transform(code, id) {
            if (id.includes("main.tsx")) {
              return {
                code: `${code}

/* Added by Vite plugin inject-chef-dev */
window.addEventListener('message', async (message) => {
  if (message.source !== window.parent) return;
  if (message.data.type !== 'chefPreviewRequest') return;

  const worker = await import('https://chef.convex.dev/scripts/worker.bundled.mjs');
  await worker.respondToMessage(message);
});
            `,
                map: null,
              };
            }
            return null;
          },
        }
      : null,
  ].filter(Boolean),

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  // 🟩🟩🟩 NGROK MUAMMOSINI HAL QILUVCHI QISMI 🟩🟩🟩
  server: {
    host: true, // local network + ngrok uchun
    strictPort: false,
    allowedHosts: true, // barcha ngrok hostlariga ruxsat
    // Agar faqat bitta domenni ruxsat bermoqchi bo'lsang:
    // allowedHosts: ["unchested-donn-intestinal.ngrok-free.dev"],
  },
}));
