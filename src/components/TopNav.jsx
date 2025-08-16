import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { Link } from 'react-router-dom';

export default function TopNav({ onMenuClick }) {
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();

  return (
    <header className="flex items-center justify-between px-4 py-3 bg-white border-b">
      <div className="flex items-center gap-2">
        {/* Hamburger only on small screens */}
        <button
          type="button"
          className="lg:hidden p-2 rounded-md border hover:bg-gray-100"
          onClick={onMenuClick}
          aria-label="Open menu"
          aria-controls="mobile-sidebar"
          aria-expanded={false}
        >
          {/* Simple hamburger icon */}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
        <Link to="/" className="font-semibold">HR Portal</Link>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-600">{user?.name}</span>
        <Link to="/profile" className="px-3 py-1.5 rounded-md border hover:bg-gray-100">
          My Profile
        </Link>
        <button
          onClick={() => dispatch(logout())}
          className="px-3 py-1.5 rounded-md border hover:bg-gray-100"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
