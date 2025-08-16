import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchEmployees } from '../../store/slices/employeesSlice';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
export default function EmployeeList() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((s) => s.employees);
  const { isAdmin, isHR, isEmployee } = useAuth();
  useEffect(() => { dispatch(fetchEmployees()); }, [dispatch]);
  if (isEmployee) return <p className="text-red-600">Forbidden: HR/Admin only.</p>;
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Employees</h2>
        {(isAdmin || isHR) && (
          <Link to="/employees/new" className="px-3 py-2 rounded-md bg-black text-white">Add</Link>
        )}
      </div>
      {loading && <p>Loading...</p>}
      {error && <p className="text-red-600">{error}</p>}
      <div className="overflow-x-auto bg-white rounded-xl shadow">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Department</th>
              <th className="p-3">Title</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id} className="border-b last:border-none">
                <td className="p-3">{e.name}</td>
                <td className="p-3">{e.email}</td>
                <td className="p-3">{e.department}</td>
                <td className="p-3">{e.title}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
