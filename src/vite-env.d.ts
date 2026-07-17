/// <reference types="vite/client" />

// Allow TypeScript to import .geojson files (Vite handles them as JSON)
declare module '*.geojson' {
  const value: unknown
  export default value
}
