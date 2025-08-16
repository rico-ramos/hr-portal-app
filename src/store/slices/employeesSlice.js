import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
export const fetchEmployees = createAsyncThunk('employees/fetch', async ()=>{
  const { data } = await axios.get(`http://localhost:4000/employees`);
  return data;
});
export const createEmployee = createAsyncThunk('employees/create', async (e)=>{
  const { data } = await axios.post(`http://localhost:4000/employees`, e);
  return data;
});
const slice = createSlice({ name: 'employees', initialState: { items: [], loading: false, error: undefined }, reducers: {},
  extraReducers: (b)=>{
    b.addCase(fetchEmployees.pending, (s)=>{ s.loading=true; s.error=undefined; })
     .addCase(fetchEmployees.fulfilled, (s,a)=>{ s.loading=false; s.items=a.payload; })
     .addCase(fetchEmployees.rejected, (s,a)=>{ s.loading=false; s.error=a.error.message; })
     .addCase(createEmployee.fulfilled, (s,a)=>{ s.items.push(a.payload); });
  } });
export default slice.reducer;
