import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LeaveForm from './LeaveForm';
import * as useAuthHook from '../../hooks/useAuth';
import { Provider } from 'react-redux';
import { store } from '../../store/store';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';

// Mock useNavigate
jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useNavigate: () => jest.fn(),
}));

jest.mock('axios');

function renderForm(authOverrides = {}, employees = []) {
    jest.spyOn(useAuthHook, 'useAuth').mockReturnValue({
        user: { id: 1, name: 'Test User', email: 'test@co.co' },
        isAdmin: false,
        isHR: false,
        isEmployee: true,
        ...authOverrides,
    });

    // Employee record for employee
    axios.get.mockImplementation((url, opts) => {
        if (url.includes('/employees') && opts?.params?.userId === 1) {
            return Promise.resolve({ data: [{ id: 99, name: 'Test User', email: 'test@co.co' }] });
        }
        if (url.includes('/employees') && !opts?.params) {
            return Promise.resolve({ data: employees });
        }
        return Promise.resolve({ data: [] });
    });

    return render(
        <Provider store={store}>
            <MemoryRouter>
                <LeaveForm />
            </MemoryRouter>
        </Provider>
    );
}

describe('LeaveForm', () => {
    afterEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
    });

    test('shows employee banner and disables submit if no empId', async () => {
        renderForm({ user: { id: 2, name: 'NoEmp', email: 'noemp@co.co' } });
        await waitFor(() => expect(screen.getByText(/loading/i)).toBeInTheDocument());
        await waitFor(() => expect(screen.getByText(/couldn’t find your employee record/i)).toBeInTheDocument());
        expect(screen.getByRole('button', { name: /submit/i })).toBeDisabled();
    });

    test('renders form for employee and submits PTO leave', async () => {
        renderForm();
        await waitFor(() => expect(screen.getByText(/submitting as/i)).toBeInTheDocument());
        fireEvent.change(screen.getByLabelText(/from/i), { target: { value: '2025-09-15' } });
        fireEvent.change(screen.getByLabelText(/to/i), { target: { value: '2025-09-16' } });
        fireEvent.click(screen.getByRole('button', { name: /submit/i }));
        await waitFor(() => expect(axios.get).toHaveBeenCalled());
    });

    test('renders employee selector for HR/Admin', async () => {
        renderForm({ isEmployee: false, isHR: true, user: { id: 3, name: 'HR', email: 'hr@co.co' } }, [
            { id: 1, name: 'Emp1', email: 'emp1@co.co' },
            { id: 2, name: 'Emp2', email: 'emp2@co.co' },
        ]);
        await waitFor(() => expect(screen.getByText(/employee/i)).toBeInTheDocument());
        expect(screen.getByText(/emp1@co.co/i)).toBeInTheDocument();
        expect(screen.getByText(/emp2@co.co/i)).toBeInTheDocument();
    });
});