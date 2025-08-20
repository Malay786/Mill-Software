import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { X, Plus, Trash2, CalendarIcon, Search } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast-redux";
import { useCreatePurchaseOrderMutation, useGetSuppliersQuery, useGetProductsDropdownQuery } from "@/store/api";
import { useGetSupplierByGSTQuery } from "@/store/api/apiSlice";

interface CreateOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrderCreated: (order: { po_id: string; po_no: string; supplier: string }) => void;
}

interface ProductData {
  productName: string;
  quantity: string;
  pricePerQuintal: string;
}

export function CreateOrderModal({ open, onOpenChange, onOrderCreated }: CreateOrderModalProps) {
  const [gstNumber, setGstNumber] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [poDate, setPoDate] = useState<Date>(new Date());
  const [deliveryDate, setDeliveryDate] = useState<Date>();
  const [products, setProducts] = useState<ProductData[]>([
    { productName: "", quantity: "", pricePerQuintal: "" }
  ]);
  const { show } = useToast();

  // RTK Query hooks
  const [createPurchaseOrder, { isLoading: isCreating }] = useCreatePurchaseOrderMutation();
  const { data: suppliersSearchData } = useGetSuppliersQuery({ page: 1, search: gstNumber }, {
    skip: !open || !gstNumber?.trim()
  });
  const { data: productsData } = useGetProductsDropdownQuery(undefined, {
    skip: !open
  });
  const { data: supplierByGstData, refetch: refetchSupplierByGST, isLoading: isLoadingSupplier } = useGetSupplierByGSTQuery(gstNumber, {
    skip: !open || !gstNumber?.trim()
  });

  const availableProducts = productsData?.data || [];

  const handleGetSupplierByGST = async () => {
    if (!gstNumber?.trim()) {
      show({
        title: "Validation Error",
        description: "Please enter a GST number first.",
        variant: "destructive"
      });
      return;
    }

    try {
      const result = await refetchSupplierByGST();
      console.log("result", result);
      if (result.data?.success && result.data.data) {
        setSupplierName(result.data.data.name);
        show({
          title: "Success",
          description: `Supplier found: ${result.data.data.name}`,
          variant: "success"
        });
      } else {
        setSupplierName("");
        show({
          title: "Not Found",
          description: `No supplier found with GST: ${gstNumber}`,
          variant: "destructive"
        });
      }
    } catch (error) {
      setSupplierName("");
      show({
        title: "Error",
        description: "Failed to fetch supplier information.",
        variant: "destructive"
      });
    }
  };

  const addProduct = () => {
    setProducts([...products, { productName: "", quantity: "", pricePerQuintal: "" }]);
  };

  const removeProduct = (index: number) => {
    if (products.length > 1) {
      setProducts(products.filter((_, i) => i !== index));
    }
  };

  const updateProduct = (index: number, field: keyof ProductData, value: string) => {
    const updated = [...products];
    updated[index][field] = value;
    setProducts(updated);
  };

  const calculateTotals = () => {
    const totalQuantity = products.reduce((sum, product) => {
      return sum + (parseFloat(product.quantity) || 0);
    }, 0);

    const totalValue = products.reduce((sum, product) => {
      const quantity = parseFloat(product.quantity) || 0;
      const price = parseFloat(product.pricePerQuintal) || 0;
      return sum + (quantity * price);
    }, 0);

    return { totalQuantity, totalValue };
  };

  const handleCreateOrder = async () => {
    if (!gstNumber || !supplierName || products.some(p => !p.productName || !p.quantity || !p.pricePerQuintal)) {
      show({
        title: "Validation Error",
        description: "Please fill in all required fields including supplier information.",
        variant: "destructive"
      });
      return;
    }

    // Validate delivery date if provided
    if (deliveryDate && deliveryDate < poDate) {
      show({
        title: "Validation Error",
        description: "Delivery date cannot be before PO date.",
        variant: "destructive"
      });
      return;
    }

    try {
      // Use supplier data from GST query if available
      let matchingSupplier: any = null;
      if (supplierByGstData?.success && supplierByGstData.data) {
        matchingSupplier = supplierByGstData.data;
      } else {
        // Fallback to searching through suppliers list
        const suppliersList = suppliersSearchData?.data?.results || [];
        matchingSupplier = suppliersList.find((s: any) => (s.gst_no || '').trim().toUpperCase() === gstNumber.trim().toUpperCase());
      }
      
      if (!matchingSupplier) {
        show({
          title: "Supplier Not Found",
          description: `No supplier found with GST: ${gstNumber}`,
          variant: "destructive"
        });
        return;
      }

      // Prepare order items for the purchase order
      const orderItems = products
        .filter(product => product.productName && product.quantity && product.pricePerQuintal)
        .map(product => ({
          product: product.productName, // This should be a product ID
          quantity: parseFloat(product.quantity),
          rate: parseFloat(product.pricePerQuintal)
        }));

      if (orderItems.length === 0) {
        show({
          title: "Validation Error",
          description: "Please add at least one product.",
          variant: "destructive"
        });
        return;
      }

      const purchaseOrderData = {
        supplier: matchingSupplier.supplier_id,
        po_date: poDate.toISOString().split('T')[0], // Format as YYYY-MM-DD
        ...(deliveryDate && { delivery_date: deliveryDate.toISOString().split('T')[0] }), // Only include if provided
        order_items: orderItems
      };

      console.log('📋 CreateOrderModal - Creating purchase order:', purchaseOrderData);
      console.log('📋 CreateOrderModal - GST entered:', gstNumber);
      console.log('📋 CreateOrderModal - Available products:', availableProducts);
      
      const response = await createPurchaseOrder(purchaseOrderData).unwrap();

      show({
        title: "Success",
        description: "Purchase order created successfully.",
        variant: "success"
      });

      // Use API response to notify parent
      const created = (response as any)?.data;
      onOrderCreated({ po_id: created?.po_id || '', po_no: created?.po_no || '', supplier: created?.supplier || matchingSupplier.supplier_id });
      
      // Reset form
      setGstNumber("");
      setSupplierName("");
      setPoDate(new Date());
      setDeliveryDate(undefined);
      setProducts([{ productName: "", quantity: "", pricePerQuintal: "" }]);
      
      onOpenChange(false);
    } catch (error: unknown) {
      // Normalize RTK Query error or generic error
      type FetchBaseQueryError = { status?: number | string; data?: any };
      const isFetchBaseQueryError = (e: unknown): e is FetchBaseQueryError =>
        typeof e === 'object' && e !== null && ('status' in e || 'data' in e);

      let errorMessage = 'Failed to create purchase order.';
      if (isFetchBaseQueryError(error)) {
        const backendData = (error.data ?? {}) as any;
        if (backendData?.error?.message) {
          errorMessage = backendData.error.message;
        } else if (backendData?.message) {
          errorMessage = backendData.message;
        }
      } else if (error instanceof Error && error.message) {
        errorMessage = error.message;
      }

      console.error('📋 CreateOrderModal - Create order error:', error);
      show({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Order</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="gstNumber">Supplier GST Number</Label>
              <div className="flex gap-2">
                <Input
                  id="gstNumber"
                  value={gstNumber}
                  onChange={(e) => {
                    setGstNumber(e.target.value);
                    setSupplierName(""); // Clear supplier name when GST changes
                  }}
                  placeholder="e.g., 22AAAAA0000A1Z5"
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={handleGetSupplierByGST}
                  disabled={!gstNumber?.trim() || isLoadingSupplier}
                >
                  {isLoadingSupplier ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div>
              <Label htmlFor="supplierName">Supplier Name</Label>
              <Input
                id="supplierName"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder={supplierName ? "Supplier name" : "Click 'Get' button to fetch supplier"}
                readOnly
                className={supplierName ? "bg-green-50 border-green-200" : ""}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>PO Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !poDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {poDate ? format(poDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={poDate}
                    onSelect={setPoDate}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <Label>Delivery Date (Optional)</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !deliveryDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {deliveryDate ? format(deliveryDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={deliveryDate}
                    onSelect={setDeliveryDate}
                    disabled={(date) => date < poDate} // Disable dates before PO date
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <Label className="text-base font-medium">Products</Label>
              <Button size="sm" onClick={addProduct}>
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </div>

            <div className="space-y-4">
              {products.map((product, index) => (
                <div key={index} className="grid grid-cols-4 gap-4 items-end p-4 border border-border rounded-lg">
                  <div>
                    <Label>Product Name</Label>
                    <Select 
                      value={product.productName} 
                      onValueChange={(value) => updateProduct(index, "productName", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableProducts.map((productItem) => (
                          <SelectItem key={productItem.product_id} value={productItem.product_id}>
                            {productItem.name} (HSN: {productItem.hsn_code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Quantity (Quintals)</Label>
                    <Input
                      type="number"
                      value={product.quantity}
                      onChange={(e) => updateProduct(index, "quantity", e.target.value)}
                      placeholder="e.g., 100"
                    />
                  </div>

                  <div>
                    <Label>Price per Quintal</Label>
                    <Input
                      type="number"
                      value={product.pricePerQuintal}
                      onChange={(e) => updateProduct(index, "pricePerQuintal", e.target.value)}
                      placeholder="e.g., 2500"
                    />
                  </div>

                  <div>
                    {products.length > 1 && (
                      <Button variant="destructive" size="sm" onClick={() => removeProduct(index)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {products.length > 0 && (
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold mb-2">Order Summary</h4>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Total Products: </span>
                  <span className="font-medium">{products.length}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Total Quantity: </span>
                  <span className="font-medium">{calculateTotals().totalQuantity} quintals</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Total Value: </span>
                  <span className="font-medium">₹{calculateTotals().totalValue.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateOrder} disabled={isCreating}>
              {isCreating ? 'Creating...' : 'Create Order'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}