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
import { useToast } from "@/hooks/use-toast";

interface CreateOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrderCreated: (order: any) => void;
}

interface ProductData {
  productName: string;
  quantity: string;
  pricePerTonne: string;
  qualityGrade: string;
}

export function CreateOrderModal({ open, onOpenChange, onOrderCreated }: CreateOrderModalProps) {
  const [supplierName, setSupplierName] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<Date>();
  const [products, setProducts] = useState<ProductData[]>([
    { productName: "", quantity: "", pricePerTonne: "", qualityGrade: "" }
  ]);
  const { toast } = useToast();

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

  const handleCreateOrder = () => {
    if (!supplierName || !expectedDeliveryDate || products.some(p => !p.productName || !p.quantity || !p.pricePerTonne)) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    const { totalQuantity, totalValue } = calculateTotals();
    
    const newOrder = {
      id: `ORD-${Date.now()}`,
      supplierName,
      expectedDeliveryDate: expectedDeliveryDate.toISOString(),
      numberOfProducts: products.length,
      totalQuantity,
      totalValue,
      status: "Pending",
      timestamp: new Date().toISOString(),
      products
    };

    onOrderCreated(newOrder);
    
    // Reset form
    setSupplierName("");
    setExpectedDeliveryDate(undefined);
    setProducts([{ productName: "", quantity: "", pricePerTonne: "", qualityGrade: "" }]);
    
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex justify-between items-center">
            Create New Order
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="supplierName">Supplier Name</Label>
              <Select value={supplierName} onValueChange={setSupplierName}>
                <SelectTrigger>
                  <SelectValue placeholder="Select or add supplier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Sample Supplier">Sample Supplier</SelectItem>
                  <SelectItem value="ABC Corp">ABC Corp</SelectItem>
                  <SelectItem value="XYZ Industries">XYZ Industries</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Expected Delivery Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !expectedDeliveryDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {expectedDeliveryDate ? format(expectedDeliveryDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={expectedDeliveryDate}
                    onSelect={setExpectedDeliveryDate}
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
                        <SelectItem value="Wheat">Wheat</SelectItem>
                        <SelectItem value="Rice">Rice</SelectItem>
                        <SelectItem value="Barley">Barley</SelectItem>
                        <SelectItem value="Corn">Corn</SelectItem>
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
            <Button onClick={handleCreateOrder}>
              Create Order
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}