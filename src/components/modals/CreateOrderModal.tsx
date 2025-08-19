import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { X, Plus, Trash2, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast-redux";
import { useCreatePurchaseOrderMutation, useGetSuppliersDropdownQuery, useGetProductsDropdownQuery } from "@/store/api";

interface CreateOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrderCreated: (order: { po_id: string; po_no: string; supplier: string }) => void;
}

interface ProductData {
  productName: string;
  quantity: string;
  pricePerTonne: string;
  qualityGrade: string;
}

export function CreateOrderModal({ open, onOpenChange, onOrderCreated }: CreateOrderModalProps) {
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [poDate, setPoDate] = useState<Date>(new Date());
  const [deliveryDate, setDeliveryDate] = useState<Date>();
  const [products, setProducts] = useState<ProductData[]>([
    { productName: "", quantity: "", pricePerTonne: "", qualityGrade: "" }
  ]);
  const { show } = useToast();

  // RTK Query hooks
  const [createPurchaseOrder, { isLoading: isCreating }] = useCreatePurchaseOrderMutation();
  const { data: suppliersData } = useGetSuppliersDropdownQuery(undefined, {
    skip: !open
  });
  const { data: productsData } = useGetProductsDropdownQuery(undefined, {
    skip: !open
  });

  const suppliers = suppliersData?.data || [];
  const availableProducts = productsData?.data || [];

  const addProduct = () => {
    setProducts([...products, { productName: "", quantity: "", pricePerTonne: "", qualityGrade: "" }]);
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
      const price = parseFloat(product.pricePerTonne) || 0;
      return sum + (quantity * price);
    }, 0);

    return { totalQuantity, totalValue };
  };

  const handleCreateOrder = async () => {
    if (!selectedSupplier || !poNumber || !deliveryDate || products.some(p => !p.productName || !p.quantity || !p.pricePerTonne)) {
      show({
        title: "Validation Error",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    try {
      // Prepare order items for the purchase order
      const orderItems = products
        .filter(product => product.productName && product.quantity && product.pricePerTonne)
        .map(product => ({
          product: product.productName, // This should be a product ID
          quantity: parseFloat(product.quantity),
          rate: parseFloat(product.pricePerTonne)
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
        po_no: poNumber,
        supplier: selectedSupplier,
        po_date: poDate.toISOString().split('T')[0], // Format as YYYY-MM-DD
        delivery_date: deliveryDate.toISOString().split('T')[0], // Format as YYYY-MM-DD
        order_items: orderItems
      };

      console.log('📋 CreateOrderModal - Creating purchase order:', purchaseOrderData);
      console.log('📋 CreateOrderModal - Selected supplier:', selectedSupplier);
      console.log('📋 CreateOrderModal - Available suppliers:', suppliers);
      console.log('📋 CreateOrderModal - Available products:', availableProducts);
      
      await createPurchaseOrder(purchaseOrderData).unwrap();

      show({
        title: "Success",
        description: "Purchase order created successfully.",
        variant: "success"
      });

      onOrderCreated({ po_id: '', po_no: poNumber, supplier: selectedSupplier }); // Trigger refresh
      
      // Reset form
      setSelectedSupplier("");
      setPoNumber("");
      setPoDate(new Date());
      setDeliveryDate(undefined);
      setProducts([{ productName: "", quantity: "", pricePerTonne: "", qualityGrade: "" }]);
      
      onOpenChange(false);
    } catch (error: unknown) {
      console.error('📋 CreateOrderModal - Create order error:', error);
      console.error('📋 CreateOrderModal - Error type:', typeof error);
      console.error('📋 CreateOrderModal - Error keys:', Object.keys(error || {}));
      console.error('📋 CreateOrderModal - Error data:', error?.data);
      console.error('📋 CreateOrderModal - Error status:', error?.status);
      
      // Handle the specific error format from the backend
      let errorMessage = "Failed to create purchase order.";
      
      if (error?.data) {
        if (error.data.error && error.data.error.message) {
          errorMessage = error.data.error.message;
        } else if (error.data.message) {
          errorMessage = error.data.message;
        }
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      show({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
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
              <Label htmlFor="supplierName">Supplier</Label>
              <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                <SelectTrigger>
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((supplier) => (
                    <SelectItem key={supplier.supplier_id} value={supplier.supplier_id}>
                      {supplier.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="poNumber">PO Number</Label>
              <Input
                id="poNumber"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                placeholder="e.g., PO001"
              />
            </div>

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
              <Label>Delivery Date</Label>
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
                <div key={index} className="grid grid-cols-5 gap-4 items-end p-4 border border-border rounded-lg">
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
                    <Label>Quantity (Tonnes)</Label>
                    <Input
                      type="number"
                      value={product.quantity}
                      onChange={(e) => updateProduct(index, "quantity", e.target.value)}
                      placeholder="e.g., 100"
                    />
                  </div>

                  <div>
                    <Label>Price per Tonne</Label>
                    <Input
                      type="number"
                      value={product.pricePerTonne}
                      onChange={(e) => updateProduct(index, "pricePerTonne", e.target.value)}
                      placeholder="e.g., 2500"
                    />
                  </div>

                  <div>
                    <Label>Quality Grade</Label>
                    <Select 
                      value={product.qualityGrade} 
                      onValueChange={(value) => updateProduct(index, "qualityGrade", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select grade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A">Grade A</SelectItem>
                        <SelectItem value="B">Grade B</SelectItem>
                        <SelectItem value="C">Grade C</SelectItem>
                      </SelectContent>
                    </Select>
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
                  <span className="font-medium">{calculateTotals().totalQuantity} tonnes</span>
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