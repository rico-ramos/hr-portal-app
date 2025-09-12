import { useEffect, useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { useDispatch } from 'react-redux';
import { makeLeaveSchema } from '../../utils/validators';
import { requestLeave } from '../../store/slices/leavesSlice';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../hooks/useAuth';

export default function LeaveForm() {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const { user, isAdmin, isHR, isEmployee } = useAuth();

  const [empId, setEmpId] = useState(null);            // number
  const [empName, setEmpName] = useState('');          // for banner
  const [loadingEmp, setLoadingEmp] = useState(isEmployee);
  const [employees, setEmployees] = useState([]);

  // Resolve current employee (employees see only themselves). HR/Admin load list.
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      if (isEmployee && user?.email) {
        try {
          // Prefer link by userId, then fallback to email
          let record = null;
          const byUid = await axios.get('http://localhost:4000/employees', { params: { userId: user.id } });
          record = byUid.data?.[0];
          if (!record) {
            const byEmail = await axios.get('http://localhost:4000/employees', { params: { email: user.email } });
            record = byEmail.data?.[0];
          }
          if (mounted) {
            setEmpId(record ? Number(record.id) : null);
            setEmpName(record?.name || user?.name || '');
          }
        } finally {
          if (mounted) setLoadingEmp(false);
        }
      } else if (isAdmin || isHR) {
        const { data } = await axios.get('http://localhost:4000/employees');
        if (mounted) setEmployees(data || []);
      }
    }

    bootstrap();
    return () => { mounted = false; };
  }, [isEmployee, isAdmin, isHR, user?.id, user?.email, user?.name]);

  const initialValues = {
    employeeId: '',     // employees don’t edit this; HR/Admin must select
    type: 'PTO',
    from: '',
    to: '',
  };

  return (
    <div className="max-w-xl mx-auto">
      <h2 className="text-xl font-semibold mb-4">Request Leave</h2>

      {/* For employees, show who this will be filed under */}
      {isEmployee && empId && (
        <div className="mb-3 text-sm text-gray-700">
          Submitting as: <span className="font-medium">{empName}</span> (#{empId})
        </div>
      )}

      {loadingEmp ? (
        <p>Loading…</p>
      ) : (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={makeLeaveSchema(isEmployee)}
          onSubmit={async (vals, { setSubmitting }) => {
            const payload = {
              ...vals,
              // Enforce numeric employeeId; UI hides it for employees, thunk double-checks server-side
              employeeId: isEmployee ? Number(empId) : Number(vals.employeeId),
            };
            await dispatch(requestLeave(payload));
            setSubmitting(false);
            nav('/leaves');
          }}
        >
          {({ isSubmitting }) => (
            <Form className="space-y-3">
              {/* Employee selector: HR/Admin only */}
              {!isEmployee && (
                <div>
                  <label className="block text-sm">Employee</label>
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
                  <ErrorMessage name="employeeId" component="p" className="text-sm text-red-600" />
                </div>
              )}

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

              {isEmployee && !empId && (
                <p className="text-xs text-red-600 mt-1">
                  We couldn’t find your employee record. Ask HR to link your account.
                </p>
              )}
            </Form>
          )}
        </Formik>
      )}
    </div>
  );
}
