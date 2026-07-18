import './styles/tokens.css'
import './styles/app.css'
import './styles/auth.css'
import './styles/polish.css'
import './styles/phase-d.css'
import './styles/phase-e.css'
import './styles/phase-f.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
