import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import AdminApp from './admin/AdminApp';
import './index.css';

const root = createRoot(document.getElementById('root')!);
if (window.location.pathname.replace(/\/$/, '') === '/admin') {
  root.render(<AdminApp />);
} else {
  root.render(<App />);
}
