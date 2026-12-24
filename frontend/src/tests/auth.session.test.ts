import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import { api, cookieClient, login, register, restoreSession, logout, changePassword, updateProfile } from '../features/auth/auth.session';
import { store } from '../app/store';
import { queryClient, sessionKey } from '../app/queryClient';
import type { Session } from '../features/auth/auth.schemas';

const user = { _id: 'u1', name: 'Test User', email: 'test@example.com', role: 'USER' as const, status: 'ACTIVE' as const };
const portfolio = { userId: 'u1', initialBalance: 10_000_000, availableBalance: 10_000_000, investedAmount: 0, realizedPnL: 0, currency: 'INR' as const, tradingMode: 'PAPER' as const };
const session = { user, portfolio };
const authData = { ...session, accessToken: 'access-1' };
const ok = (data: unknown) => ({ statusCode: 200, success: true, message: 'OK', data });
const credentials = { email: user.email, password: 'Strong#123' };
let cookies: MockAdapter;
let protectedApi: MockAdapter;
const state = () => store.getState().auth.status;

beforeEach(async () => {
  cookies = new MockAdapter(cookieClient);
  protectedApi = new MockAdapter(api);
  cookies.onPost('/auth/logout').reply(200, ok(null));
  await logout();
  cookies.reset();
});
afterEach(() => { cookies.restore(); protectedApi.restore(); queryClient.clear(); });

async function signIn() {
  cookies.onPost('/auth/login').reply(200, ok(authData));
  await login(credentials);
}

describe('session lifecycle', () => {
  it('logs in and caches server portfolio without storing token in Redux or storage', async () => {
    await signIn();
    expect(state()).toBe('authenticated');
    expect(queryClient.getQueryData(sessionKey)).toEqual(session);
    expect(JSON.stringify(store.getState())).not.toContain('access-1');
    expect(JSON.stringify(localStorage)).not.toContain('access-1');
    expect(JSON.stringify(sessionStorage)).not.toContain('access-1');
  });
  it('registers with no role field and auto authenticates', async () => {
    cookies.onPost('/auth/register').reply(config => {
      expect(JSON.parse(config.data)).not.toHaveProperty('role');
      return [201, { ...ok(authData), statusCode: 201 }];
    });
    await register({ ...credentials, name: user.name, confirmPassword: credentials.password });
    expect(state()).toBe('authenticated');
  });
  it('keeps guest status on invalid login', async () => {
    cookies.onPost('/auth/login').reply(401, {});
    await expect(login(credentials)).rejects.toBeDefined();
    expect(state()).toBe('anonymous');
    expect(cookies.history.post.filter(r => r.url === '/auth/refresh-token')).toHaveLength(0);
  });
  it('restores session via refresh then authenticated /me', async () => {
    cookies.onPost('/auth/refresh-token').reply(200, ok({ accessToken: 'fresh' }));
    protectedApi.onGet('/auth/me').reply(config => {
      expect(config.headers?.Authorization).toBe('Bearer fresh');
      return [200, ok(session)];
    });
    await restoreSession();
    expect(state()).toBe('authenticated');
  });
  it('deduplicates simultaneous restore calls', async () => {
    cookies.onPost('/auth/refresh-token').reply(200, ok({ accessToken: 'fresh' }));
    protectedApi.onGet('/auth/me').reply(200, ok(session));
    await Promise.all([restoreSession(), restoreSession()]);
    expect(cookies.history.post.filter(r => r.url === '/auth/refresh-token')).toHaveLength(1);
  });
  it('treats a missing refresh session as anonymous', async () => {
    cookies.onPost('/auth/refresh-token').reply(401, {});
    await restoreSession();
    expect(state()).toBe('anonymous');
  });
  it('shows unavailable state on network outage during restore', async () => {
    cookies.onPost('/auth/refresh-token').networkError();
    await restoreSession();
    expect(state()).toBe('unavailable');
  });
  it('rotates once for concurrent 401 requests and retries both', async () => {
    await signIn();
    cookies.onPost('/auth/refresh-token').reply(async () => {
      await new Promise(resolve => setTimeout(resolve, 20));
      return [200, ok({ accessToken: 'access-2' })];
    });
    protectedApi.onGet('/auth/me').reply(config =>
      config.headers?.Authorization === 'Bearer access-2' ? [200, ok(session)] : [401, {}]);
    const result = await Promise.all([api.get('/auth/me'), api.get('/auth/me')]);
    expect(result.map(r => r.status)).toEqual([200, 200]);
    expect(cookies.history.post.filter(r => r.url === '/auth/refresh-token')).toHaveLength(1);
  });
  it('does not retry a forbidden request', async () => {
    await signIn();
    protectedApi.onGet('/auth/admin/check').reply(403, {});
    await expect(api.get('/auth/admin/check')).rejects.toBeDefined();
    expect(cookies.history.post.filter(r => r.url === '/auth/refresh-token')).toHaveLength(0);
  });
  it('does not automatically replay a future trade order', async () => {
    await signIn();
    protectedApi.onPost('/orders').reply(401, {});
    await expect(api.post('/orders', { quantity: 1 })).rejects.toBeDefined();
    expect(protectedApi.history.post).toHaveLength(1);
  });
  it('clears session and private cache when refresh is rejected', async () => {
    await signIn();
    cookies.onPost('/auth/refresh-token').reply(401, {});
    protectedApi.onGet('/auth/me').reply(401, {});
    await expect(api.get('/auth/me')).rejects.toBeDefined();
    expect(state()).toBe('anonymous');
    expect(queryClient.getQueryData(sessionKey)).toBeUndefined();
  });
  it('stops after a second 401 rather than refreshing infinitely', async () => {
    await signIn();
    cookies.onPost('/auth/refresh-token').reply(200, ok({ accessToken: 'access-2' }));
    protectedApi.onGet('/auth/me').reply(401, {});
    await expect(api.get('/auth/me')).rejects.toBeDefined();
    expect(protectedApi.history.get).toHaveLength(2);
    expect(state()).toBe('anonymous');
  });
  it('patches and updates the cached profile', async () => {
    await signIn();
    protectedApi.onPatch('/auth/profile').reply(200, ok({ user: { ...user, name: 'New Name' } }));
    await updateProfile({ name: 'New Name' });
    expect(queryClient.getQueryData<Session>(sessionKey)?.user.name).toBe('New Name');
  });
  it('logs out and clears query cache', async () => {
    await signIn();
    cookies.onPost('/auth/logout').reply(200, ok(null));
    await logout();
    expect(state()).toBe('anonymous');
    expect(queryClient.getQueryData(sessionKey)).toBeUndefined();
  });
  it('does not claim logout succeeded if server is unreachable', async () => {
    await signIn();
    cookies.onPost('/auth/logout').networkError();
    await expect(logout()).rejects.toBeDefined();
    expect(state()).toBe('authenticated');
  });
  it('does not retry a wrong current password', async () => {
    await signIn();
    protectedApi.onGet('/auth/me').reply(200, ok(session));
    cookies.onPatch('/auth/change-password').reply(401, {});
    await expect(changePassword({ currentPassword: 'Wrong#123', newPassword: 'NewStrong#123', confirmPassword: 'NewStrong#123' })).rejects.toBeDefined();
    expect(cookies.history.patch).toHaveLength(1);
    expect(state()).toBe('authenticated');
  });
  it('clears the old account when another tab announces a session change', async () => {
    await signIn();
    const key = 'tradepilot.auth.change';
    localStorage.setItem(key, 'different-tab-change');
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: 'different-tab-change' }));
    expect(state()).toBe('anonymous');
    expect(queryClient.getQueryData(sessionKey)).toBeUndefined();
  });
  it('rejects a mismatched portfolio owner', async () => {
    cookies.onPost('/auth/login').reply(200, ok({ ...authData, portfolio: { ...portfolio, userId: 'another-user' } }));
    await expect(login(credentials)).rejects.toBeDefined();
    expect(state()).toBe('anonymous');
  });
  it('requires new login after password change', async () => {
    await signIn();
    protectedApi.onGet('/auth/me').reply(200, ok(session));
    cookies.onPatch('/auth/change-password').reply(200, ok(null));
    await changePassword({ currentPassword: 'Strong#123', newPassword: 'NewStrong#123', confirmPassword: 'NewStrong#123' });
    expect(state()).toBe('anonymous');
    expect(queryClient.getQueryData(sessionKey)).toBeUndefined();
  });
});
