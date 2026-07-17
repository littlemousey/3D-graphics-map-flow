import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Vite's built-in JSON plugin only handles .json files.
// This plugin teaches Vite to treat .geojson files the same way
// — wrapping their content in `export default` so they become ES modules.
const geojsonPlugin: Plugin = {
  name: 'geojson',
  transform(src, id) {
    if (id.endsWith('.geojson')) {
      return `export default ${src}`
    }
  },
}

export default defineConfig({
  plugins: [react(), geojsonPlugin],
})
