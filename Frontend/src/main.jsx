import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#f9f1d8',
            color: '#1f2937',
            borderRadius: '12px',
            border: '2px solid #1f2937',
            boxShadow: '4px 4px 0 0 rgba(31,41,55,0.9)',
          },
          success: {
            iconTheme: {
              primary: '#16a34a',
              secondary: '#f9f1d8',
            },
          },
          error: {
            iconTheme: {
              primary: '#dc2626',
              secondary: '#f9f1d8',
            },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
