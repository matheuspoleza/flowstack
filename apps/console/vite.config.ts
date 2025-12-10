import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@flowstack/domain': path.resolve(__dirname, '../../packages/domain/src/index.ts'),
      '@flowstack/canvas-engine': path.resolve(__dirname, '../../packages/canvas-engine/src/index.tsx'),
      '@flowstack/api-client': path.resolve(__dirname, '../../packages/api-client/src/index.ts'),
      '@flowstack/ui': path.resolve(__dirname, '../../packages/ui/src/index.ts'),
    },
  },
  server: {
    port: 5173,
  },
  optimizeDeps: {
    exclude: ['@flowstack/domain', '@flowstack/canvas-engine', '@flowstack/api-client', '@flowstack/ui'],
  },
});


