/**
 * Browser entry point. index.html loads this file as a module script.
 *
 * It imports the global stylesheet (index.css: Tailwind plus the UGA color tokens)
 * and renders <App /> into <div id="root"> from index.html.
 *
 * StrictMode only matters in development: React mounts components twice there to
 * surface side effects, so the JSON requests in dataStore.loadData show up twice in
 * the Network tab during `npm run dev`. Production builds send them once.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
