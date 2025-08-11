import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/use-auth';
import { apiService, Supplier, CreateSupplierRequest } from '../lib/api';
import { useToast } from '../hooks/use-toast';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Plus, Search, Edit, Trash2, Eye, Users } from 'lucide-react';

export default function SupplierManagement() {
  // State declarations
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [newlyCreatedSupplierId, setNewlyCreatedSupplierId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    license_no: '',
    gst_no: '',
    mandi_samiti_name: '',
    address: '',
    phone: ''
  });

  // Hooks
  const { toast } = useToast();
  const { user: currentUser, loading: authLoading } = useAuth();

  // Computed values
  const canManageSuppliers = currentUser?.user?.role ? ['ADMIN', 'SUPERVISOR'].includes(currentUser.user.role) : false;
  const safeSuppliers = Array.isArray(suppliers) ? suppliers : [];

  // API function - simplified without useCallback
  const fetchSuppliers = async () => {
    if (!canManageSuppliers) {
      console.log('User does not have permission to manage suppliers');
      return;
    }
    
    console.log('Fetching suppliers...');
    setIsLoading(true);
    try {
      const response = await apiService.getSuppliers(currentPage, searchQuery);
      console.log('API response:', response);
      
      if (response.success && response.data) {
        const results = response.data.results || [];
        const count = response.data.count || 0;
        console.log('Setting suppliers:', results.length, 'suppliers');
        console.log('Full response.data:', response.data);
        console.log('response.data.results:', response.data.results);
        console.log('response.data.count:', response.data.count);
        setSuppliers(results);
        setTotalPages(Math.ceil(count / 20));
      } else {
        console.log('API response not successful');
        console.log('Full response:', response);
        setSuppliers([]);
        setTotalPages(1);
      }
    } catch (error: any) {
      console.error('Error fetching suppliers:', error);
      setSuppliers([]);
      setTotalPages(1);
      toast({
        title: "Error",
        description: "Failed to fetch suppliers: " + error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Effects - simplified
  useEffect(() => {
    console.log('useEffect triggered - canManageSuppliers:', canManageSuppliers, 'authLoading:', authLoading);
    if (canManageSuppliers && !authLoading) {
      fetchSuppliers();
    }
  }, [canManageSuppliers, authLoading, currentPage, searchQuery]);

  // Event handlers
  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('Creating supplier with data:', formData);
    if (!validateSupplierForm()) {
      return;
    }

    setIsCreating(true);
    try {
      const response = await apiService.createSupplier(formData);
      console.log('Create response:', response);
      
      if (response.success) {
        console.log('Supplier created successfully');
        
        // Store the newly created supplier ID for highlighting
        if (response.data && response.data.supplier_id) {
          setNewlyCreatedSupplierId(response.data.supplier_id);
          setTimeout(() => setNewlyCreatedSupplierId(null), 3000);
        }
        
        toast({
          title: "Supplier Created Successfully!",
          description: `Supplier "${formData.name}" has been added to the system.`,
        });
        setIsCreateDialogOpen(false);
        resetForm();
        
        // Force refresh the suppliers list
        console.log('Refreshing suppliers list...');
        await fetchSuppliers();
        
        // Scroll to table
        setTimeout(() => {
          const tableElement = document.querySelector('[data-suppliers-table]');
          if (tableElement) {
            tableElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      }
    } catch (error: any) {
      console.error('Error creating supplier:', error);
      toast({
        title: "Error Creating Supplier",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    
    if (!validateSupplierForm()) return;

    setIsUpdating(true);
    try {
      const response = await apiService.updateSupplier(selectedSupplier.supplier_id, formData);
      if (response.success) {
        toast({
          title: "Supplier Updated",
          description: `Supplier ${formData.name} has been updated successfully.`,
        });
        setIsEditDialogOpen(false);
        setSelectedSupplier(null);
        resetForm();
        fetchSuppliers();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteSupplier = async (supplierId: string) => {
    if (!confirm('Are you sure you want to delete this supplier?')) return;
    
    try {
      const response = await apiService.deleteSupplier(supplierId);
      if (response.success) {
        toast({
          title: "Supplier Deleted",
          description: "Supplier has been deleted successfully.",
        });
        fetchSuppliers();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const validateSupplierForm = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Supplier name is required",
        variant: "destructive",
      });
      return false;
    }
    
    if (!formData.license_no.trim()) {
      toast({
        title: "Error",
        description: "License number is required",
        variant: "destructive",
      });
      return false;
    }
    
    if (!formData.gst_no.trim()) {
      toast({
        title: "Error",
        description: "GST number is required",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.mandi_samiti_name.trim()) {
      toast({
        title: "Error",
        description: "Mandi Samiti name is required",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.address.trim()) {
      toast({
        title: "Error",
        description: "Address is required",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.phone.trim()) {
      toast({
        title: "Error",
        description: "Phone number is required",
        variant: "destructive",
      });
      return false;
    }
    
    return true;
  };

  const resetForm = () => {
    setFormData({
      name: '',
      license_no: '',
      gst_no: '',
      mandi_samiti_name: '',
      address: '',
      phone: ''
    });
  };

  const openEditDialog = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setFormData({
      name: supplier.name,
      license_no: supplier.license_no,
      gst_no: supplier.gst_no,
      mandi_samiti_name: supplier.mandi_samiti_name,
      address: supplier.address,
      phone: supplier.phone
    });
    setIsEditDialogOpen(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Loading state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Access denied
  if (!canManageSuppliers) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center text-red-600">Access Denied</CardTitle>
            <CardDescription className="text-center">
              Only administrators and supervisors can access supplier management.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Main render
  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Supplier Management</h1>
          <p className="text-muted-foreground">Manage suppliers and their information</p>
        </div>
        
        <div className="flex space-x-2">
          <Button 
            variant="outline" 
            onClick={fetchSuppliers}
            disabled={isLoading}
          >
            {isLoading ? 'Loading...' : 'Refresh'}
          </Button>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Supplier
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Supplier</DialogTitle>
                <DialogDescription>
                  Enter supplier information. All fields are required.
                </DialogDescription>
              </DialogHeader>
              
              <form onSubmit={handleCreateSupplier} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Supplier Name</Label>
                    <Input
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="license_no">License Number</Label>
                    <Input
                      id="license_no"
                      name="license_no"
                      value={formData.license_no}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="gst_no">GST Number</Label>
                    <Input
                      id="gst_no"
                      name="gst_no"
                      value={formData.gst_no}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="mandi_samiti_name">Mandi Samiti Name</Label>
                    <Input
                      id="mandi_samiti_name"
                      name="mandi_samiti_name"
                      value={formData.mandi_samiti_name}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <Label htmlFor="address">Address</Label>
                    <textarea
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      className="w-full p-2 border rounded-md"
                      rows={3}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isCreating}>
                    {isCreating ? 'Creating...' : 'Create Supplier'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search suppliers by name, license, or GST..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Suppliers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Suppliers</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Table data-suppliers-table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>License No</TableHead>
                  <TableHead>GST No</TableHead>
                  <TableHead>Mandi Samiti</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {safeSuppliers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No suppliers found. Click "Add Supplier" to create your first supplier.
                    </TableCell>
                  </TableRow>
                ) : (
                  safeSuppliers.map((supplier) => (
                    <TableRow 
                      key={supplier.supplier_id}
                      className={newlyCreatedSupplierId === supplier.supplier_id ? 'bg-green-50 border-green-200' : ''}
                    >
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {supplier.name}
                          {newlyCreatedSupplierId === supplier.supplier_id && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              New
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{supplier.license_no}</TableCell>
                      <TableCell>{supplier.gst_no}</TableCell>
                      <TableCell>{supplier.mandi_samiti_name}</TableCell>
                      <TableCell className="max-w-xs truncate" title={supplier.address}>
                        {supplier.address}
                      </TableCell>
                      <TableCell>{supplier.phone}</TableCell>
                      <TableCell>{new Date(supplier.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(supplier)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteSupplier(supplier.supplier_id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center mt-6">
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <span className="flex items-center px-4">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Supplier</DialogTitle>
            <DialogDescription>
              Update supplier information.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleUpdateSupplier} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-name">Supplier Name</Label>
                <Input
                  id="edit-name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-license_no">License Number</Label>
                <Input
                  id="edit-license_no"
                  name="license_no"
                  value={formData.license_no}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-gst_no">GST Number</Label>
                <Input
                  id="edit-gst_no"
                  name="gst_no"
                  value={formData.gst_no}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-mandi_samiti_name">Mandi Samiti Name</Label>
                <Input
                  id="edit-mandi_samiti_name"
                  name="mandi_samiti_name"
                  value={formData.mandi_samiti_name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="edit-address">Address</Label>
                <textarea
                  id="edit-address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  className="w-full p-2 border rounded-md"
                  rows={3}
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-phone">Phone Number</Label>
                <Input
                  id="edit-phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isUpdating}>
                {isUpdating ? 'Updating...' : 'Update Supplier'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
} 