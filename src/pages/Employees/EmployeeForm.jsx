import { Formik, Form, Field, ErrorMessage } from 'formik';
import { useDispatch } from 'react-redux';
import { employeeSchema } from '../../utils/validators';
import { createEmployee } from '../../store/slices/employeesSlice';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function EmployeeForm() {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const { isAdmin, isHR, isEmployee } = useAuth();

  // NOTE: If you want employees to see this page, remove this guard.
  if (isEmployee) return <p className="text-red-600">Forbidden: HR/Admin only.</p>;

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold mb-4">New Employee</h2>
      <Formik
        initialValues={{
          name: '', email: '', department: '', title: '', startDate: '',
          registered: false,
          trainingComplete: false,
          resumeName: '',
        }}
        validationSchema={employeeSchema}
        onSubmit={async (vals, { setSubmitting }) => {
          await dispatch(createEmployee(vals));
          setSubmitting(false);
          nav('/employees');
        }}
      >
        {({ isSubmitting, setFieldValue, values }) => (
          <Form className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {['name', 'email', 'department', 'title'].map((f) => (
              <div key={f} className="col-span-1">
                <label className="block text-sm capitalize">{f}</label>
                <Field name={f} className="mt-1 w-full border rounded-md px-3 py-2" />
                <ErrorMessage name={f} component="p" className="text-sm text-red-600" />
              </div>
            ))}

            {/* Start Date (native date picker) */}
            <div className="col-span-1">
              <label className="block text-sm">Start Date</label>
              <Field type="date" name="startDate" className="mt-1 w-full border rounded-md px-3 py-2" />
              <ErrorMessage name="startDate" component="p" className="text-sm text-red-600" />
            </div>

            {/* Onboarding — Admin/HR only */}
            {(isAdmin || isHR) && (
              <>
                <div className="col-span-1">
                  <label className="block text-sm">Employee is registered?</label>
                  <div className="mt-2 flex items-center gap-4">
                    <label className="inline-flex items-center gap-2">
                      <Field type="radio" name="registered" value="true"
                        checked={values.registered === true}
                        onChange={() => setFieldValue('registered', true)} />
                      <span>True</span>
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <Field type="radio" name="registered" value="false"
                        checked={values.registered === false}
                        onChange={() => setFieldValue('registered', false)} />
                      <span>False</span>
                    </label>
                  </div>
                  <ErrorMessage name="registered" component="p" className="text-sm text-red-600" />
                </div>

                <div className="col-span-1">
                  <label className="block text-sm">Employee training is complete?</label>
                  <div className="mt-2 flex items-center gap-4">
                    <label className="inline-flex items-center gap-2">
                      <Field type="radio" name="trainingComplete" value="true"
                        checked={values.trainingComplete === true}
                        onChange={() => setFieldValue('trainingComplete', true)} />
                      <span>True</span>
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <Field type="radio" name="trainingComplete" value="false"
                        checked={values.trainingComplete === false}
                        onChange={() => setFieldValue('trainingComplete', false)} />
                      <span>False</span>
                    </label>
                  </div>
                  <ErrorMessage name="trainingComplete" component="p" className="text-sm text-red-600" />
                </div>
              </>
            )}

            {/* Resume upload — visible to all roles (here HR/Admin will see it).
                We only capture the file name for display/storage; not uploading. */}
            <div className="md:col-span-2">
              <label className="block text-sm">Upload resume (.pdf, .doc, .docx)</label>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="mt-1 w-full border rounded-md px-3 py-2 bg-white"
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  setFieldValue('resumeName', file ? file.name : '');
                }}
              />
              {values.resumeName && (
                <p className="text-xs text-gray-600 mt-1">Selected: {values.resumeName}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Note: This demo does not upload files. The selected filename is stored in form state only.
              </p>
              <ErrorMessage name="resumeName" component="p" className="text-sm text-red-600" />
            </div>

            <div className="md:col-span-2">
              <button
                disabled={isSubmitting}
                className="px-4 py-2 rounded-md bg-black text-white disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
