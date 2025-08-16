import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import TopNav from './TopNav';
import SideNav from './SideNav';

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Close the drawer when navigating
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar with hamburger on small screens */}
      <TopNav onMenuClick={() => setMobileOpen(true)} />

      {/* Desktop layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block bg-white border-r">
          <SideNav />
        </aside>
        <main className="p-4 lg:p-6">{children}</main>
      </div>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-40 ${mobileOpen ? '' : 'pointer-events-none'}`}
        aria-hidden={!mobileOpen}
      >
        {/* Backdrop */}
        <button
          className={`absolute inset-0 bg-black/40 transition-opacity ${mobileOpen ? 'opacity-100' : 'opacity-0'
            }`}
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        />
        {/* Drawer panel */}
        <div
          className={`absolute left-0 top-0 h-full w-72 bg-white shadow-xl transform transition-transform ${mobileOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
        >
          <div className="p-4 border-b flex items-center justify-between">
            <span className="font-semibold">Menu</span>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-2 rounded-md hover:bg-gray-100"
              aria-label="Close menu"
            >
              ✕
            </button>
          </div>
          <SideNav />
        </div>
      </div>
    </div>
  );
}
