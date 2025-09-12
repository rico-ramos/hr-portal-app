import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const initialState = { user: null, token: null, loading: false, error: undefined };

export const login = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    const normalizedEmail = (email || '').trim().toLowerCase();

    // Look up by email; JSON Server returns an array
    const { data: users } = await axios.get('http://localhost:4000/users', {
      params: { email: normalizedEmail },
    });

    // Match password (demo only) and ignore email case
    const user = users.find(
      (u) => (u.email || '').toLowerCase() === normalizedEmail && u.password === password
    );

    if (!user) {
      return rejectWithValue('Invalid credentials');
    }

    // 🔒 Role/activation guard: block deactivated accounts
    if (user.active === false) {
      return rejectWithValue('Your account is deactivated. Contact HR.');
    }

    // Simple demo token
    const token = btoa(`${user.id}:${user.role}`);
    return { user, token };
  }
);

const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (s) => {
      s.user = null;
      s.token = null;
      try { localStorage.removeItem('token'); } catch { }
    },
  },
  extraReducers: (b) => {
    b
      .addCase(login.pending, (s) => { s.loading = true; s.error = undefined; })
      .addCase(login.fulfilled, (s, a) => {
        s.loading = false;
        s.user = a.payload.user;
        s.token = a.payload.token;
        try { localStorage.setItem('token', a.payload.token); } catch { }
      })
      .addCase(login.rejected, (s, a) => {
        s.loading = false;
        s.error = a.payload || a.error?.message || 'Login failed';
      });
  },
});

export const { logout } = slice.actions;
export default slice.reducer;
