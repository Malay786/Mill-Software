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
      
      // Backend now returns tokens + user info: { access: "...", refresh: "...", user_id: "...", name: "...", email: "...", role: "...", is_active: ... }
      if (result.access && result.refresh) {
        console.log('✅ Login successful, tokens received');
        
        // Create user object from the response data
        const user = {
          user_id: result.user_id,
          name: result.name,
          email: result.email,
          phone: '', // Not included in login response
          role: result.role,
          is_active: result.is_active,
          created_at: new Date().toISOString(), // Not included in login response
          updated_at: new Date().toISOString(), // Not included in login response
        };
        
        console.log('👤 Setting user state:', user);
        dispatch(setUser(user));
        
        show({
          title: 'Login Successful',
          description: `Welcome back, ${result.name}!`,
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