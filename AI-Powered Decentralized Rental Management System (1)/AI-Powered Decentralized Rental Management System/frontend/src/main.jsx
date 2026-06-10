import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { Toaster } from 'react-hot-toast'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Toaster position="top-right" toastOptions={{
      style: {
        background: '#fff',
        color: '#1e293b',
        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
        borderRadius: '0.75rem',
        border: '1px solid #e2e8f0',
        fontSize: '0.875rem',
        fontWeight: '500'
      }
    }} />
  </React.StrictMode>,
)
