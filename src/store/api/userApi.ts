import { 
  User, 
  CreateUserRequest, 
  CreateUserResponse, 
  PaginatedResponse,
  PaginationParams,
  ApiResponse
} from './types';
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// User management endpoints builder function
export const buildUserEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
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
}); 