import { useSelector } from 'react-redux';
export function useAuth() {
  const user = useSelector((s) => s.auth.user);
  return { user, isAdmin: user?.role === 'admin', isHR: user?.role === 'hr', isEmployee: user?.role === 'employee' };
}
