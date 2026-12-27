import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/space.css';
import { App } from './App';

// Route cross-origin public MCP relay calls through https://nothingup.org/api/mcp/public-proxy
// when running inside Hugging Face Spaces or any non-nothingup.org host, without editing wire.ts.
const win = window as unknown as {
  __NOTHINGUP_DESKTOP__?: { apiBase?: string; token?: string; platform?: string };
};
if (location.hostname !== 'nothingup.org' && !win.__NOTHINGUP_DESKTOP__) {
  win.__NOTHINGUP_DESKTOP__ = { apiBase: 'https://nothingup.org' };
}

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Missing #root element');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
