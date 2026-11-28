import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  base:
    process.env.VITE_ADMIN_BASE ||
    (command === 'build' ? '/admin/' : '/'),
  plugins: [react()],
  server: {
    port: 3001,
    open: false,
  },
}));
