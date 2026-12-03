import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/newtonPreview.css';
import { DesignShowcaseApp } from './components/DesignShowcaseApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DesignShowcaseApp />
  </StrictMode>
);
