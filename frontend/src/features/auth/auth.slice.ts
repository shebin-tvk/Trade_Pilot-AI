import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
export type AuthStatus = 'checking' | 'authenticated' | 'anonymous' | 'unavailable';
const authSlice = createSlice({
  name: 'auth',
  initialState: { status: 'checking' as AuthStatus },
  reducers: {
    setAuthStatus(state, action: PayloadAction<AuthStatus>) {
      state.status = action.payload;
    },
  },
});
export const { setAuthStatus } = authSlice.actions;
export default authSlice.reducer;
