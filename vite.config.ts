import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

/** Memindahkan skrip inline ke akhir <body> agar layar pembuka tampil sebelum skrip selesai diunduh. */
const scriptLast = (): Plugin => ({
  name: 'script-last',
  enforce: 'post',
  generateBundle(_, bundle) {
    for (const f of Object.values(bundle)) {
      if (f.type !== 'asset' || !f.fileName.endsWith('.html')) continue
      const html = String(f.source)
      const a = html.indexOf('<script type="module"')
      const b = html.indexOf('</script>', a) + 9
      const end = html.lastIndexOf('</body>')
      if (a < 0 || b > end) continue
      f.source = html.slice(0, a) + html.slice(b, end) + html.slice(a, b) + html.slice(end)
    }
  },
})

// Hasil build adalah satu file dist/index.html yang bisa dibuka langsung atau diunggah ke hosting mana pun.
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile({ removeViteModuleLoader: true }), scriptLast()],
  assetsInclude: ['**/*.glb'],
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 20_000 },
})
