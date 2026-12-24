import { useQuery, useMutation } from '@tanstack/react-query';
import { useAppSelector } from '../../app/store';
import { sessionKey } from '../../app/queryClient';
import { getSession, login, register, logout, updateProfile, changePassword, checkAdmin } from './auth.session';

export function useSession() {
  const status = useAppSelector(state => state.auth.status);
  const session = useQuery({
    queryKey: sessionKey, queryFn: ({ signal }) => getSession(signal),
    enabled: status === 'authenticated',
  });
  return { status, session: session.data, isError: session.isError, refetch: session.refetch };
}
export const useLogin = () => useMutation({ mutationFn: login });
export const useRegister = () => useMutation({ mutationFn: register });
export const useLogout = () => useMutation({ mutationFn: logout });
export const useUpdateProfile = () => useMutation({ mutationFn: updateProfile });
export const useChangePassword = () => useMutation({ mutationFn: changePassword });
export const useAdminCheck = () => useQuery({
  queryKey: ['auth', 'admin-check'], queryFn: ({ signal }) => checkAdmin(signal), staleTime: 0,
});
