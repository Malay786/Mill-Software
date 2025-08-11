// API Configuration
const API_BASE_URL = 'http://localhost:8000/api/v1';

// Types for API responses
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    message: string;
    details: Record<string, string[]>;
  };
}

// Authentication Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
}

export interface RefreshTokenRequest {
  refresh: string;
}

export interface RefreshTokenResponse {
  access: string;
}

// User Registration Types
export interface CreateUserRequest {
  name: string;
  email: string;
  phone: string;
  role: 'ADMIN' | 'WEIGHT_OPERATOR' | 'DATA_ENTRY' | 'ACCOUNTANT' | 'SUPERVISOR' | 'SUPPLIER';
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

// User Types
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

// Supplier Types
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

// API Service Class
class ApiService {
  private baseURL: string;
  private accessToken: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.accessToken = localStorage.getItem('access_token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;
    console.log('🌐 API request:', url);
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const data = await response.json();
      console.log('🌐 API response:', { status: response.status, data });

      // 🔥 TOKEN REFRESH LOGIC
      // If token is expired (401 error), try to refresh it
      if (response.status === 401 && this.accessToken) {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          try {
            console.log('Token expired, attempting refresh...');
            const refreshResponse = await this.refreshToken(refreshToken);
            
            if (refreshResponse.success && refreshResponse.data) {
              // Retry the original request with new token
              headers['Authorization'] = `Bearer ${this.accessToken}`;
              const retryResponse = await fetch(url, {
                ...options,
                headers,
              });
              const retryData = await retryResponse.json();
              
              if (!retryResponse.ok && retryResponse.status !== 201) {
                throw new Error(retryData.error?.message || 'API request failed');
              }
              
              // Check if the retry response is already wrapped
              if (retryData && typeof retryData === 'object' && 'success' in retryData && 'data' in retryData) {
                console.log('🌐 Retry response already wrapped, returning as is');
                return retryData;
              } else {
                // Wrap the retry response
                console.log('🌐 Wrapping retry response');
                return {
                  success: true,
                  data: retryData,
                  message: retryResponse.status === 201 ? 'Created successfully' : 'Request successful'
                };
              }
            }
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError);
            // Refresh failed, logout user
            this.logout();
            throw new Error('Session expired. Please login again.');
          }
        }
      }

      if (!response.ok && response.status !== 201) {
        // Handle validation errors with detailed messages
        if (response.status === 400 && data) {
          let errorMessage = 'Validation failed';
          
          // Handle different error response formats
          if (data.error && data.error.details) {
            // Format: { error: { details: { field: [messages] } } }
            const details = data.error.details;
            const messages = Object.entries(details)
              .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
              .join('; ');
            errorMessage = messages;
          } else if (data.detail) {
            // Format: { detail: "error message" }
            errorMessage = data.detail;
          } else if (typeof data === 'object') {
            // Format: { field: ["error message"] }
            const messages = Object.entries(data)
              .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
              .join('; ');
            errorMessage = messages;
          }
          
          throw new Error(errorMessage);
        }
        
        // Handle other errors
        throw new Error(data.error?.message || data.detail || 'API request failed');
      }

      // Wrap the response in the expected format
      let wrappedResponse;
      
      // Check if the backend already returned a wrapped response
      if (data && typeof data === 'object' && 'success' in data && 'data' in data) {
        // Backend already wrapped the response, return it as is
        console.log('🌐 Backend already wrapped response, returning as is');
        wrappedResponse = data;
      } else {
        // Backend returned raw data, wrap it
        console.log('🌐 Backend returned raw data, wrapping it');
        wrappedResponse = {
          success: true,
          data: data,
          message: response.status === 201 ? 'Created successfully' : 'Request successful'
        };
      }
      
      console.log('🌐 Returning wrapped response:', wrappedResponse);
      return wrappedResponse;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Authentication Methods
  async login(credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    try {
      const url = `${this.baseURL}/users/auth/login/`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || 'Login failed');
      }

      // Store tokens
      this.accessToken = data.access;
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);

      return {
        success: true,
        data: data,
        message: 'Login successful'
      };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  // User Registration Method
  async createUser(userData: CreateUserRequest): Promise<ApiResponse<CreateUserResponse>> {
    try {
      console.log('Creating user with data:', userData);
      
      // Use the authenticated request method
      const response = await this.request<CreateUserResponse>('/users/', {
        method: 'POST',
        body: JSON.stringify(userData),
      });

      console.log('User created successfully:', response);
      
      // The request method already returns ApiResponse<T>, so we can return it directly
      return response;
    } catch (error) {
      console.error('Create user error:', error);
      throw error;
    }
  }

  async refreshToken(refreshToken: string): Promise<ApiResponse<RefreshTokenResponse>> {
    try {
      const url = `${this.baseURL}/users/auth/refresh/`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || 'Token refresh failed');
      }

      // Update access token
      this.accessToken = data.access;
      localStorage.setItem('access_token', data.access);

      return {
        success: true,
        data: data,
        message: 'Token refreshed successfully'
      };
    } catch (error) {
      console.error('Token refresh error:', error);
      throw error;
    }
  }

  logout(): void {
    this.accessToken = null;
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }

  // Get current user details
  async getCurrentUser(): Promise<User | null> {
    const accessToken = localStorage.getItem('access_token');
    if (!accessToken) return null;

    // For now, since we don't have a /users/me/ endpoint,
    // we'll skip this call and just return null
    // The user will still be logged in with the token
    return null;
  }

  // Generic request method for authenticated endpoints
  async apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, options);
  }

  // Supplier Management Methods
  async getSuppliers(page = 1, search = ''): Promise<ApiResponse<{count: number, results: Supplier[]}>> {
    console.log('🔍 getSuppliers called:', { page, search });
    const response = await this.request<{count: number, results: Supplier[]}>(`/suppliers/?page=${page}&search=${search}`);
    console.log('🔍 getSuppliers response:', response);
    return response;
  }

  async createSupplier(data: CreateSupplierRequest): Promise<ApiResponse<Supplier>> {
    console.log('🔍 createSupplier called:', data);
    const response = await this.request<Supplier>('/suppliers/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    console.log('🔍 createSupplier response:', response);
    return response;
  }

  async getSupplier(supplierId: string): Promise<ApiResponse<Supplier>> {
    return this.request<Supplier>(`/suppliers/${supplierId}/`);
  }

  async updateSupplier(supplierId: string, data: Partial<CreateSupplierRequest>): Promise<ApiResponse<Supplier>> {
    return this.request<Supplier>(`/suppliers/${supplierId}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteSupplier(supplierId: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/suppliers/${supplierId}/`, {
      method: 'DELETE',
    });
  }

  async searchSuppliers(query: string): Promise<ApiResponse<Supplier[]>> {
    return this.request<Supplier[]>(`/suppliers/search/?q=${query}`);
  }

  async getSuppliersDropdown(): Promise<ApiResponse<{supplier_id: string, name: string}[]>> {
    return this.request<{supplier_id: string, name: string}[]>('/suppliers/dropdown/');
  }
}


// Create and export the API service instance
export const apiService = new ApiService(API_BASE_URL); 