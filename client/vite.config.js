import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Проксируем /api на бэкенд, чтобы клиент не зависел
    // от конкретного адреса сервера (и чтобы обойти CORS при желании)
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});