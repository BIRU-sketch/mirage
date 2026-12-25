import { galleries } from './scripts/world/galleryCache.mjs'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins:[galleries()],
  server: {
    watch: { ignored: ['**/.venv/**', '**/.cache/**', '**/release/**', '**/public/world/blocks/**', '**/public/world/trees/**', '**/scripts/survey.mjs', '**/docs/**'] },
    fs: { deny: ['.env', '.env.*', '**/*.{crt,pem}', '**/.git/**', '**/.cache/**', '**/.venv/**'] },
  },
  build: {
    target: 'es2022',
    // Keep the renderer and its math library reusable while assets, the
    // flight deck and district content change between playable builds.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'shaders', test: /\.glsl(?:\?raw)?$/, priority: 3 },
            { name: 'three-core', test: /node_modules[\\/]three[\\/]build[\\/]three\.core/, priority: 2 },
            { name: 'three-renderer', test: /node_modules[\\/]three[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
  worker: { format: 'es' },
})
