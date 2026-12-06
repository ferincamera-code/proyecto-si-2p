import { createRoot } from 'react-dom/client';
import App from '../../mobile/App.js';

window.addEventListener('error', (e) => (window.__errors = [...(window.__errors || []), String(e.message)]));
createRoot(document.getElementById('root')).render(<App />);
