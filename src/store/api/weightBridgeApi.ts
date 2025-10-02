import {
  WeightBridgeEntry,
  WeightBridgeEntryListResponse,
  WeightBridgeEntryFilters,
  TodayVehiclesResponse,
  VehicleDetailsResponse,
  TodaySummaryResponse,
  TruckOutRequest,
  TruckOutResponse,
  OperatorCreateDeductionsRequest,
  OperatorCreateDeductionsResponse,
  DeductionDetailResponse,
  AdminUpdateDeductionRequest,
  AdminUpdateDeductionResponse,
  UpdateBalSaudaRequest,
  UpdateBalSaudaResponse,
  POComparisonData,
  POComparisonFilters,
  WeightBridgeComprehensiveResponse,
  WeightBridgeComprehensiveFilters,
  BrokerDeductionResponse,
  BrokerDeductionFilters,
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
      
      const url = `/weight-bridge/entries/?${params.toString()}`;
  
      return url;
    },
    async onQueryStarted(_: WeightBridgeEntryFilters, { queryFulfilled }: { queryFulfilled: any }) {
      try {
    
        const { data } = await queryFulfilled;
        
      } catch (error) {
        console.error('🏗️ Weight Bridge API - Get weight bridge entries error:', error);
      }
    },
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get specific weight bridge entry
  getWeightBridgeEntry: builder.query<WeightBridgeEntry, string>({
    query: (entryId) => `/weight-bridge/entries/${entryId}/`,
    providesTags: (result: unknown, error: unknown, entryId: string) => [
      { type: 'WeightBridgeEntry', id: entryId }
    ],
  }),

  // Create weight bridge entry
  createWeightBridgeEntry: builder.mutation<WeightBridgeEntry, Partial<WeightBridgeEntry>>({
    query: (entryData) => ({
      url: '/weight-bridge/entries/',
      method: 'POST',
      body: entryData,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Update weight bridge entry
  updateWeightBridgeEntry: builder.mutation<WeightBridgeEntry, { id: string; data: Partial<WeightBridgeEntry> }>({
    query: ({ id, data }) => ({
      url: `/weight-bridge/entries/${id}/`,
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
      url: `/weight-bridge/entries/${entryId}/`,
      method: 'DELETE',
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Generate PDF for weight bridge entry
  generateEntryPDF: builder.mutation<{ success: boolean; data: any }, { entryId: string; sessionId: string; biltiData?: any; sessionData?: any }>({
    query: ({ entryId, sessionId, biltiData, sessionData }) => ({
      url: `/weight-bridge/entries/${entryId}/generate_pdf/`,
      method: 'POST',
      body: { 
        session_id: sessionId,
        bilti_data: biltiData,
        session_data: sessionData
      },
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Download PDF for weight bridge entry
  downloadEntryPDF: builder.query<Blob, string>({
    query: (entryId) => ({
      url: `/weight-bridge/entries/${entryId}/download_pdf/`,
      responseHandler: (response) => response.blob(),
    }),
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
      
      return `/weight-bridge/entries/without_deductions/?${params.toString()}`;
    },
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get today's vehicles
  getTodayVehicles: builder.query<TodayVehiclesResponse, void>({
    query: () => '/weight-bridge/entries/today_vehicles/',
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get vehicle details
  getVehicleDetails: builder.query<VehicleDetailsResponse, string>({
    query: (vehicleNo) => `/weight-bridge/entries/vehicle_details/?vehicle_no=${vehicleNo}`,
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
      
      return `/weight-bridge/entries/truckout_entries/?${params.toString()}`;
    },
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get today's summary
  getTodaySummary: builder.query<TodaySummaryResponse, void>({
    query: () => '/weight-bridge/entries/today_summary/',
    providesTags: ['WeightBridgeEntry'],
  }),

  // Mark truck as out
  markTruckOut: builder.mutation<TruckOutResponse, TruckOutRequest>({
    query: (truckOutData) => ({
      url: '/weight-bridge/entries/truck_out/',
      method: 'POST',
      body: truckOutData,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Get deduction for entry
  getEntryDeduction: builder.query<DeductionDetailResponse, string>({
    query: (entryId) => `/weight-bridge/entries/${entryId}/deduction/`,
    providesTags: (result: unknown, error: unknown, entryId: string) => [
      { type: 'WeightBridgeEntry', id: entryId }
    ],
  }),

  // Get QA panel entries (truckout=True and qa_status=False)
  getQAPanelEntries: builder.query<WeightBridgeEntryListResponse, WeightBridgeEntryFilters>({
    query: (filters) => {
      const params = new URLSearchParams();
      
      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
      
      return `/weight-bridge/entries/qa_panel/?${params.toString()}`;
    },
    providesTags: ['WeightBridgeEntry'],
  }),

  // Update QA status for an entry
  updateQAStatus: builder.mutation<WeightBridgeEntry, { id: string; qa_status: boolean }>({
    query: ({ id, qa_status }) => ({
      url: `/weight-bridge/entries/${id}/update_qa_status/`,
      method: 'PATCH',
      body: { qa_status },
    }),
    invalidatesTags: (result: unknown, error: unknown, { id }: { id: string }) => [
      { type: 'WeightBridgeEntry', id },
      'WeightBridgeEntry',
    ],
  }),

  // Operator create deductions
  createOperatorDeductions: builder.mutation<OperatorCreateDeductionsResponse, OperatorCreateDeductionsRequest>({
    query: (payload) => ({
      url: '/weight-bridge/deductions/operator_create/',
      method: 'POST',
      body: payload,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Admin create deductions
  createAdminDeductions: builder.mutation<OperatorCreateDeductionsResponse, OperatorCreateDeductionsRequest>({
    query: (payload) => ({
      url: '/weight-bridge/deductions/admin_create/',
      method: 'POST',
      body: payload,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Operator update deductions  
  updateOperatorDeductions: builder.mutation<OperatorCreateDeductionsResponse, { deductionId: string; payload: any }>({
    query: ({ deductionId, payload }) => ({
      url: `/weight-bridge/deductions/${deductionId}/operator_set/`,
      method: 'PATCH',
      body: payload,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Admin update deduction percentages
  adminUpdateDeduction: builder.mutation<AdminUpdateDeductionResponse, { weightEntryId: string; payload: AdminUpdateDeductionRequest }>({
    query: ({ weightEntryId, payload }) => ({
      url: `/weight-bridge/entries/${weightEntryId}/admin_update_deduction/`,
      method: 'PATCH',
      body: payload,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Update bal sauda
  updateBalSauda: builder.mutation<UpdateBalSaudaResponse, { weightEntryId: string; payload: UpdateBalSaudaRequest }>({
    query: ({ weightEntryId, payload }) => ({
      url: `/weight-bridge/entries/${weightEntryId}/update_bal_sauda/`,
      method: 'PATCH',
      body: payload,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Bulk update op_inop status
  bulkUpdateOpInop: builder.mutation<{ message: string; updated_count: number; errors?: string[] }, { updates: Array<{ entry_id: string; op_inop: string }> }>({
    query: (payload) => ({
      url: `/weight-bridge/entries/bulk_update_op_inop/`,
      method: 'POST',
      body: payload,
    }),
    invalidatesTags: ['WeightBridgeEntry'],
  }),

  // Get PO comparison data
  getPOComparison: builder.query<POComparisonData[], POComparisonFilters>({
    query: (filters) => {
      const params = new URLSearchParams();
      
      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
      
      const url = `/weight-bridge/entries/po_comparison/?${params.toString()}`;
      console.log('🏗️ Weight Bridge API - getPOComparison query URL:', url);
      return url;
    },
    async onQueryStarted(_: POComparisonFilters, { queryFulfilled }: { queryFulfilled: any }) {
      try {
        console.log('🏗️ Weight Bridge API - Fetching PO comparison data...');
        const { data } = await queryFulfilled;
        console.log('🏗️ Weight Bridge API - Get PO comparison response:', data);
      } catch (error) {
        console.error('🏗️ Weight Bridge API - Get PO comparison error:', error);
      }
    },
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get all weight bridge entries with deductions and PO data for comprehensive table
  getAllWeightBridgeEntriesWithDeductions: builder.query<WeightBridgeComprehensiveResponse, WeightBridgeComprehensiveFilters>({
    query: (filters) => {
      const params = new URLSearchParams();
      
      // Add filters, excluding "all" values
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '' && value !== 'all') {
          params.append(key, value.toString());
        }
      });
      
      const url = `/weight-bridge/entries/all_with_deductions_and_po/?${params.toString()}`;
  
      return url;
    },
    async onQueryStarted(_: WeightBridgeComprehensiveFilters, { queryFulfilled }: { queryFulfilled: any }) {
      try {
    
        const { data } = await queryFulfilled;
        
      } catch (error) {
        console.error('🏗️ Weight Bridge API - Get comprehensive weight bridge error:', error);
      }
    },
    providesTags: ['WeightBridgeEntry'],
  }),

  // Get active deduction configuration
  getDeductionConfig: builder.query<any, void>({
    query: () => '/weight-bridge/deduction-configs/active/',
    transformResponse: (response: any) => {
      // If the response is an array
      if (Array.isArray(response)) {
        if (response.length > 0) {
          // Return the first active config
          return { success: true, data: response[0], exists: true };
        } else {
          // No config exists, return default values
          return { 
            success: true, 
            data: { 
              labour_factor: 6.00,
              config_id: null 
            },
            exists: false 
          };
        }
      }
      // If response is not an array, return as is
      return { success: true, data: response, exists: true };
    },
    providesTags: ['DeductionConfig'],
  }),

  // Update deduction configuration (admin only)
  updateDeductionConfig: builder.mutation<any, { labour_factor: number; config_id?: string }>({
    query: (data) => {
      // If we have a config_id, update it, otherwise create a new one
      if (data.config_id) {
        return {
          url: `/weight-bridge/deduction-configs/${data.config_id}/`,
          method: 'PATCH',
          body: { labour_factor: data.labour_factor },
        };
      }
      // Create new config if none exists
      return {
        url: '/weight-bridge/deduction-configs/',
        method: 'POST',
        body: { labour_factor: data.labour_factor, is_active: true },
      };
    },
    invalidatesTags: ['DeductionConfig'],
  }),

  // Get broker deductions (broker only)
  getBrokerDeductions: builder.query<BrokerDeductionResponse, BrokerDeductionFilters>({
    query: (filters) => {
      const params = new URLSearchParams();
      
      // Add filters, excluding "all" values
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '' && value !== 'all') {
          params.append(key, value.toString());
        }
      });
      
      const url = `/weight-bridge/entries/broker_deductions/?${params.toString()}`;
      return url;
    },
    async onQueryStarted(_: BrokerDeductionFilters, { queryFulfilled }: { queryFulfilled: any }) {
      try {
        const { data } = await queryFulfilled;
      } catch (error) {
        console.error('🏗️ Weight Bridge API - Get broker deductions error:', error);
      }
    },
    providesTags: ['WeightBridgeEntry'],
  }),
}); 