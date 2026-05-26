import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nProvider } from './shared/i18n.jsx'
import './styles/globals.css'
import Blog from './blog/Blog.jsx'
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <Blog />
    </I18nProvider>
  </StrictMode>,
)
