import { EndpointBuilder } from '@reduxjs/toolkit/dist/query/endpointDefinitions';
import {
  OCRSession,
  OCRProcessingLog,
  DocumentUploadRequest,
  OCRSessionData,
  ValidationRequest,
  WeightBridgeEntryRequest,
  ValidationResults,
  ProcessingStatusResponse,
  QuickScanResponse,
  SessionSummary,
  DocumentType,
  ProcessingStatus
} from './types';

export const buildOCREndpoints = (builder: EndpointBuilder<any, any, any>) => ({
  // ==================== SESSION MANAGEMENT ====================
  
  // Create OCR Session
  createOCRSession: builder.mutation<{ success: boolean; data: { session_id: string; status: ProcessingStatus } }, void>({
    query: () => ({
      url: '/ocr/create-session/',
      method: 'POST',
    }),
    invalidatesTags: ['OCRSession'],
  }),

  // Get OCR Sessions
  getOCRSessions: builder.query<{ success: boolean; data: OCRSession[] }, void>({
    query: () => '/ocr/sessions/',
    providesTags: ['OCRSession'],
  }),

  // Get Session Details
  getOCRSessionDetails: builder.query<{ success: boolean; data: OCRSessionData }, string>({
    query: (sessionId) => `/ocr/${sessionId}/session-details/`,
    providesTags: (result, error, sessionId) => [{ type: 'OCRSession', id: sessionId }],
  }),

  // Discard Session
  discardOCRSession: builder.mutation<{ success: boolean; message: string }, string>({
    query: (sessionId) => ({
      url: `/ocr/${sessionId}/discard-session/`,
      method: 'DELETE',
    }),
    invalidatesTags: ['OCRSession'],
  }),

  // Cleanup Session (called when modal is closed)
  cleanupSession: builder.mutation<{ success: boolean; message: string }, string>({
    query: (sessionId) => {
      const formData = new FormData();
      formData.append('session_id', sessionId);
      
      return {
        url: '/ocr/cleanup-session/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // ==================== DOCUMENT SCANNING ====================
  
  // Scan Bill Document
  scanBillDocument: builder.mutation<{ success: boolean; data: any }, DocumentUploadRequest>({
    query: (uploadData) => {
      const formData = new FormData();
      formData.append('image', uploadData.image);
      if (uploadData.session_id) formData.append('session_id', uploadData.session_id);
      if (uploadData.vehicle_number) formData.append('vehicle_number', uploadData.vehicle_number);
      if (uploadData.document_type) formData.append('document_type', uploadData.document_type);
      
      return {
        url: '/ocr/scan/bill/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Scan 9-Hour Document
  scanNineHourDocument: builder.mutation<{ success: boolean; data: any }, DocumentUploadRequest>({
    query: (uploadData) => {
      const formData = new FormData();
      formData.append('image', uploadData.image);
      if (uploadData.session_id) formData.append('session_id', uploadData.session_id);
      if (uploadData.vehicle_number) formData.append('vehicle_number', uploadData.vehicle_number);
      if (uploadData.document_type) formData.append('document_type', uploadData.document_type);
      
      return {
        url: '/ocr/scan/nine-hour/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Scan Gate Pass Document
  scanGatePassDocument: builder.mutation<{ success: boolean; data: any }, DocumentUploadRequest>({
    query: (uploadData) => {
      const formData = new FormData();
      formData.append('image', uploadData.image);
      if (uploadData.session_id) formData.append('session_id', uploadData.session_id);
      if (uploadData.vehicle_number) formData.append('vehicle_number', uploadData.vehicle_number);
      if (uploadData.document_type) formData.append('document_type', uploadData.document_type);
      
      return {
        url: '/ocr/scan/gate-pass/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Scan Anuyog Patra Document
  scanAnuyogPatraDocument: builder.mutation<{ success: boolean; data: any }, DocumentUploadRequest>({
    query: (uploadData) => {
      const formData = new FormData();
      formData.append('image', uploadData.image);
      if (uploadData.session_id) formData.append('session_id', uploadData.session_id);
      if (uploadData.vehicle_number) formData.append('vehicle_number', uploadData.vehicle_number);
      if (uploadData.document_type) formData.append('document_type', uploadData.document_type);
      
      return {
        url: '/ocr/scan/anuyog-patra/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Upload Truck Image (no OCR, just image storage) - supports multiple images
  uploadTruckImage: builder.mutation<{ success: boolean; data: any }, { sessionId: string; image?: File; images?: File[]; cameraIds?: string[]; cameraLabels?: string[] }>({
    query: ({ sessionId, image, images, cameraIds = [], cameraLabels = [] }) => {
      const formData = new FormData();
      formData.append('session_id', sessionId);

      // Support both single and multiple images
      if (images && images.length > 0) {
        images.forEach((img, idx) => {
          formData.append('images', img);
          if (cameraIds[idx]) formData.append('camera_ids', cameraIds[idx]);
          if (cameraLabels[idx]) formData.append('camera_labels', cameraLabels[idx]);
        });
      } else if (image) {
        formData.append('image', image);
      }

      return {
        url: '/ocr/upload/truck-image/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // ==================== DOCUMENT VALIDATION ====================
  
  // Validate Bill Document
  validateBillDocument: builder.mutation<{ success: boolean; data: any }, ValidationRequest & { validation_data?: Record<string, any> }>({
    query: (validationData) => {
      const formData = new FormData();
      formData.append('session_id', validationData.session_id);
      formData.append('validated_by', validationData.validated_by);
      
      // Add validation data with bracket notation if provided
      if (validationData.validation_data) {
        Object.entries(validationData.validation_data).forEach(([key, value]) => {
          formData.append(`validation_data[${key}]`, String(value));
        });
      }
      
      return {
        url: '/ocr/validate/bill/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Validate 9-Hour Document
  validateNineHourDocument: builder.mutation<{ success: boolean; data: any }, ValidationRequest & { validation_data?: Record<string, any> }>({
    query: (validationData) => {
      const formData = new FormData();
      formData.append('session_id', validationData.session_id);
      formData.append('validated_by', validationData.validated_by);
      
      // Add validation data with bracket notation if provided
      if (validationData.validation_data) {
        Object.entries(validationData.validation_data).forEach(([key, value]) => {
          formData.append(`validation_data[${key}]`, String(value));
        });
      }
      
      return {
        url: '/ocr/validate/nine-hour/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Validate Gate Pass Document
  validateGatePassDocument: builder.mutation<{ success: boolean; data: any }, ValidationRequest & { validation_data?: Record<string, any> }>({
    query: (validationData) => {
      const formData = new FormData();
      formData.append('session_id', validationData.session_id);
      formData.append('validated_by', validationData.validated_by);
      
      // Add validation data with bracket notation if provided
      if (validationData.validation_data) {
        Object.entries(validationData.validation_data).forEach(([key, value]) => {
          formData.append(`validation_data[${key}]`, String(value));
        });
      }
      
      return {
        url: '/ocr/validate/gate-pass/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Validate Anuyog Patra Document
  validateAnuyogPatraDocument: builder.mutation<{ success: boolean; data: any }, ValidationRequest & { validation_data?: Record<string, any> }>({
    query: (validationData) => {
      const formData = new FormData();
      formData.append('session_id', validationData.session_id);
      formData.append('validated_by', validationData.validated_by);
      
      // Add validation data with bracket notation if provided
      if (validationData.validation_data) {
        Object.entries(validationData.validation_data).forEach(([key, value]) => {
          formData.append(`validation_data[${key}]`, String(value));
        });
      }
      
      return {
        url: '/ocr/validate/anuyog-patra/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // ==================== DOCUMENT SAVING ====================
  
  // Save Bill Document
  saveBillDocument: builder.mutation<{ success: boolean; data: any }, ValidationRequest>({
    query: (saveData) => {
      const formData = new FormData();
      formData.append('session_id', saveData.session_id);
      formData.append('validated_by', saveData.validated_by);
      
      return {
        url: '/ocr/save/bill/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Save 9-Hour Document
  saveNineHourDocument: builder.mutation<{ success: boolean; data: any }, ValidationRequest & { extracted_data?: Record<string, any>; confidence_score?: number }>({
    query: (saveData) => {
      const formData = new FormData();
      formData.append('session_id', saveData.session_id);
      formData.append('validated_by', saveData.validated_by);
      
      // Add extracted data with bracket notation if provided
      if (saveData.extracted_data) {
        Object.entries(saveData.extracted_data).forEach(([key, value]) => {
          formData.append(`extracted_data[${key}]`, String(value));
        });
      }
      
      // Add confidence score if provided
      if (saveData.confidence_score !== undefined) {
        formData.append('confidence_score', String(saveData.confidence_score));
      }
      
      return {
        url: '/ocr/save/nine-hour/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Save Gate Pass Document
  saveGatePassDocument: builder.mutation<{ success: boolean; data: any }, ValidationRequest & { extracted_data?: Record<string, any>; confidence_score?: number }>({
    query: (saveData) => {
      const formData = new FormData();
      formData.append('session_id', saveData.session_id);
      formData.append('validated_by', saveData.validated_by);
      
      // Add extracted data with bracket notation if provided
      if (saveData.extracted_data) {
        Object.entries(saveData.extracted_data).forEach(([key, value]) => {
          formData.append(`extracted_data[${key}]`, String(value));
        });
      }
      
      // Add confidence score if provided
      if (saveData.confidence_score !== undefined) {
        formData.append('confidence_score', String(saveData.confidence_score));
      }
      
      return {
        url: '/ocr/save/gate-pass/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // Save Anuyog Patra Document
  saveAnuyogPatraDocument: builder.mutation<{ success: boolean; data: any }, ValidationRequest & { extracted_data?: Record<string, any>; confidence_score?: number }>({
    query: (saveData) => {
      const formData = new FormData();
      formData.append('session_id', saveData.session_id);
      formData.append('validated_by', saveData.validated_by);
      
      // Add extracted data with bracket notation if provided
      if (saveData.extracted_data) {
        Object.entries(saveData.extracted_data).forEach(([key, value]) => {
          formData.append(`extracted_data[${key}]`, String(value));
        });
      }
      
      // Add confidence score if provided
      if (saveData.confidence_score !== undefined) {
        formData.append('confidence_score', String(saveData.confidence_score));
      }
      
      return {
        url: '/ocr/save/anuyog-patra/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // ==================== DOCUMENT COMPARISON ====================
  
  // Compare Documents
  compareDocuments: builder.mutation<ValidationResults, { session_id: string }>({
    query: (compareData) => {
      const formData = new FormData();
      formData.append('session_id', compareData.session_id);
      
      return {
        url: '/ocr/compare-documents/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession'],
  }),

  // ==================== WEIGHT BRIDGE INTEGRATION ====================
  
  // Finalize Weight Bridge Entry
  finalizeWeightBridgeEntry: builder.mutation<{ success: boolean; data: any }, WeightBridgeEntryRequest>({
    query: (entryData) => {
      const formData = new FormData();
      formData.append('session_id', entryData.session_id);
      formData.append('gross_weight', entryData.gross_weight.toString());
      if (entryData.tare_weight !== undefined) {
        formData.append('tare_weight', entryData.tare_weight.toString());
      }
      if (entryData.supplier_id) {
        formData.append('supplier_id', entryData.supplier_id);
      }
      
      return {
        url: '/ocr/finalize-entry/',
        method: 'POST',
        body: formData,
      };
    },
    invalidatesTags: ['OCRSession', 'WeightBridgeEntry'],
  }),

  // ==================== UTILITY ENDPOINTS ====================
  
  // Get Processing Status
  getProcessingStatus: builder.query<ProcessingStatusResponse, void>({
    query: () => '/ocr/processing-status/',
  }),

  // Quick Scan
  quickScan: builder.mutation<QuickScanResponse, { image: File }>({
    query: (scanData) => {
      const formData = new FormData();
      formData.append('image', scanData.image);
      
      return {
        url: '/ocr/quick-scan/',
        method: 'POST',
        body: formData,
      };
    },
  }),

  // Get Session Summary
  getSessionSummary: builder.query<{ success: boolean; data: SessionSummary }, void>({
    query: () => '/ocr/session-summary/',
    providesTags: ['OCRSession'],
  }),
}); 