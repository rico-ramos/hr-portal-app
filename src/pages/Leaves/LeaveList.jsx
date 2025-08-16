import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchLeaves, updateLeaveStatus } from '../../store/slices/leavesSlice';
import { useAuth } from '../../hooks/useAuth';

export default function LeaveList() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((s) => s.leaves);
  const { isAdmin, isHR, isEmployee, user } = useAuth();

  useEffect(() => { dispatch(fetchLeaves()); }, [dispatch]);

  // Optional: employees see just their own requests
  const visibleItems = isEmployee
    ? items.filter((l) => String(l.employeeId) === String(user?.id) || String(l.employeeId) === '1') // adjust mapping if your employeeId != user.id
    : items;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Leave Requests</h2>

        {/* Employees can request leave from here */}
        {isEmployee && (
          <Link
            to="/leaves/new"
            className="px-3 py-2 rounded-md bg-black text-white"
          >
            Request Leave
          </Link>
        )}
      </div>

      {loading && <p>Loading...</p>}
      {error && <p className="text-red-600">{error}</p>}

      <div className="overflow-x-auto bg-white rounded-xl shadow">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="p-3">Employee</th>
              <th className="p-3">Type</th>
              <th className="p-3">From</th>
              <th className="p-3">To</th>
              <th className="p-3">Status</th>
              {(isAdmin || isHR) && <th className="p-3">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {visibleItems.map((l) => (
              <tr key={l.id} className="border-b last:border-none">
                <td className="p-3">{l.employeeId}</td>
                <td className="p-3">{l.type}</td>
                <td className="p-3">{l.from}</td>
                <td className="p-3">{l.to}</td>
                <td className="p-3 font-medium">{l.status}</td>

                {(isAdmin || isHR) && (
                  <td className="p-3 space-x-2">
                    <button
                      onClick={() =>
                        dispatch(updateLeaveStatus({ id: l.id, status: 'approved' }))
                      }
                      className="px-2 py-1 border rounded-md"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() =>
                        dispatch(updateLeaveStatus({ id: l.id, status: 'denied' }))
                      }
                      className="px-2 py-1 border rounded-md"
                    >
                      Deny
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Helpful hint for employees on small screens */}
      {isEmployee && (
        <div className="mt-3 text-xs text-gray-600">
          Tip: Use the “Request Leave” button above to submit a new request.
        </div>
      )}
    </div>
  );
}
