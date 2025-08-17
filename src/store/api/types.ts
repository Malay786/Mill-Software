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
  created_at: string;
  updated_at: string;
}

export interface CreatePurchaseOrderRequest {
  po_no: string;
  supplier_name: string;
  po_status: string;
  po_date: string;
  total_amount: string;
}

export interface UpdatePurchaseOrderRequest {
  po_no?: string;
  supplier_name?: string;
  po_status?: string;
  po_date?: string;
  total_amount?: string;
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