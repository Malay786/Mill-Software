import React, { useState } from 'react';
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
} from '@/store/api/apiSlice';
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
  const [formData, setFormData] = useState<CreateProductRequest>({
    name: '',
    hsn_code: '',
  });

  // RTK Query hooks
  const { data: productsData, isLoading, error } = useGetProductsQuery({ 
    page: currentPage, 
    search: searchQuery 
  });
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();

  // Handle different possible response formats
  let products: Product[] = [];
  let totalCount = 0;

  console.log('📦 ProductManagement - Raw productsData:', productsData);
  console.log('📦 ProductManagement - productsData type:', typeof productsData);
  console.log('📦 ProductManagement - productsData keys:', productsData ? Object.keys(productsData) : 'null');

  if (productsData) {
    console.log('📦 ProductManagement - productsData.data:', productsData.data);
    console.log('📦 ProductManagement - productsData.data type:', typeof productsData.data);
    console.log('📦 ProductManagement - productsData.data keys:', productsData.data ? Object.keys(productsData.data) : 'null');
    
    // Backend returns: { success: true, data: { count: number, results: Product[] } }
    if (productsData.data && productsData.data.results) {
      console.log('📦 ProductManagement - Using data.results format');
      console.log('📦 ProductManagement - productsData.data.results:', productsData.data.results);
      console.log('📦 ProductManagement - productsData.data.count:', productsData.data.count);
      products = productsData.data.results || [];
      totalCount = productsData.data.count || 0;
    } else if (productsData.results && Array.isArray(productsData.results)) {
      console.log('📦 ProductManagement - Using results format');
      products = productsData.results;
      totalCount = productsData.count || 0;
    } else if (Array.isArray(productsData)) {
      console.log('📦 ProductManagement - Using direct array format');
      products = productsData;
      totalCount = productsData.length;
    } else {
      console.log('📦 ProductManagement - Unknown format, treating as empty');
      products = [];
      totalCount = 0;
    }
  } else {
    console.log('📦 ProductManagement - No productsData available');
  }

  console.log('📦 ProductManagement - Processed products:', products);
  console.log('📦 ProductManagement - Total count:', totalCount);
  console.log('📦 ProductManagement - Loading:', isLoading);
  console.log('📦 ProductManagement - Error:', error);
  console.log('📦 ProductManagement - Error details:', error ? JSON.stringify(error, null, 2) : 'No error');

  // Check if current user can manage products (ADMIN or SUPERVISOR)
  const canManageProducts = ['ADMIN', 'SUPERVISOR'].includes(currentUser?.role || '');
  
  console.log('👤 ProductManagement - Current user:', currentUser);
  console.log('👤 ProductManagement - Current user role:', currentUser?.role);
  console.log('👤 ProductManagement - Can manage products?', canManageProducts);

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
    console.log('📦 ProductManagement - Starting create product with data:', formData);
    console.log('📦 ProductManagement - Current user role:', currentUser?.role);
    console.log('📦 ProductManagement - Can manage products:', canManageProducts);
    
    // Validation
    if (!formData.name.trim()) {
      console.log('❌ Validation failed: Name is required');
      show({
        title: 'Error',
        description: 'Product name is required',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.hsn_code.trim()) {
      console.log('❌ Validation failed: HSN code is required');
      show({
        title: 'Error',
        description: 'HSN code is required',
        variant: 'destructive',
      });
      return;
    }

    console.log('✅ All validation passed, calling createProduct API');
    
    try {
      console.log('📦 ProductManagement - Calling createProduct mutation...');
      const result = await createProduct(formData).unwrap();
      console.log('📦 ProductManagement - Create product result:', result);
      console.log('📦 ProductManagement - Result type:', typeof result);
      console.log('📦 ProductManagement - Result keys:', Object.keys(result || {}));
      
      show({
        title: 'Success',
        description: 'Product created successfully',
        variant: 'success',
      });
      
      setIsCreateModalOpen(false);
      resetForm();
    } catch (error: unknown) {
      console.error('📦 ProductManagement - Create product error:', error);
      console.error('📦 ProductManagement - Error type:', typeof error);
      console.error('📦 ProductManagement - Error keys:', Object.keys(error || {}));
      console.error('📦 ProductManagement - Error data:', (error as any)?.data);
      console.error('📦 ProductManagement - Error status:', (error as any)?.status);
      console.error('📦 ProductManagement - Error message:', (error as any)?.message);
      
      // Handle standard error format: { success: false, error: { message: "...", details: {...} } }
      let errorMessage = 'Failed to create product';
      
      if ((error as any)?.data?.error?.message) {
        errorMessage = (error as any).data.error.message;
      } else if ((error as any)?.data?.message) {
        errorMessage = (error as any).data.message;
      } else if ((error as any)?.message) {
        errorMessage = (error as any).message;
      }
      
      show({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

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
                placeholder="Search by name or HSN code..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
              />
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