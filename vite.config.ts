import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import renderer from 'vite-plugin-electron-renderer'
import fs from 'node:fs'
import path from 'node:path'

import esbuild from 'esbuild'

const MOCK_UI_MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

function resumeMockUiPlugin(): Plugin {
  const mockSrcDir = path.resolve(process.cwd(), 'ui-prototype', 'mock')

  return {
    name: 'resume-mock-ui',
    configureServer(server) {
      server.middlewares.use('/mock-ui', (req, res, next) => {
        if (!fs.existsSync(mockSrcDir)) return next()
        const rawPath = (req.url || '/').split('?')[0]
        let relPath = decodeURIComponent(rawPath).replace(/^\/+/, '')
        if (!relPath || relPath.endsWith('/')) {
          relPath = path.join(relPath, 'index.html')
        }
        const targetPath = path.resolve(mockSrcDir, relPath)
        if (targetPath !== mockSrcDir && !targetPath.startsWith(mockSrcDir + path.sep)) {
          res.statusCode = 403
          res.end('Forbidden')
          return
        }
        if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
          return next()
        }
        const ext = path.extname(targetPath).toLowerCase()
        if (MOCK_UI_MIME_TYPES[ext]) {
          res.setHeader('Content-Type', MOCK_UI_MIME_TYPES[ext])
        }
        res.setHeader('Cache-Control', 'no-cache')
        fs.createReadStream(targetPath).pipe(res)
      })
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist')
      const targetDir = path.join(distDir, 'mock-ui')
      if (fs.existsSync(mockSrcDir) && fs.existsSync(distDir)) {
        fs.cpSync(mockSrcDir, targetDir, { recursive: true, force: true })
      }
    },
  }
}

function buildPreloadsPlugin() {
  function rebuild() {
    esbuild.buildSync({
      entryPoints: ['electron/preload.ts'],
      outfile: 'dist-electron/preload.cjs',
      bundle: true,
      format: 'cjs',
      platform: 'node',
      external: ['electron'],
    })
    esbuild.buildSync({
      entryPoints: ['electron/views/viewPreload.ts'],
      outfile: 'dist-electron/viewPreload.cjs',
      bundle: true,
      format: 'cjs',
      platform: 'node',
      external: ['electron'],
    })
  }

  return {
    name: 'build-preloads',
    buildStart() {
      rebuild()
    },
    handleHotUpdate({ file }) {
      if (
        file.includes('preload') ||
        file.includes('viewPreload') ||
        file.includes('safeDom') ||
        file.includes('bookCommandParser') ||
        file.includes('bookBridgeActions')
      ) {
        rebuild()
      }
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    open: false,
    host: '127.0.0.1',
  },
  plugins: [
    react(),
    resumeMockUiPlugin(),
    buildPreloadsPlugin(),
    electron([
      {
        entry: 'electron/main.ts',
        vite: {
          build: {
            rollupOptions: {
              external: ['@seald-io/nedb'],
            },
          },
        },
      },
    ]),
    renderer(),
  ],
})
