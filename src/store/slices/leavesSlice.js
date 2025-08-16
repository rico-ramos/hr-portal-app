import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
export const fetchLeaves = createAsyncThunk('leaves/fetch', async ()=>{
  const { data } = await axios.get(`http://localhost:4000/leaves`);
  return data;
});
export const requestLeave = createAsyncThunk('leaves/create', async (payload)=>{
  const { data } = await axios.post(`http://localhost:4000/leaves`, { ...payload, status: 'pending' });
  return data;
});
export const updateLeaveStatus = createAsyncThunk('leaves/status', async ({ id, status })=>{
  const { data } = await axios.patch(`http://localhost:4000/leaves/${id}`, { status });
  return data;
});
const slice = createSlice({ name: 'leaves', initialState: { items: [], loading: false, error: undefined }, reducers: {},
  extraReducers: (b)=>{
    b.addCase(fetchLeaves.pending, (s)=>{ s.loading=true; s.error=undefined; })
     .addCase(fetchLeaves.fulfilled, (s,a)=>{ s.loading=false; s.items=a.payload; })
     .addCase(fetchLeaves.rejected, (s,a)=>{ s.loading=false; s.error=a.error.message; })
     .addCase(requestLeave.fulfilled, (s,a)=>{ s.items.push(a.payload); })
     .addCase(updateLeaveStatus.fulfilled, (s,a)=>{ const i = s.items.findIndex(l=>l.id===a.payload.id); if(i>-1) s.items[i]=a.payload; });
  } });
export default slice.reducer;
