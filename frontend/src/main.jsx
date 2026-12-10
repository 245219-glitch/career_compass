import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { applySavedSettings } from './utils/theme.js';
import './styles/global.css';
import './styles/themes.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/site.css';
import './portfolio/styles/resume.css';
import './styles/auth.css';
import './styles/skillpath-extras.css';
import './styles/responsive.css';
import './styles/careercompass.css';
import './styles/landing.css';

applySavedSettings(); // saved theme shows before the first paint (Cappuccino by default)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </HashRouter>
  </StrictMode>
);
