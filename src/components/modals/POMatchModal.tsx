import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, XCircle, AlertTriangle, Scale, Truck } from "lucide-react";
import { WeightBridgeComprehensiveEntry } from "@/store/api/types";
import { useUpdateBalSaudaMutation, useCompletePurchaseOrderMutation, useGetAllWeightBridgeEntriesWithDeductionsQuery } from "@/store/api";
import { useSelector } from 'react-redux';
import { RootState } from '@/store/store';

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
  marketRateCalc: number; // Market rate calculation based on weight difference
  verifyBalSauda: number; // Total bal sauda amount
  action: 'deduct' | 'procure' | 'calculate' | 'equal' | null;
  isVerified: boolean;
}



export function POMatchModal({ open, onOpenChange, poNumber }: POMatchModalProps) {
  const [weightValidation, setWeightValidation] = useState<WeightValidation | null>(null);
  const [marketWeightData, setMarketWeightData] = useState<MarketWeightData | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [balSaudaUpdated, setBalSaudaUpdated] = useState(false);
  
  // Get current user from Redux store
  const currentUser = useSelector((state: RootState) => state.auth.user);
  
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
      const totalBillWeight = entries.filter(entry => entry.qa_status).reduce((sum, entry) => sum + (entry.bill_weight || 0), 0);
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
      const isPOClosed = firstEntry?.purchase_order?.status === 'CLOSED';

      // Show market weight data if:
      // 1. Bal sauda exists (even if 0)
      // 2. OR if PO is closed (to show the verified summary)
      if (existingBalSauda > 0 || isPOClosed) {
        // Don't override if balSaudaUpdated is already true (user just verified)
        if (!balSaudaUpdated) {
          setBalSaudaUpdated(true);
        }
        // Set market weight data to show existing bal sauda
        // Don't override if marketWeightData already exists with isVerified=true
        setMarketWeightData(prev => {
          // If previous state has isVerified=true, preserve it
          if (prev && prev.isVerified) {
            return prev;
          }
          // Otherwise, set new data
          return {
            marketRate: 0, // We don't have the original market rate
            balSauda: difference, // Show the weight difference
            marketRateCalc: existingBalSauda, // Show the existing amount
            verifyBalSauda: existingBalSauda, // Show the existing amount
            action: totalBillWeight < poWeight ? 'deduct' : 'procure',
            isVerified: true
          };
        });
      } else {
        // Only reset states if balSaudaUpdated is false (no recent verification)
        if (!balSaudaUpdated) {
          setMarketWeightData(null);
        }
      }
    }
  }, [open, poNumber, entries, loadingEntries, balSaudaUpdated]);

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
    
    return existingBalSauda > 0 || (balSaudaUpdated && marketCalculatedBalSauda > 0);
  };

  // Check if PO is already completed
  const isPOCompleted = () => {
    return firstEntry?.purchase_order?.status === 'CLOSED';
  };

  // Check if current user is admin or accountant
  const isUserAdmin = () => {
    return currentUser?.role === 'ADMIN' || currentUser?.role === 'ACCOUNTANT';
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
      <DialogContent className="max-w-[95vw] w-full max-h-[90vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4">
          <DialogTitle className="flex items-center gap-2 pr-8">
            <Scale className="h-5 w-5" />
            PO Match Validation - {poNumber}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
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
          {/* {!loadingEntries && entries.length > 0 && weightValidation && (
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
          )} */}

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
            <div className="space-y-6">
              {/* Top Section - PO Details and Current Entry Side by Side */}
              <div className="flex flex-col lg:flex-row gap-4">
                {/* Left Side - PO Details */}
                <Card className="flex-1">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-primary">Purchase Order Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">PO Number</p>
                        <p className="font-medium text-sm">{poNumber}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">PO Date</p>
                        <p className="font-medium text-sm">
                          {firstEntry?.purchase_order?.po_date ? formatDate(firstEntry.purchase_order.po_date) : "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Supplier</p>
                        <p className="font-medium text-sm">{firstEntry?.supplier?.name || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Broker</p>
                        <p className="font-medium text-sm">{firstEntry?.purchase_order?.broker_name || "N/A"}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">PO Rate</p>
                        <p className="font-medium text-sm text-blue-600">{formatCurrency(firstEntry?.po_rate || 0)}/qtl</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Status</p>
                        <Badge 
                          variant={firstEntry?.purchase_order?.status === 'CLOSED' ? 'default' : 'outline'}
                          className={firstEntry?.purchase_order?.status === 'CLOSED' ? 'bg-green-100 text-green-800 border-green-200' : ''}
                        >
                          {firstEntry?.purchase_order?.status || "N/A"}
                          {firstEntry?.purchase_order?.status === 'CLOSED' && " ✓"}
                        </Badge>
                      </div>
                    </div>

                    <div className="border-t pt-3">
                      <div className="space-y-2">
                        {(() => {
                          const poTotalWeight = firstEntry?.purchase_order?.total_quantity || 0;
                          const qaPassedEntries = entries.filter(entry => entry.qa_status && entry.weight_entry_id !== firstEntry?.weight_entry_id);
                          const previousEntriesWeight = qaPassedEntries.reduce((sum, entry) => sum + (entry.bill_weight || 0), 0);
                          const currentBillWeight = firstEntry?.bill_weight || 0;
                          const poRemainingWeight = poTotalWeight - previousEntriesWeight;
                          const receivedWeight = currentBillWeight;
                          const remainingWeight = poRemainingWeight - currentBillWeight;

                          return (
                            <>
                              <div className="flex justify-between items-center">
                                <span className="text-xs text-muted-foreground">PO Remaining</span>
                                <span className="font-bold text-blue-600">{formatNumber(poRemainingWeight)} qtl</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-xs text-muted-foreground">Received Weight</span>
                                <span className="font-bold text-green-600">{formatNumber(receivedWeight)} qtl</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-xs text-muted-foreground">Remaining Weight</span>
                                <span className="font-bold text-orange-600">{formatNumber(remainingWeight)} qtl</span>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Right Side - Current Entry Details */}
                <Card className="flex-1">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center justify-between">
                      <span>Current Entry Details</span>
                      <Badge variant="default" className="text-xs">
                        Order #{firstEntry?.order}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Vehicle No</p>
                        <p className="font-medium">{firstEntry?.vehicle_no}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Entry Time</p>
                        <p className="font-medium text-sm">{formatDate(firstEntry?.entry_time || "")}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Bill No</p>
                        <p className="font-medium">{firstEntry?.bill_no || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Bill Rate</p>
                        <p className="font-medium text-sm">
                          {firstEntry?.rate ? (
                            <span className={parseFloat(firstEntry.rate.toString()) > parseFloat(firstEntry?.po_rate?.toString() || "0") ? "text-red-600 font-bold" : ""}>
                              {formatCurrency(firstEntry.rate)}/qtl
                            </span>
                          ) : 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div className="border-t pt-3">
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Bill Weight</span>
                          <span className="font-bold text-blue-600">{formatNumber(firstEntry?.bill_weight || 0)} qtl</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Bill Amount</span>
                          <span className="font-bold text-green-600">{formatCurrency(firstEntry?.bill_amount || 0)}</span>
                        </div>
                        
                        {/* Detailed Deductions */}
                        {firstEntry?.deduction && (
                          <>
                            <div className="border-t pt-2 mt-2">
                              <div className="text-xs font-semibold text-muted-foreground mb-1">DEDUCTIONS:</div>
                              
                              <div className="grid grid-cols-2 gap-1 text-xs">
                                <div className="flex justify-between">
                                  <span>Dalali:</span>
                                  <span>{formatCurrency(firstEntry.deduction.dalali_amount || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Labour:</span>
                                  <span>{formatCurrency(firstEntry.deduction.labour_amount || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Quality:</span>
                                  <span>{formatCurrency(firstEntry.deduction.quality_deduction || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>TDS:</span>
                                  <span>{formatCurrency(firstEntry.deduction.tds_amount || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Bardana:</span>
                                  <span>{formatCurrency(firstEntry.deduction.bardana_deduction || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>CD1%:</span>
                                  <span>{formatCurrency(firstEntry.deduction.cd1_percentage_amount || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Variation:</span>
                                  <span>{formatCurrency(firstEntry.deduction.variation_deduction_amount || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Bill Extra:</span>
                                  <span>{formatCurrency(firstEntry.deduction.bill_extra || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Bank Commission:</span>
                                  <span>{formatCurrency(firstEntry.deduction.bank_commission || 0)}</span>
                                </div>
                              </div>
                              
                              <div className="flex justify-between items-center pt-1 border-t">
                                <span className="text-xs font-semibold text-muted-foreground">Total Deduction:</span>
                                <span className="font-bold text-red-600">
                                  {formatCurrency(firstEntry.deduction.total_deduction_amount || 0)}
                                </span>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex gap-2">
                        <Badge variant={firstEntry?.truckout ? "default" : "secondary"} className="text-xs">
                          <Truck className="h-3 w-3 mr-1" />
                          {firstEntry?.truckout ? "Out" : "In"}
                        </Badge>
                        {firstEntry?.qa_status && (
                          <Badge variant="outline" className="text-xs">
                            QA ✓
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Bottom Section - All Other Entries Table */}
              {entries.length > 1 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">
                      Previous Entries - QA Passed ({entries.filter(entry => entry.weight_entry_id !== firstEntry?.weight_entry_id && entry.qa_status).length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="w-full overflow-x-auto">
                      <Table className="min-w-max">
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-[60px] sticky left-0 bg-background z-10">Order</TableHead>
                              <TableHead className="w-[100px]">Vehicle No</TableHead>
                              <TableHead className="w-[100px]">Entry Time</TableHead>
                              <TableHead className="w-[80px]">Bill No</TableHead>
                              <TableHead className="w-[80px]">Bill Weight</TableHead>
                              <TableHead className="w-[80px]">Bill Rate</TableHead>
                              <TableHead className="w-[80px]">Amount</TableHead>
                              <TableHead className="w-[70px]">Dalali</TableHead>
                              <TableHead className="w-[70px]">Labour</TableHead>
                              <TableHead className="w-[70px]">Quality</TableHead>
                              <TableHead className="w-[70px]">TDS</TableHead>
                              <TableHead className="w-[70px]">Bardana</TableHead>
                              <TableHead className="w-[70px]">CD1%</TableHead>
                              <TableHead className="w-[70px]">Variation</TableHead>
                              <TableHead className="w-[70px]">Bill Extra</TableHead>
                              <TableHead className="w-[70px]">Bank Commission</TableHead>
                              <TableHead className="w-[80px]">Bal Sauda</TableHead>
                              <TableHead className="w-[80px]">Total Deduction</TableHead>
                              <TableHead className="w-[100px]">Status</TableHead>
                            </TableRow>
                          </TableHeader>
                        <TableBody>
                          {entries
                            .filter(entry => entry.weight_entry_id !== firstEntry?.weight_entry_id && entry.qa_status)
                            .sort((a, b) => b.order - a.order)
                            .map((entry) => (
                            <TableRow key={entry.weight_entry_id}>
                              <TableCell className="sticky left-0 bg-background z-10">
                                <Badge variant="outline" className="text-xs">
                                  #{entry.order}
                                </Badge>
                              </TableCell>
                              <TableCell className="font-medium">{entry.vehicle_no}</TableCell>
                              <TableCell className="text-sm">{formatDate(entry.entry_time)}</TableCell>
                              <TableCell>{entry.bill_no || '-'}</TableCell>
                              <TableCell className="font-medium">{formatNumber(entry.bill_weight)} qtl</TableCell>
                              <TableCell>
                                {entry.rate ? (
                                  <span className={parseFloat(entry.rate.toString()) > parseFloat((firstEntry?.po_rate || 0).toString()) ? "text-red-600 font-medium" : ""}>
                                    {formatCurrency(entry.rate)}
                                  </span>
                                ) : '-'}
                              </TableCell>
                              <TableCell className="font-medium text-green-600">
                                {formatCurrency(entry.bill_amount)}
                              </TableCell>
                              <TableCell className="text-xs">
                                {entry.deduction ? formatCurrency(entry.deduction.dalali_amount || 0) : '-'}
                              </TableCell>
                              <TableCell className="text-xs">
                                {entry.deduction ? formatCurrency(entry.deduction.labour_amount || 0) : '-'}
                              </TableCell>
                              <TableCell className="text-xs">
                                {entry.deduction ? formatCurrency(entry.deduction.quality_deduction || 0) : '-'}
                              </TableCell>
                              <TableCell className="text-xs">
                                {entry.deduction ? formatCurrency(entry.deduction.tds_amount || 0) : '-'}
                              </TableCell>
                              <TableCell className="text-xs">
                                {entry.deduction ? formatCurrency(entry.deduction.bardana_deduction || 0) : '-'}
                              </TableCell>
                              <TableCell className="text-xs">
                                {entry.deduction ? formatCurrency(entry.deduction.cd1_percentage_amount || 0) : '-'}
                              </TableCell>
                              <TableCell className="text-xs">
                                {entry.deduction ? formatCurrency(entry.deduction.variation_deduction_amount || 0) : '-'}
                              </TableCell>
                              <TableCell className="text-xs">
                                {entry.deduction ? formatCurrency(entry.deduction.bill_extra || 0) : '-'}
                              </TableCell>
                              <TableCell className="text-xs">
                                {entry.deduction ? formatCurrency(entry.deduction.bank_commission || 0) : '-'}
                              </TableCell>
                              <TableCell>
                                {entry.deduction ? (
                                  <span className="font-medium text-yellow-600 text-xs">
                                    {formatCurrency(entry.deduction.bal_sauda || 0)}
                                  </span>
                                ) : (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                              </TableCell>
                              <TableCell>
                                {entry.deduction ? (
                                  <span className="font-bold text-red-600 text-xs">
                                    {formatCurrency(entry.deduction.total_deduction_amount || 0)}
                                  </span>
                                ) : (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  {entry.truckout ? (
                                    <Badge variant="default" className="text-xs">
                                      Out
                                    </Badge>
                                  ) : (
                                    <Badge variant="secondary" className="text-xs">
                                      In
                                    </Badge>
                                  )}
                                  {entry.qa_status && (
                                    <Badge variant="outline" className="text-xs bg-green-100 text-green-800">
                                      QA ✓
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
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
                      : (firstEntry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && marketWeightData?.verifyBalSauda > 0))
                        ? 'bg-green-50 border-green-200'
                        : (weightValidation.isValid ? 'bg-orange-50 border-orange-200' : 'bg-red-50 border-red-200')
                  }`}>
                    <Label className="text-sm font-medium text-muted-foreground">Difference</Label>
                    <div className="flex items-center justify-center gap-2">
                      <p className={`text-2xl font-bold ${
                        weightValidation.difference === 0 
                          ? 'text-green-600' 
                          : (firstEntry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && marketWeightData?.verifyBalSauda > 0))
                            ? 'text-green-600'
                            : (weightValidation.isValid ? 'text-orange-600' : 'text-red-600')
                      }`}>
                        {formatNumber(weightValidation.difference)} qtl
                      </p>
                      {(firstEntry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && marketWeightData?.verifyBalSauda > 0)) && (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {(firstEntry?.deduction?.bal_sauda > 0 || (balSaudaUpdated && marketWeightData?.verifyBalSauda > 0))
                        ? "Difference cleared with bal sauda"
                        : ""
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

                    {/* Market Weight Section */}
          {!loadingEntries && entries.length > 0 && weightValidation && !balSaudaUpdated && !isPOCompleted() && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Bal Sauda Calculation Panel</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  {/* Rate Information Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">
                        PO Rate
                      </Label>
                      <div className="p-3 border rounded-lg bg-gray-50">
                        <p className="text-lg font-bold text-gray-600">
                          {formatCurrency(firstEntry?.po_rate || 0)} per qtl
                        </p>
                      </div>
                    </div>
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
                            marketRateCalc: 0,
                            verifyBalSauda: 0,
                            action: null,
                            isVerified: false
                          }));
                        }}
                      />
                    </div>
                  </div>
                  
                  {/* Single Calculate Bal Sauda button with new logic */}
                  {marketWeightData?.marketRate && (
                    <div>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const poWeight = weightValidation.poWeight;
                          const actualWeight = weightValidation.totalBillWeight; // Sum of all bill weights
                          const poRate = firstEntry?.po_rate || 0; // PO rate from entry
                          const marketRate = marketWeightData?.marketRate || 0; // Market rate entered by user (Current Rate)
                          
                          const weightDifference = poWeight - actualWeight; // Can be positive or negative
                          const variance = 5; // 5 quintal variance
                          let marketRateCalc = 0; // Market rate calculation
                          let action: 'deduct' | 'procure' | 'calculate' | 'equal' | null = null;
                          
                          // Apply conditions from the image table
                          if (actualWeight < poWeight) {
                            // Actual Weight < PO Weight
                            if (marketRate > poRate) {
                              // Current Rate > PO Rate
                              const calculatedAmount = (marketRate - poRate) * (poWeight - actualWeight);
                              // Only consider if calculated amount > 50 rupees
                              if (calculatedAmount > 50) {
                                marketRateCalc = calculatedAmount;
                                action = 'calculate';
                              } else {
                                marketRateCalc = 0;
                                action = 'equal';
                              }
                            } else {
                              // Current Rate <= PO Rate: No bal sauda
                              marketRateCalc = 0;
                              action = 'equal';
                            }
                          } else if (actualWeight > poWeight) {
                            // Actual Weight > PO Weight (within variance of +5)
                            if (marketRate < poRate) {
                              // Current Rate < PO Rate
                              const calculatedAmount = (poRate - marketRate) * (actualWeight - poWeight);
                              // Only consider if calculated amount > 50 rupees
                              if (calculatedAmount > 50) {
                                marketRateCalc = calculatedAmount;
                                action = 'calculate';
                              } else {
                                marketRateCalc = 0;
                                action = 'equal';
                              }
                            } else {
                              // Current Rate >= PO Rate: No bal sauda
                              marketRateCalc = 0;
                              action = 'equal';
                            }
                          } else if (Math.abs(actualWeight - poWeight) <= variance) {
                            // Actual Weight = PO Weight (within variance +-5)
                            // No bal sauda in all cases
                            marketRateCalc = 0;
                            action = 'equal';
                          } else {
                            // Outside variance range
                            marketRateCalc = 0;
                            action = 'equal';
                          }
                          
                          setMarketWeightData(prev => ({
                            ...prev,
                            balSauda: Math.abs(weightDifference),
                            marketRateCalc,
                            verifyBalSauda: marketRateCalc,
                            action,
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
                {marketWeightData?.balSauda !== undefined && marketWeightData.balSauda >= 0 && (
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
                            Bal Sauda Weight Difference
                          </Label>
                          <p className="text-xl font-bold text-blue-600">
                            {formatNumber(marketWeightData.balSauda)} qtl
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Market Rate Calculation */}
                    <div className="p-4 border rounded-lg bg-blue-50">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          Market Rate Bal Sauda Deduction (₹)
                        </Label>
                        <p className="text-lg font-bold text-blue-700">
                          {formatCurrency(marketWeightData.marketRateCalc)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {marketWeightData.marketRateCalc > 0
                            ? weightValidation.totalBillWeight < weightValidation.poWeight
                              ? `Less weight delivered: (${formatCurrency(marketWeightData.marketRate)} - ${formatCurrency(firstEntry?.po_rate || 0)}) × ${formatNumber(Math.abs(marketWeightData.balSauda))} qtl (Amount > ₹50)`
                              : `More weight delivered: (${formatCurrency(firstEntry?.po_rate || 0)} - ${formatCurrency(marketWeightData.marketRate)}) × ${formatNumber(Math.abs(marketWeightData.balSauda))} qtl (Amount > ₹50)`
                            : 'No bal sauda applicable (Amount ≤ ₹50 or conditions not met)'
                          }
                        </p>
                      </div>
                    </div>

                    {/* Total Bal Sauda */}
                    <div className="p-4 border-2 rounded-lg bg-yellow-50 border-yellow-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Total Bal Sauda (₹)
                          </Label>
                          <p className="text-xl font-bold text-yellow-700">
                            {formatCurrency(marketWeightData.verifyBalSauda)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Based on weight difference and market rate conditions
                          </p>
                        </div>
                        <Button
                          onClick={async () => {
                            // Check if user is admin or accountant
                            if (!isUserAdmin()) {
                              alert('Only admin and accountant users can verify bal sauda. Please contact an administrator or accountant.');
                              return;
                            }
                            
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
                              alert('Error updating bal sauda. Please try again.');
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


          {/* Existing Bal Sauda Display - Show when verified OR when PO is closed */}
          {!loadingEntries && entries.length > 0 && weightValidation && (balSaudaUpdated || isPOCompleted()) && marketWeightData && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  Verified Bal Sauda Summary
                  {isPOCompleted() && (
                    <Badge variant="default" className="bg-green-600">
                      PO Closed ✓
                    </Badge>
                  )}
                </CardTitle>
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


                  {/* Total Bal Sauda */}
                  {marketWeightData && marketWeightData.isVerified && (
                    <div className="p-4 border-2 rounded-lg bg-green-50 border-green-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">
                            Total Bal Sauda (₹)
                          </Label>
                          <p className="text-2xl font-bold text-green-700">
                            {formatCurrency(marketWeightData.verifyBalSauda)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {isPOCompleted()
                              ? "Purchase order completed and verified"
                              : "Market Rate Based Calculation"
                            }
                          </p>
                        </div>
                        <Badge variant="outline" className="bg-green-100 text-green-800">
                          {isPOCompleted() ? "PO Closed ✓" : "Total ✓"}
                        </Badge>
                      </div>
                    </div>
                  )}

                  {/* Show completion message if PO is closed */}
                  {isPOCompleted() && (
                    <Alert className="border-green-200 bg-green-50">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <AlertDescription className="text-green-800">
                          This purchase order has been completed and verified. All weight differences have been reconciled with bal sauda adjustments.
                        </AlertDescription>
                      </div>
                    </Alert>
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
        </div>
      </DialogContent>
    </Dialog>
  );
}