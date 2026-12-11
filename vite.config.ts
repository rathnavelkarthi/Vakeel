import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiKey = env.STARTUP_API_KEY || ''
  const apiBase = env.STARTUP_API_BASE || 'https://startupapi.io/v1'
  const cartesiaKey = env.CARTESIA_API_KEY || ''
  const cartesiaBase = env.CARTESIA_API_BASE || 'https://api.cartesia.ai'

  const proxyConfig = {
    '/api/llm': {
      target: apiBase,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api\/llm/, ''),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'User-Agent': 'VakeelApp/1.0',
      },
    },
    '/api/cartesia': {
      target: cartesiaBase,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api\/cartesia/, ''),
      headers: {
        Authorization: `Bearer ${cartesiaKey}`,
        'Cartesia-Version': '2025-04-16',
        'User-Agent': 'VakeelApp/1.0',
      },
    },
  }

  return {
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (/[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]/.test(id)) {
              return 'vendor-react'
            }
            if (/[\\/]node_modules[\\/]framer-motion[\\/]/.test(id)) {
              return 'vendor-motion'
            }
            if (/[\\/]node_modules[\\/]lucide-react[\\/]/.test(id)) {
              return 'vendor-icons'
            }
            if (/[\\/]node_modules[\\/]react-router(?:-dom)?[\\/]/.test(id)) {
              return 'vendor-router'
            }
            // Stable name so the budget gate can apply R5's dedicated 180 KB
            // cap to the opt-in hero's 3D chunk instead of the 80 KB route cap.
            if (/[\\/]node_modules[\\/]three[\\/]/.test(id)) {
              return 'vendor-three'
            }
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: proxyConfig,
    },
    preview: {
      port: 5173,
      proxy: proxyConfig,
    },
  }
})
