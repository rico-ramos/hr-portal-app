import { Formik, Form, Field, ErrorMessage } from 'formik';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { login } from '../store/slices/authSlice';
import { registerSchema } from '../utils/validators';

export default function RegisterPage() {
    const nav = useNavigate();
    const dispatch = useDispatch();

    return (
        <div className="min-h-screen grid place-items-center p-4">
            <div className="w-full max-w-md bg-white p-6 rounded-xl shadow">
                <h1 className="text-xl font-semibold mb-4">Create your account</h1>

                <Formik
                    initialValues={{ name: '', email: '', password: '', confirm: '', bio: '' }}
                    validationSchema={registerSchema}
                    onSubmit={async (vals, { setSubmitting, setStatus }) => {
                        const email = vals.email.trim().toLowerCase();
                        const name = vals.name.trim();
                        try {
                            // 1) Unique email check on /users
                            const { data: existingUsers } = await axios.get('http://localhost:4000/users', {
                                params: { email },
                            });
                            if (existingUsers?.length) {
                                setStatus('An account with that email already exists.');
                                return;
                            }

                            // 2) Create user with numeric id
                            const { data: allUsers } = await axios.get('http://localhost:4000/users');
                            const nextUserId = (allUsers || [])
                                .map(u => Number(u.id)).filter(Number.isFinite).reduce((a, b) => Math.max(a, b), 0) + 1;
                            const userPayload = { id: nextUserId, name, email, password: vals.password, role: 'employee', bio: vals.bio || '' };
                            const { data: createdUser } = await axios.post('http://localhost:4000/users', userPayload);

                            // 3) Create or link employee by email
                            //    If an employee with this email already exists, link it by setting userId (non-breaking).
                            //    Else, create a minimal employee record so onboarding/progress works immediately.
                            const { data: existingEmps } = await axios.get('http://localhost:4000/employees', {
                                params: { email },
                            });

                            if (existingEmps?.length) {
                                const emp = existingEmps[0];
                                // Link: add userId if not present (safe no-op otherwise)
                                if (emp.userId !== createdUser.id) {
                                    await axios.patch(`http://localhost:4000/employees/${emp.id}`, {
                                        userId: createdUser.id,
                                        // Optional: keep email/name in sync if you want
                                        name: emp.name || name,
                                        email: emp.email || email,
                                    });
                                }
                            } else {
                                // Create minimal employee record; onboarding flags default to false
                                // ensure numeric employee id
                                const { data: allEmps } = await axios.get('http://localhost:4000/employees');
                                const nextEmpId = (allEmps || [])
                                    .map(e => Number(e.id)).filter(Number.isFinite).reduce((a, b) => Math.max(a, b), 0) + 1;
                                await axios.post('http://localhost:4000/employees', {
                                    id: nextEmpId,
                                    name, email, department: '', title: '', startDate: '',
                                    registered: false, trainingComplete: false, resumeName: '',
                                    userId: createdUser.id
                                });
                            }

                            // 4) Auto-login with the same credentials and go to "/"
                            await dispatch(login({ email, password: vals.password })).unwrap();
                            nav('/', { replace: true });

                            // If you ever want to *not* auto-login, use:
                            // nav('/login?registered=1');
                        } catch (e) {
                            setStatus('Registration failed. Please try again.');
                        } finally {
                            setSubmitting(false);
                        }
                    }}
                >
                    {({ isSubmitting, status }) => (
                        <Form className="space-y-3">
                            <div>
                                <label className="block text-sm" htmlFor="name">Name</label>
                                <Field id="name" name="name" className="mt-1 w-full border rounded-md px-3 py-2" />
                                <ErrorMessage name="name" component="p" className="text-sm text-red-600" />
                            </div>

                            <div>
                                <label className="block text-sm" htmlFor="email">Email</label>
                                <Field id="email" name="email" type="email" className="mt-1 w-full border rounded-md px-3 py-2" />
                                <ErrorMessage name="email" component="p" className="text-sm text-red-600" />
                            </div>

                            <div>
                                <label className="block text-sm" htmlFor="password">Password</label>
                                <Field id="password" name="password" type="password" className="mt-1 w-full border rounded-md px-3 py-2" />
                                <ErrorMessage name="password" component="p" className="text-sm text-red-600" />
                            </div>

                            <div>
                                <label className="block text-sm" htmlFor="confirm">Retype password</label>
                                <Field id="confirm" name="confirm" type="password" className="mt-1 w-full border rounded-md px-3 py-2" />
                                <ErrorMessage name="confirm" component="p" className="text-sm text-red-600" />
                            </div>

                            <div>
                                <label className="block text-sm">Bio</label>
                                <label className="block text-sm" htmlFor="bio">Bio</label>
                                <Field id="bio" as="textarea" name="bio" rows="4" className="mt-1 w-full border rounded-md px-3 py-2" />
                            </div>

                            {status && <p className="text-sm text-red-600">{status}</p>}

                            <button disabled={isSubmitting} className="w-full py-2 rounded-md bg-black text-white disabled:opacity-50">
                                Create account
                            </button>

                            <div className="text-sm text-gray-600 text-center">
                                Already have an account?{' '}
                                <Link to="/login" className="text-black underline">Sign in</Link>
                            </div>
                        </Form>
                    )}
                </Formik>
            </div>
        </div>
    );
}
