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
import { Eye, X, Lock, Truck, Calendar, Package, User, DollarSign, AlertCircle, Clock, Weight, Hash, TrendingUp } from "lucide-react";
import { useGetPOEntriesQuery, useClosePOMutation, useUpdateBalSaudaMutation } from "@/store/api";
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
  const [showBalSaudaDialog, setShowBalSaudaDialog] = useState(false);
  const [balSaudaAmount, setBalSaudaAmount] = useState("");
  const [calculatedBalSauda, setCalculatedBalSauda] = useState(0);
  
  // Fetch PO entries
  const { data: entriesData, isLoading, refetch } = useGetPOEntriesQuery(
    poNumber || "",
    {
      skip: !poNumber || !open,
    }
  );

  // Close PO mutation
  const [closePO, { isLoading: isClosing }] = useClosePOMutation();
  const [updateBalSauda, { isLoading: isUpdatingBalSauda }] = useUpdateBalSaudaMutation();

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

  // Get other entries (excluding current) - sorted by order descending
  const otherEntries = entries
    .filter(entry => entry !== currentEntry)
    .sort((a, b) => b.order - a.order);

  // Calculate bill weight sum and remaining weight (all in quintals)
  const totalBillWeight = entries.reduce((sum, entry) => {
    const billWeight = parseFloat(entry.bill_weight) || 0;
    return sum + billWeight;
  }, 0);
  const poTotalWeight = poDetails?.po_total_weight_quintals || 0;
  const remainingWeight = poTotalWeight - totalBillWeight;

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

  const handleBalSaudaUpdate = async () => {
    if (!currentEntry) return;

    // Use the calculated amount
    const amountToUpdate = calculatedBalSauda;
    
    try {
      // Get existing bal sauda if any
      const existingBalSauda = currentEntry.deduction?.bal_sauda || 0;
      const totalBalSauda = parseFloat(existingBalSauda.toString()) + amountToUpdate;
      
      await updateBalSauda({
        weightEntryId: currentEntry.weight_entry_id,
        payload: { bal_sauda: totalBalSauda }
      }).unwrap();
      
      show({
        title: "Success",
        description: `Bal Sauda of ₹${amountToUpdate.toFixed(2)} added to deductions`,
        variant: 'success',
      });
      
      setShowBalSaudaDialog(false);
      setBalSaudaAmount("");
      setCalculatedBalSauda(0);
      refetch(); // Refresh the data
    } catch (error: any) {
      show({
        title: "Error",
        description: error?.data?.error || "Failed to update bal sauda",
        variant: 'destructive',
      });
    }
  };

  // Calculate bal sauda when opening dialog
  const openBalSaudaDialog = () => {
    if (!currentEntry || !poDetails) return;
    
    const billRate = parseFloat(currentEntry.rate) || 0;
    const poRate = parseFloat(poDetails.rate) || 0;
    const billWeight = parseFloat(currentEntry.bill_weight) || 0;
    
    // Calculate: (Bill Rate - PO Rate) × Bill Weight
    const calculated = (billRate - poRate) * billWeight;
    
    setCalculatedBalSauda(calculated);
    setBalSaudaAmount(calculated.toFixed(2));
    setShowBalSaudaDialog(true);
  };

  // Check if current entry's bill rate > PO rate
  const shouldShowBalSaudaButton = () => {
    if (!currentEntry || !poDetails) return false;
    const billRate = parseFloat(currentEntry.rate) || 0;
    const poRate = parseFloat(poDetails.rate) || 0;
    const hasExistingBalSauda = currentEntry.deduction && (parseFloat(currentEntry.deduction.bal_sauda) || 0) > 0;
    return billRate > poRate && !hasExistingBalSauda;
  };
  
  // Debug logging
  console.log('POEntriesModal Render:', {
    poDetails: poDetails,
    status: poDetails?.status,
    hasPoDetails: !!poDetails,
    shouldShowCloseButton: poDetails && poDetails.status === 'OPEN',
    shouldShowForceClose: poDetails && poDetails.status && poDetails.status !== 'CLOSED'
  });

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
                          <span className="text-xs text-muted-foreground">PO Total Weight</span>
                          <span className="font-bold text-blue-600">{formatNumber(poTotalWeight)} qtl</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Received Weight</span>
                          <span className="font-bold text-green-600">{formatNumber(totalBillWeight)} qtl</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Remaining Weight</span>
                          <span className="font-bold text-orange-600">{formatNumber(remainingWeight)} qtl</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Total Entries</span>
                          <span className="font-bold">{entries.length}</span>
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
                          <span className="font-bold text-green-600">{formatCurrency(currentEntry.total_amt)}</span>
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
                            </div>
                            
                            <div className="flex justify-between items-center pt-1 border-t">
                              <span className="text-xs font-semibold text-muted-foreground">Bal Sauda:</span>
                              <span className="font-medium text-orange-600">
                                {formatCurrency(currentEntry.deduction.bal_sauda || 0)}
                              </span>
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
                        
                        {/* Bal Sauda Button */}
                        {shouldShowBalSaudaButton() && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-orange-600 border-orange-600 hover:bg-orange-50"
                            onClick={openBalSaudaDialog}
                          >
                            <DollarSign className="h-4 w-4 mr-1" />
                            Add Bal Sauda
                          </Button>
                        )}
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
                        {otherEntries.length > 0 ? `Previous Entries (${otherEntries.length})` : 'All Entries'}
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
                            <TableHead>Bal Sauda</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(otherEntries.length > 0 ? otherEntries : entries).length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                                No entries found
                              </TableCell>
                            </TableRow>
                          ) : (
                            (otherEntries.length > 0 ? otherEntries : entries)
                              .map((entry: any) => (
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
                                  {formatCurrency(entry.total_amt)}
                                </TableCell>
                                <TableCell>
                                  {entry.deduction?.bal_sauda > 0 ? (
                                    <span className="text-orange-600 font-medium">
                                      {formatCurrency(entry.deduction.bal_sauda)}
                                    </span>
                                  ) : '-'}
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
                {/* Force Close PO Button - Always visible, disabled when CLOSED */}
                {!isLoading && (
                  <Button
                    variant="destructive"
                    onClick={() => setShowPrematureCloseConfirm(true)}
                    disabled={isClosing || !poDetails || poDetails.status === 'CLOSED'}
                    className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    <X className="h-4 w-4" />
                    Force Close PO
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

      {/* Bal Sauda Dialog */}
      <AlertDialog open={showBalSaudaDialog} onOpenChange={setShowBalSaudaDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add Bal Sauda to Deductions</AlertDialogTitle>
            <AlertDialogDescription>
              The bill rate is higher than the PO rate. The bal sauda amount has been calculated automatically.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Bill Rate:</span>
                <span className="font-medium">{formatCurrency(currentEntry?.rate || 0)}/qtl</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">PO Rate:</span>
                <span className="font-medium">{formatCurrency(poDetails?.rate || 0)}/qtl</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Rate Difference:</span>
                <span className="font-medium text-orange-600">
                  {formatCurrency((parseFloat(currentEntry?.rate || "0") - parseFloat(poDetails?.rate || "0")))}/qtl
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Bill Weight:</span>
                <span className="font-medium">{formatNumber(currentEntry?.bill_weight || 0)} qtl</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Calculation:</span>
                <span className="font-mono text-xs">
                  ({formatCurrency(currentEntry?.rate || 0)} - {formatCurrency(poDetails?.rate || 0)}) × {formatNumber(currentEntry?.bill_weight || 0)}
                </span>
              </div>
            </div>
            
            <div>
              <label className="text-sm font-medium">Bal Sauda Amount (₹)</label>
              <input
                type="number"
                className="w-full mt-1 px-3 py-2 border rounded-md bg-gray-100 font-bold text-lg"
                value={balSaudaAmount}
                readOnly
              />
              <p className="text-xs text-muted-foreground mt-1">
                This amount will be added to the deductions for this weight entry.
              </p>
            </div>
            
            {currentEntry?.deduction?.bal_sauda > 0 && (
              <Alert className="border-yellow-200 bg-yellow-50">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <AlertDescription className="text-sm">
                  Existing bal sauda: {formatCurrency(currentEntry.deduction.bal_sauda)}. 
                  This will add to the existing amount.
                </AlertDescription>
              </Alert>
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setShowBalSaudaDialog(false);
              setBalSaudaAmount("");
              setCalculatedBalSauda(0);
            }}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleBalSaudaUpdate}
              disabled={isUpdatingBalSauda || calculatedBalSauda <= 0}
              className="bg-orange-600 text-white hover:bg-orange-700"
            >
              {isUpdatingBalSauda ? "Adding to Deductions..." : `Add ₹${calculatedBalSauda.toFixed(2)} to Deductions`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}