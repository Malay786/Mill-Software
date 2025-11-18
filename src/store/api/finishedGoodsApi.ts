import {
  ApiResponse,
  PaginationParams,
  SearchParams,
} from './types';
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// Finished Goods Entry types
export interface FinishedGoodsEntry {
  entry_id: string;
  vehicle_no: string;
  empty_truck_weight: number;
  entry_time: string;
  is_loaded: boolean;
  loaded_weight?: number | null;
  departure_time?: string | null;
  party?: string | null;
  party_name?: string | null;
  bill_weight?: number | null;
  bag_50kg_count: number;
  bag_30kg_count: number;
  bag_20kg_count: number;
  empty_bags_weight: number;
  net_weight?: number | null;
  variance?: number | null;
  bill_image_path?: string | null;
  bill_image_storage_type?: string | null;
  bilti_image_path?: string | null;
  bilti_image_storage_type?: string | null;
  created_at: string;
  updated_at: string;
}

export interface FinishedGoodsEntryListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: FinishedGoodsEntry[];
}

export interface FinishedGoodsEntryFilters extends PaginationParams, SearchParams {
  vehicle_no?: string;
  is_loaded?: boolean;
  entry_time?: string;
  entry_time__gte?: string;
  entry_time__lte?: string;
  party?: string;
  ordering?: string;
}

export interface CreateFinishedGoodsEntryRequest {
  vehicle_no: string;
  empty_truck_weight: number;
  entry_time?: string;
}

export interface MarkLoadedRequest {
  loaded_weight: number;
}

export interface CompleteTruckOutRequest {
  entry_id: string;
  loaded_weight: number;
  party: string;
  bill_weight: number;
  total_bags: number;
  bag_50kg_count: number;
  bag_30kg_count: number;
  bag_20kg_count: number;
  bill_image: File;
  bilti_image?: File | null;
}

// Finished Goods management endpoints builder function
export const buildFinishedGoodsEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  // Get all finished goods entries
  getFinishedGoodsEntries: builder.query<ApiResponse<FinishedGoodsEntryListResponse>, FinishedGoodsEntryFilters>({
    query: (filters) => {
      const params = new URLSearchParams();
      
      // Add pagination
      if (filters.page) {
        params.append('page', filters.page.toString());
      }
      
      // Add search
      if (filters.search) {
        params.append('search', filters.search);
      }
      
      // Add filters
      if (filters.vehicle_no) {
        params.append('vehicle_no', filters.vehicle_no);
      }
      if (filters.is_loaded !== undefined) {
        params.append('is_loaded', filters.is_loaded.toString());
      }
      if (filters.entry_time) {
        params.append('entry_time', filters.entry_time);
      }
      if (filters.entry_time__gte) {
        params.append('entry_time__gte', filters.entry_time__gte);
      }
      if (filters.entry_time__lte) {
        params.append('entry_time__lte', filters.entry_time__lte);
      }
      if (filters.party) {
        params.append('party', filters.party);
      }
      if (filters.ordering) {
        params.append('ordering', filters.ordering);
      }
      
      return `/finished-goods/entries/?${params.toString()}`;
    },
    providesTags: ['FinishedGoodsEntry'],
  }),

  // Get a single finished goods entry
  getFinishedGoodsEntry: builder.query<ApiResponse<FinishedGoodsEntry>, string>({
    query: (entryId) => `/finished-goods/entries/${entryId}/`,
    providesTags: (result: unknown, error: unknown, entryId: string) => [
      { type: 'FinishedGoodsEntry', id: entryId }
    ],
  }),

  // Create a new finished goods entry
  createFinishedGoodsEntry: builder.mutation<ApiResponse<FinishedGoodsEntry>, CreateFinishedGoodsEntryRequest>({
    query: (entryData) => ({
      url: '/finished-goods/entries/',
      method: 'POST',
      body: entryData,
    }),
    invalidatesTags: ['FinishedGoodsEntry'],
  }),

  // Update a finished goods entry
  updateFinishedGoodsEntry: builder.mutation<ApiResponse<FinishedGoodsEntry>, { id: string; data: Partial<CreateFinishedGoodsEntryRequest> }>({
    query: ({ id, data }) => ({
      url: `/finished-goods/entries/${id}/`,
      method: 'PUT',
      body: data,
    }),
    invalidatesTags: (result: unknown, error: unknown, { id }: { id: string }) => [
      { type: 'FinishedGoodsEntry', id },
      'FinishedGoodsEntry',
    ],
  }),

  // Mark entry as loaded (truck out)
  markFinishedGoodsLoaded: builder.mutation<ApiResponse<FinishedGoodsEntry>, { id: string; data: MarkLoadedRequest }>({
    query: ({ id, data }) => ({
      url: `/finished-goods/entries/${id}/mark-loaded/`,
      method: 'POST',
      body: data,
    }),
    invalidatesTags: (result: unknown, error: unknown, { id }: { id: string }) => [
      { type: 'FinishedGoodsEntry', id },
      'FinishedGoodsEntry',
    ],
  }),

  // Delete a finished goods entry
  deleteFinishedGoodsEntry: builder.mutation<ApiResponse<void>, string>({
    query: (entryId) => ({
      url: `/finished-goods/entries/${entryId}/`,
      method: 'DELETE',
    }),
    invalidatesTags: ['FinishedGoodsEntry'],
  }),

  // Complete truck out with all details and bill image
  completeTruckOut: builder.mutation<ApiResponse<FinishedGoodsEntry>, CompleteTruckOutRequest>({
    query: (data) => {
      const formData = new FormData();
      formData.append('entry_id', data.entry_id);
      formData.append('loaded_weight', data.loaded_weight.toString());
      formData.append('party', data.party);
      formData.append('bill_weight', data.bill_weight.toString());
      formData.append('total_bags', data.total_bags.toString());
      formData.append('bag_50kg_count', data.bag_50kg_count.toString());
      formData.append('bag_30kg_count', data.bag_30kg_count.toString());
      formData.append('bag_20kg_count', data.bag_20kg_count.toString());
      formData.append('bill_image', data.bill_image);
      if (data.bilti_image) {
        formData.append('bilti_image', data.bilti_image);
      }

      return {
        url: '/finished-goods/entries/complete-truck-out/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['FinishedGoodsEntry'],
  }),

  // Download PDF with bill and bilti images
  downloadFinishedGoodsPDF: builder.mutation<Blob, string>({
    query: (entryId) => ({
      url: `/finished-goods/entries/${entryId}/download-pdf/`,
      method: 'GET',
      responseHandler: (response) => response.blob(),
    }),
  }),
});

