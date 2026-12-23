import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import './app.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)
if (import.meta.env.MODE !== 'preview' && import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {})
}
