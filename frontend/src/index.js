import React from 'react';
import ReactDOM from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import { authConfig } from './config/auth';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

Amplify.configure(authConfig);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

reportWebVitals();
