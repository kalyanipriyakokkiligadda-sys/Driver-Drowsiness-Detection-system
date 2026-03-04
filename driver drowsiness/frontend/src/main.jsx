import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: 'rgba(17, 24, 39, 0.95)',
            color: '#f3f4f6',
            border: '1px solid rgba(55, 65, 81, 0.5)',
            backdropFilter: 'blur(12px)',
            borderRadius: '12px',
          },
          success: { iconTheme: { primary: '#22c55e', secondary: '#f3f4f6' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#f3f4f6' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
