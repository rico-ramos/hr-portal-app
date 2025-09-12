import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API = 'http://localhost:4000';

export const deleteEmployeeCascade = createAsyncThunk(
  'employees/deleteCascade',
  async (employeeId) => {
    // 0) Load the employee (to find user linkage / email)
    const { data: emp } = await axios.get(`${API}/employees/${employeeId}`);

    // 1) Delete all leaves for this employee
    const { data: leaves } = await axios.get(`${API}/leaves`, {
      params: { employeeId: employeeId }
    });
    await Promise.all(leaves.map(l => axios.delete(`${API}/leaves/${l.id}`)));

    // 2) Delete the employee
    await axios.delete(`${API}/employees/${employeeId}`);

    // 3) Linked user handling: deactivate if found
    if (emp?.userId) {
      await axios.patch(`${API}/users/${emp.userId}`, {
        active: false,
        // optional meta so you can find orphans later
        orphanedBy: 'employee_deleted',
        orphanedAt: new Date().toISOString()
      });
    } else if (emp?.email) {
      // fallback: try to find user by email
      const { data: users } = await axios.get(`${API}/users`, { params: { email: emp.email } });
      if (users?.[0]) {
        await axios.patch(`${API}/users/${users[0].id}`, {
          active: false,
          orphanedBy: 'employee_deleted',
          orphanedAt: new Date().toISOString()
        });
      }
    }

    return employeeId;
  }
);

export const fetchEmployees = createAsyncThunk('employees/fetch', async () => {
  const { data } = await axios.get(`http://localhost:4000/employees`);
  return data;
});
export const createEmployee = createAsyncThunk('employees/create', async (e) => {
  const { data: all } = await axios.get(`http://localhost:4000/employees`);
  const nextEmpId = (all || [])
    .map(x => Number(x.id)).filter(Number.isFinite).reduce((a, b) => Math.max(a, b), 0) + 1;
  const { data } = await axios.post(`http://localhost:4000/employees`, { id: nextEmpId, ...e });
  return data;
});

export const updateEmployee = createAsyncThunk(
  'employees/update',
  async ({ id, changes }) => {
    const { data } = await axios.patch(`http://localhost:4000/employees/${id}`, changes);
    return data; // updated employee
  }
);

const slice = createSlice({
  name: 'employees', initialState: { items: [], loading: false, error: undefined }, reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchEmployees.pending, (s) => { s.loading = true; s.error = undefined; })
      .addCase(fetchEmployees.fulfilled, (s, a) => { s.loading = false; s.items = a.payload; })
      .addCase(fetchEmployees.rejected, (s, a) => { s.loading = false; s.error = a.error.message; })
      .addCase(createEmployee.fulfilled, (s, a) => { s.items.push(a.payload); })
      .addCase(updateEmployee.fulfilled, (s, a) => {
        const i = s.items.findIndex((e) => e.id === a.payload.id);
        if (i > -1) s.items[i] = a.payload;
      })
      .addCase(deleteEmployeeCascade.fulfilled, (s, a) => {
        s.items = s.items.filter(e => e.id !== a.payload);
      });
  }
});
export default slice.reducer;
