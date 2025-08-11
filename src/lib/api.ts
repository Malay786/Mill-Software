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
              
              if (!retryResponse.ok) {
                throw new Error(retryData.error?.message || 'API request failed');
              }
              return retryData;
            }
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError);
            // Refresh failed, logout user
            this.logout();
            throw new Error('Session expired. Please login again.');
          }
        }
      }

      if (!response.ok) {
        throw new Error(data.error?.message || 'API request failed');
      }

      return data;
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
}


// Create and export the API service instance
export const apiService = new ApiService(API_BASE_URL); 