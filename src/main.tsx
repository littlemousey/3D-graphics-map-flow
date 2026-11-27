import { createRoot } from 'react-dom/client'
import App from './App.tsx'

// StrictMode removed to fix canvas sizing; try re-adding it later.
createRoot(document.getElementById('root')!).render(<App />)
