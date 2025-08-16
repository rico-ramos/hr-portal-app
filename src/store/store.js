import { configureStore } from '@reduxjs/toolkit';
import auth from './slices/authSlice';
import employees from './slices/employeesSlice';
import leaves from './slices/leavesSlice';
export const store = configureStore({ reducer: { auth, employees, leaves } });
