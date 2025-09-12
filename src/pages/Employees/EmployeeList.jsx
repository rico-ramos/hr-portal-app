import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchEmployees } from '../../store/slices/employeesSlice';
import { updateEmployee } from '../../store/slices/employeesSlice';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import axios from 'axios';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { deleteEmployeeCascade } from '../../store/slices/employeesSlice';

// Progress bar component (unchanged)
function ProgressBar({ percent }) {
  const color =
    percent === 100 ? 'bg-green-500' :
      percent <= 30 ? 'bg-red-500' :
        'bg-yellow-500';
  return (
    <div className="w-40">
      <div className="h-2 w-full bg-gray-200 rounded">
        <div
          className={`h-2 ${color} rounded transition-all`}
          style={{ width: `${percent}%` }}
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          role="progressbar"
        />
      </div>
      <div className="text-xs mt-1 text-gray-600">{percent}%</div>
    </div>
  );
}

// Edit validation
const editSchema = Yup.object({
  name: Yup.string().required('Required'),
  email: Yup.string().email('Invalid email').required('Required'),
  department: Yup.string().required('Required'),
  title: Yup.string().required('Required'),
  startDate: Yup.date().typeError('Pick a valid date').required('Required'),
  registered: Yup.boolean().required('Required'),
  trainingComplete: Yup.boolean().required('Required'),
  resumeName: Yup.string().max(200).nullable(),
});

export default function EmployeeList() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((s) => s.employees);
  const { isAdmin, isHR, isEmployee } = useAuth();

  // resume lookup (user.email -> resumeName) to count onboarding if not stored on employees
  const [resumeByEmail, setResumeByEmail] = useState({});

  // modal state
  const [editing, setEditing] = useState(null); // employee object or null

  useEffect(() => { dispatch(fetchEmployees()); }, [dispatch]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data: users } = await axios.get('http://localhost:4000/users');
        if (!mounted) return;
        const map = {};
        users.forEach(u => { if (u.email && u.resumeName) map[u.email] = u.resumeName; });
        setResumeByEmail(map);
      } catch { /* ignore */ }
    })();
    return () => { mounted = false; };
  }, []);

  if (isEmployee) return <p className="text-red-600">Forbidden: HR/Admin only.</p>;

  const onboardingPercent = (emp) => {
    const registered = Boolean(emp?.registered);
    const training = Boolean(emp?.trainingComplete);
    const resumeSaved = Boolean(emp?.resumeName || resumeByEmail[emp?.email]);
    const completed = [registered, training, resumeSaved].filter(Boolean).length;
    return Math.round((completed / 3) * 100);
  };

  const onEdit = (emp) => setEditing(emp);
  const onClose = () => setEditing(null);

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
              <th className="p-3">Onboarding</th>
              {(isAdmin || isHR) && <th className="p-3">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {items.map((e) => {
              const percent = onboardingPercent(e);
              return (
                <tr key={e.id} className={`border-b last:border-none ${e.active === false ? 'opacity-60' : ''}`}>
                  <td className="p-3">{e.name}</td>
                  <td className="p-3">{e.email}</td>
                  <td className="p-3">{e.department}</td>
                  <td className="p-3">{e.title}</td>
                  <td className="p-3"><ProgressBar percent={percent} /></td>
                  {(isAdmin || isHR) && (
                    <td className="p-3 space-x-2">
                      <button
                        onClick={() => onEdit(e)}
                        className="px-2 py-1 border rounded-md hover:bg-gray-100">
                        Edit
                      </button>
                      <button
                        onClick={async () => {
                          const ok = confirm(`Permanently delete ${e.name}? This will also remove ALL of their leave requests and deactivate their linked user account.`);
                          if (!ok) return;
                          await dispatch(deleteEmployeeCascade(e.id));
                        }}
                        className="px-2 py-1 border rounded-md hover:bg-red-50">
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* backdrop */}
          <button
            className="absolute inset-0 bg-black/40"
            onClick={onClose}
            aria-label="Close edit modal"
          />
          {/* card */}
          <div className="relative z-10 w-full max-w-2xl bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Edit Employee</h3>
              <button
                onClick={onClose}
                className="p-2 rounded-md hover:bg-gray-100"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <Formik
              key={editing.id} // ensure re-init when switching rows
              initialValues={{
                name: editing.name || '',
                email: editing.email || '',
                department: editing.department || '',
                title: editing.title || '',
                startDate: editing.startDate || '',
                registered: Boolean(editing.registered),
                trainingComplete: Boolean(editing.trainingComplete),
                // prefer employee.resumeName; fallback to user resume (readonly hint)
                resumeName: editing.resumeName || resumeByEmail[editing.email] || '',
              }}
              validationSchema={editSchema}
              onSubmit={async (vals, { setSubmitting }) => {
                try {
                  await dispatch(updateEmployee({ id: editing.id, changes: vals })).unwrap();
                  onClose();
                } catch (e) {
                  alert(`Failed to update: ${e?.message || e}`);
                } finally {
                  setSubmitting(false);
                }
              }}
              enableReinitialize
            >
              {({ isSubmitting, values, setFieldValue }) => (
                <Form className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm">Name</label>
                    <Field name="name" className="mt-1 w-full border rounded-md px-3 py-2" />
                    <ErrorMessage name="name" component="p" className="text-sm text-red-600" />
                  </div>

                  <div>
                    <label className="block text-sm">Email</label>
                    <Field name="email" type="email" className="mt-1 w-full border rounded-md px-3 py-2" />
                    <ErrorMessage name="email" component="p" className="text-sm text-red-600" />
                  </div>

                  <div>
                    <label className="block text-sm">Department</label>
                    <Field name="department" className="mt-1 w-full border rounded-md px-3 py-2" />
                    <ErrorMessage name="department" component="p" className="text-sm text-red-600" />
                  </div>

                  <div>
                    <label className="block text-sm">Title</label>
                    <Field name="title" className="mt-1 w-full border rounded-md px-3 py-2" />
                    <ErrorMessage name="title" component="p" className="text-sm text-red-600" />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm">Start Date</label>
                    <Field name="startDate" type="date" className="mt-1 w-full border rounded-md px-3 py-2" />
                    <ErrorMessage name="startDate" component="p" className="text-sm text-red-600" />
                  </div>

                  {/* Onboarding: registered / trainingComplete (radio true/false) */}
                  <div>
                    <label className="block text-sm">Employee is registered?</label>
                    <div className="mt-2 flex items-center gap-4">
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="radio"
                          name="registered"
                          checked={values.registered === true}
                          onChange={() => setFieldValue('registered', true)}
                        />
                        <span>True</span>
                      </label>
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="radio"
                          name="registered"
                          checked={values.registered === false}
                          onChange={() => setFieldValue('registered', false)}
                        />
                        <span>False</span>
                      </label>
                    </div>
                    <ErrorMessage name="registered" component="p" className="text-sm text-red-600" />
                  </div>

                  <div>
                    <label className="block text-sm">Employee training is complete?</label>
                    <div className="mt-2 flex items-center gap-4">
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="radio"
                          name="trainingComplete"
                          checked={values.trainingComplete === true}
                          onChange={() => setFieldValue('trainingComplete', true)}
                        />
                        <span>True</span>
                      </label>
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="radio"
                          name="trainingComplete"
                          checked={values.trainingComplete === false}
                          onChange={() => setFieldValue('trainingComplete', false)}
                        />
                        <span>False</span>
                      </label>
                    </div>
                    <ErrorMessage name="trainingComplete" component="p" className="text-sm text-red-600" />
                  </div>

                  {/* Resume (filename only) — supports choosing a file or typing the name */}
                  <div className="md:col-span-2">
                    <label className="block text-sm">Resume (.pdf, .doc, .docx)</label>

                    {/* 1) Text field (manual filename edit) */}
                    <Field
                      name="resumeName"
                      placeholder="e.g., jane-doe-resume.pdf"
                      className="mt-1 w-full border rounded-md px-3 py-2"
                    />

                    {/* 2) File input (sets resumeName to selected file's name) */}
                    <div className="mt-2">
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        className="w-full border rounded-md px-3 py-2 bg-white"
                        onChange={(e) => {
                          const file = e.currentTarget.files?.[0];
                          setFieldValue('resumeName', file ? file.name : '');
                        }}
                      />
                    </div>

                    {/* 3) Helper actions */}
                    <div className="mt-2 flex items-center gap-3">
                      {!!values.resumeName && (
                        <span className="text-xs text-gray-600">Selected: {values.resumeName}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          // Clear both the filename and the file input
                          setFieldValue('resumeName', '');
                          // Optional: also clear the native file input if you add a ref
                        }}
                        className="px-2 py-1 rounded-md border hover:bg-gray-100 text-xs"
                      >
                        Clear
                      </button>
                    </div>

                    <p className="text-xs text-gray-500 mt-1">
                      <u>Note</u>: This demo does not upload files; <b>The selected filename is stored in form state only.</b>
                    </p>

                    <ErrorMessage name="resumeName" component="p" className="text-sm text-red-600" />
                  </div>


                  <div className="md:col-span-2 flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-2 rounded-md bg-black text-white disabled:opacity-50"
                    >
                      Save changes
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3 py-2 rounded-md border hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          </div>
        </div>
      )}
    </div>
  );
}
