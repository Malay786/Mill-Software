import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Eye, X, Lock, Truck, Calendar, Package, User, DollarSign, AlertCircle, Clock, Weight, Hash, TrendingUp, Calculator } from "lucide-react";
import { useGetPOEntriesQuery, useClosePOMutation, useUpdateBalSaudaMutation } from "@/store/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast-redux";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface POEntriesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poNumber: string | null;
  currentEntryId?: string | null; // ID of the current entry to highlight
  onPOClosed?: () => void;
}

export function POEntriesModal({ 
  open, 
  onOpenChange, 
  poNumber,
  currentEntryId,
  onPOClosed 
}: POEntriesModalProps) {
  const { show } = useToast();
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showPrematureCloseConfirm, setShowPrematureCloseConfirm] = useState(false);
  const [showForceCloseModal, setShowForceCloseModal] = useState(false);
  const [marketRate, setMarketRate] = useState<string>('');
  const [isProcessingForceClose, setIsProcessingForceClose] = useState(false);
  
  // Fetch PO entries
  const { data: entriesData, isLoading, refetch } = useGetPOEntriesQuery(
    poNumber || "",
    {
      skip: !poNumber || !open,
    }
  );

  // Close PO mutation
  const [closePO, { isLoading: isClosing }] = useClosePOMutation();
  const [updateBalSauda] = useUpdateBalSaudaMutation();

  const entries = (entriesData as any)?.data || [];
  const poDetails = (entriesData as any)?.po_details;
  const summary = (entriesData as any)?.summary;
  
  // Get the current entry by ID (if provided), otherwise fall back to latest entry
  const currentEntry = currentEntryId 
    ? entries.find(entry => entry.weight_entry_id === currentEntryId) || null
    : entries.length > 0 
      ? entries.reduce((latest, entry) => {
          return (entry.order > latest.order) ? entry : latest;
        }, entries[0]) 
      : null;

  // Get other entries (excluding current) - only those that came before current entry based on entry_time
  const otherEntries = entries
    .filter(entry => {
      if (!currentEntry || entry === currentEntry) return false;
      return new Date(entry.entry_time) < new Date(currentEntry.entry_time);
    })
    .sort((a, b) => b.order - a.order);

  // Calculate weights (all in quintals)
  const poTotalWeight = poDetails?.po_total_weight_quintals || 0;
  const currentBillWeight = currentEntry ? parseFloat(currentEntry.bill_weight) || 0 : 0;

  // Sum of all previous entries' bill weights
  const previousEntriesWeight = otherEntries.reduce((sum, entry) => {
    const billWeight = parseFloat(entry.bill_weight) || 0;
    return sum + billWeight;
  }, 0);

  // PO Remaining = PO total - all previous entries
  const poRemainingWeight = poTotalWeight - previousEntriesWeight;

  // Received Weight = current bill weight only
  const receivedWeight = currentBillWeight;

  // Remaining Weight = PO Remaining - current bill weight
  const remainingWeight = poRemainingWeight - currentBillWeight;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number | string) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(numAmount || 0);
  };

  const formatNumber = (num: number) => {
    if (isNaN(num) || num === null || num === undefined) {
      return '0';
    }
    return new Intl.NumberFormat('en-IN').format(num);
  };

  const handleClosePO = async () => {
    if (!poNumber) return;

    try {
      await closePO(poNumber).unwrap();
      show({
        title: "Success",
        description: `Purchase Order ${poNumber} has been closed successfully.`,
        variant: 'success',
      });
      setShowCloseConfirm(false);
      onOpenChange(false);
      if (onPOClosed) {
        onPOClosed();
      }
    } catch (error: any) {
      show({
        title: "Error",
        description: error?.data?.error || "Failed to close purchase order",
        variant: 'destructive',
      });
    }
  };

  const handlePrematureClosePO = async () => {
    if (!poNumber) return;

    try {
      await closePO(poNumber).unwrap();
      show({
        title: "Success",
        description: `Purchase Order ${poNumber} has been prematurely closed.`,
        variant: 'success',
      });
      setShowPrematureCloseConfirm(false);
      onOpenChange(false);
      if (onPOClosed) {
        onPOClosed();
      }
    } catch (error: any) {
      show({
        title: "Error",
        description: error?.data?.error || "Failed to prematurely close purchase order",
        variant: 'destructive',
      });
    }
  };

  const handleForceCloseWithMarketRate = async () => {
    if (!poNumber || !currentEntry) return;

    const marketRateNum = parseFloat(marketRate);
    const poRateNum = parseFloat(poDetails?.rate || "0");
    
    if (isNaN(marketRateNum) || marketRateNum <= 0) {
      show({
        title: "Invalid Market Rate",
        description: "Please enter a valid market rate greater than 0",
        variant: 'destructive',
      });
      return;
    }

    setIsProcessingForceClose(true);

    try {
      // Calculate deduction if market rate > PO rate and amount > 50 rupees
      if (marketRateNum > poRateNum) {
        const deductionAmount = (marketRateNum - poRateNum) * remainingWeight;
        // Only consider if calculated amount > 50 rupees
        if (deductionAmount > 50) {
          const currentBalSauda = parseFloat(currentEntry.deduction?.bal_sauda || "0");
          const newBalSauda = currentBalSauda + deductionAmount;

          // Update bal sauda for current entry
          await updateBalSauda({
            weightEntryId: currentEntry.weight_entry_id,
            payload: { bal_sauda: newBalSauda }
          }).unwrap();

          show({
            title: "Bal Sauda Updated",
            description: `Added ₹${deductionAmount.toFixed(2)} to bal sauda due to market rate difference (Amount > ₹50)`,
            variant: 'success',
          });
        } else {
          show({
            title: "No Bal Sauda Update",
            description: `Calculated amount ₹${deductionAmount.toFixed(2)} is ≤ ₹50, no bal sauda added`,
            variant: 'default',
          });
        }
      }

      // Now close the PO
      await closePO(poNumber).unwrap();
      
      show({
        title: "Success",
        description: `Purchase Order ${poNumber} has been force closed with market rate adjustments.`,
        variant: 'success',
      });
      
      setShowForceCloseModal(false);
      onOpenChange(false);
      if (onPOClosed) {
        onPOClosed();
      }
    } catch (error: any) {
      show({
        title: "Error",
        description: error?.data?.error || "Failed to force close purchase order",
        variant: 'destructive',
      });
    } finally {
      setIsProcessingForceClose(false);
    }
  };

  

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-7xl max-h-[95vh] p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-4">
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Purchase Order Entries - {poNumber}
            </DialogTitle>
            <DialogDescription>
              View all weight bridge entries associated with this purchase order
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="space-y-4 px-6 pb-6">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : (
            <ScrollArea className="h-[calc(95vh-120px)]">
              <div className="flex flex-col">
                {/* Top Section - PO Details and Current Entry Side by Side */}
                <div className="flex gap-4 p-6 pb-3">
                {/* Left Side - PO Details */}
                {poDetails && (
                  <Card className="flex-1">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Purchase Order Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs text-muted-foreground">Supplier</p>
                            <p className="font-medium text-sm">{poDetails.supplier_name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs text-muted-foreground">PO Date</p>
                            <p className="font-medium text-sm">{formatDate(poDetails.po_date)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs text-muted-foreground">PO Rate</p>
                            <p className="font-medium text-sm text-blue-600">{formatCurrency(poDetails.rate)}/qtl</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs text-muted-foreground">Status</p>
                            <Badge 
                              variant={
                                poDetails.status === 'CLOSED' ? 'secondary' :
                                poDetails.status === 'COMPLETED' ? 'default' :
                                'outline'
                              }
                              className="text-xs"
                            >
                              {poDetails.status}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <Separator />

                      {/* Weight Summary */}
                      <div className="space-y-2">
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
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Right Side - Current Entry Details */}
                {currentEntry ? (
                  <Card className="flex-1">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center justify-between">
                        <span>Current Entry Details</span>
                        <Badge variant="default" className="text-xs">
                          Order #{currentEntry.order}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground">Vehicle No</p>
                          <p className="font-medium">{currentEntry.vehicle_no}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Entry Time</p>
                          <p className="font-medium text-sm">{formatDateTime(currentEntry.entry_time)}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground">Bill No</p>
                          <p className="font-medium">{currentEntry.bill_no || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Bill Rate</p>
                          <p className="font-medium text-sm">
                            {currentEntry.rate ? (
                              <span className={parseFloat(currentEntry.rate) > parseFloat(poDetails?.rate || "0") ? "text-red-600 font-bold" : ""}>
                                {formatCurrency(currentEntry.rate)}/qtl
                                {parseFloat(currentEntry.rate) > parseFloat(poDetails?.rate || "0") && (
                                  <TrendingUp className="inline h-3 w-3 ml-1" />
                                )}
                              </span>
                            ) : 'N/A'}
                          </p>
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Bill Weight</span>
                          <span className="font-bold text-blue-600">{formatNumber(currentEntry.bill_weight)} qtl</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Bill Amount</span>
                          <span className="font-bold text-green-600">{formatCurrency(currentEntry.bill_amount)}</span>
                        </div>
                        
                        {/* Detailed Deductions */}
                        {currentEntry.deduction && (
                          <>
                            <Separator className="my-2" />
                            <div className="text-xs font-semibold text-muted-foreground mb-1">DEDUCTIONS:</div>
                            
                            <div className="grid grid-cols-2 gap-1 text-xs">
                              <div className="flex justify-between">
                                <span>Dalali:</span>
                                <span>{formatCurrency(currentEntry.deduction.dalali_amount || 0)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Labour:</span>
                                <span>{formatCurrency(currentEntry.deduction.labour_amount || 0)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Quality:</span>
                                <span>{formatCurrency(currentEntry.deduction.quality_deduction || 0)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>TDS:</span>
                                <span>{formatCurrency(currentEntry.deduction.tds_amount || 0)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Bardana:</span>
                                <span>{formatCurrency(currentEntry.deduction.bardana_deduction || 0)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>CD1%:</span>
                                <span>{formatCurrency(currentEntry.deduction.cd1_percentage_amount || 0)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Variation:</span>
                                <span>{formatCurrency(currentEntry.deduction.variation_deduction_amount || 0)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Bill Extra:</span>
                                <span>{formatCurrency(currentEntry.deduction.bill_extra || 0)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Bank Commission:</span>
                                <span>{formatCurrency(currentEntry.deduction.bank_commission || 0)}</span>
                              </div>
                            </div>
                            
                            <div className="flex justify-between items-center pt-1 border-t">
                              <span className="text-xs font-semibold text-muted-foreground">Total Deduction:</span>
                              <span className="font-bold text-red-600">
                                {formatCurrency(currentEntry.deduction.total_deduction_amount || 0)}
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex gap-2">
                          <Badge variant={currentEntry.truckout ? "default" : "secondary"} className="text-xs">
                            <Truck className="h-3 w-3 mr-1" />
                            {currentEntry.truckout ? "Out" : "In"}
                          </Badge>
                          {currentEntry.qa_status && (
                            <Badge variant="outline" className="text-xs">
                              QA ✓
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="flex-1">
                    <CardContent className="flex items-center justify-center h-full text-muted-foreground">
                      No entries found
                    </CardContent>
                  </Card>
                )}
                </div>

                {/* Bottom Section - All Other Entries Table */}
                <div className="px-6 pb-24"> {/* Added pb-24 to give space for sticky buttons */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">
                        Previous Entries ({otherEntries.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="max-h-[400px] overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[60px]">Order</TableHead>
                            <TableHead>Vehicle No</TableHead>
                            <TableHead>Entry Time</TableHead>
                            <TableHead>Bill No</TableHead>
                            <TableHead>Bill Weight</TableHead>
                            <TableHead>Bill Rate</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {otherEntries.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                No previous entries found
                              </TableCell>
                            </TableRow>
                          ) : (
                            otherEntries.map((entry: any) => (
                              <TableRow key={entry.weight_entry_id}>
                                <TableCell>
                                  <Badge variant="outline" className="text-xs">
                                    #{entry.order}
                                  </Badge>
                                </TableCell>
                                <TableCell className="font-medium">{entry.vehicle_no}</TableCell>
                                <TableCell className="text-sm">{formatDateTime(entry.entry_time)}</TableCell>
                                <TableCell>{entry.bill_no || '-'}</TableCell>
                                <TableCell className="font-medium">{formatNumber(entry.bill_weight)} qtl</TableCell>
                                <TableCell>
                                  {entry.rate ? (
                                    <span className={parseFloat(entry.rate) > parseFloat(poDetails?.rate || "0") ? "text-red-600 font-medium" : ""}>
                                      {formatCurrency(entry.rate)}
                                      {parseFloat(entry.rate) > parseFloat(poDetails?.rate || "0") && (
                                        <TrendingUp className="inline h-3 w-3 ml-1" />
                                      )}
                                    </span>
                                  ) : '-'}
                                </TableCell>
                                <TableCell className="font-medium text-green-600">
                                  {formatCurrency(entry.bill_amount)}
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
                                      <Badge variant="outline" className="text-xs">
                                        QA
                                      </Badge>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </ScrollArea>
          )}

          {/* Fixed Button Section - Always at bottom */}
          <div className="sticky bottom-0 px-6 py-4 border-t bg-white z-10 shadow-lg">
            <div className="flex justify-between items-center">
              <div className="flex gap-2">
                {/* Force Close PO Button - Only show when status is PARTIAL */}
                {!isLoading && poDetails && (
                  <Button
                    variant="destructive"
                    onClick={() => setShowForceCloseModal(true)}
                    disabled={isClosing || poDetails.status !== 'PARTIAL' || !currentEntry}
                    className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    <Calculator className="h-4 w-4" />
                    {poDetails.status === 'PARTIAL' ? 'Force Close PO' : `Cannot Force Close (${poDetails.status})`}
                  </Button>
                )}
                {isLoading && (
                  <div className="text-sm text-muted-foreground">Loading...</div>
                )}
              </div>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Close PO Confirmation Dialog */}
      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Close Purchase Order
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to close Purchase Order <strong>{poNumber}</strong>?
              <br /><br />
              This action will:
              <ul className="list-disc list-inside space-y-1 mt-2">
                <li>Mark the PO as CLOSED</li>
                <li>Prevent any new entries from being added</li>
                <li>This action cannot be undone</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleClosePO}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Yes, Close PO
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Force Close with Market Rate Modal */}
      <Dialog open={showForceCloseModal} onOpenChange={setShowForceCloseModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-orange-600" />
              Force Close PO - Market Rate Adjustment
            </DialogTitle>
            <DialogDescription>
              Enter the current market rate to calculate bal sauda deduction before closing the PO.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Current PO Details */}
            <div className="p-4 bg-gray-50 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">PO Rate:</span>
                <span className="font-medium">{formatCurrency(poDetails?.rate || 0)}/qtl</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Remaining Weight:</span>
                <span className="font-medium text-orange-600">{formatNumber(remainingWeight)} qtl</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Current Bal Sauda:</span>
                <span className="font-medium">{formatCurrency(currentEntry?.deduction?.bal_sauda || 0)}</span>
              </div>
            </div>

            {/* Market Rate Input */}
            <div className="space-y-2">
              <Label htmlFor="marketRate">Current Market Rate (₹/qtl) *</Label>
              <Input
                id="marketRate"
                type="number"
                placeholder="Enter current market rate"
                value={marketRate}
                onChange={(e) => setMarketRate(e.target.value)}
                min="0"
                step="0.01"
              />
            </div>

            {/* Calculation Preview */}
            {marketRate && !isNaN(parseFloat(marketRate)) && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                <p className="font-medium text-blue-800">Calculation Preview:</p>
                {parseFloat(marketRate) > parseFloat(poDetails?.rate || "0") ? (
                  <>
                    <div className="text-sm text-blue-700">
                      Deduction = (Market Rate - PO Rate) × Remaining Weight
                    </div>
                    <div className="text-sm text-blue-700">
                      Deduction = (₹{marketRate} - ₹{poDetails?.rate}) × {formatNumber(remainingWeight)} qtl
                    </div>
                    <div className="text-sm font-bold text-blue-800">
                      Additional Bal Sauda: ₹{((parseFloat(marketRate) - parseFloat(poDetails?.rate || "0")) * remainingWeight).toFixed(2)}
                    </div>
                    <div className="text-sm text-blue-700">
                      New Bal Sauda Total: ₹{(parseFloat(currentEntry?.deduction?.bal_sauda || "0") + (parseFloat(marketRate) - parseFloat(poDetails?.rate || "0")) * remainingWeight).toFixed(2)}
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-blue-700">
                    No deduction needed - Market rate is not higher than PO rate
                  </div>
                )}
              </div>
            )}

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Warning:</strong> This will force close the PO with {formatNumber(remainingWeight)} qtl remaining. 
                Any market rate difference will be adjusted in the current entry's bal sauda.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForceCloseModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleForceCloseWithMarketRate}
              disabled={!marketRate || isNaN(parseFloat(marketRate)) || parseFloat(marketRate) <= 0 || isProcessingForceClose}
              className="bg-orange-600 hover:bg-orange-700"
            >
              {isProcessingForceClose ? 'Processing...' : 'Force Close PO'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Premature Close PO Confirmation Dialog */}
      <AlertDialog open={showPrematureCloseConfirm} onOpenChange={setShowPrematureCloseConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <X className="h-5 w-5 text-orange-600" />
              Force Close Purchase Order
            </AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-3">
                <p>Are you sure you want to <strong>force close</strong> Purchase Order <strong>{poNumber}</strong>?</p>
                
                <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <p className="font-medium text-orange-800 mb-2">⚠️ Warning: Premature Closure</p>
                  <p className="text-sm text-orange-700">
                    This PO appears to be incomplete. Current status: <strong>{poDetails?.status}</strong>
                  </p>
                  {remainingWeight > 0 && (
                    <p className="text-sm text-orange-700">
                      Remaining weight: <strong>{formatNumber(remainingWeight)} qtl</strong> out of {formatNumber(poTotalWeight)} qtl
                    </p>
                  )}
                </div>

                <p className="text-sm">This action will:</p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>Forcefully mark the PO as CLOSED</li>
                  <li>Close the PO even if weight targets are not met</li>
                  <li>Prevent any new entries from being added</li>
                  <li><strong>This action cannot be undone</strong></li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handlePrematureClosePO}
              className="bg-orange-600 text-white hover:bg-orange-700"
            >
              Yes, Force Close PO
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </>
  );
}