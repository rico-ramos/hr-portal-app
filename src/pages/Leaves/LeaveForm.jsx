import { useEffect, useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { useDispatch, useSelector } from 'react-redux';
import { leaveSchema } from '../../utils/validators';
import { requestLeave } from '../../store/slices/leavesSlice';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../hooks/useAuth';

export default function LeaveForm() {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const { user, isAdmin, isHR, isEmployee } = useAuth();
  const [empId, setEmpId] = useState('');
  const [loadingEmp, setLoadingEmp] = useState(isEmployee); // only need to load for employees
  const [employees, setEmployees] = useState([]);

  // For employees: look up their employee record by email and set employeeId
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      if (isEmployee && user?.email) {
        try {
          const { data: emps } = await axios.get('http://localhost:4000/employees', {
            params: { email: user.email },
          });
          if (mounted) {
            const record = emps?.[0];
            setEmpId(record ? String(record.id) : '');
          }
        } finally {
          if (mounted) setLoadingEmp(false);
        }
      } else if (isAdmin || isHR) {
        // For admins/HR, load employees for a dropdown
        const { data } = await axios.get('http://localhost:4000/employees');
        if (mounted) setEmployees(data || []);
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, [isEmployee, isAdmin, isHR, user?.email]);

  const initialValues = {
    employeeId: isEmployee ? empId : '',
    type: 'PTO',
    from: '',
    to: '',
  };

  return (
    <div className="max-w-xl mx-auto">
      <h2 className="text-xl font-semibold mb-4">Request Leave</h2>

      {/* For employees, wait until we’ve looked up their employeeId */}
      {loadingEmp ? (
        <p>Loading…</p>
      ) : (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={leaveSchema}
          onSubmit={async (vals, { setSubmitting }) => {
            // Ensure employeeId is set for employees
            const payload = {
              ...vals,
              employeeId: isEmployee ? Number(empId) : Number(vals.employeeId),
            };
            await dispatch(requestLeave(payload));
            setSubmitting(false);
            nav('/leaves');
          }}
        >
          {({ isSubmitting }) => (
            <Form className="space-y-3">
              {/* Employee ID: read-only for employees; selectable for admin/HR */}
              <div>
                <label className="block text-sm">Employee</label>

                {isEmployee ? (
                  <input
                    name="employeeId"
                    value={empId}
                    readOnly
                    className="mt-1 w-full border rounded-md px-3 py-2 bg-gray-100 text-gray-700"
                  />
                ) : (
                  <Field
                    as="select"
                    name="employeeId"
                    className="mt-1 w-full border rounded-md px-3 py-2"
                  >
                    <option value="">Select employee…</option>
                    {employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.email})
                      </option>
                    ))}
                  </Field>
                )}

                <ErrorMessage name="employeeId" component="p" className="text-sm text-red-600" />
              </div>

              <div>
                <label className="block text-sm">Type</label>
                <Field as="select" name="type" className="mt-1 w-full border rounded-md px-3 py-2">
                  <option value="PTO">PTO</option>
                  <option value="Sick">Sick</option>
                  <option value="Unpaid">Unpaid</option>
                </Field>
                <ErrorMessage name="type" component="p" className="text-sm text-red-600" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm">From</label>
                  <Field name="from" type="date" className="mt-1 w-full border rounded-md px-3 py-2" />
                  <ErrorMessage name="from" component="p" className="text-sm text-red-600" />
                </div>
                <div>
                  <label className="block text-sm">To</label>
                  <Field name="to" type="date" className="mt-1 w-full border rounded-md px-3 py-2" />
                  <ErrorMessage name="to" component="p" className="text-sm text-red-600" />
                </div>
              </div>

              <button
                disabled={isSubmitting || (isEmployee && !empId)}
                className="px-4 py-2 rounded-md bg-black text-white disabled:opacity-50"
              >
                Submit
              </button>

              {/* Helpful hint if no employee record was found by email */}
              {isEmployee && !empId && (
                <p className="text-xs text-red-600 mt-1">
                  We couldn’t find your employee record. Ask HR to link your email to an employee profile.
                </p>
              )}
            </Form>
          )}
        </Formik>
      )}
    </div>
  );
}
