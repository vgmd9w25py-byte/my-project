import { createRoot } from 'react-dom/client';
import { App, type Saved } from './App';
import './styles.css';

declare global {
  interface Window {
    claude?: {
      hot?: {
        data?: Saved;
        ready?: (start: (saved: Saved) => void) => void;
        snapshot?: (state: () => Saved) => void;
      };
    };
  }
}

const start = (saved: Saved) =>
  createRoot(document.getElementById('root')!).render(<App saved={saved ?? {}} />);
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});
