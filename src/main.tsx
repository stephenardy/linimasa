import '@fontsource-variable/archivo'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles/global.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { TimelinePage } from './components/pages/TimelinePage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TimelinePage />
  </StrictMode>,
)
