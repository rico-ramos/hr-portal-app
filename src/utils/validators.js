import * as Yup from 'yup';
export const loginSchema = Yup.object({ email: Yup.string().email('Invalid email').required('Required'), password: Yup.string().min(6).required('Required') });
export const employeeSchema = Yup.object({ name: Yup.string().required('Required'), email: Yup.string().email().required('Required'), department: Yup.string().required('Required'), title: Yup.string().required('Required'), startDate: Yup.date().typeError('Please pick a date').required('Required'), registered: Yup.boolean().optional(), trainingComplete: Yup.boolean().optional(), resumeName: Yup.string().max(200).nullable() });

export const makeLeaveSchema = (isEmployee) =>
    Yup.object({
        // For employees, we don't ask for employeeId in the form; thunk enforces it.
        // For HR/Admin, require a number.
        employeeId: isEmployee
            ? Yup.mixed().notRequired()
            : Yup.number().typeError('Select an employee').required('Required'),

        type: Yup.string().required('Required'),
        from: Yup.date().typeError('Pick a date').required('Required'),
        to: Yup.date()
            .typeError('Pick a date')
            .min(Yup.ref('from'), 'End date must be after start')
            .required('Required'),
    });

export const registerSchema = Yup.object({
    name: Yup.string().min(2, 'Too short').max(100).required('Required'),
    email: Yup.string().email('Invalid email').required('Required'),
    password: Yup.string().min(4, 'Min 4 characters').required('Required'),
    confirm: Yup.string()
        .oneOf([Yup.ref('password')], 'Passwords must match')
        .required('Required'),
    bio: Yup.string().max(1000, 'Keep it under 1000 chars').nullable(),
});