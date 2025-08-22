import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, XCircle, AlertTriangle, Scale } from "lucide-react";
import { WeightBridgeComprehensiveEntry } from "@/store/api/types";
import { useUpdateBalSaudaMutation, useCompletePurchaseOrderMutation } from "@/store/api";

interface POMatchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: WeightBridgeComprehensiveEntry | null;
}

interface WeightValidation {
  poWeight: number;
  billWeight: number;
  difference: number;
  tolerance: number;
  isValid: boolean;
  message: string;
}

interface MarketWeightData {
  marketRate: number;
  balSauda: number;
  verifyBalSauda: number;
  action: 'deduct' | 'procure' | null;
  isVerified: boolean;
}

export function POMatchModal({ open, onOpenChange, entry }: POMatchModalProps) {
  const [weightValidation, setWeightValidation] = useState<WeightValidation | null>(null);
  const [marketWeightData, setMarketWeightData] = useState<MarketWeightData | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [balSaudaUpdated, setBalSaudaUpdated] = useState(false);
  
  // API mutation for updating bal sauda
  const [updateBalSauda, { isLoading: isUpdatingBalSauda }] = useUpdateBalSaudaMutation();
  
  // API mutation for completing purchase order
  const [completePurchaseOrder, { isLoading: isCompletingPO }] = useCompletePurchaseOrderMutation();

  useEffect(() => {
    if (open && entry) {
      // Debug logging to check data structure
      console.log('🔍 POMatchModal - Entry data:', entry);
      console.log('🔍 POMatchModal - Purchase order data:', entry.purchase_order);
      console.log('🔍 POMatchModal - PO total_quantity:', entry.purchase_order?.total_quantity);
      console.log('🔍 POMatchModal - Bill weight:', entry.bill_weight);
      console.log('🔍 POMatchModal - Existing bal sauda:', entry.deduction?.bal_sauda);
      
      // Calculate weight validation
      const poWeight = entry.purchase_order?.total_quantity || 0;
      const billWeight = entry.bill_weight || 0;
      const difference = Math.abs(poWeight - billWeight);
      const tolerance = 5; // 5 quintals tolerance
      const isValid = difference <= tolerance && billWeight >= poWeight;
      
      let message = "";
      if (billWeight < poWeight) {
        message = `1 qtl less weight - Bill weight (${billWeight.toFixed(2)} qtl) is less than PO weight (${poWeight.toFixed(2)} qtl)`;
      } else if (isValid) {
        message = `Weight difference (${difference.toFixed(2)} qtl) is within tolerance (${tolerance} qtl)`;
      } else {
        message = `Weight difference (${difference.toFixed(2)} qtl) exceeds tolerance (${tolerance} qtl)`;
      }

      setWeightValidation({
        poWeight,
        billWeight,
        difference,
        tolerance,
        isValid,
        message
      });

      // Check if bal sauda already exists and mark as satisfied
      const existingBalSauda = entry.deduction?.bal_sauda || 0;
      if (existingBalSauda > 0) {
        setBalSaudaUpdated(true);
        // Set market weight data to show existing bal sauda
        setMarketWeightData({
          marketRate: 0, // We don't have the original market rate
          balSauda: difference, // Show the weight difference
          verifyBalSauda: existingBalSauda, // Show the existing amount
          action: billWeight < poWeight ? 'deduct' : 'procure',
          isVerified: true
        });
      } else {
        // Reset states if no existing bal sauda
        setBalSaudaUpdated(false);
        setMarketWeightData(null);
      }
    }
  }, [open, entry]);

  const handleValidate = async () => {
    if (!entry || !entry.purchase_order?.po_id) return;
    
    // Prevent validation if PO is already completed
    if (isPOCompleted()) {
      alert('This purchase order has already been completed.');
      return;
    }
    
    setIsValidating(true);
    
    try {
      // Complete the purchase order
      await completePurchaseOrder(entry.purchase_order.po_id).unwrap();
      
      console.log('PO validation completed for entry:', entry.weight_entry_id);
      console.log('Purchase order marked as complete:', entry.purchase_order.po_no);
      
      // Show success message
      alert(`Purchase order ${entry.purchase_order.po_no} has been marked as complete!`);
      
      // Close the modal after successful validation
      onOpenChange(false);
    } catch (error) {
      console.error('Error validating PO:', error);
      alert('Error completing purchase order. Please try again.');
    } finally {
      setIsValidating(false);
    }
  };

  // Check if all differences are satisfied
  const areAllDifferencesSatisfied = () => {
    if (!weightValidation) return false;
    
    // If there's no weight difference, all differences are satisfied
    if (weightValidation.difference === 0) return true;
    
    // If there's a weight difference, check if bal sauda exists (either from API or existing)
    const existingBalSauda = entry?.deduction?.bal_sauda || 0;
    const calculatedBalSauda = marketWeightData?.verifyBalSauda || 0;
    
    return existingBalSauda > 0 || (balSaudaUpdated && calculatedBalSauda > 0);
  };

  // Check if PO is already completed
  const isPOCompleted = () => {
    return entry?.purchase_order?.status === 'CLOSED';
  };

  // Function to refresh bal sauda data from the backend
  const refreshBalSaudaData = async () => {
    if (!entry) return;
    
    try {
      // This would typically refetch the entry data to get the latest bal sauda
      // For now, we'll just log that we would refresh the data
      console.log('Refreshing bal sauda data for entry:', entry.weight_entry_id);
      
      // In a real implementation, you might want to refetch the entry data here
      // or trigger a refetch of the parent component's data
      
    } catch (error) {
      console.error('Error refreshing bal sauda data:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-IN').format(num);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  if (!entry) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5" />
            PO Match Validation - {entry.vehicle_no}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Weight Validation Alert */}
          {weightValidation && (
            <Alert className={weightValidation.isValid ? "border-orange-200 bg-orange-50" : "border-red-200 bg-red-50"}>
              <div className="flex items-center gap-2">
                {weightValidation.isValid ? (
                  <AlertTriangle className="h-4 w-4 text-orange-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-600" />
                )}
                <AlertDescription className={weightValidation.isValid ? "text-orange-800" : "text-red-800"}>
                  {weightValidation.message}
                </AlertDescription>
              </div>
            </Alert>
          )}

          {/* Bal Sauda Update Success Alert */}
          {balSaudaUpdated && marketWeightData?.verifyBalSauda > 0 && (
            <Alert className="border-green-200 bg-green-50">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  {marketWeightData.isVerified 
                    ? "Bal sauda already exists! All differences are satisfied. You can proceed with PO validation."
                    : "Bal sauda updated successfully! All differences are now satisfied. You can proceed with PO validation."
                  }
                </AlertDescription>
              </div>
            </Alert>
          )}

          {/* PO Already Completed Alert */}
          {isPOCompleted() && (
            <Alert className="border-blue-200 bg-blue-50">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  This purchase order has already been completed. No further validation is required.
                </AlertDescription>
              </div>
            </Alert>
          )}



          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Purchase Order Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-primary">Purchase Order Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">PO Number</Label>
                    <p className="text-base font-medium">{entry.po_no || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">PO Date</Label>
                    <p className="text-base font-medium">
                      {entry.purchase_order?.po_date ? formatDate(entry.purchase_order.po_date) : "N/A"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Delivery Date</Label>
                    <p className="text-base font-medium">
                      {entry.purchase_order?.delivery_date ? formatDate(entry.purchase_order.delivery_date) : "N/A"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                    <Badge 
                      variant={entry.purchase_order?.status === 'CLOSED' ? 'default' : 'outline'}
                      className={entry.purchase_order?.status === 'CLOSED' ? 'bg-green-100 text-green-800 border-green-200' : ''}
                    >
                      {entry.purchase_order?.status || "N/A"}
                      {entry.purchase_order?.status === 'CLOSED' && " ✓"}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Delivery Type</Label>
                    <Badge variant="outline">{entry.purchase_order?.delivery_type || "N/A"}</Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Broker</Label>
                    <p className="text-base font-medium">{entry.purchase_order?.broker_name || "N/A"}</p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Total Quantity (PO)</Label>
                  <p className="text-2xl font-bold text-primary">
                    {formatNumber(entry.purchase_order?.total_quantity || 0)} qtl
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Total Amount (PO)</Label>
                  <p className="text-xl font-semibold text-primary">
                    {formatCurrency(entry.purchase_order?.total_amount || 0)}
                  </p>
                </div>

                {/* Order Items */}
                {entry.purchase_order?.order_items && entry.purchase_order.order_items.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Order Items</Label>
                    <div className="mt-2 space-y-2">
                      {entry.purchase_order.order_items.map((item, index) => (
                        <div key={index} className="p-3 border rounded-lg bg-gray-50">
                          <div className="grid grid-cols-3 gap-2 text-sm">
                            <div>
                              <span className="font-medium">Product:</span> {item.product_name || "N/A"}
                            </div>
                            <div>
                              <span className="font-medium">Qty:</span> {formatNumber(item.quantity)} qtl
                            </div>
                            <div>
                              <span className="font-medium">Rate:</span> {formatCurrency(item.rate)}
                            </div>
                          </div>
                          <div className="mt-1 text-sm">
                            <span className="font-medium">Total:</span> {formatCurrency(item.total_value)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Truck Entry Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-blue-600">Truck Entry Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Vehicle Number</Label>
                    <p className="text-base font-medium">{entry.vehicle_no}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Entry Time</Label>
                    <p className="text-base font-medium">{formatDate(entry.entry_time)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Supplier</Label>
                    <p className="text-base font-medium">{entry.supplier.name}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">License No</Label>
                    <p className="text-base font-medium">{entry.supplier.license_no}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Bill Number</Label>
                    <p className="text-base font-medium">{entry.bill_no || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Bag Quantity</Label>
                    <p className="text-base font-medium">{formatNumber(entry.bag_quantity)}</p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Bill Weight (Truck)</Label>
                  <p className="text-2xl font-bold text-blue-600">
                    {formatNumber(entry.bill_weight)} qtl
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Bill Amount</Label>
                  <p className="text-xl font-semibold text-blue-600">
                    {formatCurrency(entry.bill_amount)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Gross Weight</Label>
                    <p className="text-base font-medium">{formatNumber(entry.gross_weight)} qtl</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Tare Weight</Label>
                    <p className="text-base font-medium">{formatNumber(entry.tare_weight)} qtl</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Net Weight</Label>
                    <p className="text-base font-medium">{formatNumber(entry.net_weight)} qtl</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Rate per Quintal</Label>
                    <p className="text-base font-medium">{formatCurrency(entry.rate)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">PO Rate</Label>
                    <p className="text-base font-medium">{formatCurrency(entry.po_rate)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Total Amount</Label>
                    <p className="text-base font-medium">{formatCurrency(entry.total_amt)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Truck Status</Label>
                    <Badge variant={entry.truckout ? "destructive" : "default"}>
                      {entry.truckout ? "Truck Out" : "Truck In"}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">QA Status</Label>
                    <Badge variant={entry.qa_status ? "default" : "secondary"}>
                      {entry.qa_status ? "QA Passed" : "QA Pending"}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Weight Comparison Summary */}
          {weightValidation && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Weight Comparison Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-4 border rounded-lg">
                    <Label className="text-sm font-medium text-muted-foreground">PO Weight</Label>
                    <p className="text-2xl font-bold text-primary">{formatNumber(weightValidation.poWeight)} qtl</p>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <Label className="text-sm font-medium text-muted-foreground">Bill Weight</Label>
                    <p className="text-2xl font-bold text-blue-600">{formatNumber(weightValidation.billWeight)} qtl</p>
                  </div>
                  <div className={`text-center p-4 border rounded-lg ${
                    weightValidation.difference === 0 
                      ? 'bg-green-50 border-green-200' 
                      : (entry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && marketWeightData?.verifyBalSauda > 0))
                        ? 'bg-green-50 border-green-200'
                        : (weightValidation.isValid ? 'bg-orange-50 border-orange-200' : 'bg-red-50 border-red-200')
                  }`}>
                    <Label className="text-sm font-medium text-muted-foreground">Difference</Label>
                    <div className="flex items-center justify-center gap-2">
                      <p className={`text-2xl font-bold ${
                        weightValidation.difference === 0 
                          ? 'text-green-600' 
                          : (entry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && marketWeightData?.verifyBalSauda > 0))
                            ? 'text-green-600'
                            : (weightValidation.isValid ? 'text-orange-600' : 'text-red-600')
                      }`}>
                        {formatNumber(weightValidation.difference)} qtl
                      </p>
                      {(entry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && marketWeightData?.verifyBalSauda > 0)) && (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {(entry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && marketWeightData?.verifyBalSauda > 0))
                        ? "Difference cleared with bal sauda"
                        : `Tolerance: ${weightValidation.tolerance} qtl`
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

                    {/* Market Weight Section */}
          {weightValidation && weightValidation.difference > 0 && !balSaudaUpdated && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Market Weight Adjustment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="marketRate" className="text-sm font-medium text-muted-foreground">
                      Market Rate (₹/qtl)
                    </Label>
                    <Input
                      id="marketRate"
                      type="number"
                      step="0.01"
                      placeholder="Enter market rate"
                      value={marketWeightData?.marketRate || ''}
                      onChange={(e) => {
                        const value = parseFloat(e.target.value) || 0;
                        setMarketWeightData(prev => ({
                          ...prev,
                          marketRate: value,
                          balSauda: 0,
                          action: null,
                          isVerified: false
                        }));
                      }}
                    />
                  </div>
                  
                  {/* Show appropriate button based on weight comparison */}
                  {marketWeightData?.marketRate && (
                    <div>
                      {weightValidation.billWeight < weightValidation.poWeight ? (
                        <Button
                          variant="outline"
                          onClick={() => {
                            const balSauda = weightValidation.poWeight - weightValidation.billWeight;
                            const difference = balSauda;
                            const poRate = entry.po_rate || 0;
                            const marketRate = marketWeightData?.marketRate || 0;
                            const verifyBalSauda = difference * Math.max(poRate, marketRate);
                            setMarketWeightData(prev => ({
                              ...prev,
                              balSauda,
                              verifyBalSauda,
                              action: 'deduct',
                              isVerified: false
                            }));
                          }}
                          className="w-full"
                        >
                          Deduct
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          onClick={() => {
                            const balSauda = weightValidation.billWeight - weightValidation.poWeight;
                            const difference = balSauda;
                            const poRate = entry.po_rate || 0;
                            const marketRate = marketWeightData?.marketRate || 0;
                            const verifyBalSauda = difference * Math.min(poRate, marketRate);
                            setMarketWeightData(prev => ({
                              ...prev,
                              balSauda,
                              verifyBalSauda,
                              action: 'procure',
                              isVerified: false
                            }));
                          }}
                          className="w-full"
                        >
                          Procure
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {/* Bal Sauda Display */}
                {marketWeightData?.action && (
                  <div className="space-y-4">
                    <div className="p-4 border rounded-lg bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Bal Sauda ({marketWeightData.action === 'deduct' ? 'Deduct' : 'Procure'})
                          </Label>
                          <p className="text-xl font-bold text-blue-600">
                            {formatNumber(marketWeightData.balSauda)} qtl
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 border rounded-lg bg-yellow-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Verify Bal Sauda (₹)
                          </Label>
                          <p className="text-xl font-bold text-yellow-700">
                            {formatCurrency(marketWeightData.verifyBalSauda)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {marketWeightData.action === 'deduct' 
                              ? `Difference × Max(PO Rate, Market Rate) = ${formatNumber(marketWeightData.balSauda)} × Max(${formatCurrency(entry.po_rate)}, ${formatCurrency(marketWeightData.marketRate)})`
                              : `Difference × Min(PO Rate, Market Rate) = ${formatNumber(marketWeightData.balSauda)} × Min(${formatCurrency(entry.po_rate)}, ${formatCurrency(marketWeightData.marketRate)})`
                            }
                          </p>
                        </div>
                        <Button
                          onClick={async () => {
                            try {
                              // Call the bal sauda update API with the calculated amount (difference × rate)
                              await updateBalSauda({
                                weightEntryId: entry.weight_entry_id,
                                payload: { bal_sauda: marketWeightData.verifyBalSauda }
                              }).unwrap();
                              
                              // Mark as verified and updated
                              setMarketWeightData(prev => ({
                                ...prev,
                                isVerified: true
                              }));
                              setBalSaudaUpdated(true);
                              
                              // Refresh bal sauda data to ensure it's loaded
                              await refreshBalSaudaData();
                              
                            } catch (error) {
                              console.error('Error updating bal sauda:', error);
                              // You might want to show an error message to the user here
                            }
                          }}
                          disabled={marketWeightData.isVerified || isUpdatingBalSauda}
                          className={marketWeightData.isVerified ? "bg-green-600" : ""}
                        >
                          {isUpdatingBalSauda ? "Updating..." : marketWeightData.isVerified ? "Verified ✓" : "Verify"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Existing Bal Sauda Display */}
          {weightValidation && weightValidation.difference > 0 && balSaudaUpdated && marketWeightData && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Existing Bal Sauda</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="p-4 border rounded-lg bg-green-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">
                        Bal Sauda Amount (₹)
                      </Label>
                      <p className="text-xl font-bold text-green-700">
                        {formatCurrency(marketWeightData.verifyBalSauda)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Weight difference: {formatNumber(marketWeightData.balSauda)} qtl
                      </p>
                    </div>
                    <Badge variant="outline" className="bg-green-100 text-green-800">
                      Already Verified ✓
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button 
              onClick={handleValidate}
              disabled={isValidating || isCompletingPO || !areAllDifferencesSatisfied() || isPOCompleted()}
              className={!areAllDifferencesSatisfied() || isPOCompleted() ? "bg-gray-400" : ""}
            >
              {isValidating || isCompletingPO ? "Validating..." : isPOCompleted() ? "PO Already Completed" : "Validate PO Match"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}