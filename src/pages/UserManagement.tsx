import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast-redux';
import { useAppSelector } from '@/store/hooks';
import { 
  useGetUsersQuery, 
  useCreateUserMutation, 
  useUpdateUserMutation, 
  useAdminChangePasswordMutation,
  useActivateUserMutation,
  useDeactivateUserMutation,
  useDeleteUserMutation
} from '@/store/api';
import { CreateUserRequest, User } from '@/store/api/types';
import { LoadingSpinner } from '@/components/LoadingSpinner';

const roles = [
  { value: 'ADMIN', label: 'Administrator' },
  { value: 'WEIGHT_OPERATOR', label: 'Weight Operator' },
  { value: 'ACCOUNTANT', label: 'Accountant' },
  { value: 'BROKER', label: 'Broker' },
];

export default function UserManagement() {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  // Local state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  const [formData, setFormData] = useState<CreateUserRequest>({
    name: '',
    email: '',
    phone: '',
    role: 'WEIGHT_OPERATOR',
    password: '',
    password_confirm: '',
  });

  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'WEIGHT_OPERATOR',
    is_active: true,
  });

  const [passwordFormData, setPasswordFormData] = useState({
    new_password: '',
    new_password_confirm: '',
  });

  // RTK Query hooks
  const { data: usersData, isLoading, error } = useGetUsersQuery({ page: 1 }, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [adminChangePassword, { isLoading: isChangingPassword }] = useAdminChangePasswordMutation();
  const [activateUser, { isLoading: isActivating }] = useActivateUserMutation();
  const [deactivateUser, { isLoading: isDeactivating }] = useDeactivateUserMutation();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();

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
      role: 'WEIGHT_OPERATOR',
      password: '',
      password_confirm: '',
    });
  };

  // Reset edit form
  const resetEditForm = () => {
    setEditFormData({
      name: '',
      email: '',
      phone: '',
      role: 'WEIGHT_OPERATOR',
      is_active: true,
    });
    setSelectedUser(null);
  };

  // Reset password form
  const resetPasswordForm = () => {
    setPasswordFormData({
      new_password: '',
      new_password_confirm: '',
    });
    setSelectedUser(null);
  };

  // Handle edit user
  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditFormData({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      role: user.role,
      is_active: user.is_active,
    });
    setIsEditModalOpen(true);
  };

  // Handle password change
  const handlePasswordChange = (user: User) => {
    setSelectedUser(user);
    setPasswordFormData({
      new_password: '',
      new_password_confirm: '',
    });
    setIsPasswordModalOpen(true);
  };

  // Handle activate/deactivate user
  const handleToggleUserStatus = async (user: User) => {
    try {
      if (user.is_active) {
        await deactivateUser({ userId: user.user_id }).unwrap();
        show({
          title: 'Success',
          description: 'User deactivated successfully',
          variant: 'success',
        });
      } else {
        await activateUser({ userId: user.user_id }).unwrap();
        show({
          title: 'Success',
          description: 'User activated successfully',
          variant: 'success',
        });
      }
    } catch (error: any) {
      // Extract backend errors into a readable string
      const data = error?.data;
      let description = 'Failed to update user status. Please try again.';

      if (data) {
        if (typeof data === 'object' && !data.detail && !data.message && !data.error) {
          try {
            const parts: string[] = [];
            Object.entries(data).forEach(([key, val]) => {
              if (Array.isArray(val)) {
                const msgs = val.join(', ');
                parts.push(`${key}: ${msgs}`);
              } else if (typeof val === 'string') {
                parts.push(`${key}: ${val}`);
              }
            });
            if (parts.length > 0) description = parts.join(' | ');
          } catch {}
        } else if (typeof data.detail === 'string') {
          description = data.detail;
        } else if (typeof data.message === 'string') {
          description = data.message;
        } else if (typeof data.error === 'string') {
          description = data.error;
        }
      } else if (error?.message) {
        description = error.message;
      }

      show({
        title: 'Error',
        description,
        variant: 'destructive',
      });
    }
  };

  // Handle delete user
  const handleDeleteUser = async (user: User) => {
    if (user.user_id === currentUser?.user_id) {
      show({
        title: 'Error',
        description: 'You cannot delete your own account',
        variant: 'destructive',
      });
      return;
    }

    try {
      await deleteUser({ userId: user.user_id }).unwrap();
      show({
        title: 'Success',
        description: 'User permanently deleted successfully',
        variant: 'success',
      });
    } catch (error: any) {
      // Extract backend errors into a readable string
      const data = error?.data;
      let description = 'Failed to delete user. Please try again.';

      if (data) {
        if (typeof data === 'object' && !data.detail && !data.message && !data.error) {
          try {
            const parts: string[] = [];
            Object.entries(data).forEach(([key, val]) => {
              if (Array.isArray(val)) {
                const msgs = val.join(', ');
                parts.push(`${key}: ${msgs}`);
              } else if (typeof val === 'string') {
                parts.push(`${key}: ${val}`);
              }
            });
            if (parts.length > 0) description = parts.join(' | ');
          } catch {}
        } else if (typeof data.detail === 'string') {
          description = data.detail;
        } else if (typeof data.message === 'string') {
          description = data.message;
        } else if (typeof data.error === 'string') {
          description = data.error;
        }
      } else if (error?.message) {
        description = error.message;
      }

      show({
        title: 'Error',
        description,
        variant: 'destructive',
      });
    }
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

      // Extract backend errors into a readable string
      const data = error?.data;
      let errorMessage = 'Failed to create user. Please try again.';

      if (data) {
        // Check for Django REST framework validation errors (direct field errors)
        if (typeof data === 'object' && !data.detail && !data.message && !data.error) {
          try {
            // Handle field errors like { "email": ["error msg"], "phone": ["error msg"] }
            const parts: string[] = [];
            Object.entries(data).forEach(([key, val]) => {
              if (Array.isArray(val)) {
                const msgs = val.join(', ');
                parts.push(`${key}: ${msgs}`);
              } else if (typeof val === 'string') {
                parts.push(`${key}: ${val}`);
              }
            });
            if (parts.length > 0) {
              errorMessage = parts.join(' | ');
            }
          } catch (e) {
            console.error('Error parsing field errors:', e);
          }
        } else if (typeof data.detail === 'string') {
          errorMessage = data.detail;
        } else if (typeof data.message === 'string') {
          errorMessage = data.message;
        } else if (typeof data.error === 'string') {
          errorMessage = data.error;
        } else if (data.error?.message) {
          errorMessage = data.error.message;
        }
      } else if (error?.message) {
        errorMessage = error.message;
      } else {
        // Fallback for HTTP status codes only if no specific error data
        if (error?.status === 401) {
          errorMessage = 'Unauthorized - please login again';
        } else if (error?.status === 403) {
          errorMessage = 'Forbidden - you do not have permission';
        } else if (error?.status >= 500) {
          errorMessage = 'Server error - please try again later';
        }
      }

      show({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  // Update user
  const handleUpdateUser = async () => {
    if (!selectedUser) return;

    // Validation
    if (!editFormData.name.trim()) {
      show({
        title: 'Error',
        description: 'Name is required',
        variant: 'destructive',
      });
      return;
    }

    if (!editFormData.email.trim()) {
      show({
        title: 'Error',
        description: 'Email is required',
        variant: 'destructive',
      });
      return;
    }

    if (!editFormData.phone.trim()) {
      show({
        title: 'Error',
        description: 'Phone number is required',
        variant: 'destructive',
      });
      return;
    }

    try {
      const result = await updateUser({
        userId: selectedUser.user_id,
        data: editFormData
      }).unwrap();

      if (result && result.success) {
        show({
          title: 'Success',
          description: result.message || 'User updated successfully!',
          variant: 'success',
        });
        setIsEditModalOpen(false);
        resetEditForm();
      } else {
        show({
          title: 'Error',
          description: result?.message || 'Failed to update user',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      // Extract backend errors into a readable string
      const data = error?.data;
      let description = 'Failed to update user. Please try again.';

      if (data) {
        if (typeof data === 'object' && !data.detail && !data.message && !data.error) {
          try {
            const parts: string[] = [];
            Object.entries(data).forEach(([key, val]) => {
              if (Array.isArray(val)) {
                const msgs = val.join(', ');
                parts.push(`${key}: ${msgs}`);
              } else if (typeof val === 'string') {
                parts.push(`${key}: ${val}`);
              }
            });
            if (parts.length > 0) description = parts.join(' | ');
          } catch {}
        } else if (typeof data.detail === 'string') {
          description = data.detail;
        } else if (typeof data.message === 'string') {
          description = data.message;
        } else if (typeof data.error === 'string') {
          description = data.error;
        }
      } else if (error?.message) {
        description = error.message;
      }

      show({
        title: 'Error',
        description,
        variant: 'destructive',
      });
    }
  };

  // Change password
  const handleChangePassword = async () => {
    if (!selectedUser) return;

    // Validation
    if (passwordFormData.new_password.length < 8) {
      show({
        title: 'Error',
        description: 'Password must be at least 8 characters long',
        variant: 'destructive',
      });
      return;
    }

    if (passwordFormData.new_password !== passwordFormData.new_password_confirm) {
      show({
        title: 'Error',
        description: 'Passwords do not match',
        variant: 'destructive',
      });
      return;
    }

    // Check password strength
    const hasUpperCase = /[A-Z]/.test(passwordFormData.new_password);
    const hasLowerCase = /[a-z]/.test(passwordFormData.new_password);
    const hasNumbers = /\d/.test(passwordFormData.new_password);

    if (!hasUpperCase || !hasLowerCase || !hasNumbers) {
      show({
        title: 'Error',
        description: 'Password must contain uppercase, lowercase, and numbers',
        variant: 'destructive',
      });
      return;
    }

    try {
      const result = await adminChangePassword({
        userId: selectedUser.user_id,
        data: {
          new_password: passwordFormData.new_password,
          new_password_confirm: passwordFormData.new_password_confirm,
        }
      }).unwrap();

      if (result && result.success) {
        show({
          title: 'Success',
          description: result.message || 'Password changed successfully!',
          variant: 'success',
        });
        setIsPasswordModalOpen(false);
        resetPasswordForm();
      } else {
        show({
          title: 'Error',
          description: result?.message || 'Failed to change password',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      // Extract backend errors into a readable string
      const data = error?.data;
      let description = 'Failed to change password. Please try again.';

      if (data) {
        if (typeof data === 'object' && !data.detail && !data.message && !data.error) {
          try {
            const parts: string[] = [];
            Object.entries(data).forEach(([key, val]) => {
              if (Array.isArray(val)) {
                const msgs = val.join(', ');
                parts.push(`${key}: ${msgs}`);
              } else if (typeof val === 'string') {
                parts.push(`${key}: ${val}`);
              }
            });
            if (parts.length > 0) description = parts.join(' | ');
          } catch {}
        } else if (typeof data.detail === 'string') {
          description = data.detail;
        } else if (typeof data.message === 'string') {
          description = data.message;
        } else if (typeof data.error === 'string') {
          description = data.error;
        }
      } else if (error?.message) {
        description = error.message;
      }

      show({
        title: 'Error',
        description,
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
                <TableHead>Actions</TableHead>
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
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditUser(user)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePasswordChange(user)}
                      >
                        Password
                      </Button>
                      <Button
                        size="sm"
                        variant={user.is_active ? "destructive" : "default"}
                        onClick={() => handleToggleUserStatus(user)}
                        disabled={isActivating || isDeactivating}
                      >
                        {user.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isDeleting}
                          >
                            Delete Permanently
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Permanently Delete User</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to permanently delete {user.name}? This action will completely remove the user account and cannot be undone. If you want to temporarily disable the account, use the "Deactivate" button instead.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteUser(user)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete Permanently
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create User Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={(open) => {
        setIsCreateModalOpen(open);
        if (!open) {
          resetForm();
        }
      }}>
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

      {/* Edit User Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={(open) => {
        setIsEditModalOpen(open);
        if (!open) {
          resetEditForm();
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user information below.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edit-name">Full Name *</Label>
              <Input
                id="edit-name"
                value={editFormData.name}
                onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter full name"
              />
            </div>
            <div>
              <Label htmlFor="edit-email">Email *</Label>
              <Input
                id="edit-email"
                type="email"
                value={editFormData.email}
                onChange={(e) => setEditFormData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="Enter email address"
              />
            </div>
            <div>
              <Label htmlFor="edit-phone">Phone Number *</Label>
              <Input
                id="edit-phone"
                value={editFormData.phone}
                onChange={(e) => setEditFormData(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="Enter phone number"
              />
            </div>
            <div>
              <Label htmlFor="edit-role">Role *</Label>
              <Select
                value={editFormData.role}
                onValueChange={(value) => setEditFormData(prev => ({ ...prev, role: value }))}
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
            <div className="col-span-2">
              <Label htmlFor="edit-status">Status</Label>
              <Select
                value={editFormData.is_active ? 'active' : 'inactive'}
                onValueChange={(value) => setEditFormData(prev => ({ ...prev, is_active: value === 'active' }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsEditModalOpen(false);
                resetEditForm();
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateUser}
              disabled={isUpdating}
            >
              {isUpdating ? 'Updating...' : 'Update User'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Change Password Modal */}
      <Dialog open={isPasswordModalOpen} onOpenChange={(open) => {
        setIsPasswordModalOpen(open);
        if (!open) {
          resetPasswordForm();
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Set a new password for {selectedUser?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="new-password">New Password *</Label>
              <Input
                id="new-password"
                type="password"
                value={passwordFormData.new_password}
                onChange={(e) => setPasswordFormData(prev => ({ ...prev, new_password: e.target.value }))}
                placeholder="Enter new password"
              />
            </div>
            <div>
              <Label htmlFor="confirm-new-password">Confirm New Password *</Label>
              <Input
                id="confirm-new-password"
                type="password"
                value={passwordFormData.new_password_confirm}
                onChange={(e) => setPasswordFormData(prev => ({ ...prev, new_password_confirm: e.target.value }))}
                placeholder="Confirm new password"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsPasswordModalOpen(false);
                resetPasswordForm();
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleChangePassword}
              disabled={isChangingPassword}
            >
              {isChangingPassword ? 'Changing...' : 'Change Password'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
} 