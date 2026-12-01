import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig(({ mode }) => {
  const { PORT = '5000' } = loadEnv(mode, root, '');
  return {
    root, plugins: [react()],
    server: { host: 'localhost', port: 5173, strictPort: true,
      proxy: { '/api': 'http://127.0.0.1:' + PORT } }
  };
});
