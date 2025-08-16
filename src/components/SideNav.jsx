import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
const link = 'block px-4 py-2 hover:bg-gray-100';

export default function SideNav() {
  const { isAdmin, isHR } = useAuth();
  return (
    <nav className="p-4 space-y-1">
      <NavLink className={link} to="/">Dashboard</NavLink>
      {(isAdmin || isHR) && <NavLink className={link} to="/employees">Employees</NavLink>}
      <NavLink className={link} to="/leaves">Leaves</NavLink>
      {!isAdmin && <NavLink className={link} to="/profile">My Profile</NavLink>}
    </nav>
  );
}
