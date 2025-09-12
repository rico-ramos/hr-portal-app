import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
export const fetchLeaves = createAsyncThunk('leaves/fetch', async () => {
  const { data } = await axios.get(`http://localhost:4000/leaves`);
  return data;
});
export const requestLeave = createAsyncThunk(
  'leaves/create',
  async (payload, { getState }) => {
    const state = getState();
    const user = state.auth?.user;
    const role = user?.role;

    // start with a shallow copy
    const body = { ...payload };

    // 🔒 For employees: resolve & override employeeId server-side
    if (role === 'employee') {
      const email = (user?.email || '').toLowerCase();
      let empId = null;

      // Prefer link by userId
      const { data: byUid } = await axios.get('http://localhost:4000/employees', {
        params: { userId: user.id },
      });
      if (byUid?.[0]?.id) empId = byUid[0].id;

      // Fallback to email
      if (!empId) {
        const { data: byEmail } = await axios.get('http://localhost:4000/employees', {
          params: { email },
        });
        if (byEmail?.[0]?.id) empId = byEmail[0].id;
      }
      if (!empId) throw new Error('No employee record linked to your account. Please contact HR.');

      body.employeeId = Number(empId);
    } else {
      // For HR/Admin, still coerce to number
      body.employeeId = Number(body.employeeId);
    }

    // ✅ Force defaults on create
    body.status = 'pending';                       // <-- ALWAYS pending on creation
    body.requestedAt = new Date().toISOString();   // optional, useful for sorting

    const { data } = await axios.post('http://localhost:4000/leaves', body);
    return data;
  }
);

export const updateLeaveStatus = createAsyncThunk('leaves/status', async ({ id, status }) => {
  const { data } = await axios.patch(`http://localhost:4000/leaves/${id}`, { status });
  return data;
});
const slice = createSlice({
  name: 'leaves', initialState: { items: [], loading: false, error: undefined }, reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchLeaves.pending, (s) => { s.loading = true; s.error = undefined; })
      .addCase(fetchLeaves.fulfilled, (s, a) => { s.loading = false; s.items = a.payload; })
      .addCase(fetchLeaves.rejected, (s, a) => { s.loading = false; s.error = a.error.message; })
      .addCase(requestLeave.fulfilled, (s, a) => { s.items.push(a.payload); })
      .addCase(updateLeaveStatus.fulfilled, (s, a) => { const i = s.items.findIndex(l => l.id === a.payload.id); if (i > -1) s.items[i] = a.payload; });
  }
});
export default slice.reducer;
