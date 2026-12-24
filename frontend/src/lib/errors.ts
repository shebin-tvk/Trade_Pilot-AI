import axios from 'axios';
import { z } from 'zod';

export function statusOf(error: unknown) {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}
export function errorMessage(error: unknown): string {
  if (error instanceof z.ZodError) return 'Unexpected API response. Check the backend contract.';
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Cannot reach TradePilot. Check your connection and try again.';
    switch (error.response.status) {
      case 400: return 'Invalid request. Check the supplied details.';
      case 401: return 'Invalid credentials or session expired.';
      case 403: return 'You do not have permission for this action.';
      case 409: return 'An account with this email may already exist.';
      case 422: return 'Please check the supplied details.';
      case 429: return 'Too many requests. Please wait and try again.';
      default: return 'The server could not complete the request. Please try again.';
    }
  }
  return error instanceof Error && error.name === 'SessionChangedError'
    ? 'Your session changed. Please sign in again.'
    : 'Something went wrong. Please try again.';
}
