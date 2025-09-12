/**
 * @file Thunk unit tests for deleteEmployeeCascade
 */
import axios from 'axios';
import { configureStore } from '@reduxjs/toolkit';
import employeesReducer, { deleteEmployeeCascade } from './employeesSlice';

jest.mock('axios');

const API = 'http://localhost:4000';

function makeStore(preloadedState) {
    return configureStore({
        reducer: { employees: employeesReducer },
        preloadedState,
    });
}

describe('deleteEmployeeCascade thunk', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('deletes all leaves, deletes employee, and deactivates linked user', async () => {
        const employeeId = 101;
        const emp = { id: employeeId, name: 'Jane Tester', email: 'jane@test.co', userId: 55 };

        // GET /employees/:id
        axios.get.mockImplementation((url, opts) => {
            if (url === `${API}/employees/${employeeId}`) {
                return Promise.resolve({ data: emp });
            }
            if (url === `${API}/leaves`) {
                // called with params: { employeeId }
                return Promise.resolve({
                    data: [
                        { id: 201, employeeId },
                        { id: 202, employeeId },
                    ],
                });
            }
            return Promise.reject(new Error(`Unexpected GET: ${url}`));
        });

        // DELETE leaves, DELETE employee, PATCH user active:false
        axios.delete.mockImplementation((url) => {
            if (url === `${API}/leaves/201`) return Promise.resolve({ data: {} });
            if (url === `${API}/leaves/202`) return Promise.resolve({ data: {} });
            if (url === `${API}/employees/${employeeId}`) return Promise.resolve({ data: {} });
            return Promise.reject(new Error(`Unexpected DELETE: ${url}`));
        });

        axios.patch.mockImplementation((url, body) => {
            if (url === `${API}/users/${emp.userId}` && body?.active === false) {
                return Promise.resolve({ data: { id: emp.userId, active: false } });
            }
            return Promise.reject(new Error(`Unexpected PATCH: ${url}`));
        });

        const store = makeStore({ employees: { items: [{ id: employeeId, name: emp.name }], loading: false } });

        // dispatch thunk
        const result = await store.dispatch(deleteEmployeeCascade(employeeId));

        expect(result.type).toBe('employees/deleteCascade/fulfilled');
        expect(result.payload).toBe(employeeId);

        // Leaves deleted
        expect(axios.delete).toHaveBeenCalledWith(`${API}/leaves/201`);
        expect(axios.delete).toHaveBeenCalledWith(`${API}/leaves/202`);
        // Employee deleted
        expect(axios.delete).toHaveBeenCalledWith(`${API}/employees/${employeeId}`);
        // Linked user deactivated
        expect(axios.patch).toHaveBeenCalledWith(`${API}/users/${emp.userId}`, expect.objectContaining({ active: false }));

        // reducer removed from state
        const state = store.getState().employees;
        expect(state.items.find(e => e.id === employeeId)).toBeUndefined();
    });

    it('falls back to email lookup if no userId on employee', async () => {
        const employeeId = 102;
        const emp = { id: employeeId, name: 'No Link', email: 'nolink@test.co' };
        const user = { id: 777, email: emp.email };

        axios.get.mockImplementation((url, opts) => {
            if (url === `${API}/employees/${employeeId}`) return Promise.resolve({ data: emp });
            if (url === `${API}/leaves`) return Promise.resolve({ data: [] });
            if (url === `${API}/users`) {
                // email lookup
                if (opts?.params?.email === emp.email) {
                    return Promise.resolve({ data: [user] });
                }
            }
            return Promise.reject(new Error(`Unexpected GET: ${url}`));
        });

        axios.delete.mockResolvedValue({ data: {} });
        axios.patch.mockResolvedValue({ data: { id: user.id, active: false } });

        const store = makeStore({ employees: { items: [{ id: employeeId }], loading: false } });
        const result = await store.dispatch(deleteEmployeeCascade(employeeId));

        expect(result.type).toBe('employees/deleteCascade/fulfilled');
        expect(axios.patch).toHaveBeenCalledWith(`${API}/users/${user.id}`, expect.objectContaining({ active: false }));
    });
});
