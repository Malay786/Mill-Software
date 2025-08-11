import { useState, useEffect } from "react";
import { apiService, User, LoginRequest } from "@/lib/api";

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
      if (accessToken) {
        try {
          const currentUser = await apiService.getCurrentUser();
          if (currentUser) {
            setUser({
              email: currentUser.email,
              isLoggedIn: true,
              user: currentUser,
            });
          }
        } catch (error) {
          console.error('Auth initialization error:', error);
          // Clear invalid tokens
          apiService.logout();
        }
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
      
      // Since we're using real JWT tokens, we can consider login successful
      // if we get a response without throwing an error
      if (response.success) {
        console.log('Login successful, setting user state');
        // For now, we'll set a basic user object since getCurrentUser returns null
        setUser({
          email: credentials.email,
          isLoggedIn: true,
          user: {
            user_id: 'current-user',
            name: 'Current User',
            email: credentials.email,
            phone: '',
            role: 'ADMIN',
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        });
        return true;
      }
      console.log('Login failed - response.success is false');
      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = () => {
    apiService.logout();
    setUser(null);
  };

  const isAuthenticated = !!user;

  return {
    user,
    loading,
    login,
    logout,
    isAuthenticated,
  };
} 