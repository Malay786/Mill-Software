import React, { useState, useEffect, useRef } from 'react';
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
import { useIsMobile } from '@/hooks/use-mobile';
import { Package, LogIn, UserPlus, Users, LogOut, User, Menu, Settings } from 'lucide-react';
import { ProfileModal } from './modals/ProfileModal';

// Helper function to get user initials
const getInitials = (name: string) => {
  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

export default function Navbar() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { show } = useToast();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };

    if (isMobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  console.log('🔍 Navbar - User state:', { user, isAuthenticated, role: user?.role });
  console.log('🔍 Navbar - Is Admin?', user?.role === 'ADMIN');
  console.log('🔍 Navbar - Can see User Management?', user?.role === 'ADMIN');
  console.log('🔍 Navbar - Can see Supplier Management?', ['ADMIN', 'SUPERVISOR'].includes(user?.role || ''));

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
              {/* Mobile Menu Button */}
              <Button
                variant="ghost"
                size="sm"
                className="md:hidden"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                <Menu className={`h-4 w-4 transition-transform ${isMobileMenuOpen ? 'rotate-90' : ''}`} />
              </Button>

              {/* Mobile Menu */}
              {isMobileMenuOpen && (
                <>
                  {/* Backdrop */}
                  <div 
                    className="fixed inset-0 bg-black/20 md:hidden z-40"
                    onClick={() => setIsMobileMenuOpen(false)}
                  />
                  
                  {/* Menu */}
                  <div ref={mobileMenuRef} className="absolute top-16 left-0 right-0 bg-background border-b border-border md:hidden z-50 shadow-lg">
                    <div className="flex flex-col space-y-1 p-4">
                      <Link to={user?.role === 'BROKER' ? '/all-orders' : user?.role === 'WEIGHT_OPERATOR' ? '/truck-in' : '/'} onClick={() => setIsMobileMenuOpen(false)}>
                        <Button variant="ghost" size="sm" className="w-full justify-start">
                          {user?.role === 'BROKER' ? 'All Orders' : user?.role === 'WEIGHT_OPERATOR' ? 'Truck In' : 'Dashboard'}
                        </Button>
                      </Link>
                      
                      {/* Show management links only to non-broker and non-weight-operator users */}
                      {user?.role !== 'BROKER' && user?.role !== 'WEIGHT_OPERATOR' && (
                        <>
                          <Link to="/user-management" onClick={() => setIsMobileMenuOpen(false)}>
                            <Button variant="ghost" size="sm" className="w-full justify-start">
                              <Users className="h-4 w-4 mr-2" />
                              Users
                            </Button>
                          </Link>
                          
                          <Link to="/supplier-management" onClick={() => setIsMobileMenuOpen(false)}>
                            <Button variant="ghost" size="sm" className="w-full justify-start">
                              <Package className="h-4 w-4 mr-2" />
                              Suppliers
                            </Button>
                          </Link>
                          
                          <Link to="/product-management" onClick={() => setIsMobileMenuOpen(false)}>
                            <Button variant="ghost" size="sm" className="w-full justify-start">
                              <Package className="h-4 w-4 mr-2" />
                              Products
                            </Button>
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Desktop Navigation Links */}
              <div className="hidden md:flex items-center space-x-4">
                <Link to={user?.role === 'BROKER' ? '/all-orders' : user?.role === 'WEIGHT_OPERATOR' ? '/truck-in' : '/'}>
                  <Button variant="ghost" size="sm">
                    {user?.role === 'BROKER' ? 'All Orders' : user?.role === 'WEIGHT_OPERATOR' ? 'Truck In' : 'Dashboard'}
                  </Button>
                </Link>
                
                {/* Show management links only to non-broker and non-weight-operator users */}
                {user?.role !== 'BROKER' && user?.role !== 'WEIGHT_OPERATOR' && (
                  <>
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
                    
                    <Link to="/product-management">
                      <Button variant="ghost" size="sm">
                        <Package className="h-4 w-4 mr-2" />
                        Products
                      </Button>
                    </Link>
                  </>
                )}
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
                  <DropdownMenuItem onClick={() => setShowProfileModal(true)}>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </DropdownMenuItem>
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
      
      {/* Profile Modal */}
      <ProfileModal 
        open={showProfileModal} 
        onOpenChange={setShowProfileModal} 
      />
    </nav>
  );
} 