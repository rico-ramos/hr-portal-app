import { Formik, Form, Field, ErrorMessage } from 'formik';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../store/slices/authSlice';
import { loginSchema } from '../utils/validators';
import { Navigate } from 'react-router-dom';
export default function LoginPage(){
  const dispatch = useDispatch();
  const authed = useSelector((s)=> Boolean(s.auth.user));
  if (authed) return <Navigate to="/" replace/>;
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="w-full max-w-md bg-white p-6 rounded-xl shadow">
        <h1 className="text-xl font-semibold mb-4">Sign in</h1>
        <Formik initialValues={{ email: '', password: '' }} validationSchema={loginSchema}
          onSubmit={async (vals, { setSubmitting, setStatus })=>{
            try { await dispatch(login(vals)).unwrap(); }
            catch(e){ setStatus(e.message); }
            finally { setSubmitting(false); }
          }}>
          {({ isSubmitting, status })=> (
            <Form className="space-y-3">
              <div>
                <label className="block text-sm">Email</label>
                <Field name="email" type="email" className="mt-1 w-full border rounded-md px-3 py-2" />
                <ErrorMessage name="email" component="p" className="text-sm text-red-600"/>
              </div>
              <div>
                <label className="block text-sm">Password</label>
                <Field name="password" type="password" className="mt-1 w-full border rounded-md px-3 py-2" />
                <ErrorMessage name="password" component="p" className="text-sm text-red-600"/>
              </div>
              {status && <p className="text-sm text-red-600">{status}</p>}
              <button disabled={isSubmitting} className="w-full py-2 rounded-md bg-black text-white disabled:opacity-50">Sign in</button>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}
