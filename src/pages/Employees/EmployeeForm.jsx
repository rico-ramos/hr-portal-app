import { Formik, Form, Field, ErrorMessage } from 'formik';
import { useDispatch } from 'react-redux';
import { employeeSchema } from '../../utils/validators';
import { createEmployee } from '../../store/slices/employeesSlice';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
export default function EmployeeForm(){
  const dispatch = useDispatch();
  const nav = useNavigate();
  const { isAdmin, isHR, isEmployee } = useAuth();
  if (isEmployee) return <p className="text-red-600">Forbidden: HR/Admin only.</p>;
  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold mb-4">New Employee</h2>
      <Formik initialValues={{name:'', email:'', department:'', title:'', startDate:''}}
        validationSchema={employeeSchema}
        onSubmit={async (vals, { setSubmitting })=>{
          await dispatch(createEmployee(vals));
          setSubmitting(false); nav('/employees');
        }}>
        {({ isSubmitting })=> (
          <Form className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {['name','email','department','title','startDate'].map((f)=> (
              <div key={f} className="col-span-1">
                <label className="block text-sm capitalize">{f}</label>
                <Field name={f} className="mt-1 w-full border rounded-md px-3 py-2" />
                <ErrorMessage name={f} component="p" className="text-sm text-red-600"/>
              </div>
            ))}
            <div className="md:col-span-2">
              <button disabled={isSubmitting} className="px-4 py-2 rounded-md bg-black text-white">Save</button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
