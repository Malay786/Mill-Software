import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateWeightBridgeEntryMutation, useGetSuppliersDropdownQuery } from '../store/api';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { 
  ArrowLeft, 
  Save, 
  Truck, 
  Scale, 
  Package, 
  FileText,
  Calendar,
  User
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface WeightBridgeEntryForm {
  vehicle_no: string;
  gross_weight: string;
  supplier_id: string;
  entry_time: string;
  bill_weight: string;
  bill_amount: string;
  bag_quantity: string;
  rate: string;
  po_no: string;
  bill_no: string;
}

const AddWeightBridgeEntry: React.FC = () => {
  const navigate = useNavigate();
  const [createEntry, { isLoading: isCreating }] = useCreateWeightBridgeEntryMutation();
  const { data: suppliersData, isLoading: isLoadingSuppliers } = useGetSuppliersDropdownQuery();

  // Form state
  const [formData, setFormData] = useState<WeightBridgeEntryForm>({
    vehicle_no: '',
    gross_weight: '',
    supplier_id: '',
    entry_time: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    bill_weight: '',
    bill_amount: '',
    bag_quantity: '0',
    rate: '',
    po_no: '',
    bill_no: ''
  });

  // Validation state
  const [errors, setErrors] = useState<Partial<WeightBridgeEntryForm>>({});

  // Handle form field changes
  const handleInputChange = (field: keyof WeightBridgeEntryForm, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Partial<WeightBridgeEntryForm> = {};

    // Required field validations
    if (!formData.vehicle_no.trim()) {
      newErrors.vehicle_no = 'Vehicle number is required';
    } else if (formData.vehicle_no.length > 20) {
      newErrors.vehicle_no = 'Vehicle number must be 20 characters or less';
    }

    if (!formData.gross_weight.trim()) {
      newErrors.gross_weight = 'Gross weight is required';
    } else {
      const grossWeight = parseFloat(formData.gross_weight);
      if (isNaN(grossWeight) || grossWeight < 0) {
        newErrors.gross_weight = 'Gross weight must be a positive number';
      }
    }

    if (!formData.supplier_id) {
      newErrors.supplier_id = 'Supplier is required';
    }

    if (!formData.entry_time) {
      newErrors.entry_time = 'Entry time is required';
    }

    // Optional field validations
    if (formData.bill_weight && parseFloat(formData.bill_weight) < 0) {
      newErrors.bill_weight = 'Bill weight must be a positive number';
    }

    if (formData.bill_amount && parseFloat(formData.bill_amount) < 0) {
      newErrors.bill_amount = 'Bill amount must be a positive number';
    }

    if (formData.bag_quantity && (parseInt(formData.bag_quantity) < 0 || isNaN(parseInt(formData.bag_quantity)))) {
      newErrors.bag_quantity = 'Bag quantity must be a non-negative integer';
    }

    if (formData.rate && parseFloat(formData.rate) < 0) {
      newErrors.rate = 'Rate must be a positive number';
    }

    if (formData.po_no && formData.po_no.length > 50) {
      newErrors.po_no = 'PO number must be 50 characters or less';
    }

    if (formData.bill_no && formData.bill_no.length > 50) {
      newErrors.bill_no = 'Bill number must be 50 characters or less';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    try {
      const payload = {
        vehicle_no: formData.vehicle_no.trim(),
        gross_weight: parseFloat(formData.gross_weight),
        supplier_id: formData.supplier_id,
        entry_time: formData.entry_time,
        bill_weight: formData.bill_weight ? parseFloat(formData.bill_weight) : undefined,
        bill_amount: formData.bill_amount ? parseFloat(formData.bill_amount) : undefined,
        bag_quantity: parseInt(formData.bag_quantity),
        rate: formData.rate ? parseFloat(formData.rate) : undefined,
        po_no: formData.po_no.trim() || undefined,
        bill_no: formData.bill_no.trim() || undefined
      };

      await createEntry(payload).unwrap();
      
      toast.success('Weight bridge entry created successfully!');
      navigate('/weight-bridge');
      
    } catch (error: any) {
      console.error('Error creating weight bridge entry:', error);
      toast.error(error?.data?.detail || 'Failed to create weight bridge entry');
    }
  };

  // Calculate estimated net weight
  const calculateEstimatedNetWeight = (): string => {
    const grossWeight = parseFloat(formData.gross_weight) || 0;
    const bagQuantity = parseInt(formData.bag_quantity) || 0;
    const bagWeight = bagQuantity * 0.665; // Standard bag weight
    const estimatedNetWeight = grossWeight - bagWeight;
    return estimatedNetWeight > 0 ? estimatedNetWeight.toFixed(2) : '0.00';
  };

  // Calculate estimated total amount
  const calculateEstimatedTotalAmount = (): string => {
    const billWeight = parseFloat(formData.bill_weight) || 0;
    const rate = parseFloat(formData.rate) || 0;
    const estimatedTotal = billWeight * rate;
    return estimatedTotal > 0 ? estimatedTotal.toFixed(2) : '0.00';
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Add Weight Bridge Entry</h1>
          <p className="text-muted-foreground">
            Create a new weight bridge entry for vehicle weight measurement
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Vehicle Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Truck className="h-5 w-5" />
                <span>Vehicle Information</span>
              </CardTitle>
              <CardDescription>
                Basic vehicle and entry details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="vehicle_no">Vehicle Number *</Label>
                <Input
                  id="vehicle_no"
                  value={formData.vehicle_no}
                  onChange={(e) => handleInputChange('vehicle_no', e.target.value)}
                  placeholder="e.g., UP123456"
                  className={errors.vehicle_no ? 'border-red-500' : ''}
                />
                {errors.vehicle_no && (
                  <p className="text-sm text-red-500 mt-1">{errors.vehicle_no}</p>
                )}
              </div>

              <div>
                <Label htmlFor="entry_time">Entry Time *</Label>
                <Input
                  id="entry_time"
                  type="datetime-local"
                  value={formData.entry_time}
                  onChange={(e) => handleInputChange('entry_time', e.target.value)}
                  className={errors.entry_time ? 'border-red-500' : ''}
                />
                {errors.entry_time && (
                  <p className="text-sm text-red-500 mt-1">{errors.entry_time}</p>
                )}
              </div>

              <div>
                <Label htmlFor="supplier_id">Supplier *</Label>
                <Select
                  value={formData.supplier_id}
                  onValueChange={(value) => handleInputChange('supplier_id', value)}
                  disabled={isLoadingSuppliers}
                >
                  <SelectTrigger className={errors.supplier_id ? 'border-red-500' : ''}>
                    <SelectValue placeholder={isLoadingSuppliers ? "Loading suppliers..." : "Select a supplier"} />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingSuppliers ? (
                      <SelectItem value="loading" disabled>
                        Loading suppliers...
                      </SelectItem>
                    ) : suppliersData?.data?.length > 0 ? (
                      suppliersData.data.map((supplier) => (
                        <SelectItem key={supplier.supplier_id} value={supplier.supplier_id}>
                          {supplier.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-suppliers" disabled>
                        No suppliers available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {errors.supplier_id && (
                  <p className="text-sm text-red-500 mt-1">{errors.supplier_id}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Weight Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Scale className="h-5 w-5" />
                <span>Weight Information</span>
              </CardTitle>
              <CardDescription>
                Weight measurements and calculations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="gross_weight">Gross Weight (kg) *</Label>
                <Input
                  id="gross_weight"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.gross_weight}
                  onChange={(e) => handleInputChange('gross_weight', e.target.value)}
                  placeholder="e.g., 10000.00"
                  className={errors.gross_weight ? 'border-red-500' : ''}
                />
                {errors.gross_weight && (
                  <p className="text-sm text-red-500 mt-1">{errors.gross_weight}</p>
                )}
              </div>

              <div>
                <Label htmlFor="bill_weight">Bill Weight (kg)</Label>
                <Input
                  id="bill_weight"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.bill_weight}
                  onChange={(e) => handleInputChange('bill_weight', e.target.value)}
                  placeholder="e.g., 5000.00"
                  className={errors.bill_weight ? 'border-red-500' : ''}
                />
                {errors.bill_weight && (
                  <p className="text-sm text-red-500 mt-1">{errors.bill_weight}</p>
                )}
              </div>

              <div>
                <Label htmlFor="bag_quantity">Bag Quantity</Label>
                <Input
                  id="bag_quantity"
                  type="number"
                  min="0"
                  value={formData.bag_quantity}
                  onChange={(e) => handleInputChange('bag_quantity', e.target.value)}
                  placeholder="e.g., 100"
                  className={errors.bag_quantity ? 'border-red-500' : ''}
                />
                {errors.bag_quantity && (
                  <p className="text-sm text-red-500 mt-1">{errors.bag_quantity}</p>
                )}
              </div>

              {/* Estimated Calculations */}
              <div className="bg-muted p-3 rounded-lg space-y-2">
                <p className="text-sm font-medium">Estimated Calculations:</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Net Weight:</span>
                    <span className="ml-2 font-medium">{calculateEstimatedNetWeight()} kg</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Total Amount:</span>
                    <span className="ml-2 font-medium">₹{calculateEstimatedTotalAmount()}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Financial Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Financial Information</span>
              </CardTitle>
              <CardDescription>
                Rates, amounts, and billing details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="rate">Rate per Quintal (₹)</Label>
                <Input
                  id="rate"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.rate}
                  onChange={(e) => handleInputChange('rate', e.target.value)}
                  placeholder="e.g., 50.00"
                  className={errors.rate ? 'border-red-500' : ''}
                />
                {errors.rate && (
                  <p className="text-sm text-red-500 mt-1">{errors.rate}</p>
                )}
              </div>

              <div>
                <Label htmlFor="bill_amount">Bill Amount (₹)</Label>
                <Input
                  id="bill_amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.bill_amount}
                  onChange={(e) => handleInputChange('bill_amount', e.target.value)}
                  placeholder="e.g., 250000.00"
                  className={errors.bill_amount ? 'border-red-500' : ''}
                />
                {errors.bill_amount && (
                  <p className="text-sm text-red-500 mt-1">{errors.bill_amount}</p>
                )}
              </div>

              <div>
                <Label htmlFor="po_no">Purchase Order Number</Label>
                <Input
                  id="po_no"
                  value={formData.po_no}
                  onChange={(e) => handleInputChange('po_no', e.target.value)}
                  placeholder="e.g., PO123"
                  className={errors.po_no ? 'border-red-500' : ''}
                />
                {errors.po_no && (
                  <p className="text-sm text-red-500 mt-1">{errors.po_no}</p>
                )}
              </div>

              <div>
                <Label htmlFor="bill_no">Bill/Invoice Number</Label>
                <Input
                  id="bill_no"
                  value={formData.bill_no}
                  onChange={(e) => handleInputChange('bill_no', e.target.value)}
                  placeholder="e.g., BILL123"
                  className={errors.bill_no ? 'border-red-500' : ''}
                />
                {errors.bill_no && (
                  <p className="text-sm text-red-500 mt-1">{errors.bill_no}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Information Panel */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Package className="h-5 w-5" />
                <span>Information</span>
              </CardTitle>
              <CardDescription>
                Important notes and calculations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg">
                <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                  Auto-Calculations
                </h4>
                <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                  <li>• Net Weight = Gross Weight - (Bag Quantity × 0.665 kg)</li>
                  <li>• Total Amount = Bill Weight × Rate</li>
                  <li>• Tare Weight will be set when truck leaves</li>
                </ul>
              </div>

              <div className="bg-yellow-50 dark:bg-yellow-950 p-4 rounded-lg">
                <h4 className="font-medium text-yellow-900 dark:text-yellow-100 mb-2">
                  Workflow
                </h4>
                <ul className="text-sm text-yellow-800 dark:text-yellow-200 space-y-1">
                  <li>• Entry created with truckout = false</li>
                  <li>• QA status will be false initially</li>
                  <li>• Deductions can be added later</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/weight-bridge')}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isCreating || isLoadingSuppliers}
          >
            {isCreating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Creating...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Create Entry
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default AddWeightBridgeEntry;
