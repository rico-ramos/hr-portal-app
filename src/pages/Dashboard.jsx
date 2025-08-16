import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Dashboard() {
  const user = useSelector((s) => s.auth.user);
  const { isAdmin, isHR } = useAuth();

  const leavesDesc = (isAdmin || isHR)
    ? 'Approve or request leave'
    : 'Request or view leave';

  const cards = [
    ...(isAdmin || isHR ? [{ title: 'Employees', to: '/employees', desc: 'Manage employee records' }] : []),
    { title: 'Leaves', to: '/leaves', desc: leavesDesc },
    ...(!isAdmin ? [{ title: 'My Profile', to: '/profile', desc: 'View & edit your bio' }] : []),
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {cards.map((c) => (
        <Link key={c.title} to={c.to} className="bg-white rounded-xl border p-5 hover:shadow">
          <h3 className="font-semibold">{c.title}</h3>
          <p className="text-sm text-gray-600">{c.desc}</p>
        </Link>
      ))}
      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-semibold">Welcome, {user?.name}</h3>
        <p className="text-sm text-gray-600">Quick actions and stats will appear here.</p>
      </div>
    </div>
  );
}
