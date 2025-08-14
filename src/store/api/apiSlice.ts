import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// Types
export interface ApiResponse<T = unknown> {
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

// Product types
export interface Product {
  product_id: string;
  name: string;
  hsn_code: string;
  created_at: string;
  updated_at: string;
}

export interface CreateProductRequest {
  name: string;
  hsn_code: string;
}

export interface ProductDropdownItem {
  product_id: string;
  name: string;
  hsn_code: string;
}

export interface HSNCodeItem {
  hsn_code: string;
  count: number;
}

export interface ProductSearchResponse {
  data: Product[];
  query: string;
  count: number;
}

// Order Items types
export interface OrderItem {
  order_item_id: string;
  po: string;
  po_no: string;
  supplier_name: string;
  po_status: string;
  po_date: string;
  product: string;
  product_name: string;
  product_hsn_code: string;
  quantity: string;
  rate: string;
  total_value: string;
  created_at: string;
  updated_at: string;
}

export interface CreateOrderItemRequest {
  po: string;
  product: string;
  quantity: number;
  rate: number;
}

export interface UpdateOrderItemRequest {
  quantity?: number;
  rate?: number;
}

export interface OrderItemsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: OrderItem[];
  stats: {
    total_items: number;
    total_quantity: string;
    total_value: string;
    avg_rate: string;
  };
}

// Purchase Order types
export interface PurchaseOrder {
  po_id: string;
  po_no: string;
  supplier: string;
  supplier_name: string;
  supplier_license: string;
  created_by: string;
  created_by_name: string;
  po_date: string;
  delivery_date: string;
  status: 'OPEN' | 'PARTIAL' | 'CLOSED';
  total_quantity: string;
  total_amount: string;
  items_count: number;
  order_items: OrderItem[];
  deductions: any;
  created_at: string;
  updated_at: string;
}

export interface CreatePurchaseOrderRequest {
  po_no: string;
  supplier: string;
  po_date: string;
  delivery_date: string;
  order_items: {
    product: string;
    quantity: number;
    rate: number;
  }[];
}

export interface UpdatePurchaseOrderRequest {
  delivery_date?: string;
  status?: string;
}

export interface PurchaseOrderResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: PurchaseOrder[];
  stats: {
    total_pos: number;
    open_pos: number;
    partial_pos: number;
    closed_pos: number;
    total_amount: string;
  };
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
  console.log('🔍 Base Query - Starting request:', {
    url: args.url,
    method: args.method,
    body: args.body,
    headers: args.headers
  });

  let result = await baseQuery(args, api, extraOptions);
  
  console.log('🔍 Base Query - Raw result:', result);
  console.log('🔍 Base Query - Args:', args);
  console.log('🔍 Base Query - Result data:', result.data);
  console.log('🔍 Base Query - Result error:', result.error);
  console.log('🔍 Base Query - Result meta:', result.meta);
  console.log('🔍 Base Query - Status code:', result.meta?.response?.status);

  // Special debugging for create user endpoint
  if (args.url === '/users/' && args.method === 'POST') {
    console.log('🔍 Base Query - CREATE USER ENDPOINT');
    console.log('🔍 Base Query - Status:', result.meta?.response?.status);
    console.log('🔍 Base Query - Headers:', result.meta?.response?.headers);
    console.log('🔍 Base Query - Has Error:', !!result.error);
    console.log('🔍 Base Query - Error Details:', result.error);
    console.log('🔍 Base Query - Success Data:', result.data);
  }

  // Special debugging for product endpoints
  if (args.url?.includes('/products/')) {
    console.log('🔍 Base Query - PRODUCT ENDPOINT:', {
      url: args.url,
      method: args.method,
      status: result.meta?.response?.status,
      hasError: !!result.error,
      errorDetails: result.error,
      successData: result.data
    });
  }

  // Special debugging for order items endpoints
  if (args.url?.includes('/order-items/')) {
    console.log('🔍 Base Query - ORDER ITEMS ENDPOINT:', {
      url: args.url,
      method: args.method,
      status: result.meta?.response?.status,
      hasError: !!result.error,
      errorDetails: result.error,
      successData: result.data
    });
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
  tagTypes: ['User', 'Supplier', 'Product', 'OrderItem', 'PurchaseOrder'],
  endpoints: (builder) => ({
    // Authentication endpoints
    login: builder.mutation<LoginResponse, LoginRequest>({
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

    refreshToken: builder.mutation<RefreshTokenResponse, { refresh: string }>({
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
          console.log('👥 API Slice - Response type:', typeof data);
          console.log('👥 API Slice - Response keys:', Object.keys(data || {}));
        } catch (error) {
          console.error('👥 API Slice - Get users error:', error);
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

    deleteSupplier: builder.mutation<void, string>({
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

    // Product management endpoints
    getProducts: builder.query<
      ApiResponse<{ count: number; next: string | null; previous: string | null; results: Product[] }>,
      { page?: number; search?: string; hsn_code?: string; ordering?: string }
    >({
      query: ({ page = 1, search = '', hsn_code = '', ordering = '' }) => {
        const params = new URLSearchParams();
        if (page) params.append('page', page.toString());
        if (search) params.append('search', search);
        if (hsn_code) params.append('hsn_code', hsn_code);
        if (ordering) params.append('ordering', ordering);
        const url = `/products/?${params.toString()}`;
        console.log('🔧 API Slice - getProducts query URL:', url);
        return url;
      },
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          console.log('🔧 API Slice - Fetching products...');
          const { data } = await queryFulfilled;
          console.log('🔧 API Slice - Get products response:', data);
          console.log('🔧 API Slice - Response type:', typeof data);
          console.log('🔧 API Slice - Response keys:', Object.keys(data || {}));
        } catch (error) {
          console.error('🔧 API Slice - Get products error:', error);
          console.error('🔧 API Slice - Error type:', typeof error);
          console.error('🔧 API Slice - Error details:', error);
        }
      },
      providesTags: ['Product'],
    }),

    createProduct: builder.mutation<ApiResponse<Product>, CreateProductRequest>({
      query: (productData) => {
        console.log('🔧 API Slice - createProduct query called with:', productData);
        return {
          url: '/products/',
          method: 'POST',
          body: productData,
        };
      },
      async onQueryStarted(productData, { dispatch, queryFulfilled }) {
        try {
          console.log('🔧 API Slice - Creating product with data:', productData);
          const { data } = await queryFulfilled;
          console.log('🔧 API Slice - Create product response:', data);
          console.log('🔧 API Slice - Response type:', typeof data);
          console.log('🔧 API Slice - Response keys:', Object.keys(data || {}));
        } catch (error) {
          console.error('🔧 API Slice - Create product error:', error);
          console.error('🔧 API Slice - Error type:', typeof error);
          console.error('🔧 API Slice - Error details:', error);
        }
      },
      invalidatesTags: ['Product'],
    }),

    getProduct: builder.query<ApiResponse<Product>, string>({
      query: (productId) => `/products/${productId}/`,
      providesTags: (result, error, productId) => [{ type: 'Product', id: productId }],
    }),

    updateProduct: builder.mutation<ApiResponse<Product>, { id: string; data: Partial<CreateProductRequest> }>({
      query: ({ id, data }) => ({
        url: `/products/${id}/`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Product', id },
        'Product',
      ],
    }),

    deleteProduct: builder.mutation<void, string>({
      query: (productId) => ({
        url: `/products/${productId}/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Product'],
    }),

    searchProducts: builder.query<ApiResponse<ProductSearchResponse>, string>({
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

    // Order Items management endpoints
    getOrderItems: builder.query<
      ApiResponse<OrderItemsResponse>,
      { page?: number; search?: string; po__status?: string; po__supplier?: string; product?: string; po__po_date?: string; ordering?: string }
    >({
      query: ({ page = 1, search = '', po__status = '', po__supplier = '', product = '', po__po_date = '', ordering = '' }) => {
        const params = new URLSearchParams();
        if (page) params.append('page', page.toString());
        if (search) params.append('search', search);
        if (po__status) params.append('po__status', po__status);
        if (po__supplier) params.append('po__supplier', po__supplier);
        if (product) params.append('product', product);
        if (po__po_date) params.append('po__po_date', po__po_date);
        if (ordering) params.append('ordering', ordering);
        const url = `/order-items/?${params.toString()}`;
        console.log('🔧 API Slice - getOrderItems query URL:', url);
        return url;
      },
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          console.log('🔧 API Slice - Fetching order items...');
          const { data } = await queryFulfilled;
          console.log('🔧 API Slice - Get order items response:', data);
        } catch (error) {
          console.error('🔧 API Slice - Get order items error:', error);
        }
      },
      providesTags: ['OrderItem'],
    }),

    createOrderItem: builder.mutation<ApiResponse<OrderItem>, CreateOrderItemRequest>({
      query: (orderItemData) => {
        console.log('🔧 API Slice - createOrderItem query called with:', orderItemData);
        return {
          url: '/order-items/',
          method: 'POST',
          body: orderItemData,
        };
      },
      async onQueryStarted(orderItemData, { dispatch, queryFulfilled }) {
        try {
          console.log('🔧 API Slice - Creating order item with data:', orderItemData);
          const { data } = await queryFulfilled;
          console.log('🔧 API Slice - Create order item response:', data);
        } catch (error) {
          console.error('🔧 API Slice - Create order item error:', error);
        }
      },
      invalidatesTags: ['OrderItem'],
    }),

    getOrderItem: builder.query<ApiResponse<OrderItem>, string>({
      query: (orderItemId) => `/order-items/${orderItemId}/`,
      providesTags: (result, error, orderItemId) => [{ type: 'OrderItem', id: orderItemId }],
    }),

    updateOrderItem: builder.mutation<ApiResponse<OrderItem>, { id: string; data: UpdateOrderItemRequest }>({
      query: ({ id, data }) => ({
        url: `/order-items/${id}/`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'OrderItem', id },
        'OrderItem',
      ],
    }),

    deleteOrderItem: builder.mutation<void, string>({
      query: (orderItemId) => ({
        url: `/order-items/${orderItemId}/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['OrderItem'],
    }),

    // Purchase Order management endpoints
    getPurchaseOrders: builder.query<
      ApiResponse<PurchaseOrderResponse>,
      { page?: number; search?: string; status?: string; supplier?: string; po_date?: string; ordering?: string }
    >({
      query: ({ page = 1, search = '', status = '', supplier = '', po_date = '', ordering = '' }) => {
        const params = new URLSearchParams();
        if (page) params.append('page', page.toString());
        if (search) params.append('search', search);
        if (status) params.append('status', status);
        if (supplier) params.append('supplier', supplier);
        if (po_date) params.append('po_date', po_date);
        if (ordering) params.append('ordering', ordering);
        const url = `/purchase-orders/?${params.toString()}`;
        console.log('🔧 API Slice - getPurchaseOrders query URL:', url);
        return url;
      },
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          console.log('🔧 API Slice - Fetching purchase orders...');
          const { data } = await queryFulfilled;
          console.log('🔧 API Slice - Get purchase orders response:', data);
        } catch (error) {
          console.error('🔧 API Slice - Get purchase orders error:', error);
        }
      },
      providesTags: ['PurchaseOrder'],
    }),

    createPurchaseOrder: builder.mutation<ApiResponse<PurchaseOrder>, CreatePurchaseOrderRequest>({
      query: (purchaseOrderData) => {
        console.log('🔧 API Slice - createPurchaseOrder query called with:', purchaseOrderData);
        return {
          url: '/purchase-orders/',
          method: 'POST',
          body: purchaseOrderData,
        };
      },
      async onQueryStarted(purchaseOrderData, { dispatch, queryFulfilled }) {
        try {
          console.log('🔧 API Slice - Creating purchase order with data:', purchaseOrderData);
          const { data } = await queryFulfilled;
          console.log('🔧 API Slice - Create purchase order response:', data);
        } catch (error) {
          console.error('🔧 API Slice - Create purchase order error:', error);
        }
      },
      invalidatesTags: ['PurchaseOrder', 'OrderItem'],
    }),

    getPurchaseOrder: builder.query<ApiResponse<PurchaseOrder>, string>({
      query: (poId) => `/purchase-orders/${poId}/`,
      providesTags: (result, error, poId) => [{ type: 'PurchaseOrder', id: poId }],
    }),

    updatePurchaseOrder: builder.mutation<ApiResponse<PurchaseOrder>, { id: string; data: UpdatePurchaseOrderRequest }>({
      query: ({ id, data }) => ({
        url: `/purchase-orders/${id}/`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'PurchaseOrder', id },
        'PurchaseOrder',
      ],
    }),

    deletePurchaseOrder: builder.mutation<void, string>({
      query: (poId) => ({
        url: `/purchase-orders/${poId}/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['PurchaseOrder', 'OrderItem'],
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
  // Product management hooks
  useGetProductsQuery,
  useCreateProductMutation,
  useGetProductQuery,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useSearchProductsQuery,
  useGetProductsDropdownQuery,
  useGetHSNCodesQuery,
  // Order Items management hooks
  useGetOrderItemsQuery,
  useCreateOrderItemMutation,
  useGetOrderItemQuery,
  useUpdateOrderItemMutation,
  useDeleteOrderItemMutation,
  // Purchase Order management hooks
  useGetPurchaseOrdersQuery,
  useCreatePurchaseOrderMutation,
  useGetPurchaseOrderQuery,
  useUpdatePurchaseOrderMutation,
  useDeletePurchaseOrderMutation,
} = apiSlice; 