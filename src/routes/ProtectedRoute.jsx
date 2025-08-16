import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Layout from '../components/Layout';
export default function ProtectedRoute(){
  const authed = useSelector((s)=> Boolean(s.auth.user));
  if(!authed) return <Navigate to="/login" replace />;
  return (<Layout><Outlet/></Layout>);
}
