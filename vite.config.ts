import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  define: {
    global: "window",  // 👈 this is the key fix
  },
  plugins: [react(), tailwindcss(),],
  optimizeDeps: {
    exclude: [
      '@editorjs/editorjs',
      '@editorjs/header',
      '@editorjs/list'
    ]
  }
})
