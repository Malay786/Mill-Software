import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast-redux';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { 
  setSelectedSupplier, 
  setNewlyCreatedSupplierId,
  setCreateModalOpen,
  setUpdateModalOpen,
  setDeleteModalOpen,
  clearNewlyCreatedSupplierId 
} from '@/store/slices/supplierSlice';
import { 
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  CreateSupplierRequest
} from '@/store/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Download, RefreshCw } from 'lucide-react';

export default function SupplierManagement() {
  const dispatch = useAppDispatch();
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  const { 
    selectedSupplier, 
    newlyCreatedSupplierId,
    isCreateModalOpen,
    isUpdateModalOpen,
    isDeleteModalOpen 
  } = useAppSelector((state) => state.suppliers);

  // Check if current user can manage suppliers (ADMIN or SUPERVISOR)
  const canManageSuppliers = ['ADMIN', 'SUPERVISOR'].includes(currentUser?.role || '');
  


  // Temporarily allow all users to access Supplier Management
  // TODO: Re-enable role-based access when needed
  // if (!canManageSuppliers) {
  //   return (
  //     <div className="p-4">
  //       <Card>
  //         <CardContent className="pt-6">
  //           <p className="text-red-500">Access denied. Only administrators and supervisors can manage suppliers.</p>
  //         </CardContent>
  //       </Card>
  //     </div>
  //   );
  // }

  // Local state for form data
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [isFetchingGST, setIsFetchingGST] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [formData, setFormData] = useState<CreateSupplierRequest>({
    name: '',
    license_no: '',
    gst_no: '',
    mandi_samiti_name: '',
    address: '',
    phone: '',
  });
  const [gstStatus, setGstStatus] = useState<string>('');

  // Debouncing effect for search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      // Only update debounced search if it has at least 3 characters or is empty
      if (searchQuery.length >= 3 || searchQuery.length === 0) {
        setDebouncedSearchQuery(searchQuery);
      }
    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // RTK Query hooks
  const { data: suppliersData, isLoading, error } = useGetSuppliersQuery({ 
    page: currentPage, 
    search: debouncedSearchQuery 
  });
  const [createSupplier, { isLoading: isCreating }] = useCreateSupplierMutation();
  const [updateSupplier, { isLoading: isUpdating }] = useUpdateSupplierMutation();
  const [deleteSupplier, { isLoading: isDeleting }] = useDeleteSupplierMutation();



  const suppliers = suppliersData?.data?.results || [];
  const totalCount = suppliersData?.data?.count || 0;
  const totalPages = Math.ceil(totalCount / 20);

  // Handle search
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  // Handle form input changes
  const handleInputChange = (field: keyof CreateSupplierRequest, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Fetch address from GST API
  const fetchAddressFromGST = async () => {
    const gstNo = formData.gst_no?.trim();
    
    if (!gstNo) {
      show({
        title: 'Error',
        description: 'Please enter a GST number first',
        variant: 'destructive',
      });
      return;
    }

    // Basic GST number validation (15 characters)
    if (gstNo.length !== 15) {
      show({
        title: 'Error',
        description: 'GST number should be 15 characters',
        variant: 'destructive',
      });
      return;
    }

    setIsFetchingGST(true);
    
    try {
      const apiKey = import.meta.env.VITE_GST_API_KEY;
      const response = await fetch(`https://sheet.gstincheck.co.in/check/${apiKey}/${gstNo}`);
      const data = await response.json();

      if (data.flag && data.data) {
        const gstData = data.data;
        
        // Extract address - first check for direct adr string, then fall back to addr object
        if (gstData.pradr) {
          let fullAddress = '';
          
          // Use direct adr string if available
          if (gstData.pradr.adr) {
            fullAddress = gstData.pradr.adr;
          } 
          // Otherwise build from addr object
          else if (gstData.pradr.addr) {
            const addr = gstData.pradr.addr;
            const addressParts = [];
            
            if (addr.flno) addressParts.push(addr.flno);
            if (addr.bno) addressParts.push(addr.bno);
            if (addr.bnm) addressParts.push(addr.bnm);
            if (addr.st) addressParts.push(addr.st);
            if (addr.loc) addressParts.push(addr.loc);
            if (addr.city && addr.city.trim()) addressParts.push(addr.city);
            if (addr.dst) addressParts.push(addr.dst);
            if (addr.stcd) addressParts.push(addr.stcd);
            if (addr.pncd) addressParts.push(addr.pncd);
            
            fullAddress = addressParts.filter(Boolean).join(', ');
          }
          
          if (fullAddress) {
            // Update form with fetched data including trade name
            const tradeName = gstData.tradeNam || '';
            const status = gstData.sts || 'Unknown';

            setFormData(prev => ({
              ...prev,
              address: fullAddress,
              name: tradeName || prev.name // Use trade name if available
            }));

            // Store GST status for display
            setGstStatus(status);

            show({
              title: 'Success',
              description: `Data fetched successfully from GST`,
              variant: 'success',
            });
          } else {
            show({
              title: 'Warning',
              description: 'No address found in GST data',
              variant: 'destructive',
            });
          }
        } else {
          show({
            title: 'Warning',
            description: 'No address found in GST data',
            variant: 'destructive',
          });
        }
      } else {
        show({
          title: 'Error',
          description: data.message || 'Invalid GST number or GST not found',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error fetching GST data:', error);
      show({
        title: 'Error',
        description: 'Failed to fetch GST data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsFetchingGST(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      license_no: '',
      gst_no: '',
      mandi_samiti_name: '',
      address: '',
      phone: '',
    });
    setGstStatus('');
  };

  // Create supplier
  const handleCreateSupplier = async () => {
    console.log('🏭 SupplierManagement - Starting create supplier with data:', formData);
    
    try {
      console.log('🏭 SupplierManagement - Calling createSupplier mutation...');
      const result = await createSupplier(formData).unwrap();
      console.log('🏭 SupplierManagement - Create supplier result:', result);
      console.log('🏭 SupplierManagement - Result type:', typeof result);
      console.log('🏭 SupplierManagement - Result keys:', Object.keys(result || {}));
      
      if (result.success) {
        show({
          title: 'Success',
          description: 'Supplier created successfully!',
          variant: 'success',
        });
        
        dispatch(setNewlyCreatedSupplierId(result.data?.supplier_id || null));
        dispatch(setCreateModalOpen(false));
        resetForm();
        
        // Clear highlight after 3 seconds
        setTimeout(() => {
          dispatch(clearNewlyCreatedSupplierId());
        }, 3000);
      }
    } catch (error: any) {
      console.error('🏭 SupplierManagement - Create supplier error:', error);
      
      // Handle standard error format: { success: false, error: { message: "...", details: {...} } }
      let errorMessage = 'Failed to create supplier';
      
      if (error?.data?.error?.message) {
        errorMessage = error.data.error.message;
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      show({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  // Update supplier
  const handleUpdateSupplier = async () => {
    if (!selectedSupplier) return;
    
    // Check if any changes were made
    const hasChanges = 
      formData.name !== selectedSupplier.name ||
      formData.license_no !== selectedSupplier.license_no ||
      formData.gst_no !== selectedSupplier.gst_no ||
      formData.mandi_samiti_name !== selectedSupplier.mandi_samiti_name ||
      formData.address !== selectedSupplier.address ||
      formData.phone !== selectedSupplier.phone;
    
    console.log('🏭 SupplierManagement - Update supplier change detection:');
    console.log('🏭 SupplierManagement - Original data:', selectedSupplier);
    console.log('🏭 SupplierManagement - Form data:', formData);
    console.log('🏭 SupplierManagement - Has changes:', hasChanges);
    
    // If no changes, show success message without making API call
    if (!hasChanges) {
      console.log('🏭 SupplierManagement - No changes detected, skipping API call');
      show({
        title: 'Success',
        description: 'Supplier updated successfully!',
        variant: 'success',
      });
      
      dispatch(setSelectedSupplier(null));
      dispatch(setUpdateModalOpen(false));
      resetForm();
      return;
    }
    
    // If changes were made, proceed with API call
    console.log('🏭 SupplierManagement - Changes detected, making API call');
    try {
      const result = await updateSupplier({ 
        id: selectedSupplier.supplier_id, 
        data: formData 
      }).unwrap();
      
      if (result.success) {
        show({
          title: 'Success',
          description: result.message || 'Supplier updated successfully!',
          variant: 'success',
        });
        
        dispatch(setSelectedSupplier(null));
        dispatch(setUpdateModalOpen(false));
        resetForm();
      }
    } catch (error: any) {
      console.error('🏭 SupplierManagement - Update supplier error:', error);
      
      // Handle standard error format: { success: false, error: { message: "...", details: {...} } }
      let errorMessage = 'Failed to update supplier';
      
      if (error?.data?.error?.message) {
        errorMessage = error.data.error.message;
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      show({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  // Delete supplier
  const handleDeleteSupplier = async () => {
    if (!selectedSupplier) return;
    
    try {
      const result = await deleteSupplier(selectedSupplier.supplier_id).unwrap();
      
      // Handle 204 No Content response (no response body)
      if (result === null || result === undefined) {
        show({
          title: 'Success',
          description: `Supplier "${selectedSupplier.name}" deleted successfully!`,
          variant: 'success',
        });
        
        dispatch(setSelectedSupplier(null));
        dispatch(setDeleteModalOpen(false));
        return;
      }
      
      // Handle response with body
      if (result && result.success) {
        show({
          title: 'Success',
          description: result.message || `Supplier "${selectedSupplier.name}" deleted successfully!`,
          variant: 'success',
        });
        
        dispatch(setSelectedSupplier(null));
        dispatch(setDeleteModalOpen(false));
      }
    } catch (error: any) {
      console.error('🏭 SupplierManagement - Delete supplier error:', error);
      
      // Handle standard error format: { success: false, error: { message: "...", details: {...} } }
      let errorMessage = 'Failed to delete supplier';
      
      if (error?.data?.error?.message) {
        errorMessage = error.data.error.message;
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      show({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  // Open edit modal
  const openEditModal = (supplier: any) => {
    dispatch(setSelectedSupplier(supplier));
    setFormData({
      name: supplier.name,
      license_no: supplier.license_no,
      gst_no: supplier.gst_no,
      mandi_samiti_name: supplier.mandi_samiti_name,
      address: supplier.address,
      phone: supplier.phone,
    });
    dispatch(setUpdateModalOpen(true));
  };

  // Open delete modal
  const openDeleteModal = (supplier: any) => {
    dispatch(setSelectedSupplier(supplier));
    dispatch(setDeleteModalOpen(true));
  };

  // Handle Excel export
  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        show({
          title: 'Error',
          description: 'Authentication required. Please login again.',
          variant: 'destructive',
        });
        return;
      }

      const response = await fetch(`${apiUrl}/suppliers/export-excel/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          show({
            title: 'Error',
            description: 'Authentication failed. Please login again.',
            variant: 'destructive',
          });
          return;
        }
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData?.message || errorData?.detail || 'Failed to export suppliers data';
        show({
          title: 'Error',
          description: errorMessage,
          variant: 'destructive',
        });
        return;
      }

      // Get the blob from the response
      const blob = await response.blob();
      
      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'suppliers_master_list.xlsx';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      show({
        title: 'Success',
        description: 'Suppliers data exported successfully',
        variant: 'success',
      });
    } catch (error: any) {
      console.error('Export error:', error);
      show({
        title: 'Error',
        description: 'Failed to export suppliers data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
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
            <p className="text-red-500">Error loading suppliers: {error.toString()}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Access control - only ADMIN and SUPERVISOR can manage suppliers
  // if (!canManageSuppliers) {
  //   return (
  //     <div className="p-4">
  //       <Card>
  //         <CardContent className="pt-6">
  //           <p className="text-red-500">Access denied. Only administrators and supervisors can manage suppliers.</p>
  //         </CardContent>
  //       </Card>
  //     </div>
  //   );
  // }

  return (
    <div className="p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Supplier Management</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExportExcel}
            disabled={isExporting}
          >
            {isExporting ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export to Excel
              </>
            )}
          </Button>
          <Button onClick={() => dispatch(setCreateModalOpen(true))}>
            Add New Supplier
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="search">Search Suppliers</Label>
              <Input
                id="search"
                placeholder="Search by name, license, or GST number... (min 3 chars)"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className={searchQuery.length > 0 && searchQuery.length < 3 ? "border-yellow-500" : ""}
              />
              {searchQuery.length > 0 && searchQuery.length < 3 && (
                <p className="text-xs text-yellow-600 mt-1">Type at least 3 characters to search</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Suppliers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Suppliers ({totalCount})</CardTitle>
          <CardDescription>
            Manage your suppliers and their information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>License No</TableHead>
                <TableHead>GST No</TableHead>
                <TableHead>Mandi Samiti</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suppliers.map((supplier) => (
                <TableRow 
                  key={supplier.supplier_id}
                  className={newlyCreatedSupplierId === supplier.supplier_id ? 'bg-green-50 border-green-200' : ''}
                >
                  <TableCell className="font-medium">{supplier.name}</TableCell>
                  <TableCell>{supplier.license_no}</TableCell>
                  <TableCell>{supplier.gst_no}</TableCell>
                  <TableCell>{supplier.mandi_samiti_name}</TableCell>
                  <TableCell className="max-w-xs truncate" title={supplier.address}>
                    {supplier.address}
                  </TableCell>
                  <TableCell>{supplier.phone}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(supplier)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => openDeleteModal(supplier)}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="flex items-center px-4">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Supplier Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={(open) => dispatch(setCreateModalOpen(open))}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Supplier</DialogTitle>
            <DialogDescription>
              Enter the supplier information below
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* GST Number at the top */}
            <div className="col-span-2">
              <Label htmlFor="gst_no">GST Number *</Label>
              <div className="flex gap-2">
                <Input
                  id="gst_no"
                  value={formData.gst_no}
                  onChange={(e) => handleInputChange('gst_no', e.target.value)}
                  placeholder="Enter GST number"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={fetchAddressFromGST}
                  disabled={isFetchingGST || !formData.gst_no}
                >
                  {isFetchingGST ? 'Fetching...' : 'Fetch Details from GST'}
                </Button>
              </div>
            </div>

            {/* Other fields in grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">
                  Name *
                  {gstStatus && (
                    <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                      gstStatus === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {gstStatus}
                    </span>
                  )}
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Supplier name (auto-filled from GST)"
                />
              </div>
              <div>
                <Label htmlFor="license_no">License Number *</Label>
                <Input
                  id="license_no"
                  value={formData.license_no}
                  onChange={(e) => handleInputChange('license_no', e.target.value)}
                  placeholder="License number"
                />
              </div>
              <div>
                <Label htmlFor="mandi_samiti_name">Mandi Samiti Name *</Label>
                <Input
                  id="mandi_samiti_name"
                  value={formData.mandi_samiti_name}
                  onChange={(e) => handleInputChange('mandi_samiti_name', e.target.value)}
                  placeholder="Mandi samiti name"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="Phone number"
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="address">Address *</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  placeholder="Complete address (auto-filled from GST)"
                  rows={3}
                />
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => {
                dispatch(setCreateModalOpen(false));
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateSupplier} disabled={isCreating}>
              {isCreating ? 'Creating...' : 'Create Supplier'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Supplier Modal */}
      <Dialog open={isUpdateModalOpen} onOpenChange={(open) => dispatch(setUpdateModalOpen(open))}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Update Supplier</DialogTitle>
            <DialogDescription>
              Update the supplier information below
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="update-name">Name *</Label>
              <Input
                id="update-name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Supplier name"
              />
            </div>
            <div>
              <Label htmlFor="update-license_no">License Number *</Label>
              <Input
                id="update-license_no"
                value={formData.license_no}
                onChange={(e) => handleInputChange('license_no', e.target.value)}
                placeholder="License number"
              />
            </div>
            <div>
              <Label htmlFor="update-gst_no">GST Number *</Label>
              <div className="space-y-2">
                <Input
                  id="update-gst_no"
                  value={formData.gst_no}
                  onChange={(e) => handleInputChange('gst_no', e.target.value)}
                  placeholder="GST number"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={fetchAddressFromGST}
                  disabled={isFetchingGST || !formData.gst_no}
                  className="w-full"
                >
                  {isFetchingGST ? 'Fetching...' : 'Fetch Details from GST'}
                </Button>
              </div>
            </div>
            <div>
              <Label htmlFor="update-mandi_samiti_name">Mandi Samiti Name *</Label>
              <Input
                id="update-mandi_samiti_name"
                value={formData.mandi_samiti_name}
                onChange={(e) => handleInputChange('mandi_samiti_name', e.target.value)}
                placeholder="Mandi samiti name"
              />
            </div>
            <div className="col-span-2">
              <Label htmlFor="update-address">Address *</Label>
              <Textarea
                id="update-address"
                value={formData.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
                placeholder="Complete address"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="update-phone">Phone Number *</Label>
              <Input
                id="update-phone"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="Phone number"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => {
                dispatch(setUpdateModalOpen(false));
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateSupplier} disabled={isUpdating}>
              {isUpdating ? 'Updating...' : 'Update Supplier'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={(open) => dispatch(setDeleteModalOpen(open))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Supplier</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedSupplier?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => dispatch(setDeleteModalOpen(false))}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteSupplier}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
} 