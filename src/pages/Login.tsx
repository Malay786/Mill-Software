import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast-redux';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setUser, logout } from '@/store/slices/authSlice';
import { useLoginMutation } from '@/store/api';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { show } = useToast();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  
  const [login, { isLoading, error }] = useLoginMutation();
  const hasShownError = useRef(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  // Handle login errors
  useEffect(() => {
    if (error && !hasShownError.current) {
      hasShownError.current = true;
      show({
        title: 'Login Failed',
        description: 'Invalid email or password. Please try again.',
        variant: 'destructive',
      });
    }
  }, [error, show]);

  // Reset error flag when error clears
  useEffect(() => {
    if (!error) {
      hasShownError.current = false;
    }
  }, [error]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      const loginData = {
        email: data.email,
        password: data.password,
      };
      
      console.log('🔐 Login attempt with:', loginData);
      const result = await login(loginData).unwrap();
      console.log('🔐 Login response:', result);
      
      // Backend returns tokens directly: { access: "...", refresh: "..." }
      if (result.access && result.refresh) {
        console.log('✅ Login successful, tokens received');
        
        // Decode JWT token to get user information
        let userRole = 'ADMIN'; // Default fallback
        let userName = data.email.split('@')[0]; // Default fallback
        
        try {
          const tokenPayload = JSON.parse(atob(result.access.split('.')[1]));
          console.log('🔍 JWT Token payload:', tokenPayload);
          console.log('🔍 Available token fields:', Object.keys(tokenPayload));
          console.log('🔍 Token payload role:', tokenPayload.role);
          console.log('🔍 Token payload name:', tokenPayload.name);
          console.log('🔍 Token payload email:', tokenPayload.email);
          
          // Extract user info from token payload
          userRole = tokenPayload.role || tokenPayload.user_role || tokenPayload.user_type || 'USER';
          userName = tokenPayload.name || tokenPayload.username || tokenPayload.email || data.email.split('@')[0];
          
          console.log('👤 Extracted user info - Role:', userRole, 'Name:', userName);
          console.log('👤 User email:', data.email);
        } catch (tokenError) {
          console.error('🔍 Error decoding JWT token:', tokenError);
        }
        
        // Create a user object from the decoded token data
        const user = {
          user_id: 'current-user',
          name: userName,
          email: data.email,
          phone: '',
          role: userRole as 'ADMIN' | 'WEIGHT_OPERATOR' | 'DATA_ENTRY' | 'ACCOUNTANT' | 'SUPERVISOR' | 'SUPPLIER',
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        
        console.log('👤 Setting user state:', user);
        dispatch(setUser(user));
        
        show({
          title: 'Login Successful',
          description: `Welcome back, ${userName}!`,
          variant: 'success',
        });

        // Small delay to show the toast
        setTimeout(() => {
          console.log('🚀 Navigating to home page');
          navigate('/');
        }, 500);
      } else {
        console.log('❌ Login failed - no tokens in response:', result);
      }
    } catch (error) {
      console.error('💥 Login error:', error);
      // Error is handled by the useEffect above
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl text-center">Welcome back</CardTitle>
          <CardDescription className="text-center">
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                {...register('email')}
                className={errors.email ? 'border-red-500' : ''}
              />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                {...register('password')}
                className={errors.password ? 'border-red-500' : ''}
              />
              {errors.password && (
                <p className="text-sm text-red-500">{errors.password.message}</p>
              )}
            </div>
            
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
} 