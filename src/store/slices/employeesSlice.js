import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

export const fetchEmployees = createAsyncThunk('employees/fetch', async () => {
  const { data } = await axios.get(`http://localhost:4000/employees`);
  return data;
});
export const createEmployee = createAsyncThunk('employees/create', async (e) => {
  const { data } = await axios.post(`http://localhost:4000/employees`, e);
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
      });
  }
});
export default slice.reducer;
