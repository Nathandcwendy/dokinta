/**
 * Vite configuration enabling React fast refresh and Tailwind CSS v4 integration.
 */
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5176,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
});
