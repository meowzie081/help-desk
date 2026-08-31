import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css'; // кастомные стили поверх Bootstrap
import App from './App.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);