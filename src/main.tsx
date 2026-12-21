import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { SettingsProvider } from './context/SettingsContext';
import './index.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found.');

// The app is always served from /umrah-companion/ (Vite's `base`), matching
// GitHub Pages; strip the trailing slash for React Router's basename.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

createRoot(container).render(
  <StrictMode>
    <SettingsProvider>
      <BrowserRouter basename={basename}>
        <App />
      </BrowserRouter>
    </SettingsProvider>
  </StrictMode>,
);
