import { 
  User, 
  CreateUserRequest, 
  CreateUserResponse, 
  PaginatedResponse,
  PaginationParams,
  ApiResponse
} from './types';

interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
  new_password_confirm: string;
}

interface ChangePasswordResponse {
  success: boolean;
  message: string;
}

interface UpdateProfileRequest {
  name?: string;
  email?: string;
  phone?: string;
}

interface UpdateProfileResponse {
  success: boolean;
  data: User;
  message: string;
}

interface UpdateUserRequest {
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  is_active?: boolean;
}

interface UpdateUserResponse {
  success: boolean;
  data: User;
  message: string;
}

interface AdminChangePasswordRequest {
  new_password: string;
  new_password_confirm: string;
}

interface AdminChangePasswordResponse {
  success: boolean;
  message: string;
}
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// User management endpoints builder function
export const buildUserEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  getProfile: builder.query<{ success: boolean; data: User }, void>({
    query: () => '/users/profile/',
    async onQueryStarted(_, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('👤 User API - Fetching profile...');
        const { data } = await queryFulfilled;
        console.log('👤 User API - Get profile response:', data);
      } catch (error) {
        console.error('👤 User API - Get profile error:', error);
      }
    },
    providesTags: ['UserProfile'],
  }),

  getUsers: builder.query<PaginatedResponse<User>, PaginationParams>({
    query: ({ page = 1 }) => `/users/?page=${page}`,
    async onQueryStarted(_: PaginationParams, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('👥 User API - Fetching users...');
        const { data } = await queryFulfilled;
        console.log('👥 User API - Get users response:', data);
      } catch (error) {
        console.error('👥 User API - Get users error:', error);
      }
    },
    providesTags: ['User'],
  }),

  createUser: builder.mutation<CreateUserResponse, CreateUserRequest>({
    query: (userData) => ({
      url: '/users/',
      method: 'POST',
      body: userData,
    }),
    async onQueryStarted(userData: CreateUserRequest, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('👤 User API - Creating user with data:', userData);
        const { data } = await queryFulfilled;
        console.log('👤 User API - Create user response:', data);
        console.log('👤 User API - Response type:', typeof data);
        console.log('👤 User API - Response keys:', Object.keys(data || {}));
      } catch (error) {
        console.error('👤 User API - Create user error:', error);
      }
    },
    invalidatesTags: ['User'],
  }),

  changePassword: builder.mutation<ChangePasswordResponse, { userId: string; data: ChangePasswordRequest }>({
    query: ({ userId, data }) => ({
      url: `/users/${userId}/change-password/`,
      method: 'POST',
      body: data,
    }),
    async onQueryStarted({ userId, data }: { userId: string; data: ChangePasswordRequest }, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('🔐 User API - Changing password for user:', userId);
        const { data: responseData } = await queryFulfilled;
        console.log('🔐 User API - Change password response:', responseData);
      } catch (error) {
        console.error('🔐 User API - Change password error:', error);
      }
    },
  }),

  updateProfile: builder.mutation<UpdateProfileResponse, { userId: string; data: UpdateProfileRequest }>({
    query: ({ userId, data }) => ({
      url: `/users/${userId}/`,
      method: 'PATCH',
      body: data,
    }),
    async onQueryStarted({ userId, data }: { userId: string; data: UpdateProfileRequest }, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('👤 User API - Updating profile for user:', userId);
        const { data: responseData } = await queryFulfilled;
        console.log('👤 User API - Update profile response:', responseData);
      } catch (error) {
        console.error('👤 User API - Update profile error:', error);
      }
    },
  }),

  updateUser: builder.mutation<UpdateUserResponse, { userId: string; data: UpdateUserRequest }>({
    query: ({ userId, data }) => ({
      url: `/users/${userId}/`,
      method: 'PATCH',
      body: data,
    }),
    async onQueryStarted({ userId, data }: { userId: string; data: UpdateUserRequest }, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('👤 User API - Updating user:', userId);
        const { data: responseData } = await queryFulfilled;
        console.log('👤 User API - Update user response:', responseData);
      } catch (error) {
        console.error('👤 User API - Update user error:', error);
      }
    },
    invalidatesTags: ['User'],
  }),

  adminChangePassword: builder.mutation<AdminChangePasswordResponse, { userId: string; data: AdminChangePasswordRequest }>({
    query: ({ userId, data }) => ({
      url: `/users/${userId}/change-password/`,
      method: 'POST',
      body: data,
    }),
    async onQueryStarted({ userId, data }: { userId: string; data: AdminChangePasswordRequest }, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('🔐 User API - Admin changing password for user:', userId);
        const { data: responseData } = await queryFulfilled;
        console.log('🔐 User API - Admin change password response:', responseData);
      } catch (error) {
        console.error('🔐 User API - Admin change password error:', error);
      }
    },
  }),

  activateUser: builder.mutation<{ success: boolean; message: string }, { userId: string }>({
    query: ({ userId }) => ({
      url: `/users/${userId}/activate/`,
      method: 'POST',
    }),
    async onQueryStarted({ userId }: { userId: string }, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('👤 User API - Activating user:', userId);
        const { data: responseData } = await queryFulfilled;
        console.log('👤 User API - Activate user response:', responseData);
      } catch (error) {
        console.error('👤 User API - Activate user error:', error);
      }
    },
    invalidatesTags: ['User'],
  }),

  deactivateUser: builder.mutation<{ success: boolean; message: string }, { userId: string }>({
    query: ({ userId }) => ({
      url: `/users/${userId}/deactivate/`,
      method: 'POST',
    }),
    async onQueryStarted({ userId }: { userId: string }, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('👤 User API - Deactivating user:', userId);
        const { data: responseData } = await queryFulfilled;
        console.log('👤 User API - Deactivate user response:', responseData);
      } catch (error) {
        console.error('👤 User API - Deactivate user error:', error);
      }
    },
    invalidatesTags: ['User'],
  }),

  deleteUser: builder.mutation<{ success: boolean; message: string }, { userId: string }>({
    query: ({ userId }) => ({
      url: `/users/${userId}/`,
      method: 'DELETE',
    }),
    async onQueryStarted({ userId }: { userId: string }, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('👤 User API - Deleting user:', userId);
        const { data: responseData } = await queryFulfilled;
        console.log('👤 User API - Delete user response:', responseData);
      } catch (error) {
        console.error('👤 User API - Delete user error:', error);
      }
    },
    invalidatesTags: ['User'],
  }),
}); 