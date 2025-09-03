import { useState, useEffect } from "react";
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
import { Eye, X, Lock, Truck, Calendar, Package, User, DollarSign, AlertCircle } from "lucide-react";
import { useGetPOEntriesQuery, useClosePOMutation } from "@/store/api";
import { useToast } from "@/hooks/use-toast-redux";
import { Skeleton } from "@/components/ui/skeleton";

interface POEntriesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poNumber: string | null;
  onPOClosed?: () => void;
}

export function POEntriesModal({ 
  open, 
  onOpenChange, 
  poNumber,
  onPOClosed 
}: POEntriesModalProps) {
  const { show } = useToast();
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  
  // Fetch PO entries
  const { data: entriesData, isLoading, refetch } = useGetPOEntriesQuery(
    poNumber || "",
    {
      skip: !poNumber || !open,
    }
  );

  // Close PO mutation
  const [closePO, { isLoading: isClosing }] = useClosePOMutation();

  const entries = entriesData?.data || [];
  const poDetails = entriesData?.po_details;
  const summary = entriesData?.summary;

  // Calculate bill weight sum and remaining weight (all in quintals)
  const totalBillWeight = entries.reduce((sum, entry) => {
    const billWeight = parseFloat(entry.bill_weight) || 0;
    return sum + billWeight;
  }, 0);
  const poTotalWeight = poDetails?.po_total_weight_quintals || 0;
  const remainingWeight = poTotalWeight - totalBillWeight;
  
  console.log('Debug weights:', { 
    entries: entries.length, 
    totalBillWeight, 
    poTotalWeight, 
    remainingWeight,
    firstEntryBillWeight: entries[0]?.bill_weight
  });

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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(amount);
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

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Purchase Order Entries - {poNumber}
            </DialogTitle>
            <DialogDescription>
              View all weight bridge entries associated with this purchase order
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : (
            <>
              {/* PO Summary Card */}
              {poDetails && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Purchase Order Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Supplier</p>
                          <p className="font-medium">{poDetails.supplier_name}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">PO Date</p>
                          <p className="font-medium">{formatDate(poDetails.po_date)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Rate</p>
                          <p className="font-medium">{formatCurrency(poDetails.rate)}</p>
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
                          >
                            {poDetails.status}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Summary Stats */}
                    {summary && (
                      <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t">
                        <div>
                          <p className="text-xs text-muted-foreground">Total Entries</p>
                          <p className="text-lg font-bold">{summary.total_entries}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Total Amount</p>
                          <p className="text-lg font-bold text-green-600">
                            {formatCurrency(summary.total_amount)}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Weight Tracking */}
                    {poDetails && (
                      <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t">
                        <div>
                          <p className="text-xs text-muted-foreground">PO Total Weight</p>
                          <p className="text-lg font-bold text-blue-600">{formatNumber(poTotalWeight)} quintals</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Bill Weight Received</p>
                          <p className="text-lg font-bold text-green-600">{formatNumber(totalBillWeight)} quintals</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Remaining Weight</p>
                          <p className="text-lg font-bold text-orange-600">{formatNumber(remainingWeight)} quintals</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Entries Table */}
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Entry ID</TableHead>
                      <TableHead>Vehicle No</TableHead>
                      <TableHead>Entry Time</TableHead>
                      <TableHead>Gross Weight</TableHead>
                      <TableHead>Tare Weight</TableHead>
                      <TableHead>Net Weight</TableHead>
                      <TableHead>Bill Weight</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                          No entries found for this purchase order
                        </TableCell>
                      </TableRow>
                    ) : (
                      entries.map((entry: any) => (
                        <TableRow key={entry.weight_entry_id}>
                          <TableCell className="font-mono text-sm">
                            {entry.weight_entry_id.slice(0, 8)}...
                          </TableCell>
                          <TableCell className="font-medium">{entry.vehicle_no}</TableCell>
                          <TableCell>{formatDateTime(entry.entry_time)}</TableCell>
                          <TableCell>{formatNumber(entry.gross_weight)} kg</TableCell>
                          <TableCell>{formatNumber(entry.tare_weight)} kg</TableCell>
                          <TableCell className="font-medium">
                            {formatNumber(entry.net_weight)} kg
                          </TableCell>
                          <TableCell>{formatNumber(entry.bill_weight)} quintals</TableCell>
                          <TableCell className="font-medium text-green-600">
                            {formatCurrency(entry.total_amt)}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {entry.truckout ? (
                                <Badge variant="default" className="text-xs">
                                  <Truck className="h-3 w-3 mr-1" />
                                  Out
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="text-xs">
                                  <Truck className="h-3 w-3 mr-1" />
                                  In
                                </Badge>
                              )}
                              {entry.qa_status && (
                                <Badge variant="outline" className="text-xs">
                                  QA ✓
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
            </>
          )}

          <DialogFooter className="flex justify-between">
            <div className="flex gap-2">
              {poDetails?.status === 'OPEN' && (
                <Button
                  variant="destructive"
                  onClick={() => setShowCloseConfirm(true)}
                  disabled={isClosing}
                  className="flex items-center gap-2"
                >
                  <Lock className="h-4 w-4" />
                  Close PO
                </Button>
              )}
            </div>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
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
    </>
  );
}