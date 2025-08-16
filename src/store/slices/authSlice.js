import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
const initialState = { user: null, token: null, loading: false, error: undefined };
export const login = createAsyncThunk('auth/login', async ({ email, password }) => {
  const { data: users } = await axios.get(`http://localhost:4000/users`, { params: { email } });
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) throw new Error('Invalid credentials');
  return { user, token: btoa(`${user.id}:${user.role}`) };
});
const slice = createSlice({ name: 'auth', initialState,
  reducers: { logout: (s)=>{ s.user=null; s.token=null; } },
  extraReducers: (b)=>{
    b.addCase(login.pending, (s)=>{ s.loading=true; s.error=undefined; })
     .addCase(login.fulfilled, (s,a)=>{ s.loading=false; s.user=a.payload.user; s.token=a.payload.token; })
     .addCase(login.rejected, (s,a)=>{ s.loading=false; s.error=a.error.message; });
  } });
export const { logout } = slice.actions;
export default slice.reducer;
