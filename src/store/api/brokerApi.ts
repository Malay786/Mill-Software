import { 
  Broker, 
  BrokerListItem,
  CreateBrokerRequest, 
  UpdateBrokerRequest,
  BrokerResponse,
  PaginatedResponse,
  PaginationParams,
  ApiResponse
} from './types';
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// Broker management endpoints builder function
export const buildBrokerEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  getBrokers: builder.query<PaginatedResponse<BrokerListItem>, PaginationParams>({
    query: ({ page = 1 }) => `/users/brokers/?page=${page}`,
    async onQueryStarted(_: PaginationParams, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('🏪 Broker API - Fetching brokers...');
        const { data } = await queryFulfilled;
        console.log('🏪 Broker API - Get brokers response:', data);
      } catch (error) {
        console.error('🏪 Broker API - Get brokers error:', error);
      }
    },
    providesTags: ['Broker'],
  }),

  getBroker: builder.query<Broker, string>({
    query: (brokerId) => `/users/brokers/${brokerId}/`,
    async onQueryStarted(brokerId: string, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('🏪 Broker API - Fetching broker:', brokerId);
        const { data } = await queryFulfilled;
        console.log('🏪 Broker API - Get broker response:', data);
      } catch (error) {
        console.error('🏪 Broker API - Get broker error:', error);
      }
    },
    providesTags: (result, error, brokerId) => [{ type: 'Broker', id: brokerId }],
  }),

  createBroker: builder.mutation<BrokerResponse, CreateBrokerRequest>({
    query: (brokerData) => ({
      url: '/users/brokers/',
      method: 'POST',
      body: brokerData,
    }),
    async onQueryStarted(brokerData: CreateBrokerRequest, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('🏪 Broker API - Creating broker with data:', brokerData);
        const { data } = await queryFulfilled;
        console.log('🏪 Broker API - Create broker response:', data);
      } catch (error) {
        console.error('🏪 Broker API - Create broker error:', error);
      }
    },
    invalidatesTags: ['Broker'],
  }),

  updateBroker: builder.mutation<Broker, { brokerId: string; data: UpdateBrokerRequest }>({
    query: ({ brokerId, data }) => ({
      url: `/users/brokers/${brokerId}/`,
      method: 'PATCH',
      body: data,
    }),
    async onQueryStarted({ brokerId, data }, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('🏪 Broker API - Updating broker:', brokerId, 'with data:', data);
        const { data: responseData } = await queryFulfilled;
        console.log('🏪 Broker API - Update broker response:', responseData);
      } catch (error) {
        console.error('🏪 Broker API - Update broker error:', error);
      }
    },
    invalidatesTags: (result, error, { brokerId }) => [
      'Broker',
      { type: 'Broker', id: brokerId }
    ],
  }),

  deleteBroker: builder.mutation<ApiResponse, string>({
    query: (brokerId) => ({
      url: `/users/brokers/${brokerId}/`,
      method: 'DELETE',
    }),
    async onQueryStarted(brokerId: string, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('🏪 Broker API - Deleting broker:', brokerId);
        const { data } = await queryFulfilled;
        console.log('🏪 Broker API - Delete broker response:', data);
      } catch (error) {
        console.error('🏪 Broker API - Delete broker error:', error);
      }
    },
    invalidatesTags: ['Broker'],
  }),

  getMyBrokerProfile: builder.query<Broker, void>({
    query: () => '/users/brokers/my-profile/',
    async onQueryStarted(_, { dispatch, queryFulfilled }: { dispatch: any; queryFulfilled: any }) {
      try {
        console.log('🏪 Broker API - Fetching my broker profile...');
        const { data } = await queryFulfilled;
        console.log('🏪 Broker API - Get my broker profile response:', data);
      } catch (error) {
        console.error('🏪 Broker API - Get my broker profile error:', error);
      }
    },
    providesTags: ['Broker'],
  }),
});








