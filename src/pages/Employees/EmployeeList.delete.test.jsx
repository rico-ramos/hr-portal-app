/**
 * @file UI integration test for Delete (cascade) on Employees list
 */
import React from 'react';
import axios from 'axios';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import employeesReducer from '../../store/slices/employeesSlice';
import leavesReducer from '../../store/slices/leavesSlice'; // if your list page touches leaves slice state
import authReducer from '../../store/slices/authSlice';
import EmployeeList from './EmployeeList';

jest.mock('axios');

// Mock useAuth to be HR
jest.mock('../../hooks/useAuth', () => ({
    useAuth: () => ({
        isAdmin: false,
        isHR: true,
        isEmployee: false,
        user: { id: 999, role: 'hr', email: 'hr@test.co', name: 'HR' },
    }),
}));

const API = 'http://localhost:4000';

function setup() {
    const store = configureStore({
        reducer: {
            employees: employeesReducer,
            leaves: leavesReducer, // keep if your component selects leaves slice anywhere
            auth: authReducer,
        },
        preloadedState: {
            auth: { user: { id: 999, role: 'hr', email: 'hr@test.co', name: 'HR' }, token: 't', loading: false },
        },
    });

    return {
        store,
        ...render(
            <Provider store={store}>
                <MemoryRouter>
                    <EmployeeList />
                </MemoryRouter>
            </Provider>
        ),
    };
}

describe('EmployeeList delete cascade', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // confirm() → true
        jest.spyOn(window, 'confirm').mockImplementation(() => true);
    });

    afterEach(() => {
        window.confirm.mockRestore();
    });

    it('removes the employee row after Delete is confirmed', async () => {
        const emp = { id: 1, name: 'Jane Tester', email: 'jane@test.co', department: 'QA', title: 'SDET', userId: 555 };

        // 1) Initial fetch of employees
        axios.get.mockImplementation((url, opts) => {
            if (url === `${API}/employees` && !opts?.params) {
                // fetchEmployees()
                return Promise.resolve({ data: [emp] });
            }
            if (url === `${API}/employees/${emp.id}`) {
                // deleteCascade fetches the employee to find user linkage
                return Promise.resolve({ data: emp });
            }
            if (url === `${API}/leaves`) {
                // deleteCascade fetches leaves for the employee
                if (String(opts?.params?.employeeId) === String(emp.id)) {
                    return Promise.resolve({ data: [{ id: 11, employeeId: emp.id }, { id: 12, employeeId: emp.id }] });
                }
            }
            // Not needed in this flow:
            if (url === `${API}/users`) return Promise.resolve({ data: [] });
            return Promise.reject(new Error(`Unexpected GET: ${url}`));
        });

        // 2) Deletes and user deactivation
        axios.delete.mockImplementation((url) => {
            if (url === `${API}/leaves/11`) return Promise.resolve({ data: {} });
            if (url === `${API}/leaves/12`) return Promise.resolve({ data: {} });
            if (url === `${API}/employees/1`) return Promise.resolve({ data: {} });
            return Promise.reject(new Error(`Unexpected DELETE: ${url}`));
        });

        axios.patch.mockImplementation((url, body) => {
            if (url === `${API}/users/${emp.userId}` && body?.active === false) {
                return Promise.resolve({ data: { id: emp.userId, active: false } });
            }
            return Promise.reject(new Error(`Unexpected PATCH: ${url}`));
        });

        setup();

        // Employee row appears
        expect(await screen.findByText('Jane Tester')).toBeInTheDocument();

        // Click Delete
        const delBtn = screen.getByRole('button', { name: /delete/i });
        fireEvent.click(delBtn);

        // After cascade, row is gone
        await waitFor(() => {
            expect(screen.queryByText('Jane Tester')).not.toBeInTheDocument();
        });

        // Sanity: API calls were made
        expect(axios.get).toHaveBeenCalledWith(`${API}/employees/${emp.id}`);
        expect(axios.get).toHaveBeenCalledWith(`${API}/leaves`, { params: { employeeId: emp.id } });
        expect(axios.delete).toHaveBeenCalledWith(`${API}/leaves/11`);
        expect(axios.delete).toHaveBeenCalledWith(`${API}/leaves/12`);
        expect(axios.delete).toHaveBeenCalledWith(`${API}/employees/1`);
        expect(axios.patch).toHaveBeenCalledWith(`${API}/users/${emp.userId}`, expect.objectContaining({ active: false }));
    });
});
