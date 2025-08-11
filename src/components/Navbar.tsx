import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { useAuth } from "../hooks/use-auth";
import { LogOut, User, Settings, Users, Building2, Package, LogIn, UserPlus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

export function Navbar() {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Debug logging
  useEffect(() => {
    console.log('Navbar render - user:', user, 'isAuthenticated:', isAuthenticated, 'loading:', loading);
  }, [user, isAuthenticated, loading]);

  const handleLogout = () => {
    console.log('Navbar: Logout button clicked');
    logout();
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
    navigate("/login");
  };

  const getInitials = (email: string) => {
    return email.split('@')[0].substring(0, 2).toUpperCase();
  };

  // Show loading state
  if (loading) {
    return (
      <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-16 items-center px-4 md:px-6 pl-16 md:pl-4 min-w-0">
          <div className="flex items-center space-x-2 min-w-0 flex-1">
            <Package className="h-6 w-6 text-primary flex-shrink-0" />
            <span className="font-bold text-lg md:text-xl truncate">
              <span className="md:hidden">OPS</span>
              <span className="hidden md:inline">Order Placement System</span>
            </span>
          </div>
          <div className="ml-auto">
            <div className="animate-pulse bg-gray-200 h-8 w-8 rounded-full"></div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center px-4 md:px-6 pl-16 md:pl-4 min-w-0">
        <div className="flex items-center space-x-2 min-w-0 flex-1">
          <Package className="h-6 w-6 text-primary flex-shrink-0" />
          <span className="font-bold text-lg md:text-xl truncate">
            <span className="md:hidden">OPS</span>
            <span className="hidden md:inline">Order Placement System</span>
          </span>
        </div>
        
        <div className="ml-auto flex items-center space-x-2 flex-shrink-0">
          {isAuthenticated && user ? (
            <>
              {/* Simple Logout Button - Always Visible */}
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleLogout}
                className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
              
              {/* User Avatar Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {getInitials(user.email)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none truncate">{user.email}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        Order Placement System
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </DropdownMenuItem>
                  {isAuthenticated && user?.user?.role === 'ADMIN' && (
                    <DropdownMenuItem asChild>
                      <Link to="/user-management">
                        <Users className="mr-2 h-4 w-4" />
                        <span>User Management</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {isAuthenticated && ['ADMIN', 'SUPERVISOR'].includes(user?.user?.role || '') && (
                    <DropdownMenuItem asChild>
                      <Link to="/supplier-management">
                        <Building2 className="mr-2 h-4 w-4" />
                        <span>Supplier Management</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem>
                    <Package className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">
                  <LogIn className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Login</span>
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to="/signup">
                  <UserPlus className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Sign Up</span>
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
} 