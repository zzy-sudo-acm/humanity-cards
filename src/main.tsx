import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/newtonPreview.css';
import { NewtonShowcaseApp } from './components/NewtonShowcaseApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NewtonShowcaseApp />
  </StrictMode>
);
