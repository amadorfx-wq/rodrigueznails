import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nProvider } from './shared/i18n.jsx'
import './styles/globals.css'
import Gallery from './gallery/Gallery.jsx'
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <Gallery />
    </I18nProvider>
  </StrictMode>,
)
