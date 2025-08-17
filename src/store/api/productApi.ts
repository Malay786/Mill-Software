import { 
  Product, 
  CreateProductRequest, 
  ProductDropdownItem,
  HSNCodeItem,
  ProductSearchResponse,
  ApiResponse,
  PaginationParams,
  SearchParams 
} from './types';
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// Product management endpoints builder function
export const buildProductEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  getProducts: builder.query<ApiResponse<{ count: number; results: Product[] }>, PaginationParams & SearchParams>({
    query: ({ page = 1, search = '' }) => `/products/?page=${page}&search=${search}`,
    providesTags: ['Product'],
  }),

  createProduct: builder.mutation<ApiResponse<Product>, CreateProductRequest>({
    query: (productData) => ({
      url: '/products/',
      method: 'POST',
      body: productData,
    }),
    invalidatesTags: ['Product'],
  }),

  getProduct: builder.query<ApiResponse<Product>, string>({
    query: (productId) => `/products/${productId}/`,
    providesTags: (result: unknown, error: unknown, productId: string) => [
      { type: 'Product', id: productId }
    ],
  }),

  updateProduct: builder.mutation<ApiResponse<Product>, { id: string; data: Partial<CreateProductRequest> }>({
    query: ({ id, data }) => ({
      url: `/products/${id}/`,
      method: 'PUT',
      body: data,
    }),
    invalidatesTags: (result: unknown, error: unknown, { id }: { id: string }) => [
      { type: 'Product', id },
      'Product',
    ],
  }),

  deleteProduct: builder.mutation<ApiResponse<void>, string>({
    query: (productId) => ({
      url: `/products/${productId}/`,
      method: 'DELETE',
    }),
    invalidatesTags: ['Product'],
  }),

  searchProducts: builder.query<ApiResponse<Product[]>, string>({
    query: (query) => `/products/search/?q=${query}`,
    providesTags: ['Product'],
  }),

  getProductsDropdown: builder.query<ApiResponse<ProductDropdownItem[]>, void>({
    query: () => '/products/dropdown/',
    providesTags: ['Product'],
  }),

  getHSNCodes: builder.query<ApiResponse<HSNCodeItem[]>, void>({
    query: () => '/products/hsn-codes/',
    providesTags: ['Product'],
  }),
}); 