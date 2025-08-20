import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ScanBillModal } from "@/components/modals/ScanBillModal";
import { ViewTruckModal } from "@/components/modals/ViewTruckModal";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useCreateOCRSessionMutation,
  useGetOCRSessionsQuery,
  useGetSessionSummaryQuery,
  useGetWeightBridgeEntriesQuery,
  useGetTodaySummaryQuery,
  OCRSession,
  ProcessingStatus,
  WeightBridgeEntry,
} from "@/store/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";

export default function TruckIn() {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  const [showScanModal, setShowScanModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<WeightBridgeEntry | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const navigate = useNavigate();

  // OCR Processing hooks
  const { data: sessionsData, isLoading: sessionsLoading } = useGetOCRSessionsQuery(undefined);

  // Weight Bridge hooks
  const { 
    data: weightBridgeData, 
    isLoading: weightBridgeLoading, 
    error: weightBridgeError 
  } = useGetWeightBridgeEntriesQuery({
    page: 1,
    ordering: '-entry_time'
  });

  const { 
    data: todaySummaryData, 
    isLoading: todaySummaryLoading 
  } = useGetTodaySummaryQuery(undefined);

  // Derived data
  const sessions = sessionsData?.data || [];
  const weightBridgeEntries = weightBridgeData?.results || [];
  const todaySummary = todaySummaryData;

  // Filter entries based on status
  const filteredEntries = weightBridgeEntries.filter((entry) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "completed") return entry.truckout;
    if (statusFilter === "pending") return !entry.truckout;
    return true;
  });

  const handleQAPanel = (entry: WeightBridgeEntry) => {
    navigate(`/qa-panel/${entry.weight_entry_id}`, { state: { entry } });
  };

  const handleView = (entry: WeightBridgeEntry) => {
    setSelectedEntry(entry);
    setShowViewModal(true);
  };

  const handleCompare = (entry: WeightBridgeEntry) => {
    navigate('/po-comparison', { state: { selectedEntry: entry } });
  };

  // Check permissions
  const canProcessOCR = ['ADMIN', 'WEIGHT_OPERATOR', 'DATA_ENTRY'].includes(currentUser?.role || '');
  
  // Debug logging
  console.log('🔍 TruckIn - Current user:', currentUser);
  console.log('🔍 TruckIn - User role:', currentUser?.role);
  console.log('🔍 TruckIn - Can process OCR:', canProcessOCR);
  console.log('🔍 TruckIn - Weight bridge entries:', weightBridgeEntries);
  console.log('🔍 TruckIn - Today summary:', todaySummary);

  const handleTruckProcessed = () => {
    show({
      title: "Success",
      description: "Truck In completed successfully.",
      variant: 'success',
    });
  };

  const handleStartScanning = () => {
    setShowScanModal(true);
  };

  if (sessionsLoading || weightBridgeLoading || todaySummaryLoading) {
    return <LoadingSpinner />;
  }

  if (!canProcessOCR) {
    return (
      <div className="p-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-red-500">Access denied. Only administrators, weight operators, and data entry users can process OCR documents.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 min-w-0">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Truck In Process</h1>
          <p className="text-muted-foreground mt-1">
            Manage incoming trucks, scan documents, and process weighing.
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            Current User: {currentUser?.name} ({currentUser?.role})
          </p>
          {todaySummary && (
            <p className="text-sm text-muted-foreground mt-1">
              Today's Entries: {todaySummary.total_entries}
            </p>
          )}
        </div>
        <Button 
          onClick={handleStartScanning} 
          className="bg-primary hover:bg-primary/90 flex-shrink-0"
        >
          Scan Bill
        </Button>
      </div>

      {/* Weight Bridge Entries Table */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Weight Bridge Entries</CardTitle>
            <div className="flex items-center space-x-2">
              <Label htmlFor="status-filter" className="text-sm font-medium">Status:</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {weightBridgeError && (
            <p className="text-red-500 text-sm">
              Error loading data: {JSON.stringify(weightBridgeError)}
            </p>
          )}
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Vehicle Number</TableHead>
                  <TableHead className="whitespace-nowrap">Supplier Name</TableHead>
                  <TableHead className="whitespace-nowrap">Gross Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Tare Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Net Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Bill Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Bag Quantity</TableHead>
                  <TableHead className="whitespace-nowrap">Rate (₹)</TableHead>
                  <TableHead className="whitespace-nowrap">Total Amount (₹)</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Entry Time</TableHead>
                  <TableHead className="whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEntries.length > 0 ? (
                  filteredEntries.map((entry) => (
                    <TableRow key={entry.weight_entry_id}>
                      <TableCell className="font-medium whitespace-nowrap">
                        {entry.vehicle_no}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {entry.supplier.name}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(entry.gross_weight).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(entry.tare_weight).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(entry.net_weight).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(entry.bill_weight).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {entry.bag_quantity}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        ₹{Number(entry.rate).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        ₹{Number(entry.total_amt ?? entry.total_amount).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant={entry.truckout ? 'default' : 'destructive'}>
                          {entry.truckout ? 'Completed' : 'Pending'}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {new Date(entry.entry_time).toLocaleString()}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex space-x-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleView(entry)}
                          >
                            View
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleQAPanel(entry)}
                          >
                            QA Panel
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleCompare(entry)}
                          >
                            Compare
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={12} className="text-center py-8 text-muted-foreground">
                      {weightBridgeEntries.length === 0 
                        ? "No weight bridge entries found" 
                        : `No entries found with status: ${statusFilter}`
                      }
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Recent OCR Sessions */}
      {sessions.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Recent OCR Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {sessions.slice(0, 5).map((session: OCRSession) => (
                <div
                  key={session.session_id}
                  className="flex justify-between items-center p-3 border rounded-lg"
                >
                  <div>
                    <p className="font-medium">{session.vehicle_number || 'No Vehicle'}</p>
                    <p className="text-sm text-muted-foreground">{session.status}</p>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(session.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <ScanBillModal
        open={showScanModal}
        onOpenChange={setShowScanModal}
        onTruckProcessed={handleTruckProcessed}
      />
      {selectedEntry && (
        <ViewTruckModal
          open={showViewModal}
          onOpenChange={setShowViewModal}
          truck={{
            id: selectedEntry.weight_entry_id,
            vehicleNumber: selectedEntry.vehicle_no,
            supplierName: selectedEntry.supplier.name,
            product: 'Product', // This would need to come from OCR or PO data
            quantity: Number(selectedEntry.net_weight),
            bag: selectedEntry.bag_quantity,
            rate: Number(selectedEntry.rate),
            grossWeight: Number(selectedEntry.gross_weight),
            scannedWeight: Number(selectedEntry.bill_weight),
            totalAmount: Number(selectedEntry.total_amt ?? selectedEntry.total_amount ?? 0),
            state: selectedEntry.truckout ? 'Completed' : 'Pending QA',
            entryTime: selectedEntry.entry_time,
            receiverName: 'Agra Rollers',
            senderGST: selectedEntry.supplier.gst_no,
            receiverGST: 'GST123456789',
            hsnCode: '1001',
          }}
        />
      )}
    </div>
  );
}