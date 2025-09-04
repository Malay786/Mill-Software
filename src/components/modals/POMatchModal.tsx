import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, XCircle, AlertTriangle, Scale, Truck } from "lucide-react";
import { WeightBridgeComprehensiveEntry } from "@/store/api/types";
import { useUpdateBalSaudaMutation, useCompletePurchaseOrderMutation, useGetAllWeightBridgeEntriesWithDeductionsQuery } from "@/store/api";

interface POMatchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poNumber: string | null; // Changed from entry to poNumber
}

interface WeightValidation {
  poWeight: number;
  totalBillWeight: number; // Changed from billWeight to totalBillWeight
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

interface BillRateWeightData {
  billRate: number;
  balSauda: number;
  verifyBalSauda: number;
  action: 'extra' | 'less' | null;
  isVerified: boolean;
}

export function POMatchModal({ open, onOpenChange, poNumber }: POMatchModalProps) {
  const [weightValidation, setWeightValidation] = useState<WeightValidation | null>(null);
  const [marketWeightData, setMarketWeightData] = useState<MarketWeightData | null>(null);
  const [billRateWeightData, setBillRateWeightData] = useState<BillRateWeightData | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [balSaudaUpdated, setBalSaudaUpdated] = useState(false);
  
  // Fetch all entries for the PO
  const { data: weightBridgeData, isLoading: loadingEntries } = useGetAllWeightBridgeEntriesWithDeductionsQuery(
    { po_no: poNumber || "" },
    { 
      skip: !poNumber || !open,
      refetchOnMountOrArgChange: true // Ensure fresh data when modal opens
    }
  );
  
  const entries = weightBridgeData?.results || [];
  const firstEntry = entries[0]; // Use first entry for PO details and other reference data
  
  // API mutation for updating bal sauda
  const [updateBalSauda, { isLoading: isUpdatingBalSauda }] = useUpdateBalSaudaMutation();
  
  // API mutation for completing purchase order
  const [completePurchaseOrder, { isLoading: isCompletingPO }] = useCompletePurchaseOrderMutation();

  useEffect(() => {
    // Reset states when modal opens
    if (open && poNumber) {
      setWeightValidation(null);
      setMarketWeightData(null);
      setBillRateWeightData(null);
      setBalSaudaUpdated(false);
    }
  }, [open, poNumber]);

  useEffect(() => {
    if (open && poNumber && !loadingEntries) {
      // Debug logging to check data structure
      
      
      // Only check for no entries if we're not loading and have finished the API call
      if (entries.length === 0) {
        setWeightValidation(null);
        setMarketWeightData(null);
        alert('No entries found for this PO number.');
        onOpenChange(false);
        return;
      }

      const firstEntry = entries[0];
      const poWeight = firstEntry.purchase_order?.total_quantity || 0;
      const totalBillWeight = entries.reduce((sum, entry) => sum + (entry.bill_weight || 0), 0);
      const difference = Math.abs(poWeight - totalBillWeight);
      const tolerance = 5; // 5 quintals tolerance
      const isValid = difference <= tolerance && totalBillWeight >= poWeight;
      
      let message = "";
      if (totalBillWeight < poWeight) {
        message = `1 qtl less weight - Total Bill weight (${totalBillWeight.toFixed(2)} qtl) is less than PO weight (${poWeight.toFixed(2)} qtl)`;
      } else if (isValid) {
        message = `Weight difference (${difference.toFixed(2)} qtl) is within tolerance (${tolerance} qtl)`;
      } else {
        message = `Weight difference (${difference.toFixed(2)} qtl) exceeds tolerance (${tolerance} qtl)`;
      }

      setWeightValidation({
        poWeight,
        totalBillWeight,
        difference,
        tolerance,
        isValid,
        message
      });

      // Check if bal sauda already exists and mark as satisfied
      const existingBalSauda = firstEntry.deduction?.bal_sauda || 0;
      if (existingBalSauda > 0) {
        setBalSaudaUpdated(true);
        // Set market weight data to show existing bal sauda
        setMarketWeightData({
          marketRate: 0, // We don't have the original market rate
          balSauda: difference, // Show the weight difference
          verifyBalSauda: existingBalSauda, // Show the existing amount
          action: totalBillWeight < poWeight ? 'deduct' : 'procure',
          isVerified: true
        });
      } else {
        // Reset states if no existing bal sauda
        setBalSaudaUpdated(false);
        setMarketWeightData(null);
        setBillRateWeightData(null);
      }
    }
  }, [open, poNumber, entries, loadingEntries]);

  const handleValidate = async () => {
    if (!poNumber) return;
    
    // Prevent validation if PO is already completed
    if (isPOCompleted()) {
      alert('This purchase order has already been completed.');
      return;
    }
    
    setIsValidating(true);
    
    try {
      // Complete the purchase order
      await completePurchaseOrder(poNumber).unwrap();
      
      
      
      // Show success message
      alert(`Purchase order ${poNumber} has been marked as complete!`);
      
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
    const existingBalSauda = firstEntry?.deduction?.bal_sauda || 0;
    const marketCalculatedBalSauda = marketWeightData?.verifyBalSauda || 0;
    const billRateCalculatedBalSauda = billRateWeightData?.verifyBalSauda || 0;
    
    return existingBalSauda > 0 || (balSaudaUpdated && (marketCalculatedBalSauda > 0 || billRateCalculatedBalSauda > 0));
  };

  // Check if PO is already completed
  const isPOCompleted = () => {
    return firstEntry?.purchase_order?.status === 'CLOSED';
  };

  // Function to refresh bal sauda data from the backend
  const refreshBalSaudaData = async () => {
    if (!firstEntry) return;
    
    try {
      // This would typically refetch the entry data to get the latest bal sauda
      // For now, we'll just log that we would refresh the data
  
      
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

  if (!poNumber) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5" />
            PO Match Validation - {poNumber}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Loading State */}
          {loadingEntries && (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="ml-2">Loading entries for PO {poNumber}...</span>
            </div>
          )}

          {/* No Entries Found */}
          {!loadingEntries && entries.length === 0 && (
            <Alert className="border-red-200 bg-red-50">
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  No entries found for PO {poNumber}. Please check the PO number and try again.
                </AlertDescription>
              </div>
            </Alert>
          )}

          {/* Weight Validation Alert */}
          {!loadingEntries && entries.length > 0 && weightValidation && (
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
          {!loadingEntries && entries.length > 0 && balSaudaUpdated && marketWeightData?.verifyBalSauda > 0 && (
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
          {!loadingEntries && entries.length > 0 && isPOCompleted() && (
            <Alert className="border-blue-200 bg-blue-50">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  This purchase order has already been completed. No further validation is required.
                </AlertDescription>
              </div>
            </Alert>
          )}



          {!loadingEntries && entries.length > 0 && (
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
                    <p className="text-base font-medium">{poNumber}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">PO Date</Label>
                    <p className="text-base font-medium">
                      {firstEntry?.purchase_order?.po_date ? formatDate(firstEntry.purchase_order.po_date) : "N/A"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                    <Badge 
                      variant={firstEntry?.purchase_order?.status === 'CLOSED' ? 'default' : 'outline'}
                      className={firstEntry?.purchase_order?.status === 'CLOSED' ? 'bg-green-100 text-green-800 border-green-200' : ''}
                    >
                      {firstEntry?.purchase_order?.status || "N/A"}
                      {firstEntry?.purchase_order?.status === 'CLOSED' && " ✓"}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Broker</Label>
                    <p className="text-base font-medium">{firstEntry?.purchase_order?.broker_name || "N/A"}</p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Total Quantity (PO)</Label>
                  <p className="text-2xl font-bold text-primary">
                    {formatNumber(firstEntry?.purchase_order?.total_quantity || 0)} qtl
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Total Amount (PO)</Label>
                  <p className="text-xl font-semibold text-primary">
                    {formatCurrency(firstEntry?.purchase_order?.total_amount || 0)}
                  </p>
                </div>

                {/* Order Items */}
                {firstEntry?.purchase_order?.order_items && firstEntry.purchase_order.order_items.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Order Items</Label>
                    <div className="mt-2 space-y-2">
                      {firstEntry.purchase_order.order_items.map((item, index) => (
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
                <CardTitle className="text-lg text-blue-600">
                  <div className="flex items-center gap-2">
                    <Truck className="h-5 w-5" />
                    {entries.length === 1 ? "Truck Entry Details" : `Truck Entries (${entries.length})`}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {entries.length === 1 ? (
                  // Single entry display
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Vehicle Number</Label>
                        <p className="text-base font-medium">{firstEntry?.vehicle_no}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Entry Time</Label>
                        <p className="text-base font-medium">{formatDate(firstEntry?.entry_time || "")}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Supplier</Label>
                        <p className="text-base font-medium">{firstEntry?.supplier?.name}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">License No</Label>
                        <p className="text-base font-medium">{firstEntry?.supplier?.license_no}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Bill Number</Label>
                        <p className="text-base font-medium">{firstEntry?.bill_no || "N/A"}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Bag Quantity</Label>
                        <p className="text-base font-medium">{formatNumber(firstEntry?.bag_quantity || 0)}</p>
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Bill Weight</Label>
                      <p className="text-2xl font-bold text-blue-600">
                        {formatNumber(firstEntry?.bill_weight || 0)} qtl
                      </p>
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Bill Amount</Label>
                      <p className="text-xl font-semibold text-blue-600">
                        {formatCurrency(firstEntry?.bill_amount || 0)}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Bill Rate per Quintal</Label>
                        <p className="text-base font-medium">{formatCurrency(firstEntry?.rate || 0)}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">PO Rate per Quintal</Label>
                        <p className="text-base font-medium">{formatCurrency(firstEntry?.po_rate || 0)}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Truck Status</Label>
                        <Badge variant={firstEntry?.truckout ? "destructive" : "default"}>
                          {firstEntry?.truckout ? "Truck Out" : "Truck In"}
                        </Badge>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">QA Status</Label>
                        <Badge variant={firstEntry?.qa_status ? "default" : "secondary"}>
                          {firstEntry?.qa_status ? "QA Passed" : "QA Pending"}
                        </Badge>
                      </div>
                    </div>
                  </>
                ) : (
                  // Multiple entries display
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Total Entries</Label>
                        <p className="text-base font-medium">{entries.length} trucks</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Supplier</Label>
                        <p className="text-base font-medium">{firstEntry?.supplier?.name}</p>
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Total Bill Weight</Label>
                      <p className="text-2xl font-bold text-blue-600">
                        {formatNumber(entries.reduce((sum, entry) => sum + (entry.bill_weight || 0), 0))} qtl
                      </p>
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Total Bill Amount</Label>
                      <p className="text-xl font-semibold text-blue-600">
                        {formatCurrency(entries.reduce((sum, entry) => sum + (entry.bill_amount || 0), 0))}
                      </p>
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Total Bags</Label>
                      <p className="text-base font-medium">
                        {formatNumber(entries.reduce((sum, entry) => sum + (entry.bag_quantity || 0), 0))}
                      </p>
                    </div>

                    {/* Individual Entries List */}
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Individual Entries</Label>
                      <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
                        {entries.map((entry, index) => (
                          <div key={entry.weight_entry_id} className="p-3 border rounded-lg bg-gray-50">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">#{entry.order}</Badge>
                                <span className="font-medium">{entry.vehicle_no}</span>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-medium">{formatNumber(entry.bill_weight)} qtl</div>
                                <div className="text-xs text-muted-foreground">{formatDate(entry.entry_time)}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
          )}

          {/* Weight Comparison Summary */}
          {!loadingEntries && entries.length > 0 && weightValidation && (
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
                    <Label className="text-sm font-medium text-muted-foreground">Total Bill Weight</Label>
                    <p className="text-2xl font-bold text-blue-600">{formatNumber(weightValidation.totalBillWeight)} qtl</p>
                  </div>
                  <div className={`text-center p-4 border rounded-lg ${
                    weightValidation.difference === 0 
                      ? 'bg-green-50 border-green-200' 
                      : (firstEntry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && (marketWeightData?.verifyBalSauda > 0 || billRateWeightData?.verifyBalSauda > 0)))
                        ? 'bg-green-50 border-green-200'
                        : (weightValidation.isValid ? 'bg-orange-50 border-orange-200' : 'bg-red-50 border-red-200')
                  }`}>
                    <Label className="text-sm font-medium text-muted-foreground">Difference</Label>
                    <div className="flex items-center justify-center gap-2">
                      <p className={`text-2xl font-bold ${
                        weightValidation.difference === 0 
                          ? 'text-green-600' 
                          : (firstEntry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && (marketWeightData?.verifyBalSauda > 0 || billRateWeightData?.verifyBalSauda > 0)))
                            ? 'text-green-600'
                            : (weightValidation.isValid ? 'text-orange-600' : 'text-red-600')
                      }`}>
                        {formatNumber(weightValidation.difference)} qtl
                      </p>
                      {(firstEntry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && (marketWeightData?.verifyBalSauda > 0 || billRateWeightData?.verifyBalSauda > 0))) && (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {(firstEntry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && (marketWeightData?.verifyBalSauda > 0 || billRateWeightData?.verifyBalSauda > 0)))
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
          {!loadingEntries && entries.length > 0 && weightValidation && !balSaudaUpdated && (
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
                  
                  {/* Single Calculate Bal Sauda button with new logic */}
                  {marketWeightData?.marketRate && (
                    <div>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const poWeight = weightValidation.poWeight;
                          const actualWeight = weightValidation.totalBillWeight; // Sum of all bill weights
                          const poRate = firstEntry?.po_rate || 0;
                          const currentRate = marketWeightData?.marketRate || 0; // Market rate entered by user
                          
                          let verifyBalSauda = 0;
                          let action: 'deduct' | 'procure' | null = null;
                          
                          // Apply the calculation logic from the provided table
                          if (actualWeight < poWeight) {
                            // Actual Weight < PO Weight
                            if (currentRate > poRate) {
                              // Calculate: (current rate - po rate) * (PO weight - Actual Weight)
                              verifyBalSauda = (currentRate - poRate) * (poWeight - actualWeight);
                              action = 'deduct';
                            }
                            // If currentRate <= poRate, no bal sauda
                          } else if (actualWeight > poWeight) {
                            // Actual Weight > PO Weight (checking with tolerance)
                            const tolerance = 5; // 5 qtl tolerance
                            if (actualWeight > poWeight + tolerance) {
                              if (currentRate < poRate) {
                                // Calculate: (PO rate - current rate) * (Actual weight - PO weight)
                                verifyBalSauda = (poRate - currentRate) * (actualWeight - poWeight);
                                action = 'procure';
                              }
                              // If currentRate >= poRate, no bal sauda
                            }
                            // If within tolerance (±5 qtl), no bal sauda
                          }
                          // If actualWeight == poWeight (within tolerance), no bal sauda
                          
                          const weightDifference = Math.abs(poWeight - actualWeight);
                          
                          setMarketWeightData(prev => ({
                            ...prev,
                            balSauda: weightDifference,
                            verifyBalSauda,
                            action: verifyBalSauda > 0 ? action : null,
                            isVerified: false
                          }));
                        }}
                        className="w-full"
                      >
                        Calculate Bal Sauda
                      </Button>
                    </div>
                  )}
                </div>

                {/* Bal Sauda Display */}
                {marketWeightData?.action && (
                  <div className="space-y-4">
                    {/* Show existing bal sauda if present */}
                    {firstEntry?.deduction?.bal_sauda > 0 && !marketWeightData.isVerified && (
                      <div className="p-4 border rounded-lg bg-blue-50">
                        <Label className="text-sm font-medium text-muted-foreground">
                          Existing Bal Sauda
                        </Label>
                        <p className="text-lg font-bold text-blue-600">
                          {formatCurrency(firstEntry.deduction.bal_sauda)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          New calculation will be added to this amount
                        </p>
                      </div>
                    )}
                    
                    <div className="p-4 border rounded-lg bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Bal Sauda Weight Difference ({marketWeightData.action === 'deduct' ? 'Deduct' : 'Procure'})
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
                              ? `(Market Rate - PO Rate) × Weight Difference = (${formatCurrency(marketWeightData.marketRate)} - ${formatCurrency(firstEntry?.po_rate)}) × ${formatNumber(marketWeightData.balSauda)} qtl`
                              : marketWeightData.action === 'procure'
                              ? `(PO Rate - Market Rate) × Weight Difference = (${formatCurrency(firstEntry?.po_rate)} - ${formatCurrency(marketWeightData.marketRate)}) × ${formatNumber(marketWeightData.balSauda)} qtl`
                              : 'No bal sauda calculation required'
                            }
                          </p>
                        </div>
                        <Button
                          onClick={async () => {
                            try {
                              // Get existing bal sauda if any
                              const existingBalSauda = firstEntry?.deduction?.bal_sauda || 0;
                              // Add new calculation to existing bal sauda
                              const totalBalSauda = existingBalSauda + marketWeightData.verifyBalSauda;
                              
                              // Call the bal sauda update API with the total amount
                              await updateBalSauda({
                                weightEntryId: firstEntry?.weight_entry_id,
                                payload: { bal_sauda: totalBalSauda }
                              }).unwrap();
                              
                              // Mark as verified and updated
                              setMarketWeightData(prev => ({
                                ...prev,
                                isVerified: true,
                                verifyBalSauda: totalBalSauda // Update to show total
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

          {/* Bill Rate Weight Section */}
          {!loadingEntries && entries.length > 0 && weightValidation && !balSaudaUpdated && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Bill Rate Adjustment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="billRate" className="text-sm font-medium text-muted-foreground">
                      Bill Rate (₹/qtl)
                    </Label>
                    <Input
                      id="billRate"
                      type="number"
                      step="0.01"
                      placeholder="Enter bill rate"
                      value={billRateWeightData?.billRate || ''}
                      onChange={(e) => {
                        const value = parseFloat(e.target.value) || 0;
                        setBillRateWeightData(prev => ({
                          ...prev,
                          billRate: value,
                          balSauda: 0,
                          action: null,
                          isVerified: false
                        }));
                      }}
                    />
                  </div>
                  
                  {/* Calculate Bal Sauda button with Bill Rate logic */}
                  {billRateWeightData?.billRate && (
                    <div>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const poWeight = weightValidation.poWeight;
                          const actualWeight = weightValidation.totalBillWeight; // Sum of all bill weights
                          const poRate = firstEntry?.po_rate || 0;
                          const billRate = billRateWeightData?.billRate || 0; // Bill rate entered by user
                          const tolerance = 5; // 5 qtl tolerance/variance
                          
                          let verifyBalSauda = 0;
                          let action: 'extra' | 'less' | null = null;
                          
                          // Apply the calculation logic from the provided image
                          // Only calculate when Bill Rate > PO Rate
                          if (billRate > poRate) {
                            if (actualWeight < poWeight) {
                              // Less weight: (Bill rate - PO rate) × (Actual wt)
                              verifyBalSauda = (billRate - poRate) * actualWeight;
                              action = 'less';
                            } else if (actualWeight === poWeight) {
                              // Equal weight but higher bill rate: (Bill rate - PO rate) × (Actual wt)
                              verifyBalSauda = (billRate - poRate) * actualWeight;
                              action = 'extra';
                            } else if (actualWeight > poWeight) {
                              // Extra weight: (Bill rate - PO rate) × (Actual wt - variance)
                              const effectiveWeight = Math.max(0, actualWeight - tolerance);
                              if (effectiveWeight > 0) {
                                verifyBalSauda = (billRate - poRate) * effectiveWeight;
                                action = 'extra';
                              }
                            }
                          }
                          // If billRate <= poRate, no bal sauda calculation
                          
                          const weightDifference = Math.abs(poWeight - actualWeight);
                          
                          setBillRateWeightData(prev => ({
                            ...prev,
                            balSauda: weightDifference,
                            verifyBalSauda,
                            action: verifyBalSauda > 0 ? action : null,
                            isVerified: false
                          }));
                        }}
                        className="w-full"
                      >
                        Calculate Bal Sauda (Bill Rate)
                      </Button>
                    </div>
                  )}
                </div>

                {/* Bill Rate Bal Sauda Display */}
                {billRateWeightData?.action && (
                  <div className="space-y-4">
                    {/* Show existing bal sauda if present */}
                    {firstEntry?.deduction?.bal_sauda > 0 && !billRateWeightData.isVerified && (
                      <div className="p-4 border rounded-lg bg-blue-50">
                        <Label className="text-sm font-medium text-muted-foreground">
                          Existing Bal Sauda
                        </Label>
                        <p className="text-lg font-bold text-blue-600">
                          {formatCurrency(firstEntry.deduction.bal_sauda)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          New calculation will be added to this amount
                        </p>
                      </div>
                    )}
                    
                    <div className="p-4 border rounded-lg bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Bal Sauda Weight ({
                              billRateWeightData.action === 'extra' && weightValidation.totalBillWeight === weightValidation.poWeight
                                ? 'Equal Weight, Higher Rate'
                                : billRateWeightData.action === 'extra' 
                                  ? 'Extra Weight' 
                                  : 'Less Weight'
                            })
                          </Label>
                          <p className="text-xl font-bold text-blue-600">
                            {formatNumber(billRateWeightData.balSauda)} qtl
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 border rounded-lg bg-purple-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Verify Bal Sauda (₹) - Bill Rate Based
                          </Label>
                          <p className="text-xl font-bold text-purple-700">
                            {formatCurrency(billRateWeightData.verifyBalSauda)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {billRateWeightData.action === 'extra' && weightValidation.totalBillWeight > weightValidation.poWeight
                              ? `(Bill Rate - PO Rate) × (Actual wt - variance) = (${formatCurrency(billRateWeightData.billRate)} - ${formatCurrency(firstEntry?.po_rate)}) × ${formatNumber(Math.max(0, weightValidation.totalBillWeight - 5))} qtl`
                              : billRateWeightData.action === 'extra' && weightValidation.totalBillWeight === weightValidation.poWeight
                              ? `(Bill Rate - PO Rate) × Actual wt = (${formatCurrency(billRateWeightData.billRate)} - ${formatCurrency(firstEntry?.po_rate)}) × ${formatNumber(weightValidation.totalBillWeight)} qtl (Equal weight, higher rate)`
                              : billRateWeightData.action === 'less'
                              ? `(Bill Rate - PO Rate) × Actual wt = (${formatCurrency(billRateWeightData.billRate)} - ${formatCurrency(firstEntry?.po_rate)}) × ${formatNumber(weightValidation.totalBillWeight)} qtl`
                              : 'No bal sauda calculation required'
                            }
                          </p>
                        </div>
                        <Button
                          onClick={async () => {
                            try {
                              // Get existing bal sauda if any
                              const existingBalSauda = firstEntry?.deduction?.bal_sauda || 0;
                              // Add new calculation to existing bal sauda
                              const totalBalSauda = existingBalSauda + billRateWeightData.verifyBalSauda;
                              
                              // Call the bal sauda update API with the total amount
                              await updateBalSauda({
                                weightEntryId: firstEntry?.weight_entry_id,
                                payload: { bal_sauda: totalBalSauda }
                              }).unwrap();
                              
                              // Mark as verified and updated
                              setBillRateWeightData(prev => ({
                                ...prev,
                                isVerified: true,
                                verifyBalSauda: totalBalSauda // Update to show total
                              }));
                              setBalSaudaUpdated(true);
                              
                              // Refresh bal sauda data to ensure it's loaded
                              await refreshBalSaudaData();
                              
                            } catch (error) {
                              console.error('Error updating bal sauda:', error);
                              // You might want to show an error message to the user here
                            }
                          }}
                          disabled={billRateWeightData.isVerified || isUpdatingBalSauda}
                          className={billRateWeightData.isVerified ? "bg-green-600" : ""}
                        >
                          {isUpdatingBalSauda ? "Updating..." : billRateWeightData.isVerified ? "Verified ✓" : "Verify"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Existing Bal Sauda Display */}
          {!loadingEntries && entries.length > 0 && weightValidation && balSaudaUpdated && (marketWeightData || billRateWeightData) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Verified Bal Sauda Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Market Rate Bal Sauda */}
                  {marketWeightData && marketWeightData.isVerified && (
                    <div className="p-4 border rounded-lg bg-yellow-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Market Rate Based Bal Sauda (₹)
                          </Label>
                          <p className="text-xl font-bold text-yellow-700">
                            {formatCurrency(marketWeightData.verifyBalSauda)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Weight difference: {formatNumber(marketWeightData.balSauda)} qtl
                          </p>
                        </div>
                        <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                          Market Rate ✓
                        </Badge>
                      </div>
                    </div>
                  )}

                  {/* Bill Rate Bal Sauda */}
                  {billRateWeightData && billRateWeightData.isVerified && (
                    <div className="p-4 border rounded-lg bg-purple-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Bill Rate Based Bal Sauda (₹)
                          </Label>
                          <p className="text-xl font-bold text-purple-700">
                            {formatCurrency(billRateWeightData.verifyBalSauda)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Weight difference: {formatNumber(billRateWeightData.balSauda)} qtl ({
                              billRateWeightData.action === 'extra' && weightValidation?.totalBillWeight === weightValidation?.poWeight
                                ? 'Equal Weight, Higher Rate'
                                : billRateWeightData.action === 'extra' 
                                  ? 'Extra Weight' 
                                  : 'Less Weight'
                            })
                          </p>
                        </div>
                        <Badge variant="outline" className="bg-purple-100 text-purple-800">
                          Bill Rate ✓
                        </Badge>
                      </div>
                    </div>
                  )}

                  {/* Total Bal Sauda */}
                  {((marketWeightData && marketWeightData.isVerified) || (billRateWeightData && billRateWeightData.isVerified)) && (
                    <div className="p-4 border-2 rounded-lg bg-green-50 border-green-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Total Bal Sauda (₹)
                          </Label>
                          <p className="text-2xl font-bold text-green-700">
                            {formatCurrency(
                              (marketWeightData?.isVerified ? marketWeightData.verifyBalSauda : 0) + 
                              (billRateWeightData?.isVerified ? billRateWeightData.verifyBalSauda : 0)
                            )}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {marketWeightData?.isVerified && billRateWeightData?.isVerified 
                              ? `Market Rate: ${formatCurrency(marketWeightData.verifyBalSauda)} + Bill Rate: ${formatCurrency(billRateWeightData.verifyBalSauda)}`
                              : marketWeightData?.isVerified 
                              ? 'Market Rate Based Only'
                              : 'Bill Rate Based Only'
                            }
                          </p>
                        </div>
                        <Badge variant="outline" className="bg-green-100 text-green-800">
                          Total ✓
                        </Badge>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          {!loadingEntries && entries.length > 0 && (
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
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}