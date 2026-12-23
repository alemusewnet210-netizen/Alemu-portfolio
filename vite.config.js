import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiEnabled = mode === 'production' || Boolean(env.DATABASE_URL || env.VITE_API_BASE)
  const apiPort = env.PORT || '5001'

  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_API_ENABLED': JSON.stringify(apiEnabled),
    },
    server: {
      strictPort: true,
      proxy: {
        '/api': `http://127.0.0.1:${apiPort}`,
      },
    },
  }
})
