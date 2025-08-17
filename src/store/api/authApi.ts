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
        // Backend returns tokens directly: { access: "...", refresh: "..." }
        if (data.access && data.refresh) {
          console.log('🔐 Auth API - Setting tokens in localStorage');
          localStorage.setItem('access_token', data.access);
          localStorage.setItem('refresh_token', data.refresh);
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
        // Handle refresh error
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
      }
    },
  }),
}); 