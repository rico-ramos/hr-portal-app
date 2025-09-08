import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchLeaves, updateLeaveStatus } from '../../store/slices/leavesSlice';
import { fetchEmployees } from '../../store/slices/employeesSlice';
import { useAuth } from '../../hooks/useAuth';

export default function LeaveList() {
  const dispatch = useDispatch();
  const { items: leaves, loading, error } = useSelector((s) => s.leaves);
  const { items: employees, loading: empLoading } = useSelector((s) => s.employees);
  const { isAdmin, isHR, isEmployee, user } = useAuth();

  // Load leaves & employees (for mapping + names)
  useEffect(() => { dispatch(fetchLeaves()); }, [dispatch]);
  useEffect(() => { dispatch(fetchEmployees()); }, [dispatch]);

  // Resolve the current employee id for this logged-in user
  const currentEmpId = useMemo(() => {
    if (!user) return null;
    const email = (user.email || '').toLowerCase();
    // prefer explicit userId link; fallback to email match
    const match = employees.find(e => e.userId === user.id) ||
      employees.find(e => (e.email || '').toLowerCase() === email);
    return match?.id ?? null;
  }, [employees, user]);

  // Employees see only THEIR leaves; HR/Admin see all
  const visibleItems = (isAdmin || isHR)
    ? leaves
    : leaves.filter(l => String(l.employeeId) === String(currentEmpId));

  // helper to show employee name instead of raw id
  const nameFor = (empId) => employees.find(e => String(e.id) === String(empId))?.name || `#${empId}`;

  if (isEmployee && !empLoading && currentEmpId == null) {
    return (
      <div>
        <h2 className="text-xl font-semibold mb-4">Leave Requests</h2>
        <p className="text-sm text-red-600">
          We couldn’t find your employee record. Ask HR to link your account.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Leave Requests</h2>
        {isEmployee && (
          <Link to="/leaves/new" className="px-3 py-2 rounded-md bg-black text-white">
            Request Leave
          </Link>
        )}
      </div>

      {(loading || empLoading) && <p>Loading...</p>}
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
                <td className="p-3">{nameFor(l.employeeId)}</td>
                <td className="p-3">{l.type}</td>
                <td className="p-3">{l.from}</td>
                <td className="p-3">{l.to}</td>
                <td className="p-3 font-medium">{l.status}</td>

                {(isAdmin || isHR) && (
                  <td className="p-3 space-x-2">
                    <button
                      onClick={() => dispatch(updateLeaveStatus({ id: l.id, status: 'approved' }))}
                      className="px-2 py-1 border rounded-md"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => dispatch(updateLeaveStatus({ id: l.id, status: 'denied' }))}
                      className="px-2 py-1 border rounded-md"
                    >
                      Deny
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {!visibleItems.length && (
              <tr>
                <td className="p-3 text-sm text-gray-500" colSpan={(isAdmin || isHR) ? 6 : 5}>
                  No leave requests to show.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isEmployee && (
        <div className="mt-3 text-xs text-gray-600">
          Tip: Use the “Request Leave” button above to submit a new request.
        </div>
      )}
    </div>
  );
}
