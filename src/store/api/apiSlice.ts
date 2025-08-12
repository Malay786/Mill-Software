import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
}

export interface RefreshTokenResponse {
  access: string;
}

export interface User {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  role: 'ADMIN' | 'WEIGHT_OPERATOR' | 'DATA_ENTRY' | 'ACCOUNTANT' | 'SUPERVISOR' | 'SUPPLIER';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  phone: string;
  role: string;
  password: string;
  password_confirm: string;
}

export interface CreateUserResponse {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  supplier_id: string;
  name: string;
  license_no: string;
  gst_no: string;
  mandi_samiti_name: string;
  address: string;
  phone: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSupplierRequest {
  name: string;
  license_no: string;
  gst_no: string;
  mandi_samiti_name: string;
  address: string;
  phone: string;
}

// Custom base query with authentication and error handling
const baseQuery = fetchBaseQuery({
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
const baseQueryWithReauth = async (args: any, api: any, extraOptions: any) => {
  let result = await baseQuery(args, api, extraOptions);
  
  console.log('🔍 Base Query - Raw result:', result);
  console.log('🔍 Base Query - Args:', args);
  console.log('🔍 Base Query - Result data:', result.data);
  console.log('🔍 Base Query - Result error:', result.error);
  console.log('🔍 Base Query - Result meta:', result.meta);

  // Special debugging for create user endpoint
  if (args.url === '/users/' && args.method === 'POST') {
    console.log('🔍 Base Query - CREATE USER ENDPOINT');
    console.log('🔍 Base Query - Status:', result.meta?.response?.status);
    console.log('🔍 Base Query - Headers:', result.meta?.response?.headers);
    console.log('🔍 Base Query - Has Error:', !!result.error);
    console.log('🔍 Base Query - Error Details:', result.error);
    console.log('🔍 Base Query - Success Data:', result.data);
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

// Create the API slice
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Supplier', 'Product'],
  endpoints: (builder) => ({
    // Authentication endpoints
    login: builder.mutation<ApiResponse<LoginResponse>, LoginRequest>({
      query: (credentials) => ({
        url: '/users/auth/login/',
        method: 'POST',
        body: credentials,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          console.log('🔐 API Slice - Login response data:', data);
          // Backend returns tokens directly: { access: "...", refresh: "..." }
          if (data.access && data.refresh) {
            console.log('🔐 API Slice - Setting tokens in localStorage');
            localStorage.setItem('access_token', data.access);
            localStorage.setItem('refresh_token', data.refresh);
          } else {
            console.log('🔐 API Slice - No tokens found in response:', data);
          }
        } catch (error) {
          console.error('🔐 API Slice - Login error:', error);
          // Handle login error
        }
      },
    }),

    refreshToken: builder.mutation<ApiResponse<RefreshTokenResponse>, { refresh: string }>({
      query: (refreshData) => ({
        url: '/users/auth/refresh/',
        method: 'POST',
        body: refreshData,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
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

    // User management endpoints
    getUsers: builder.query<{ count: number; next: string | null; previous: string | null; results: User[] }, { page?: number }>({
      query: ({ page = 1 }) => `/users/?page=${page}`,
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          console.log('👥 API Slice - Fetching users...');
          const { data } = await queryFulfilled;
          console.log('👥 API Slice - Get users response:', data);
        } catch (error) {
          console.error('👥 API Slice - Get users error:', error);
        }
      },
      providesTags: ['User'],
    }),

    createUser: builder.mutation<any, CreateUserRequest>({
      query: (userData) => ({
        url: '/users/',
        method: 'POST',
        body: userData,
      }),
      async onQueryStarted(userData, { dispatch, queryFulfilled }) {
        try {
          console.log('👤 API Slice - Creating user with data:', userData);
          const { data } = await queryFulfilled;
          console.log('👤 API Slice - Create user response:', data);
          console.log('👤 API Slice - Response type:', typeof data);
          console.log('👤 API Slice - Response keys:', Object.keys(data || {}));
        } catch (error) {
          console.error('👤 API Slice - Create user error:', error);
        }
      },
      invalidatesTags: ['User'],
    }),

    // Supplier management endpoints
    getSuppliers: builder.query<
      ApiResponse<{ count: number; results: Supplier[] }>,
      { page?: number; search?: string }
    >({
      query: ({ page = 1, search = '' }) => `/suppliers/?page=${page}&search=${search}`,
      providesTags: ['Supplier'],
    }),

    createSupplier: builder.mutation<ApiResponse<Supplier>, CreateSupplierRequest>({
      query: (supplierData) => ({
        url: '/suppliers/',
        method: 'POST',
        body: supplierData,
      }),
      invalidatesTags: ['Supplier'],
    }),

    getSupplier: builder.query<ApiResponse<Supplier>, string>({
      query: (supplierId) => `/suppliers/${supplierId}/`,
      providesTags: (result, error, supplierId) => [{ type: 'Supplier', id: supplierId }],
    }),

    updateSupplier: builder.mutation<ApiResponse<Supplier>, { id: string; data: Partial<CreateSupplierRequest> }>({
      query: ({ id, data }) => ({
        url: `/suppliers/${id}/`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Supplier', id },
        'Supplier',
      ],
    }),

    deleteSupplier: builder.mutation<ApiResponse<void>, string>({
      query: (supplierId) => ({
        url: `/suppliers/${supplierId}/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Supplier'],
    }),

    searchSuppliers: builder.query<ApiResponse<Supplier[]>, string>({
      query: (query) => `/suppliers/search/?q=${query}`,
      providesTags: ['Supplier'],
    }),

    getSuppliersDropdown: builder.query<ApiResponse<{ supplier_id: string; name: string }[]>, void>({
      query: () => '/suppliers/dropdown/',
      providesTags: ['Supplier'],
    }),
  }),
});

// Export hooks for usage in components
export const {
  useLoginMutation,
  useRefreshTokenMutation,
  useGetUsersQuery,
  useCreateUserMutation,
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useGetSupplierQuery,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useSearchSuppliersQuery,
  useGetSuppliersDropdownQuery,
} = apiSlice; 