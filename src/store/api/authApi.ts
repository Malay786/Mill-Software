import { LoginRequest, LoginResponse, RefreshTokenResponse } from './types';
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// Authentication endpoints builder function
export const buildAuthEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  login: builder.mutation<LoginResponse, LoginRequest>({
    query: (credentials) => ({
      url: '/users/auth/login/',
      method: 'POST',
      body: credentials,
    }),
    async onQueryStarted(_: LoginRequest, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        const { data } = await queryFulfilled;
        console.log('🔐 Auth API - Login response data:', data);
        // Backend now returns tokens + user info: { access: "...", refresh: "...", user_id: "...", name: "...", email: "...", role: "...", is_active: ... }
        if (data.access && data.refresh) {
          console.log('🔐 Auth API - Setting tokens in localStorage');
          localStorage.setItem('access_token', data.access);
          localStorage.setItem('refresh_token', data.refresh);
          
          // Store user information
          const user = {
            user_id: data.user_id,
            name: data.name,
            email: data.email,
            phone: '', // Not included in login response
            role: data.role,
            is_active: data.is_active,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          localStorage.setItem('user', JSON.stringify(user));
          console.log('🔐 Auth API - User info stored in localStorage');
        } else {
          console.log('🔐 Auth API - No tokens found in response:', data);
        }
      } catch (error) {
        console.error('🔐 Auth API - Login error:', error);
        // Handle login error
      }
    },
  }),

  refreshToken: builder.mutation<RefreshTokenResponse, { refresh: string }>({
    query: (refreshData) => ({
      url: '/users/auth/refresh/',
      method: 'POST',
      body: refreshData,
    }),
    async onQueryStarted(_: { refresh: string }, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        const { data } = await queryFulfilled;
        // Backend returns access token directly: { access: "..." }
        if (data.access) {
          localStorage.setItem('access_token', data.access);
        }
      } catch (error) {
        // Handle refresh error - clear all auth data
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        // The baseQuery will handle dispatching logout action
      }
    },
  }),
}); 