// Common API response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Authentication types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user_id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'WEIGHT_OPERATOR' | 'ACCOUNTANT' | 'BROKER';
  is_active: boolean;
}

export interface RefreshTokenResponse {
  access: string;
}

// User types
export interface User {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  role: 'ADMIN' | 'WEIGHT_OPERATOR' | 'ACCOUNTANT' | 'BROKER';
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
  success: boolean;
  message: string;
  data: {
    user_id: string;
    name: string;
    email: string;
    phone: string;
    role: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  };
}

// Broker types
export interface Broker {
  broker_id: string;
  user: string;
  name: string;
  cd1_percentage: number;
  dalali_factor: number;
  bank_commission_factor: number;
  created_at: string;
  updated_at: string;
}

export interface BrokerListItem {
  broker_id: string;
  name: string;
  cd1_percentage: number;
  dalali_factor: number;
  bank_commission_factor: number;
  user_email: string;
  created_at: string;
}

export interface CreateBrokerRequest {
  name: string;
  cd1_percentage: number;
  dalali_factor: number;
  bank_commission_factor: number;
}

export interface UpdateBrokerRequest {
  name?: string;
  cd1_percentage?: number;
  dalali_factor?: number;
  bank_commission_factor?: number;
}

export interface BrokerResponse {
  success: boolean;
  message: string;
  data: Broker;
}

// Supplier types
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

export interface SupplierGSTResponse {
  supplier_id: string;
  name: string;
  gst_no: string;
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
}

export interface UpdateOrderItemRequest {
  po?: string;
  po_no?: string;
  supplier_name?: string;
  po_status?: string;
  po_date?: string;
  product?: string;
  product_name?: string;
  product_hsn_code?: string;
  quantity?: string;
  rate?: string;
  total_value?: string;
}

// Purchase Order types
export interface PurchaseOrder {
  po_id: string;
  po_no: string;
  supplier_name: string;
  po_status: string;
  po_date: string;
  total_amount: string;
  left_quantity: number;
  created_at: string;
  updated_at: string;
}

export interface CreatePurchaseOrderRequest {
  supplier: string; // supplier UUID
  po_date: string; // YYYY-MM-DD
  delivery_date?: string; // YYYY-MM-DD (optional)
  order_items: Array<{
    product: string; // product UUID
    quantity: number; // in quintals
    rate: number; // price per quintal
  }>;
}

export interface UpdatePurchaseOrderRequest {
  po_no?: string;
  supplier_name?: string;
  po_status?: string;
  po_date?: string;
  total_amount?: string;
}

// Grouped Purchase Order types
export interface GroupedPurchaseOrderItem {
  order_item_id: string;
  product: {
    product_id: string;
    name: string;
    hsn_code: string;
  };
  quantity: number;
  rate: number;
  total_value: number;
  created_at: string;
  updated_at: string;
}

export interface GroupedPurchaseOrder {
  po_id: string;
  po_no: string;
  po_date: string;
  delivery_date?: string;
  status: string;
  supplier: {
    supplier_id: string;
    name: string;
    license_no: string;
    gst_no: string;
  };
  total_quantity: number;
  total_amount: number;
  left_quantity: number;
  created_at: string;
  updated_at: string;
  items: GroupedPurchaseOrderItem[];
}

// Pagination types
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Query parameter types
export interface PaginationParams {
  page?: number;
}

export interface SearchParams {
  search?: string;
}

export interface OrderingParams {
  ordering?: string;
}

export interface FilterParams {
  filters?: Record<string, unknown>;
} 

// ==================== OCR PROCESSING TYPES ====================

// Document Types
export type DocumentType = 'BILL' | 'NINE_HOUR' | 'GATE_PASS' | 'ANUYOG_PATRA';

// Processing Status
export type ProcessingStatus = 
  | 'UPLOADED' 
  | 'PROCESSING' 
  | 'COMPLETED' 
  | 'FAILED' 
  | 'VALIDATED' 
  | 'READY_FOR_WEIGHT_BRIDGE';

// OCR Session
export interface OCRSession {
  session_id: string;
  vehicle_number: string | null;
  uploaded_by: string;
  status: ProcessingStatus;
  documents_uploaded: string[];
  documents_processed: string[];
  is_validated: boolean;
  validated_by: string | null;
  validated_at: string | null;
  weight_bridge_entry_created: boolean;
  weight_bridge_entry_id: string | null;
  created_at: string;
  updated_at: string;
}

// OCR Processing Log
export interface OCRProcessingLog {
  log_id: string;
  session_id: string;
  activity_type: string;
  document_type: DocumentType | null;
  status: ProcessingStatus;
  success: boolean;
  error_message: string;
  processing_time_ms: number | null;
  confidence_score: number | null;
  created_at: string;
}

// Document Upload Request
export interface DocumentUploadRequest {
  session_id?: string;
  vehicle_number?: string;
  document_type?: DocumentType;
  image: File;
}

// OCR Session Data (from Redis)
export interface OCRSessionData {
  session_id: string;
  vehicle_number: string;
  status: string;
  documents_data: Record<string, any>;
  validation_results?: Record<string, any>;
  weight_bridge_ready: boolean;
  created_at: string;
  updated_at?: string;
}

// Document Data
export interface DocumentData {
  document_type: string;
  extracted_data: Record<string, any>;
  image_path?: string;
  confidence_score?: number;
  processed_at: string;
  status: string;
}

// Validation Request
export interface ValidationRequest {
  session_id: string;
  validated_by: string;
}

// Weight Bridge Entry Request
export interface WeightBridgeEntryRequest {
  session_id: string;
  gross_weight: number;
  tare_weight?: number;
  supplier_id?: string;
  vehicle_no?: string;
  bill_weight?: number;
  bill_amount?: number;
  bag_quantity?: number;
  rate?: number;
  po_no?: string;
  bill_no?: string;
  entry_time?: string;
}

// Validation Results
export interface ValidationResults {
  success: boolean;
  message: string;
  validation_results?: Record<string, any>;
  errors?: Record<string, any>;
}

// Processing Status Response
export interface ProcessingStatusResponse {
  success: boolean;
  status: ProcessingStatus;
  message: string;
  data?: any;
}

// Quick Scan Response
export interface QuickScanResponse {
  success: boolean;
  vehicle_number?: string;
  confidence_score?: number;
  message: string;
}

// Session Summary
export interface SessionSummary {
  total_sessions: number;
  active_sessions: number;
  completed_sessions: number;
  failed_sessions: number;
  today_sessions: number;
}

// Weight Bridge Entry Types
export interface WeightBridgeEntry {
  weight_entry_id: string;
  vehicle_no: string;
  gross_weight: string | number;
  tare_weight: string | number;
  net_weight: string | number;
  bill_weight: string | number;
  supplier: {
    supplier_id: string;
    name: string;
    license_no: string;
    gst_no: string;
    mandi_samiti_name?: string;
    address?: string;
    phone?: string;
    created_at?: string;
    updated_at?: string;
  };
  entry_time: string;
  truckout_time?: string;
  bag_quantity: number;
  rate: string | number;
  total_amount?: string | number;
  total_amt?: string | number;
  po_no?: string | null;
  bill_no?: string | null;
  bill_amount: string | number;
  truckout: boolean;
  qa_status: boolean;
  created_at: string;
  updated_at: string;
  deduction?: {
    deduction_id: string;
    total_deduction_amount: string | number;
    final_amount: string | number;
    op_inop: string;
  };
}

export interface WeightBridgeEntryListResponse {
  count: number;
  next?: string | null;
  previous?: string | null;
  results: WeightBridgeEntry[];
}

export interface WeightBridgeEntryFilters {
  vehicle_no?: string;
  supplier?: string;
  entry_time?: string;
  truckout?: boolean;
  po_no?: string;
  search?: string;
  ordering?: string;
  page?: number;
}

export interface TodayVehiclesResponse {
  date: string;
  vehicle_count: number;
  vehicles: string[];
}

export interface VehicleDetailsResponse {
  vehicle_no: string;
  total_entries: number;
  entries: WeightBridgeEntry[];
}

// PO Comparison Types
export interface ProteinDeduction {
  id: string;
  stack_no: number;
  protein_percentage: number;
  remark: string;
  deduction_percentage: number;
  no_of_bags?: number;
  created_at: string;
  updated_at: string;
}

export interface MoistureDeduction {
  id: string;
  stack_no: number;
  moisture_percentage: number;
  remark: string;
  deduction_percentage: number;
  no_of_bags?: number;
  created_at: string;
  updated_at: string;
}

export interface BardanaDeduction {
  id: string;
  number_of_bags: number;
  bag_type: string;
  quality: string;
  remark: string;
  deduction_amount: number;
  created_at: string;
  updated_at: string;
}

export interface ExtraDeduction {
  id: string;
  remark: string;
  deduction_percentage: number;
  no_of_bags?: number;
  created_at: string;
  updated_at: string;
}

export interface DeductionData {
  deduction_id: string;
  op_inop: string;
  hecto_litre_weight: number | null;
  dalali_amount: number;
  variation: number;
  variation_deduction_amount: number;
  labour_amount: number;
  tds_amount: number;
  cd1_percentage_amount: number;
  total_deduction_amount: number;
  final_amount: number;
  protein_deductions: ProteinDeduction[];
  moisture_deductions: MoistureDeduction[];
  bardana_deductions: BardanaDeduction[];
  extra_deductions: ExtraDeduction[];
  created_at: string;
  updated_at: string;
}

export interface POComparisonEntry {
  weight_entry_id: string;
  vehicle_no: string;
  gross_weight: number;
  tare_weight: number;
  net_weight: number;
  bill_weight: number;
  supplier: {
    name: string;
  };
  entry_time: string;
  bill_amount: number;
  total_amt: number;
  bag_quantity: number;
  rate: number;
  po_no: string;
  bill_no: string;
  truckout: boolean;
  qa_status: boolean;
  deduction?: DeductionData | null;
}

export interface POComparisonData {
  po_no: string;
  po_total_quantity: number;
  po_rate: number;
  delivery_type: string;
  supplier_name: string;
  po_date: string;
  total_delivered_weight: number;
  total_delivered_amount: number;
  weight_entries_count: number;
  completion_percentage: number;
  weight_entries: POComparisonEntry[];
}

export interface POComparisonFilters {
  supplier_id?: string;
  date_from?: string;
  date_to?: string;
  include_details?: boolean;
}

// ==================== COMPREHENSIVE WEIGHT BRIDGE TYPES ====================
export interface WeightBridgeComprehensiveEntry {
  weight_entry_id: string;
  vehicle_no: string;
  gross_weight: number;
  tare_weight: number;
  net_weight: number;
  bill_weight: number;
  bill_amount: number;
  total_amt: number;
  bag_quantity: number;
  rate: number;
  po_no: string;
  bill_no: string;
  truckout: boolean;
  qa_status: boolean;
  delivery_type: string;
  order: number;
  entry_time: string;
  created_at: string;
  updated_at: string;
  supplier: {
    supplier_id: string;
    name: string;
    license_no: string;
    gst_no: string;
    mandi_samiti_name: string;
  };
  purchase_order: {
    po_id: string;
    po_no: string;
    po_date: string | null;
    delivery_date: string | null;
    status: string;
    delivery_type: string;
    total_quantity: number;
    total_amount: number;
    left_quantity: number;
    supplier_name: string | null;
    created_by: string | null;
    broker_name: string | null;
    order_items: Array<{
      product_name: string | null;
      quantity: number;
      rate: number;
      total_value: number;
    }>;
  } | null;
  po_rate: number;
  deduction: {
    deduction_id: string;
    op_inop: string;
    hecto_litre_weight: number | null;
    dalali_amount: number;
    variation: number;
    variation_deduction_amount: number;
    labour_amount: number;
    tds_amount: number;
    cd1_percentage_amount: number;
    quality_deduction: number;
    bardana_deduction: number;
    bal_sauda: number;
    bill_extra: number;
    bank_commission: number;
    total_deduction_amount: number;
    created_at: string;
    updated_at: string;
    protein_deductions: Array<{
      id: string;
      stack_no: string;
      protein_percentage: number;
      deduction_percentage: number;
      no_of_bags: number;
      deduction_amount: number;
      remark: string;
      created_at: string;
    }>;
    moisture_deductions: Array<{
      id: string;
      stack_no: string;
      moisture_percentage: number;
      deduction_percentage: number;
      no_of_bags: number;
      deduction_amount: number;
      remark: string;
      created_at: string;
    }>;
    bardana_deductions: Array<{
      id: string;
      number_of_bags: number;
      bag_type: string;
      quality: string;
      deduction_amount: number;
      remark: string;
      created_at: string;
    }>;
    extra_deductions: Array<{
      id: string;
      remark: string;
      deduction_percentage: number;
      no_of_bags: number;
      deduction_amount: number;
      created_at: string;
    }>;
  } | null;
}

export interface WeightBridgeComprehensiveResponse {
  count: number;
  next?: string;
  previous?: string;
  results: WeightBridgeComprehensiveEntry[];
}

export interface WeightBridgeComprehensiveFilters {
  vehicle_no?: string;
  supplier_id?: string;
  po_no?: string;
  date_from?: string;
  date_to?: string;
  truckout?: string;
  qa_status?: string;
  search?: string;
  page?: number;
}

// ==================== BROKER DEDUCTION TYPES ====================
export interface BrokerDeductionEntry {
  po_number: string;
  supplier_name: string;
  po_date: string | null;
  receive_date: string | null;
  d1: number;
  d2: number;
  d3: number;
  d4: number;
  d5: number;
  d6: number;
  d7: number;
  d8: number;
  d9: number;
}

export interface BrokerDeductionResponse {
  count: number;
  next?: string;
  previous?: string;
  results: BrokerDeductionEntry[];
}

export interface BrokerDeductionFilters {
  vehicle_no?: string;
  supplier_id?: string;
  po_no?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
}

export interface TodaySummaryResponse {
  date: string;
  total_entries: number;
  entries: {
    vehicle_no: string;
    tare_weight: number;
    bill_weight: number;
    supplier: string;
    bag_quantity: number;
    mandi_samiti_name: string;
    supplier_license_no: string;
    rate: number;
    total_amount: number;
    entry_time: string;
    weight_entry_id: string;
  }[];
}

export interface TruckOutRequest {
  vehicle_no: string;
  tare_weight: number;
}

export interface TruckOutResponse {
  message: string;
  weight_entry: WeightBridgeEntry;
} 

// ==================== DEDUCTION DETAILED TYPES ====================
export interface ProteinDeductionItem {
  id: string;
  deduction: string;
  stack_no: number;
  protein_percentage: string;
  remark: string;
  deduction_percentage: string | number;
  no_of_bags?: number;
  created_at: string;
  updated_at: string;
}

export interface MoistureDeductionItem {
  id: string;
  deduction: string;
  stack_no: number;
  moisture_percentage: string;
  remark: string;
  deduction_percentage: string | number;
  no_of_bags?: number;
  created_at: string;
  updated_at: string;
}

export interface BardanaDeductionItem {
  id: string;
  deduction: string;
  number_of_bags: number;
  bag_type: string;
  quality: string;
  remark: string;
  deduction_amount: string | number;
  created_at: string;
  updated_at: string;
}

export interface ExtraDeductionItem {
  id: string;
  deduction: string;
  remark: string;
  deduction_percentage: string | number;
  no_of_bags?: number;
  created_at: string;
  updated_at: string;
}

export interface DeductionDetailResponse {
  deduction_id: string;
  weight_entry: WeightBridgeEntry;
  total_deduction_amount: string | number;
  final_amount: string | number;
  op_inop: string;
  hecto_litre_weight?: string | number;
  variation?: string | number;
  variation_deduction_amount?: string | number;
  dalali_amount: string | number;
  labour_amount: string | number;
  tds_amount: string | number;
  cd1_percentage_amount: string | number;
  protein_deductions: ProteinDeductionItem[];
  moisture_deductions: MoistureDeductionItem[];
  bardana_deductions: BardanaDeductionItem[];
  extra_deductions: ExtraDeductionItem[];
  created_at: string;
  updated_at: string;
}

// ==================== DEDUCTIONS - OPERATOR CREATE ====================
export interface OperatorProteinDeductionItem {
  stack_no: number;
  protein_percentage: string;
  remark?: string;
}

export interface OperatorMoistureDeductionItem {
  stack_no: number;
  moisture_percentage: string;
  remark?: string;
}

export interface OperatorBardanaDeductionItem {
  number_of_bags: number;
  bag_type: string; // e.g., 'jute', 'plastic', 'paper'
  quality: string; // normalized lower-case quality
  remark?: string;
}

export interface OperatorExtraDeductionItem {
  remark: string;
}

export interface OperatorCreateDeductionsRequest {
  weight_entry_id: string;
  protein_deductions: OperatorProteinDeductionItem[];
  moisture_deductions: OperatorMoistureDeductionItem[];
  bardana_deductions: OperatorBardanaDeductionItem[];
  extra_deductions: OperatorExtraDeductionItem[];
}

export interface OperatorCreateDeductionsResponse {
  success: boolean;
  message?: string;
  data?: any;
}

// ==================== DEDUCTIONS - ADMIN UPDATE ====================
export interface AdminProteinDeductionUpdateItem {
  id: string;
  deduction_percentage: number;
  no_of_bags?: number;
}

export interface AdminMoistureDeductionUpdateItem {
  id: string;
  deduction_percentage: number;
  no_of_bags?: number;
}

export interface AdminExtraDeductionUpdateItem {
  id: string;
  deduction_percentage: number;
  no_of_bags?: number;
}

export interface AdminUpdateDeductionRequest {
  protein_deductions?: AdminProteinDeductionUpdateItem[];
  moisture_deductions?: AdminMoistureDeductionUpdateItem[];
  extra_deductions?: AdminExtraDeductionUpdateItem[];
  op_inop?: string;
}

export interface AdminUpdateDeductionResponse {
  message: string;
  deduction: any;
}

// ==================== BAL SAUDA UPDATE ====================
export interface UpdateBalSaudaRequest {
  bal_sauda: number;
}

export interface UpdateBalSaudaResponse {
  message: string;
  deduction: any;
}

