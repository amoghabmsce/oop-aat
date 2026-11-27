import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles/tokens.css';
import './styles/skeleton.css';
import './styles/auth.css';
import './styles/atlas-login.css';
import './styles/atlas-profile.css';
import './styles/text-styles.css';
import './styles/home.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
