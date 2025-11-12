import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'), // ربط @ بمجلد src
    },
  },
  build: {
    outDir: 'dist', // نفس المسار الذي نسخناه لاحقاً إلى nginx
  },
});
