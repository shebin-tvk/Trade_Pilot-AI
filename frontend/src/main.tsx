import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { store } from './app/store';
import { queryClient } from './app/queryClient';
import { restoreSession } from './features/auth/auth.session';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode><Provider store={store}><QueryClientProvider client={queryClient}>
    <BrowserRouter><App/></BrowserRouter>
  </QueryClientProvider></Provider></StrictMode>,
);
// Start exactly once, outside React effects (StrictMode does not rotate cookies twice).
void restoreSession();
