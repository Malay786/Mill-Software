// Main API slice
export { apiSlice } from './apiSlice';

// Base query configuration
export { baseQuery, baseQueryWithReauth } from './baseQuery';

// Types
export * from './types';

// Individual API modules (for advanced usage)
export { buildAuthEndpoints } from './authApi';
export { buildUserEndpoints } from './userApi';
export { buildBrokerEndpoints } from './brokerApi';
export { buildSupplierEndpoints } from './supplierApi';
export { buildProductEndpoints } from './productApi';
export { buildOrderItemEndpoints, buildPurchaseOrderEndpoints } from './orderApi';
export { buildOCREndpoints } from './ocrApi';
export { buildWeightBridgeEndpoints } from './weightBridgeApi';

// Generated hooks
export {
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

  // Utility hooks
  useGetProcessingStatusQuery,
  useQuickScanMutation,
  useGetSessionSummaryQuery,
} from './apiSlice'; 