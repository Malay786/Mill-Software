import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast-redux';
import { useAppSelector } from '@/store/hooks';
import { 
  useGetProductsQuery, 
  useCreateProductMutation, 
  useUpdateProductMutation, 
  useDeleteProductMutation,
  CreateProductRequest, 
  Product 
} from '@/store/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function ProductManagement() {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  // Local state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [formData, setFormData] = useState<CreateProductRequest>({
    name: '',
    hsn_code: '',
  });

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
  const { data: productsData, isLoading, error } = useGetProductsQuery({ 
    page: currentPage, 
    search: debouncedSearchQuery 
  });
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();

  // Handle different possible response formats
  let products: Product[] = [];
  let totalCount = 0;

  if (productsData) {
    
    
    // Backend returns: { success: true, data: { count: number, results: Product[] } }
    if (productsData.data && productsData.data.results) {
      
      products = productsData.data.results || [];
      totalCount = productsData.data.count || 0;
    } else if (productsData.results && Array.isArray(productsData.results)) {
      
      products = productsData.results;
      totalCount = productsData.count || 0;
    } else if (Array.isArray(productsData)) {
      
      products = productsData;
      totalCount = productsData.length;
    } else {
      
      products = [];
      totalCount = 0;
    }
  } else {
    
  }



  // Check if current user can manage products (ADMIN or SUPERVISOR)
  const canManageProducts = ['ADMIN', 'SUPERVISOR'].includes(currentUser?.role || '');
  

  // Temporarily allow all users to access Product Management
  // TODO: Re-enable role-based access when needed
  if (!canManageProducts) {
    console.log('📦 ProductManagement - Access denied, but allowing for testing');
    // return (
    //   <div className="p-4">
    //     <Card>
    //       <CardContent className="pt-6">
    //         <p className="text-red-500">Access denied. Only administrators and supervisors can manage products.</p>
    //       </CardContent>
    //     </Card>
    //   </div>
    // );
  }

  // Handle form input changes
  const handleInputChange = (field: keyof CreateProductRequest, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      hsn_code: '',
    });
  };

  // Handle create product
  const handleCreateProduct = async () => {
    console.log('🚀 handleCreateProduct - Function started');
    console.log('📝 Form data:', formData);
    
    // Validation
    if (!formData.name.trim()) {
      console.log('❌ Validation failed: Name is empty');
      show({
        title: 'Error',
        description: 'Product name is required',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.hsn_code.trim()) {
      console.log('❌ Validation failed: HSN code is empty');
      show({
        title: 'Error',
        description: 'HSN code is required',
        variant: 'destructive',
      });
      return;
    }
    
    console.log('✅ Validation passed - proceeding with API call');
    
    try {
      console.log('📡 Calling createProduct API...');
      const result = await createProduct(formData).unwrap();
      console.log('🎉 API call successful!');
      console.log('📦 Result:', result);
      
      show({
        title: 'Success',
        description: 'Product created successfully',
        variant: 'success',
      });
      
      console.log('🔒 Closing modal and resetting form...');
      setIsCreateModalOpen(false);
      resetForm();
      console.log('✅ handleCreateProduct - Function completed successfully');
    } catch (error: unknown) {
      console.error('💥 handleCreateProduct - Error occurred:', error);
      
      // Handle standard error format: { success: false, error: { message: "...", details: {...} } }
      let errorMessage = 'Failed to create product';

      console.log('💥 Error object:', error);
      console.log('💥 Error data:', (error as any)?.data);
      console.log('💥 Error details:', (error as any)?.data?.error?.details);

      // Check for field-specific errors first (like "name already exists")
      if ((error as any)?.data?.error?.details?.name?.[0]) {
        errorMessage = (error as any).data.error.details.name[0];
      } else if ((error as any)?.data?.error?.details?.hsn_code?.[0]) {
        errorMessage = (error as any).data.error.details.hsn_code[0];
      } else if ((error as any)?.data?.error?.message) {
        errorMessage = (error as any).data.error.message;
      } else if ((error as any)?.data?.message) {
        errorMessage = (error as any).data.message;
      } else if ((error as any)?.message) {
        errorMessage = (error as any).message;
      }
      
      console.log('📢 Showing error toast:', errorMessage);
      show({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };
  console.log('👤 ProductManagement - out of handle create product');

  // Handle update product
  const handleUpdateProduct = async () => {
    if (!selectedProduct) return;
    
    try {
      const result = await updateProduct({
        id: selectedProduct.product_id,
        data: formData
      }).unwrap();
      
      console.log('📦 ProductManagement - Update product result:', result);
      
      show({
        title: 'Success',
        description: 'Product updated successfully',
        variant: 'success',
      });
      
      setIsUpdateModalOpen(false);
      setSelectedProduct(null);
      resetForm();
    } catch (error: any) {
      console.error('📦 ProductManagement - Update product error:', error);
      
      // Handle standard error format: { success: false, error: { message: "...", details: {...} } }
      let errorMessage = 'Failed to update product';
      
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

  // Handle delete product
  const handleDeleteProduct = async () => {
    if (!selectedProduct) return;
    
    try {
      await deleteProduct(selectedProduct.product_id).unwrap();
      
      show({
        title: 'Success',
        description: 'Product deleted successfully',
        variant: 'success',
      });
      
      setIsDeleteModalOpen(false);
      setSelectedProduct(null);
    } catch (error: any) {
      console.error('📦 ProductManagement - Delete product error:', error);
      
      // Handle standard error format: { success: false, error: { message: "...", details: {...} } }
      let errorMessage = 'Failed to delete product';
      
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

  // Open update modal
  const openUpdateModal = (product: Product) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      hsn_code: product.hsn_code,
    });
    setIsUpdateModalOpen(true);
  };

  // Open delete modal
  const openDeleteModal = (product: Product) => {
    setSelectedProduct(product);
    setIsDeleteModalOpen(true);
  };

  // Handle search
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  // Calculate total pages
  const totalPages = Math.ceil(totalCount / 20);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="p-4 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Product Management</h1>
          <p className="text-muted-foreground">Manage products and HSN codes</p>
          <p className="text-sm text-muted-foreground">
            Current User: {currentUser?.name} ({currentUser?.role}) - 
            Can Manage: {canManageProducts ? 'Yes' : 'No'}
          </p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          Add Product
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="search">Search Products</Label>
              <Input
                id="search"
                placeholder="Search by name or HSN code... (min 3 chars)"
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

      {/* Products Table */}
      <Card>
        <CardHeader>
          <CardTitle>Products ({totalCount})</CardTitle>
          <CardDescription>
            Manage your product catalog with HSN codes
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="text-red-500 p-4">
              Error loading products: {JSON.stringify(error)}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">No products found</p>
              <p className="text-sm text-muted-foreground">
                Get started by creating your first product using the "Add Product" button above.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product Name</TableHead>
                  <TableHead>HSN Code</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.product_id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.hsn_code}</TableCell>
                    <TableCell>
                      {new Date(product.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {new Date(product.updated_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openUpdateModal(product)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => openDeleteModal(product)}
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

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

      {/* Create Product Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Product</DialogTitle>
            <DialogDescription>
              Create a new product with name and HSN code
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="create-name">Product Name</Label>
              <Input
                id="create-name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter product name"
              />
            </div>
            <div>
              <Label htmlFor="create-hsn">HSN Code</Label>
              <Input
                id="create-hsn"
                value={formData.hsn_code}
                onChange={(e) => handleInputChange('hsn_code', e.target.value)}
                placeholder="Enter HSN code"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateModalOpen(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateProduct} disabled={isCreating}>
                {isCreating ? 'Creating...' : 'Create Product'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Product Modal */}
      <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Product</DialogTitle>
            <DialogDescription>
              Update product information
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="update-name">Product Name</Label>
              <Input
                id="update-name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter product name"
              />
            </div>
            <div>
              <Label htmlFor="update-hsn">HSN Code</Label>
              <Input
                id="update-hsn"
                value={formData.hsn_code}
                onChange={(e) => handleInputChange('hsn_code', e.target.value)}
                placeholder="Enter HSN code"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsUpdateModalOpen(false);
                  setSelectedProduct(null);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdateProduct} disabled={isUpdating}>
                {isUpdating ? 'Updating...' : 'Update Product'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Product Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedProduct?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteModalOpen(false);
                setSelectedProduct(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteProduct}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Product'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
} 