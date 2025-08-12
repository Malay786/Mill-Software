import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast-redux';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout } from '@/store/slices/authSlice';
import { Package, LogIn, UserPlus, Users, LogOut, User } from 'lucide-react';

export default function Navbar() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { show } = useToast();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  console.log('🔍 Navbar - User state:', { user, isAuthenticated, role: user?.role });
  console.log('🔍 Navbar - Is Admin?', user?.role === 'ADMIN');
  console.log('🔍 Navbar - Can see User Management?', user?.role === 'ADMIN');
  console.log('🔍 Navbar - Can see Supplier Management?', ['ADMIN', 'SUPERVISOR'].includes(user?.role || ''));
  console.log('🔍 Navbar - localStorage access_token:', !!localStorage.getItem('access_token'));
  console.log('🔍 Navbar - localStorage user:', localStorage.getItem('user'));

  const handleLogout = () => {
    dispatch(logout());
    show({
      title: 'Logged Out',
      description: 'You have been successfully logged out.',
      variant: 'success',
    });
    
    // Small delay to show the toast
    setTimeout(() => {
      navigate('/login');
    }, 500);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center px-4">
        <div className="flex items-center space-x-4">
          <Link to="/" className="flex items-center space-x-2">
            <Package className="h-6 w-6" />
            <span className="font-bold text-xl">Mill Software</span>
          </Link>
        </div>

        <div className="flex-1" />

        <div className="flex items-center space-x-4">
          {isAuthenticated ? (
            <>
              {/* Navigation Links */}
              <div className="hidden md:flex items-center space-x-4">
                <Link to="/">
                  <Button variant="ghost" size="sm">
                    Dashboard
                  </Button>
                </Link>
                
                {/* Temporarily show to all users */}
                <Link to="/user-management">
                  <Button variant="ghost" size="sm">
                    <Users className="h-4 w-4 mr-2" />
                    Users
                  </Button>
                </Link>
                
                <Link to="/supplier-management">
                  <Button variant="ghost" size="sm">
                    <Package className="h-4 w-4 mr-2" />
                    Suppliers
                  </Button>
                </Link>
              </div>

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src="/avatars/01.png" alt={user?.name || 'User'} />
                      <AvatarFallback>
                        {user?.name ? getInitials(user.name) : <User className="h-4 w-4" />}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user?.name || 'User'}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center space-x-2">
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  <LogIn className="h-4 w-4 mr-2" />
                  Login
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="ghost" size="sm">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Sign Up
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
} 