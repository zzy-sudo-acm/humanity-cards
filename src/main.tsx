import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/newtonPreview.css';
import './styles/urCrafts.css';
import './styles/ssrCrafts.css';
import './styles/standardCrafts.css';
import './styles/museumUi.css';
import { HumanityApp } from './components/HumanityApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HumanityApp />
  </StrictMode>
);
