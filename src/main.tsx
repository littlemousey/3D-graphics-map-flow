import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

// Slides are lazy-loaded so they add nothing to the app bundle.
const Slides = lazy(() => import('./slides/Slides.tsx'))

const isSlides = () => window.location.hash.startsWith('#/slides')

function Root() {
  const [showSlides, setShowSlides] = useState(isSlides)

  useEffect(() => {
    const onHash = () => setShowSlides(isSlides())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return showSlides ? <Suspense fallback={null}><Slides /></Suspense> : <App />
}

// StrictMode removed to fix canvas sizing; try re-adding it later.
createRoot(document.getElementById('root')!).render(<Root />)
