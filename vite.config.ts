import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const adminRootPlugin: Plugin = {
  name: 'admin-root-page',
  configureServer(server) {
    server.middlewares.use((request, _response, next) => {
      if (request.url === '/') request.url = '/admin.html'
      next()
    })
  },
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    ...(mode === 'admin' ? [adminRootPlugin] : []),
  ],
  server: {
    host: '127.0.0.1',
    port: mode === 'admin' ? 5174 : 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: {
        public: resolve(root, 'index.html'),
        admin: resolve(root, 'admin.html'),
        about: resolve(root, 'about.html'),
        projects: resolve(root, 'projects.html'),
      },
    },
  },
}))
