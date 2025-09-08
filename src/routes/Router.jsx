import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import Dashboard from '../pages/Dashboard';
import EmployeeList from '../pages/Employees/EmployeeList';
import EmployeeForm from '../pages/Employees/EmployeeForm';
import LeaveList from '../pages/Leaves/LeaveList';
import LeaveForm from '../pages/Leaves/LeaveForm';
import Profile from '../pages/Profile';
import ProtectedRoute from './ProtectedRoute';
import RegisterPage from '../pages/RegisterPage';
export default function Router() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/employees" element={<EmployeeList />} />
        <Route path="/employees/new" element={<EmployeeForm />} />
        <Route path="/leaves" element={<LeaveList />} />
        <Route path="/leaves/new" element={<LeaveForm />} />
        <Route path="/profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
