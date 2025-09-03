import { 
  OrderItem, 
  CreateOrderItemRequest, 
  UpdateOrderItemRequest,
  PurchaseOrder,
  CreatePurchaseOrderRequest,
  UpdatePurchaseOrderRequest,
  GroupedPurchaseOrder,
  ApiResponse,
  PaginationParams,
  SearchParams,
  OrderingParams,
  FilterParams 
} from './types';
import { EndpointBuilder } from '@reduxjs/toolkit/query';

// Order Items management endpoints builder function
export const buildOrderItemEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  getOrderItems: builder.query<ApiResponse<{ count: number; results: OrderItem[] }>, PaginationParams & SearchParams & OrderingParams & FilterParams>({
    query: ({ 
      page = 1, 
      search = '', 
      ordering = '',
      filters = {}
    }) => {
      const params = new URLSearchParams();
      if (page) params.append('page', page.toString());
      if (search) params.append('search', search);
      if (ordering) params.append('ordering', ordering);
      
      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
      
      const url = `/order-items/?${params.toString()}`;
      console.log('🔧 Order API - getOrderItems query URL:', url);
      return url;
    },
    async onQueryStarted(_: unknown, { dispatch, queryFulfilled }: { dispatch: unknown; queryFulfilled: any }) {
      try {
        console.log('🔧 Order API - Fetching order items...');
        const { data } = await queryFulfilled;
        console.log('🔧 Order API - Get order items response:', data);
      } catch (error) {
        console.error('🔧 Order API - Get order items error:', error);
      }
    },
    providesTags: ['OrderItem'],
  }),

  createOrderItem: builder.mutation<ApiResponse<OrderItem>, CreateOrderItemRequest>({
    query: (orderItemData) => {
      console.log('🔧 Order API - createOrderItem query called with:', orderItemData);
      return {
        url: '/order-items/',
        method: 'POST',
        body: orderItemData,
      };
    },
    async onQueryStarted(orderItemData: CreateOrderItemRequest, { dispatch, queryFulfilled }: { dispatch: unknown; queryFulfilled: any }) {
      try {
        console.log('🔧 Order API - Creating order item with data:', orderItemData);
        const { data } = await queryFulfilled;
        console.log('🔧 Order API - Create order item response:', data);
      } catch (error) {
        console.error('🔧 Order API - Create order item error:', error);
      }
    },
    invalidatesTags: ['OrderItem', 'PurchaseOrder'],
  }),

  getOrderItem: builder.query<ApiResponse<OrderItem>, string>({
    query: (orderItemId) => `/order-items/${orderItemId}/`,
    providesTags: (result: unknown, error: unknown, orderItemId: string) => [
      { type: 'OrderItem', id: orderItemId }
    ],
  }),

  updateOrderItem: builder.mutation<ApiResponse<OrderItem>, { id: string; data: UpdateOrderItemRequest }>({
    query: ({ id, data }) => ({
      url: `/order-items/${id}/`,
      method: 'PUT',
      body: data,
    }),
    invalidatesTags: (result: any, error: any, { id }: { id: string }) => [
      { type: 'OrderItem', id },
      'OrderItem',
    ],
  }),

  deleteOrderItem: builder.mutation<ApiResponse<void>, string>({
    query: (orderItemId) => ({
      url: `/order-items/${orderItemId}/`,
      method: 'DELETE',
    }),
    invalidatesTags: ['OrderItem', 'PurchaseOrder'],
  }),

  // Get order items grouped by purchase order
  getOrderItemsGroupedByPO: builder.query<ApiResponse<GroupedPurchaseOrder[] | { count: number; results: GroupedPurchaseOrder[] }>, PaginationParams & FilterParams>({
    query: ({ 
      page = 1, 
      filters = {}
    }) => {
      const params = new URLSearchParams();
      if (page) params.append('page', page.toString());
      
      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
      
      const url = `/order-items/grouped-by-po/?${params.toString()}`;
  
      return url;
    },
    providesTags: ['OrderItem'],
  }),
});

// Purchase Order management endpoints builder function
export const buildPurchaseOrderEndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  getPurchaseOrders: builder.query<ApiResponse<{ count: number; results: PurchaseOrder[] }>, PaginationParams & SearchParams & OrderingParams & FilterParams>({
    query: ({ 
      page = 1, 
      search = '', 
      ordering = '',
      filters = {}
    }) => {
      const params = new URLSearchParams();
      if (page) params.append('page', page.toString());
      if (search) params.append('search', search);
      if (ordering) params.append('ordering', ordering);
      
      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
      
      const url = `/purchase-orders/?${params.toString()}`;
      console.log('🔧 Order API - getPurchaseOrders query URL:', url);
      return url;
    },
    async onQueryStarted(_: any, { dispatch, queryFulfilled }: any) {
      try {
        console.log('🔧 Order API - Fetching purchase orders...');
        const { data } = await queryFulfilled;
        console.log('🔧 Order API - Get purchase orders response:', data);
      } catch (error) {
        console.error('🔧 Order API - Get purchase orders error:', error);
      }
    },
    providesTags: ['PurchaseOrder'],
  }),

  createPurchaseOrder: builder.mutation<ApiResponse<PurchaseOrder>, CreatePurchaseOrderRequest>({
    query: (purchaseOrderData) => {
      console.log('🔧 Order API - createPurchaseOrder query called with:', purchaseOrderData);
      return {
        url: '/purchase-orders/',
        method: 'POST',
        body: purchaseOrderData,
      };
    },
    async onQueryStarted(purchaseOrderData: CreatePurchaseOrderRequest, { dispatch, queryFulfilled }: any) {
      try {
        console.log('🔧 Order API - Creating purchase order with data:', purchaseOrderData);
        const { data } = await queryFulfilled;
        console.log('🔧 Order API - Create purchase order response:', data);
      } catch (error) {
        console.error('🔧 Order API - Create purchase order error:', error);
      }
    },
    invalidatesTags: ['PurchaseOrder', 'OrderItem'],
  }),

  getPurchaseOrder: builder.query<ApiResponse<PurchaseOrder>, string>({
    query: (poId) => `/purchase-orders/${poId}/`,
    providesTags: (result: any, error: any, poId: string) => [
      { type: 'PurchaseOrder', id: poId }
    ],
  }),

  updatePurchaseOrder: builder.mutation<ApiResponse<PurchaseOrder>, { id: string; data: UpdatePurchaseOrderRequest }>({
    query: ({ id, data }) => ({
      url: `/purchase-orders/${id}/`,
      method: 'PUT',
      body: data,
    }),
    invalidatesTags: (result: any, error: any, { id }: { id: string }) => [
      { type: 'PurchaseOrder', id },
      'PurchaseOrder',
    ],
  }),

  deletePurchaseOrder: builder.mutation<ApiResponse<void>, string>({
    query: (poId) => ({
      url: `/purchase-orders/${poId}/`,
      method: 'DELETE',
    }),
    invalidatesTags: ['PurchaseOrder', 'OrderItem'],
  }),

  completePurchaseOrder: builder.mutation<ApiResponse<{ po_id: string; po_no: string; status: string }>, string>({
    query: (poNo) => ({
      url: `/purchase-orders/complete/${poNo}/`,
      method: 'PATCH',
    }),
    invalidatesTags: (result: any, error: any, poNo: string) => [
      { type: 'PurchaseOrder', id: poNo },
      'PurchaseOrder',
    ],
  }),

  getSupplierByPO: builder.query<ApiResponse<{ supplier_id: string; supplier_name: string; license_no: string; gst_no: string; po_no: string }>, string>({
    query: (poNo) => `/purchase-orders/supplier-by-po/${poNo}/`,
    providesTags: ['PurchaseOrder'],
  }),

  validatePOAndGetSupplier: builder.mutation<ApiResponse<{ supplier_id: string; supplier_name: string; license_no: string; gst_no: string; po_no: string }>, string>({
    query: (poNo) => `/purchase-orders/supplier-by-po/${poNo}/`,
  }),

  // Get all entries for a specific PO
  getPOEntries: builder.query<ApiResponse<{
    data: any[];
    po_details: {
      po_no: string;
      supplier_name: string;
      po_date: string;
      rate: number;
      status: string;
      po_total_weight_quintals: number;
    };
    summary: {
      total_entries: number;
      total_quantity: number;
      total_amount: number;
    };
  }>, string>({
    query: (poNo) => `/purchase-orders/entries/${poNo}/`,
    providesTags: (result, error, poNo) => [
      { type: 'PurchaseOrder', id: poNo },
      'WeightBridgeEntry',
    ],
  }),

  // Close a PO prematurely
  closePO: builder.mutation<ApiResponse<{ po_no: string; status: string; message: string }>, string>({
    query: (poNo) => ({
      url: `/purchase-orders/close/${poNo}/`,
      method: 'PATCH',
    }),
    invalidatesTags: (result, error, poNo) => [
      { type: 'PurchaseOrder', id: poNo },
      'PurchaseOrder',
      'WeightBridgeEntry',
    ],
  }),
}); 