import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from './baseQuery';
import { buildAuthEndpoints } from './authApi';
import { buildUserEndpoints } from './userApi';
import { buildBrokerEndpoints } from './brokerApi';
import { buildSupplierEndpoints } from './supplierApi';
import { buildProductEndpoints } from './productApi';
import { buildPartyEndpoints } from './partyApi';
import { buildOrderItemEndpoints, buildPurchaseOrderEndpoints } from './orderApi';
import { buildOCREndpoints } from './ocrApi';
import { buildWeightBridgeEndpoints } from './weightBridgeApi';
import { buildFinishedGoodsEndpoints } from './finishedGoodsApi';
import {
  LoginRequest,
  LoginResponse,
  RefreshTokenResponse,
  User,
  CreateUserRequest,
  CreateUserResponse,
  Supplier,
  CreateSupplierRequest,
  Product,
  CreateProductRequest,
  ProductDropdownItem,
  HSNCodeItem,
  ProductSearchResponse,
  OrderItem,
  CreateOrderItemRequest,
  UpdateOrderItemRequest,
  PurchaseOrder,
  CreatePurchaseOrderRequest,
  UpdatePurchaseOrderRequest,
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  SearchParams
} from './types';

// Create the API slice
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Broker', 'Supplier', 'Product', 'Party', 'OrderItem', 'PurchaseOrder', 'OCRSession', 'WeightBridgeEntry', 'DeductionConfig', 'FinishedGoodsEntry'],
  endpoints: (builder) => ({
    // Authentication endpoints
    ...buildAuthEndpoints(builder),

    // User management endpoints
    ...buildUserEndpoints(builder),

    // Broker management endpoints
    ...buildBrokerEndpoints(builder),

    // Supplier management endpoints
    ...buildSupplierEndpoints(builder),

    // Product management endpoints
    ...buildProductEndpoints(builder),

    // Party management endpoints
    ...buildPartyEndpoints(builder),

    // Order Items management endpoints
    ...buildOrderItemEndpoints(builder),

    // Purchase Order management endpoints
    ...buildPurchaseOrderEndpoints(builder),

    // OCR Processing endpoints
    ...buildOCREndpoints(builder),

    // Weight Bridge Integration endpoints
    ...buildWeightBridgeEndpoints(builder),

    // Finished Goods endpoints
    ...buildFinishedGoodsEndpoints(builder),
  }),
});

// Export hooks for usage in components
export const {
  // Authentication hooks
  useLoginMutation,
  useRefreshTokenMutation,
  
  // User management hooks
  useGetProfileQuery,
  useGetUsersQuery,
  useCreateUserMutation,
  useChangePasswordMutation,
  useUpdateProfileMutation,
  useUpdateUserMutation,
  useAdminChangePasswordMutation,
  useActivateUserMutation,
  useDeactivateUserMutation,
  useDeleteUserMutation,
  
  // Broker management hooks
  useGetBrokersQuery,
  useGetBrokerQuery,
  useCreateBrokerMutation,
  useUpdateBrokerMutation,
  useDeleteBrokerMutation,
  useGetMyBrokerProfileQuery,
  
  // Supplier management hooks
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useGetSupplierQuery,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useSearchSuppliersQuery,
  useGetSuppliersDropdownQuery,
  useGetSupplierByGSTQuery,
  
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
  useGetOrderItemsGroupedByPOQuery,
  
  // Purchase Order management hooks
  useGetPurchaseOrdersQuery,
  useCreatePurchaseOrderMutation,
  useGetPurchaseOrderQuery,
  useUpdatePurchaseOrderMutation,
  useDeletePurchaseOrderMutation,
  useCompletePurchaseOrderMutation,
  useGetSupplierByPOQuery,
  useValidatePOAndGetSupplierMutation,
  useGetPOEntriesQuery,
  useClosePOMutation,

  // OCR Session Management hooks
  useCreateOCRSessionMutation,
  useGetOCRSessionsQuery,
  useGetOCRSessionDetailsQuery,
  useDiscardOCRSessionMutation,
  useCleanupSessionMutation,

  // Document Scanning hooks
  useScanBillDocumentMutation,
  useScanNineHourDocumentMutation,
  useScanGatePassDocumentMutation,
  useScanAnuyogPatraDocumentMutation,
  useUploadTruckImageMutation,

  // Document Validation hooks
  useValidateBillDocumentMutation,
  useValidateNineHourDocumentMutation,
  useValidateGatePassDocumentMutation,
  useValidateAnuyogPatraDocumentMutation,

  // Document Saving hooks
  useSaveBillDocumentMutation,
  useSaveNineHourDocumentMutation,
  useSaveGatePassDocumentMutation,
  useSaveAnuyogPatraDocumentMutation,

  // Document Comparison hooks
  useCompareDocumentsMutation,

  // Weight Bridge Integration hooks
  useFinalizeWeightBridgeEntryMutation,
  useCreateOperatorDeductionsMutation,
  useCreateAdminDeductionsMutation,
  useUpdateOperatorDeductionsMutation,
  useAdminUpdateDeductionMutation,
  useUpdateBalSaudaMutation,
  useBulkUpdateOpInopMutation,

  // Weight Bridge Entry Management hooks
  useGetWeightBridgeEntriesQuery,
  useGetWeightBridgeEntryQuery,
  useCreateWeightBridgeEntryMutation,
  useUpdateWeightBridgeEntryMutation,
  useDeleteWeightBridgeEntryMutation,
  useGenerateEntryPDFMutation,
  useDownloadEntryPDFQuery,
  useLazyDownloadEntryPDFQuery,
  useGetEntriesWithoutDeductionsQuery,
  useGetTodayVehiclesQuery,
  useGetVehicleDetailsQuery,
  useGetTruckoutEntriesQuery,
  useGetTodaySummaryQuery,
  useMarkTruckOutMutation,
  useGetEntryDeductionQuery,
  useGetQAPanelEntriesQuery,
  useUpdateQAStatusMutation,
  useGetPOComparisonQuery,
  useGetAllWeightBridgeEntriesWithDeductionsQuery,
  useGetDeductionConfigQuery,
  useUpdateDeductionConfigMutation,
  useGetBrokerDeductionsQuery,

  // Party management hooks
  useGetPartiesQuery,
  useGetPartyQuery,
  useCreatePartyMutation,
  useUpdatePartyMutation,
  useDeletePartyMutation,
  useSearchPartiesQuery,
  useGetPartiesDropdownQuery,

  // Finished Goods Entry Management hooks
  useGetFinishedGoodsEntriesQuery,
  useGetFinishedGoodsEntryQuery,
  useCreateFinishedGoodsEntryMutation,
  useUpdateFinishedGoodsEntryMutation,
  useDeleteFinishedGoodsEntryMutation,
  useMarkFinishedGoodsLoadedMutation,
  useCompleteTruckOutMutation,
  useDownloadFinishedGoodsPDFMutation,

  // Utility hooks
  useGetProcessingStatusQuery,
  useQuickScanMutation,
  useGetSessionSummaryQuery,
} = apiSlice; 