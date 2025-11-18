import { ApiResponse, PaginationParams, SearchParams } from './types';
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// Party types
export interface Party {
  party_id: string;
  particulars: string;
  gstin_uin?: string;
  pan_it_no?: string;
  address?: string;
  state?: string;
  country?: string;
  registration_type?: string;
  created_at: string;
  updated_at: string;
}

export interface PartyDropdownItem {
  party_id: string;
  particulars: string;
}

export interface PartyListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Party[];
}

export interface CreatePartyRequest {
  particulars: string;
  gstin_uin?: string;
  pan_it_no?: string;
  address?: string;
  state?: string;
  country?: string;
  registration_type?: string;
}

export interface PartyFilters extends PaginationParams, SearchParams {
  state?: string;
  country?: string;
  registration_type?: string;
  ordering?: string;
}

// Party management endpoints builder function
export const buildPartyEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  // Get all parties
  getParties: builder.query<ApiResponse<PartyListResponse>, PartyFilters>({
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
      if (filters.state) {
        params.append('state', filters.state);
      }
      if (filters.country) {
        params.append('country', filters.country);
      }
      if (filters.registration_type) {
        params.append('registration_type', filters.registration_type);
      }
      if (filters.ordering) {
        params.append('ordering', filters.ordering);
      }
      
      return `/parties/?${params.toString()}`;
    },
    providesTags: ['Party'],
  }),

  // Get a single party
  getParty: builder.query<ApiResponse<Party>, string>({
    query: (partyId) => `/parties/${partyId}/`,
    providesTags: (result: unknown, error: unknown, partyId: string) => [
      { type: 'Party', id: partyId }
    ],
  }),

  // Create a new party
  createParty: builder.mutation<ApiResponse<Party>, CreatePartyRequest>({
    query: (partyData) => ({
      url: '/parties/',
      method: 'POST',
      body: partyData,
    }),
    invalidatesTags: ['Party'],
  }),

  // Update a party
  updateParty: builder.mutation<ApiResponse<Party>, { id: string; data: Partial<CreatePartyRequest> }>({
    query: ({ id, data }) => ({
      url: `/parties/${id}/`,
      method: 'PUT',
      body: data,
    }),
    invalidatesTags: (result: unknown, error: unknown, { id }: { id: string }) => [
      { type: 'Party', id },
      'Party',
    ],
  }),

  // Delete a party
  deleteParty: builder.mutation<ApiResponse<void>, string>({
    query: (partyId) => ({
      url: `/parties/${partyId}/`,
      method: 'DELETE',
    }),
    invalidatesTags: ['Party'],
  }),

  // Search parties
  searchParties: builder.query<ApiResponse<Party[]>, string>({
    query: (query) => `/parties/search/?q=${query}`,
    providesTags: ['Party'],
  }),

  // Get parties dropdown
  getPartiesDropdown: builder.query<ApiResponse<PartyDropdownItem[]>, void>({
    query: () => '/parties/dropdown/',
    providesTags: ['Party'],
  }),
});

