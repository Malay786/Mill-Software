import { 
  Supplier, 
  CreateSupplierRequest, 
  ApiResponse,
  PaginationParams,
  SearchParams,
  SupplierGSTResponse
} from './types';
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// Supplier management endpoints builder function
export const buildSupplierEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  getSuppliers: builder.query<ApiResponse<{ count: number; results: Supplier[] }>, PaginationParams & SearchParams>({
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
    providesTags: (result: unknown, error: unknown, supplierId: string) => [
      { type: 'Supplier', id: supplierId }
    ],
  }),

  updateSupplier: builder.mutation<ApiResponse<Supplier>, { id: string; data: Partial<CreateSupplierRequest> }>({
    query: ({ id, data }) => ({
      url: `/suppliers/${id}/`,
      method: 'PUT',
      body: data,
    }),
    invalidatesTags: (result: unknown, error: unknown, { id }: { id: string }) => [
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

  getSupplierByGST: builder.query<ApiResponse<SupplierGSTResponse>, string>({
    query: (gstNo) => `/suppliers/gst-name/?gst_no=${encodeURIComponent(gstNo)}`,
    providesTags: ['Supplier'],
  }),
}); 