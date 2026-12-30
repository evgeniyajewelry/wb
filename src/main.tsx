import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import AdminEntry from './components/AdminEntry';
import { loadSiteContent } from './data/cms';
import './index.css';

const root = createRoot(document.getElementById('root')!);
if (window.location.pathname.replace(/\/$/, '') === '/admin') {
  root.render(<AdminEntry />);
} else {
  void loadSiteContent().finally(() => root.render(<App />));
}
