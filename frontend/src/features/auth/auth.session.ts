import axios, { type InternalAxiosRequestConfig } from 'axios';
import { z } from 'zod';
import { store } from '../../app/store';
import { queryClient, sessionKey } from '../../app/queryClient';
import { statusOf } from '../../lib/errors';
import { setAuthStatus, type AuthStatus } from './auth.slice';
import {
  adminResultSchema, authResultSchema, changePasswordSchema, envelope, loginSchema,
  profileResultSchema, profileSchema, refreshResultSchema, registerSchema, sessionSchema,
  type ChangePasswordInput, type LoginInput, type ProfileInput, type RegisterInput, type Session,
} from './auth.schemas';

const baseURL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');
const config = { baseURL, withCredentials: true, timeout: 15_000 };
/** Cookie client never retries or intercepts refresh failures. */
export const cookieClient = axios.create(config);
/** Protected client attaches only the short-lived access token. */
export const api = axios.create(config);

let accessToken: string | null = null; // Never persisted or added to Redux.
let generation = 0;
let refreshFlight: { generation: number; promise: Promise<string> } | undefined;
let restoreFlight: Promise<void> | undefined;

class SessionChangedError extends Error {
  constructor() { super('Session changed'); this.name = 'SessionChangedError'; }
}

// A non-secret change signal. NOT a session identifier or authentication credential.
// Its purpose is to prevent an old tab from refreshing into a different account.
const revisionKey = 'tradepilot.auth.change';
const readRevision = () => {
  try { return localStorage.getItem(revisionKey); } catch { return null; }
};
let revision = readRevision();
function announceChange() {
  try {
    revision = crypto.randomUUID();
    localStorage.setItem(revisionKey, revision);
  } catch { revision = readRevision(); }
}
function clearSession(status: AuthStatus = 'anonymous') {
  generation += 1;
  accessToken = null;
  queryClient.clear();
  store.dispatch(setAuthStatus(status));
}
function checkGeneration(expected: number) {
  if (readRevision() !== revision) {
    revision = readRevision();
    clearSession();
  }
  if (expected !== generation) throw new SessionChangedError();
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === revisionKey && readRevision() !== revision) {
      revision = readRevision();
      clearSession();
    }
  });
}

// Web Locks serialize refresh-cookie mutations across same-origin tabs.
// On unsupported browsers, the Promise queue still serializes operations in this tab.
let localQueue: Promise<unknown> = Promise.resolve();
function cookieOperation<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request('tradepilot-auth-cookie', operation);
  }
  const result = localQueue.then(operation, operation);
  localQueue = result.catch(() => undefined);
  return result;
}
function setSession(data: Session, token: string) {
  if (data.user.status !== 'ACTIVE') throw new Error('Account is unavailable');
  accessToken = token;
  queryClient.setQueryData(sessionKey, data);
  store.dispatch(setAuthStatus('authenticated'));
}
function isAuthFailure(error: unknown) {
  return statusOf(error) === 401 || statusOf(error) === 403;
}

export function refreshAccessToken(): Promise<string> {
  const expected = generation;
  if (refreshFlight?.generation === expected) return refreshFlight.promise;
  const promise = cookieOperation(async () => {
    checkGeneration(expected);
    try {
      const { data } = await cookieClient.post('/auth/refresh-token');
      const parsed = envelope(refreshResultSchema).parse(data).data;
      checkGeneration(expected);
      accessToken = parsed.accessToken;
      return accessToken;
    } catch (error) {
      if (expected === generation && isAuthFailure(error)) clearSession();
      throw error;
    }
  }).finally(() => {
    if (refreshFlight?.promise === promise) refreshFlight = undefined;
  });
  refreshFlight = { generation: expected, promise };
  return promise;
}

type AuthConfig = InternalAxiosRequestConfig & { _generation?: number; _sentToken?: string; _retried?: boolean };
api.interceptors.request.use(raw => {
  const request = raw as AuthConfig;
  if (!request.url?.startsWith('/') || request.url.startsWith('//') || request.baseURL !== baseURL) {
    throw new Error('Only relative TradePilot API paths are allowed.');
  }
  const expected = request._generation ?? generation;
  checkGeneration(expected);
  if (!accessToken) throw new SessionChangedError();
  request._generation = expected;
  request._sentToken = accessToken;
  request.headers.set('Authorization', 'Bearer ' + accessToken);
  return request;
});
api.interceptors.response.use(response => {
  checkGeneration((response.config as AuthConfig)._generation ?? generation);
  return response;
}, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) throw error;
  const request = error.config as AuthConfig;
  const expected = request._generation;
  if (expected === undefined) throw error;
  checkGeneration(expected);
  if (request._retried) { clearSession(); throw error; }
  // Read-only calls and the known profile endpoint (backend protects before mutation).
  // Do not automatically replay future paper-order/trading writes.
  const method = request.method?.toLowerCase();
  if (!['get', 'head', 'options'].includes(method ?? '') &&
      !(method === 'patch' && request.url === '/auth/profile')) throw error;
  request._retried = true;
  if (accessToken === request._sentToken) await refreshAccessToken();
  checkGeneration(expected);
  return api.request(request);
});

export async function getSession(signal?: AbortSignal): Promise<Session> {
  const { data } = await api.get('/auth/me', { signal });
  return envelope(sessionSchema).parse(data).data;
}
export function restoreSession(): Promise<void> {
  if (restoreFlight) return restoreFlight;
  store.dispatch(setAuthStatus('checking'));
  const expected = generation;
  restoreFlight = (async () => {
    try {
      const token = await refreshAccessToken();
      const session = await getSession();
      checkGeneration(expected);
      // A GET interceptor may already have refreshed again; keep the latest token.
      setSession(session, accessToken ?? token);
    } catch (error) {
      if (expected === generation) clearSession(isAuthFailure(error) ? 'anonymous' : 'unavailable');
    }
  })().finally(() => { restoreFlight = undefined; });
  return restoreFlight;
}

async function authenticate(path: '/auth/login' | '/auth/register', input: LoginInput | RegisterInput) {
  const expected = generation;
  return cookieOperation(async () => {
    checkGeneration(expected);
    const { data } = await cookieClient.post(path, input);
    const { accessToken: token, user, portfolio } = envelope(authResultSchema).parse(data).data;
    checkGeneration(expected);
    clearSession();
    announceChange();
    setSession({ user, portfolio }, token);
  });
}
export const login = (input: LoginInput) => authenticate('/auth/login', loginSchema.parse(input));
export const register = (input: RegisterInput) => authenticate('/auth/register', registerSchema.parse(input));

export function logout() {
  const expected = generation;
  return cookieOperation(async () => {
    checkGeneration(expected);
    try {
      const { data } = await cookieClient.post('/auth/logout');
      envelope(z.null()).parse(data);
    } catch (error) {
      if (statusOf(error) !== 401) throw error; // Keep session and let user retry a failed logout.
    }
    checkGeneration(expected);
    clearSession();
    announceChange();
  });
}
export async function updateProfile(input: ProfileInput) {
  const expected = generation;
  const { data } = await api.patch('/auth/profile', profileSchema.parse(input));
  const { user } = envelope(profileResultSchema).parse(data).data;
  checkGeneration(expected);
  const previous = queryClient.getQueryData<Session>(sessionKey);
  if (previous && previous.user._id === user._id) {
    await queryClient.cancelQueries({ queryKey: sessionKey });
    checkGeneration(expected);
    queryClient.setQueryData(sessionKey, { ...previous, user });
  }
  await queryClient.invalidateQueries({ queryKey: sessionKey });
}

export async function changePassword(input: ChangePasswordInput) {
  const expected = generation;
  const payload = changePasswordSchema.parse(input);
  const attempt = () => cookieOperation(async () => {
    checkGeneration(expected);
    if (!accessToken) throw new SessionChangedError();
    const { data } = await cookieClient.patch('/auth/change-password', payload, {
      headers: { Authorization: 'Bearer ' + accessToken },
    });
    envelope(z.null()).parse(data);
    checkGeneration(expected);
    clearSession();
    announceChange();
  });
  // Do not replay password mutations: a 401 can mean the current password is wrong.
  // Refresh with a normal /me request first so a known expired access token is renewed.
  await getSession();
  await attempt();
}

export async function checkAdmin(signal?: AbortSignal) {
  const { data } = await api.get('/auth/admin/check', { signal });
  return envelope(adminResultSchema).parse(data).data;
}
