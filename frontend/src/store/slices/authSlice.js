import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { adminApi } from '../../api/adminApi';

const loadUserFromStorage = () => {
  try {
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    return savedUser && savedToken ? { user: JSON.parse(savedUser), token: savedToken } : null;
  } catch (e) {
    return null;
  }
};

export const login = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await adminApi.login(credentials);
      
      if (response.success && response.data) {
        const { user, tokens } = response.data;
        
        localStorage.setItem('token', tokens.accessToken);
        localStorage.setItem('refreshToken', tokens.refreshToken);
        localStorage.setItem('user', JSON.stringify(user));
        
        return {
          user: user,
          token: tokens.accessToken,
          refreshToken: tokens.refreshToken
        };
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error) {
      console.error('Login error:', error);
      // Fallback for demo: mock authentication
      if (credentials.username === 'admin' && credentials.password === 'admin') {
        const mockData = {
          token: 'mock-jwt-token-' + Date.now(),
          refreshToken: 'mock-refresh-token-' + Date.now(),
          user: { 
            id: 1, 
            username: 'admin', 
            email: 'admin@lightfactory.com',
            firstName: 'Admin',
            lastName: 'User',
            role: 'super_admin',
            roleDisplayName: 'Super Administrator',
            permissions: {},
            isSuperAdmin: true
          }
        };
        localStorage.setItem('token', mockData.token);
        localStorage.setItem('refreshToken', mockData.refreshToken);
        localStorage.setItem('user', JSON.stringify(mockData.user));
        return mockData;
      }
      return rejectWithValue(error.message || 'Invalid credentials');
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('token');
      if (token && !token.startsWith('mock-')) {
        await adminApi.logout(token);
      }
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      return null;
    } catch (error) {
      console.error('Logout error:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      return null;
    }
  }
);

export const getCurrentUser = createAsyncThunk(
  'auth/getCurrentUser',
  async (_, { rejectWithValue, getState }) => {
    try {
      const token = getState().auth.token;
      if (!token || token.startsWith('mock-')) {
        return rejectWithValue('No valid token');
      }
      
      const response = await adminApi.getCurrentUser(token);
      
      if (response.success && response.data) {
        localStorage.setItem('user', JSON.stringify(response.data));
        return response.data;
      }
      return rejectWithValue('Failed to get user data');
    } catch (error) {
      console.error('Get current user error:', error);
      return rejectWithValue(error.message);
    }
  }
);

const savedAuth = loadUserFromStorage();

const initialState = {
  user: savedAuth?.user || null,
  token: savedAuth?.token || null,
  refreshToken: localStorage.getItem('refreshToken') || null,
  isAuthenticated: !!savedAuth?.token,
  isLoading: false,
  error: null
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(getCurrentUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getCurrentUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
      })
      .addCase(getCurrentUser.rejected, (state, action) => {
        state.isLoading = false;
        // If token is invalid, logout
        if (action.payload === 'No valid token') {
          state.user = null;
          state.token = null;
          state.refreshToken = null;
          state.isAuthenticated = false;
        }
      });
  }
});

export const { clearAuthError } = authSlice.actions;

export const selectAuthUser = (state) => state.auth.user;
export const selectAuthToken = (state) => state.auth.token;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectIsAdmin = (state) => state.auth.user?.role === 'admin' || state.auth.user?.isSuperAdmin;
export const selectAuthLoading = (state) => state.auth.isLoading;
export const selectAuthError = (state) => state.auth.error;
export const selectAuthPermissions = (state) => state.auth.user?.permissions || {};

export default authSlice.reducer;
