import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nProvider } from './shared/i18n.jsx'
import './styles/globals.css'
import Booking from './booking/Booking.tsx'
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <Booking />
    </I18nProvider>
  </StrictMode>,
)
