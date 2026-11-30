import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  define: {
    'import.meta.env.VITE_ENABLE_LOCAL_DEMO': JSON.stringify('true'),
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
