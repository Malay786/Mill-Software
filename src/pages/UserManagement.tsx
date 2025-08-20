import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast-redux';
import { useAppSelector } from '@/store/hooks';
import { useGetUsersQuery, useCreateUserMutation } from '@/store/api';
import { CreateUserRequest, User } from '@/store/api/types';
import { LoadingSpinner } from '@/components/LoadingSpinner';

const roles = [
  { value: 'ADMIN', label: 'Administrator' },
  { value: 'WEIGHT_OPERATOR', label: 'Weight Operator' },
  { value: 'DATA_ENTRY', label: 'Data Entry' },
  { value: 'ACCOUNTANT', label: 'Accountant' },
  { value: 'SUPERVISOR', label: 'Supervisor' },
  { value: 'SUPPLIER', label: 'Supplier' },
  { value: 'BROKER', label: 'Broker' },
];

export default function UserManagement() {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  // Local state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formData, setFormData] = useState<CreateUserRequest>({
    name: '',
    email: '',
    phone: '',
    role: 'DATA_ENTRY',
    password: '',
    password_confirm: '',
  });

  // RTK Query hooks
  const { data: usersData, isLoading, error } = useGetUsersQuery({ page: 1 });
  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();

  // Handle direct response format from backend
  let users: User[] = [];
  let totalCount = 0;

  if (usersData) {
    // Backend returns: { count: number, next: string|null, previous: string|null, results: User[] }
    if (usersData.results && Array.isArray(usersData.results)) {
      users = usersData.results;
      totalCount = usersData.count || 0;
    } else {
      users = [];
      totalCount = 0;
    }
  }

  // Check if current user is admin
  const isAdmin = currentUser?.role === 'ADMIN';

  // Temporarily allow all users to access User Management
  // TODO: Re-enable admin-only access when needed
  // if (!isAdmin) {
  //   return (
  //     <div className="p-4">
  //       <Card>
  //         <CardContent className="pt-6">
  //           <p className="text-red-500">Access denied. Only administrators can manage users.</p>
  //         </CardContent>
  //       </Card>
  //     </div>
  //   );
  // }

  // Handle form input changes
  const handleInputChange = (field: keyof CreateUserRequest, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      role: 'DATA_ENTRY',
      password: '',
      password_confirm: '',
    });
  };

  // Create user
  const handleCreateUser = async () => {
    
    // Validation
    if (!formData.name.trim()) {
      show({
        title: 'Error',
        description: 'Name is required',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.email.trim()) {
      show({
        title: 'Error',
        description: 'Email is required',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.phone.trim()) {
      show({
        title: 'Error',
        description: 'Phone number is required',
        variant: 'destructive',
      });
      return;
    }

    if (formData.password.length < 8) {
      show({
        title: 'Error',
        description: 'Password must be at least 8 characters long',
        variant: 'destructive',
      });
      return;
    }

    if (formData.password !== formData.password_confirm) {
      show({
        title: 'Error',
        description: 'Passwords do not match',
        variant: 'destructive',
      });
      return;
    }

    // Check password strength
    const hasUpperCase = /[A-Z]/.test(formData.password);
    const hasLowerCase = /[a-z]/.test(formData.password);
    const hasNumbers = /\d/.test(formData.password);

    if (!hasUpperCase || !hasLowerCase || !hasNumbers) {
      show({
        title: 'Error',
        description: 'Password must contain uppercase, lowercase, and numbers',
        variant: 'destructive',
      });
      return;
    }

    try {
      // .unwrap() extracts the actual data from the RTK query response
      const result = await createUser(formData).unwrap();
      console.log('Create user result: ', result);
      console.log('Result type:', typeof result);
      console.log('Result keys:', Object.keys(result || {}));
      console.log('Result.success:', result?.success);
      console.log('Result.message:', result?.message);
      console.log('Result.data:', result?.data);
      
      // Backend returns: { success: boolean, message: string, data: { user_id: string, name: string, ... } }
      if (result && result.success && result.data && (result.data as any).user_id) {
        console.log('✅ Success condition met - showing success toast');
        show({
          title: 'Success',
          description: result.message || 'User created successfully!',
          variant: 'success',
        });
        
        setIsCreateModalOpen(false);
        resetForm();
      } else {
        console.log('❌ Success condition failed - showing error toast');
        console.log('Result:', result);
        console.log('Result.success:', result?.success);
        console.log('Result.message:', result?.message);
        console.log('Result.data:', result?.data);
        
        // Handle case where backend returns error
        let errorMessage = 'Failed to create user';
        
        if (result && !result.success && result.message) {
          errorMessage = result.message;
        }
        
        show({
          title: 'Error',
          description: errorMessage,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.log('Backend error response:', error);
      
      let errorMessage = 'Failed to create user';
      
      // Handle different error response formats from backend
      if (error?.data?.error?.message) {
        errorMessage = error.data.error.message;
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.data?.error) {
        errorMessage = error.data.error;
      } else if (error?.message) {
        errorMessage = error.message;
      } else if (error?.status === 400) {
        errorMessage = 'Bad request - please check your input data';
      } else if (error?.status === 401) {
        errorMessage = 'Unauthorized - please login again';
      } else if (error?.status === 403) {
        errorMessage = 'Forbidden - you do not have permission';
      } else if (error?.status === 409) {
        errorMessage = 'User already exists with this email';
      } else if (error?.status >= 500) {
        errorMessage = 'Server error - please try again later';
      }
      
      show({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="p-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-red-500">Error loading users: {error.toString()}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">User Management</h1>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          Create New User
        </Button>
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Users ({users.length})</CardTitle>
          <CardDescription>
            Manage user accounts and permissions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.user_id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.phone}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      user.role === 'ADMIN' 
                        ? 'bg-red-100 text-red-800' 
                        : user.role === 'SUPERVISOR'
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {user.role.replace('_', ' ')}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      user.is_active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </TableCell>
                  <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create User Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New User</DialogTitle>
            <DialogDescription>
              Enter the user information below. All fields are required.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter full name"
              />
            </div>
            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter email address"
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="Enter phone number"
              />
            </div>
            <div>
              <Label htmlFor="role">Role *</Label>
              <Select
                value={formData.role}
                onValueChange={(value) => handleInputChange('role', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="Enter password"
              />
            </div>
            <div>
              <Label htmlFor="password_confirm">Confirm Password *</Label>
              <Input
                id="password_confirm"
                type="password"
                value={formData.password_confirm}
                onChange={(e) => handleInputChange('password_confirm', e.target.value)}
                placeholder="Confirm password"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsCreateModalOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateUser}
              disabled={isCreating}
            >
              {isCreating ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
} 