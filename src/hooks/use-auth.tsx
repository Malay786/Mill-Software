import { useState, useEffect } from "react";
import { apiService, User, LoginRequest, CreateUserRequest } from "@/lib/api";

interface AuthUser {
  email: string;
  isLoggedIn: boolean;
  user?: User;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const accessToken = localStorage.getItem('access_token');
      console.log('Initializing auth, access token exists:', !!accessToken);
      
      if (accessToken) {
        try {
          const currentUser = await apiService.getCurrentUser();
          if (currentUser) {
            console.log('Found existing user:', currentUser.email);
            setUser({
              email: currentUser.email,
              isLoggedIn: true,
              user: currentUser,
            });
          } else {
            console.log('No current user found, but token exists - creating basic user state');
            // If we have a token but no user data, create a basic user state
            const tokenData = JSON.parse(atob(accessToken.split('.')[1]));
            setUser({
              email: tokenData.email || 'user@example.com',
              isLoggedIn: true,
              user: {
                user_id: 'current-user',
                name: 'Current User',
                email: tokenData.email || 'user@example.com',
                phone: '',
                role: 'ADMIN',
                is_active: true,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
            });
          }
        } catch (error) {
          console.error('Auth initialization error:', error);
          // Clear invalid tokens
          apiService.logout();
          setUser(null);
        }
      } else {
        console.log('No access token found, user is not logged in');
        setUser(null);
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (credentials: LoginRequest): Promise<boolean> => {
    try {
      console.log('Attempting login with:', credentials.email);
      const response = await apiService.login(credentials);
      console.log('Login response:', response);
      
      if (response.success && response.data) {
        console.log('Login successful, setting user state');
        
        // Create user object from login response
        const userData: AuthUser = {
          email: credentials.email,
          isLoggedIn: true,
          user: {
            user_id: 'current-user',
            name: credentials.email.split('@')[0], // Use email prefix as name
            email: credentials.email,
            phone: '',
            role: 'ADMIN',
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        };
        
        console.log('Setting user state to:', userData);
        setUser(userData);
        
        // Force a re-render by updating localStorage
        localStorage.setItem('user_email', credentials.email);
        
        return true;
      }
      
      console.log('Login failed - response.success is false');
      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const signup = async (userData: CreateUserRequest): Promise<{ success: boolean; message: string }> => {
    try {
      console.log('Attempting signup with:', userData.email);
      const response = await apiService.createUser(userData);
      console.log('Signup response:', response);
      
      if (response.success && response.data) {
        console.log('Signup successful, attempting auto-login');
        
        // Try to auto-login the user after successful signup
        try {
          const loginSuccess = await login({ 
            email: userData.email, 
            password: userData.password 
          });
          
          if (loginSuccess) {
            return {
              success: true,
              message: 'Account created successfully and logged in!'
            };
          } else {
            return {
              success: true,
              message: 'Account created successfully. Please login with your credentials.'
            };
          }
        } catch (loginError) {
          console.log('Auto-login failed after signup:', loginError);
          return {
            success: true,
            message: 'Account created successfully. Please login with your credentials.'
          };
        }
      }
      
      return {
        success: false,
        message: response.message || 'Signup failed'
      };
    } catch (error: any) {
      console.error('Signup error:', error);
      return {
        success: false,
        message: error.message || 'An error occurred during signup'
      };
    }
  };

  const logout = () => {
    console.log('Logging out user');
    apiService.logout();
    setUser(null);
    localStorage.removeItem('user_email');
  };

  const isAuthenticated = !!user;

  console.log('useAuth state - user:', user, 'isAuthenticated:', isAuthenticated, 'loading:', loading);

  return {
    user,
    loading,
    login,
    signup,
    logout,
    isAuthenticated,
  };
} 