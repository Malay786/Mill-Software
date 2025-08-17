import { fetchBaseQuery } from '@reduxjs/toolkit/query';
import { RefreshTokenResponse } from './types';

// Custom base query with authentication and error handling
export const baseQuery = fetchBaseQuery({
  baseUrl: 'http://localhost:8000/api/v1',
  prepareHeaders: (headers, { getState }) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

// Enhanced base query with token refresh logic
export const baseQueryWithReauth = async (args: any, api: any, extraOptions: any) => {
  console.log('🔍 Base Query - Starting request:', {
    url: args.url,
    method: args.method,
    body: args.body,
    headers: args.headers
  });

  let result = await baseQuery(args, api, extraOptions);
  
  console.log('🔍 Base Query - Raw result:', result);
  console.log('🔍 Base Query - Args:', args);
  console.log('🔍 Base Query - Result data:', result.data);
  console.log('🔍 Base Query - Result error:', result.error);
  console.log('🔍 Base Query - Result meta:', result.meta);
  console.log('🔍 Base Query - Status code:', result.meta?.response?.status);

  // Special debugging for create user endpoint
  if (args.url === '/users/' && args.method === 'POST') {
    console.log('🔍 Base Query - CREATE USER ENDPOINT');
    console.log('🔍 Base Query - Status:', result.meta?.response?.status);
    console.log('🔍 Base Query - Headers:', result.meta?.response?.headers);
    console.log('🔍 Base Query - Has Error:', !!result.error);
    console.log('🔍 Base Query - Error Details:', result.error);
    console.log('🔍 Base Query - Success Data:', result.data);
  }

  // Special debugging for product endpoints
  if (args.url?.includes('/products/')) {
    console.log('🔍 Base Query - PRODUCT ENDPOINT:', {
      url: args.url,
      method: args.method,
      status: result.meta?.response?.status,
      hasError: !!result.error,
      errorDetails: result.error,
      successData: result.data
    });
  }

  // Special debugging for order items endpoints
  if (args.url?.includes('/order-items/')) {
    console.log('🔍 Base Query - ORDER ITEMS ENDPOINT:', {
      url: args.url,
      method: args.method,
      status: result.meta?.response?.status,
      hasError: !!result.error,
      errorDetails: result.error,
      successData: result.data
    });
  }

  if (result.error && result.error.status === 401) {
    // Try to get a new token
    const refreshToken = localStorage.getItem('refresh_token');
    if (refreshToken) {
      const refreshResult = await baseQuery(
        {
          url: '/users/auth/refresh/',
          method: 'POST',
          body: { refresh: refreshToken },
        },
        api,
        extraOptions
      );

      if (refreshResult.data) {
        // Backend returns access token directly: { access: "..." }
        const { access } = refreshResult.data as RefreshTokenResponse;
        localStorage.setItem('access_token', access);
        
        // Retry the original query
        result = await baseQuery(args, api, extraOptions);
      } else {
        // Refresh failed, clear tokens
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
      }
    }
  }

  return result;
}; 