import * as Yup from 'yup';
export const loginSchema = Yup.object({ email: Yup.string().email('Invalid email').required('Required'), password: Yup.string().min(6).required('Required') });
export const employeeSchema = Yup.object({ name: Yup.string().required('Required'), email: Yup.string().email().required('Required'), department: Yup.string().required('Required'), title: Yup.string().required('Required'), startDate: Yup.string().required('Required') });
export const leaveSchema = Yup.object({ employeeId: Yup.number().required('Required'), type: Yup.string().oneOf(['PTO','Sick','Unpaid']).required('Required'), from: Yup.date().required('Required'), to: Yup.date().min(Yup.ref('from'), 'To must be after From').required('Required') });
