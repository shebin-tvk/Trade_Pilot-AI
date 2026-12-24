import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { store } from '../app/store';
import { queryClient, sessionKey } from '../app/queryClient';
import { setAuthStatus } from '../features/auth/auth.slice';
import { GuestOnly, RequireAuth, RequireRole } from '../routes/guards';
import type { Session } from '../features/auth/auth.schemas';

const session: Session = {
  user: { _id: '1', name: 'Test', email: 'test@example.com', role: 'USER', status: 'ACTIVE' },
  portfolio: { userId: '1', initialBalance: 10_000_000, availableBalance: 10_000_000, investedAmount: 0, realizedPnL: 0, currency: 'INR', tradingMode: 'PAPER' },
};
afterEach(() => { cleanup(); queryClient.clear(); store.dispatch(setAuthStatus('anonymous')); });

function renderRoutes(path: string) {
  render(<Provider store={store}><QueryClientProvider client={queryClient}><MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route element={<GuestOnly/>}><Route path="/login" element={<p>Sign in page</p>}/></Route>
      <Route element={<RequireAuth/>}>
        <Route element={<RequireRole role="USER"/>}><Route path="/dashboard" element={<p>Portfolio page</p>}/></Route>
        <Route element={<RequireRole role="ADMIN"/>}><Route path="/admin" element={<p>Admin page</p>}/></Route>
      </Route>
      <Route path="/forbidden" element={<p>Access denied</p>}/>
    </Routes>
  </MemoryRouter></QueryClientProvider></Provider>);
}
function authenticate(role: 'USER' | 'ADMIN') {
  queryClient.setQueryData(sessionKey, { ...session, user: { ...session.user, role } });
  store.dispatch(setAuthStatus('authenticated'));
}
describe('route authorization', () => {
  it('redirects unauthenticated visitors', async () => {
    store.dispatch(setAuthStatus('anonymous')); renderRoutes('/dashboard');
    expect(await screen.findByText('Sign in page')).toBeTruthy();
  });
  it('does not render protected content while checking session', () => {
    store.dispatch(setAuthStatus('checking')); renderRoutes('/dashboard');
    expect(screen.queryByText('Portfolio page')).toBeNull();
    expect(screen.getByRole('status')).toBeTruthy();
  });
  it('rejects USER access to /admin', async () => {
    authenticate('USER'); renderRoutes('/admin');
    expect(await screen.findByText('Access denied')).toBeTruthy();
  });
  it('allows ADMIN access to /admin', async () => {
    authenticate('ADMIN'); renderRoutes('/admin');
    expect(await screen.findByText('Admin page')).toBeTruthy();
  });
  it('redirects a signed in USER away from login', async () => {
    authenticate('USER'); renderRoutes('/login');
    expect(await screen.findByText('Portfolio page')).toBeTruthy();
  });
});
