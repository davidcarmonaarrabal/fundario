import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import fs from 'node:fs'
import path from 'node:path'

// Escribe en sw.js la lista de archivos que se guardan para abrir la app sin conexión.
const serviceWorker = () => ({
  name: 'service-worker',
  writeBundle(opts, bundle) {
    const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html')
    const src = fs.readFileSync('src/sw.js', 'utf8')
      .replace('__VERSION__', String(Date.now()))
      .replace('__FILES__', JSON.stringify(['/', '/manifest.webmanifest', '/icon-192.png', ...files.map((f) => '/' + f)]))
    fs.writeFileSync(path.join(opts.dir, 'sw.js'), src)
  },
})

export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'preview' ? viteSingleFile() : serviceWorker()],
  // Se cargan solo al importar o exportar: sin esto, en desarrollo Vite los descubre tarde y la primera carga falla.
  optimizeDeps: { include: ['read-excel-file/universal-single-thread', 'write-excel-file/universal-single-thread'] },
  build: mode === 'preview' ? { outDir: 'dist-preview', copyPublicDir: false } : {},
}))
