import { 
  WeightBridgeEntry,
  WeightBridgeEntryListResponse,
  WeightBridgeEntryFilters,
  TodayVehiclesResponse,
  VehicleDetailsResponse,
  TodaySummaryResponse,
  TruckOutRequest,
  TruckOutResponse,
} from './types';
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// Weight Bridge management endpoints builder function
export const buildWeightBridgeEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  // Get all weight bridge entries
  getWeightBridgeEntries: builder.query<WeightBridgeEntryListResponse, WeightBridgeEntryFilters>({
    query: (filters) => {
      const params = new URLSearchParams();
      
      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
      
      const url = `/weight-bridge/api/entries/?${params.toString()}`;
      console.log('🏗️ Weight Bridge API - getWeightBridgeEntries query URL:', url);
      return url;
    },
    async onQueryStarted(_: WeightBridgeEntryFilters, { queryFulfilled }: { queryFulfilled: any }) {
      try {
        console.log('🏗️ Weight Bridge API - Fetching weight bridge entries...');
        const { data } = await queryFulfilled;
        console.log('🏗️ Weight Bridge API - Get weight bridge entries response:', data);
      } catch (error) {
        console.error('🏗️ Weight Bridge API - Get weight bridge entries error:', error);
      }
    },
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get specific weight bridge entry
  getWeightBridgeEntry: builder.query<WeightBridgeEntry, string>({
    query: (entryId) => `/weight-bridge/api/entries/${entryId}/`,
    providesTags: (result: unknown, error: unknown, entryId: string) => [
      { type: 'WeightBridgeEntry', id: entryId }
    ],
  }),

  // Create weight bridge entry
  createWeightBridgeEntry: builder.mutation<WeightBridgeEntry, Partial<WeightBridgeEntry>>({
    query: (entryData) => ({
      url: '/weight-bridge/api/entries/',
      method: 'POST',
      body: entryData,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Update weight bridge entry
  updateWeightBridgeEntry: builder.mutation<WeightBridgeEntry, { id: string; data: Partial<WeightBridgeEntry> }>({
    query: ({ id, data }) => ({
      url: `/weight-bridge/api/entries/${id}/`,
      method: 'PUT',
      body: data,
    }),
    invalidatesTags: (result: unknown, error: unknown, { id }: { id: string }) => [
      { type: 'WeightBridgeEntry', id },
      'WeightBridgeEntry',
    ],
  }),

  // Delete weight bridge entry
  deleteWeightBridgeEntry: builder.mutation<void, string>({
    query: (entryId) => ({
      url: `/weight-bridge/api/entries/${entryId}/`,
      method: 'DELETE',
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Get entries without deductions
  getEntriesWithoutDeductions: builder.query<WeightBridgeEntryListResponse, WeightBridgeEntryFilters>({
    query: (filters) => {
      const params = new URLSearchParams();
      
      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
      
      return `/weight-bridge/api/entries/without_deductions/?${params.toString()}`;
    },
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get today's vehicles
  getTodayVehicles: builder.query<TodayVehiclesResponse, void>({
    query: () => '/weight-bridge/api/entries/today_vehicles/',
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get vehicle details
  getVehicleDetails: builder.query<VehicleDetailsResponse, string>({
    query: (vehicleNo) => `/weight-bridge/api/entries/vehicle_details/?vehicle_no=${vehicleNo}`,
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get truckout entries
  getTruckoutEntries: builder.query<WeightBridgeEntryListResponse, WeightBridgeEntryFilters>({
    query: (filters) => {
      const params = new URLSearchParams();
      
      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
      
      return `/weight-bridge/api/entries/truckout_entries/?${params.toString()}`;
    },
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get today's summary
  getTodaySummary: builder.query<TodaySummaryResponse, void>({
    query: () => '/weight-bridge/api/entries/today_summary/',
    providesTags: ['WeightBridgeEntry'],
  }),

  // Mark truck as out
  markTruckOut: builder.mutation<TruckOutResponse, TruckOutRequest>({
    query: (truckOutData) => ({
      url: '/weight-bridge/api/entries/truck_out/',
      method: 'POST',
      body: truckOutData,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Get deduction for entry
  getEntryDeduction: builder.query<any, string>({
    query: (entryId) => `/weight-bridge/api/entries/${entryId}/deduction/`,
    providesTags: (result: unknown, error: unknown, entryId: string) => [
      { type: 'WeightBridgeEntry', id: entryId }
    ],
  }),
}); 