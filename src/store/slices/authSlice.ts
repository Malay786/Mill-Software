import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { User } from '@/store/api/types';

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// Helper functions for localStorage
const getUserFromStorage = (): User | null => {
  try {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error('Error parsing user from localStorage:', error);
    return null;
  }
};

const saveUserToStorage = (user: User | null) => {
  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
  } else {
    localStorage.removeItem('user');
  }
};

const validateStoredUser = (): { user: User | null; isAuthenticated: boolean } => {
  const accessToken = localStorage.getItem('access_token');
  const user = getUserFromStorage();
  
  // If no token, user is not authenticated
  if (!accessToken) {
    return { user: null, isAuthenticated: false };
  }
  
  // If token exists but no user, try to decode token for basic info
  if (!user && accessToken) {
    try {
      const tokenPayload = JSON.parse(atob(accessToken.split('.')[1]));
      const currentTime = Math.floor(Date.now() / 1000);
      
      // Check if token is expired
      if (tokenPayload.exp && tokenPayload.exp < currentTime) {
        // Token expired, clear everything
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        return { user: null, isAuthenticated: false };
      }
      
      // Token is valid, create basic user object
      const basicUser: User = {
        user_id: tokenPayload.user_id || 'current-user',
        name: tokenPayload.name || tokenPayload.username || tokenPayload.email?.split('@')[0] || 'User',
        email: tokenPayload.email || '',
        phone: '',
        role: tokenPayload.role || tokenPayload.user_role || 'USER',
        is_active: tokenPayload.is_active !== undefined ? tokenPayload.is_active : true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      
      saveUserToStorage(basicUser);
      return { user: basicUser, isAuthenticated: true };
    } catch (error) {
      console.error('Error decoding token:', error);
      // Clear invalid data
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      return { user: null, isAuthenticated: false };
    }
  }
  
  return { user, isAuthenticated: !!user };
};

const { user: storedUser, isAuthenticated: storedIsAuthenticated } = validateStoredUser();

const initialState: AuthState = {
  user: storedUser,
  isAuthenticated: storedIsAuthenticated,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.error = null;
      saveUserToStorage(action.payload);
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.error = null;
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const { setUser, logout, setLoading, setError, clearError } = authSlice.actions;
export default authSlice.reducer; 