import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import RegisterPage from './RegisterPage';
import axios from 'axios';
import userEvent from '@testing-library/user-event';

// --- Mocks ---
jest.mock('axios');

// Mock useNavigate so we can assert redirects
const mockNav = jest.fn();
jest.mock('react-router-dom', () => {
    const actual = jest.requireActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNav,
        Link: (props) => <a {...props} />, // keep Link simple for tests
    };
});

// Mock login thunk so dispatch(login(...)).unwrap() succeeds
const mockLogin = jest.fn(() => {
    // Return a thunk function
    return () => {
        const p = Promise.resolve({ user: { id: 1 } });
        // emulate RTK's unwrap conveniently
        p.unwrap = () => Promise.resolve({ user: { id: 1 } });
        return p;
    };
});
jest.mock('../store/slices/authSlice', () => ({
    login: (...args) => mockLogin(...args),
}));

function renderWithStore(ui) {
    const store = configureStore({
        reducer: () => ({}), // dummy reducer; component doesn't read store state
    });
    return render(
        <Provider store={store}>
            <MemoryRouter>{ui}</MemoryRouter>
        </Provider>
    );
}

async function fillAndSubmit({
    user,
    name = 'Jane Doe',
    email = 'jane@test.co',
    password = 'pass1234',
    confirm = 'pass1234',
    bio = 'Hello!',
} = {}) {
    await user.type(screen.getByLabelText(/^name$/i), name);
    await user.type(screen.getByLabelText(/^email$/i), email);
    await user.type(screen.getByLabelText(/^password$/i), password);            // only the main password
    await user.type(screen.getByLabelText(/^retype password$/i), confirm);      // confirm field
    await user.type(screen.getByLabelText(/^bio$/i), bio);
    await user.click(screen.getByRole('button', { name: /create account/i }));
}

// -------------------- Tests --------------------

describe('RegisterPage', () => {
    // (Optional) silence React Router future flag warnings
    const originalWarn = console.warn;
    beforeAll(() => {
        jest.spyOn(console, 'warn').mockImplementation((msg, ...args) => {
            if (typeof msg === 'string' && msg.includes('React Router Future Flag Warning')) return;
            originalWarn(msg, ...args);
        });
    });
    afterAll(() => {
        console.warn.mockRestore();
    });

    beforeEach(() => {
        jest.clearAllMocks();
        mockNav.mockReset();
    });

    test('shows validation errors for required fields and mismatched passwords', async () => {
        renderWithStore(<RegisterPage />);
        const user = userEvent.setup();

        // Submit with everything empty
        await user.click(screen.getByRole('button', { name: /create account/i }));

        // Required errors (Formik/Yup runs async)
        expect(await screen.findAllByText(/required/i)).not.toHaveLength(0);

        // Now fill but mismatch confirm
        await user.type(screen.getByLabelText(/^name$/i), 'Jane');
        await user.type(screen.getByLabelText(/^email$/i), 'jane@test.co');
        await user.type(screen.getByLabelText(/^password$/i), 'abcd'); // meets min 4
        await user.type(screen.getByLabelText(/^retype password$/i), 'DIFF');

        await user.click(screen.getByRole('button', { name: /create account/i }));

        expect(await screen.findByText(/passwords must match/i)).toBeInTheDocument();
    });

    test('duplicate email shows status and prevents POST', async () => {
        renderWithStore(<RegisterPage />);
        const user = userEvent.setup();

        // 1) First GET /users?email => returns an existing user
        axios.get.mockImplementation((url, opts) => {
            if (url.includes('/users') && opts?.params?.email === 'jane@test.co') {
                return Promise.resolve({ data: [{ id: 1, email: 'jane@test.co' }] });
            }
            return Promise.reject(new Error(`Unexpected GET: ${url}`));
        });

        await fillAndSubmit({ user });

        expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
        expect(axios.post).not.toHaveBeenCalled(); // no POSTs when duplicate
        expect(mockNav).not.toHaveBeenCalled();
    });

    test('creates user and LINKS to existing employee by email, then auto-logs in and navigates home', async () => {
        renderWithStore(<RegisterPage />);
        const user = userEvent.setup();

        const newUserNextId = 5;
        const existingEmp = { id: 42, email: 'jane@test.co', name: 'Jane Emp' };
        const createdUser = { id: newUserNextId, email: 'jane@test.co' };

        axios.get.mockImplementation((url, opts) => {
            // 1) unique check
            if (url.includes('/users') && opts?.params?.email === 'jane@test.co') {
                return Promise.resolve({ data: [] });
            }
            // 2) get all users to compute nextUserId
            if (url === 'http://localhost:4000/users' && !opts?.params) {
                return Promise.resolve({ data: [{ id: 1 }, { id: 3 }, { id: 4 }] });
            }
            // 3) find existing employee by email (link case)
            if (url.includes('/employees') && opts?.params?.email === 'jane@test.co') {
                return Promise.resolve({ data: [existingEmp] });
            }
            return Promise.reject(new Error(`Unexpected GET: ${url}`));
        });

        axios.post.mockImplementation((url, body) => {
            if (url.includes('/users')) return Promise.resolve({ data: createdUser });
            return Promise.reject(new Error(`Unexpected POST: ${url}`));
        });

        axios.patch.mockImplementation((url, body) => {
            if (url === `http://localhost:4000/employees/${existingEmp.id}`) {
                // should set userId to created user id
                expect(body.userId).toBe(createdUser.id);
                return Promise.resolve({ data: { ...existingEmp, userId: createdUser.id } });
            }
            return Promise.reject(new Error(`Unexpected PATCH: ${url}`));
        });

        await fillAndSubmit({ user });

        // login thunk called with normalized email + password
        expect(mockLogin).toHaveBeenCalledWith({ email: 'jane@test.co', password: 'pass1234' });
        // navigated home
        await waitFor(() => expect(mockNav).toHaveBeenCalledWith('/', { replace: true }));
    });

    test('creates user and NEW employee (numeric id), then auto-logs in and navigates home', async () => {
        renderWithStore(<RegisterPage />);
        const user = userEvent.setup();

        const newUserNextId = 10;
        const newEmpNextId = 77;
        const createdUser = { id: newUserNextId, email: 'jdoe@test.co' };

        axios.get.mockImplementation((url, opts) => {
            // 1) unique check
            if (url.includes('/users') && opts?.params?.email === 'jdoe@test.co') {
                return Promise.resolve({ data: [] });
            }
            // 2) get all users for next numeric id
            if (url === 'http://localhost:4000/users' && !opts?.params) {
                return Promise.resolve({ data: [{ id: 1 }, { id: 3 }, { id: 9 }] });
            }
            // 3) existing employee by email? none -> create
            if (url.includes('/employees') && opts?.params?.email === 'jdoe@test.co') {
                return Promise.resolve({ data: [] });
            }
            // 4) get all employees to compute next numeric emp id
            if (url === 'http://localhost:4000/employees' && !opts?.params) {
                return Promise.resolve({ data: [{ id: 70 }, { id: 72 }, { id: 76 }] });
            }
            return Promise.reject(new Error(`Unexpected GET: ${url}`));
        });

        axios.post.mockImplementation((url, body) => {
            if (url.includes('/users')) {
                expect(body.id).toBe(newUserNextId); // numeric id enforced
                return Promise.resolve({ data: createdUser });
            }
            if (url.includes('/employees')) {
                expect(body.id).toBe(newEmpNextId);   // numeric id enforced
                expect(body.userId).toBe(createdUser.id);
                expect(body.registered).toBe(false);
                expect(body.trainingComplete).toBe(false);
                return Promise.resolve({ data: { ...body } });
            }
            return Promise.reject(new Error(`Unexpected POST: ${url}`));
        });

        axios.patch.mockResolvedValue({ data: {} }); // not used in this branch

        // Fill with a different email to trigger "create employee" path
        await fillAndSubmit({
            user,
            name: 'John Doe',
            email: 'jdoe@test.co',
            password: 'pass1234',
            confirm: 'pass1234',
            bio: 'Bio',
        });

        expect(mockLogin).toHaveBeenCalledWith({ email: 'jdoe@test.co', password: 'pass1234' });
        await waitFor(() => expect(mockNav).toHaveBeenCalledWith('/', { replace: true }));
    });
});
