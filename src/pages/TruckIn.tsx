import { useState, useEffect, useCallback } from "react";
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
import { Input } from "@/components/ui/input";
import { Search, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ScanBillModal } from "@/components/modals/ScanBillModal";
import { ViewTruckModal } from "@/components/modals/ViewTruckModal";
import { ProcuredGoodsModal } from "@/components/modals/ProcuredGoodsModal";
import { FinishedGoodsTruckOutModal } from "@/components/modals/FinishedGoodsTruckOutModal";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import { RECEIVER_NAME, RECEIVER_GST } from "@/constants";
import {
  useGetWeightBridgeEntriesQuery,
  useGetTodaySummaryQuery,
  WeightBridgeEntry,
  useLazyDownloadEntryPDFQuery,
  useGetFinishedGoodsEntriesQuery,
  useMarkFinishedGoodsLoadedMutation,
  FinishedGoodsEntry,
} from "@/store/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";

export default function TruckIn() {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  const [showScanModal, setShowScanModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showProcuredGoodsModal, setShowProcuredGoodsModal] = useState(false);
  const [showTruckOutModal, setShowTruckOutModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<WeightBridgeEntry | null>(null);
  const [selectedFinishedGoodsEntry, setSelectedFinishedGoodsEntry] = useState<FinishedGoodsEntry | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [procuredGoodsPage, setProcuredGoodsPage] = useState(1);
  const [filters, setFilters] = useState({
    vehicle_no: "",
    supplier_id: "",
    po_no: "",
    date_from: "",
    date_to: "",
  });

  // Debounced filters for API calls
  const [debouncedFilters, setDebouncedFilters] = useState({
    vehicle_no: "",
    supplier_id: "",
    po_no: "",
    date_from: "",
    date_to: "",
  });


  // Debouncing effect for search fields
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      // Only update debounced filters if search fields have at least 3 characters or are empty
      const shouldUpdate = 
        (filters.vehicle_no.length >= 3 || filters.vehicle_no.length === 0) &&
        (filters.po_no.length >= 3 || filters.po_no.length === 0);
      
      if (shouldUpdate) {
        setDebouncedFilters(filters);
      }
    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);
  }, [filters]);

  // Check if filters are updating to show skeleton
  const isFiltersUpdating = () => {
    // For dropdown filters (date_from, date_to) - show skeleton immediately when changed
    const dropdownFiltersChanged = 
      filters.date_from !== debouncedFilters.date_from ||
      filters.date_to !== debouncedFilters.date_to;
    
    // For text inputs - only show skeleton if they meet the 3-character rule and are different
    const textFiltersChanged = 
      (filters.vehicle_no !== debouncedFilters.vehicle_no && (filters.vehicle_no.length >= 3 || filters.vehicle_no.length === 0)) ||
      (filters.po_no !== debouncedFilters.po_no && (filters.po_no.length >= 3 || filters.po_no.length === 0));
    
    return dropdownFiltersChanged || textFiltersChanged;
  };

  // Weight Bridge hooks
  const { 
    data: weightBridgeData, 
    isLoading: weightBridgeLoading, 
    error: weightBridgeError 
  } = useGetWeightBridgeEntriesQuery({
    page: currentPage,
    ordering: '-entry_time',
    ...debouncedFilters
  });

  // PDF download hook (handles both local PDF and S3 presigned JSON)
  const [downloadEntryPDF] = useLazyDownloadEntryPDFQuery();

  const { 
    data: todaySummaryData, 
    isLoading: todaySummaryLoading 
  } = useGetTodaySummaryQuery(undefined);

  // Finished Goods hooks - only show entries that are not yet loaded
  const { 
    data: finishedGoodsData, 
    isLoading: finishedGoodsLoading 
  } = useGetFinishedGoodsEntriesQuery({
    page: procuredGoodsPage,
    ordering: '-entry_time',
    is_loaded: false, // Only show entries that haven't been loaded yet
  });

  const [markLoaded] = useMarkFinishedGoodsLoadedMutation();

  // Derived data
  const weightBridgeEntries = weightBridgeData?.results || [];
  const todaySummary = todaySummaryData;
  const totalPages = weightBridgeData?.count ? Math.ceil(weightBridgeData.count / 10) : 0;
  
  // Finished Goods derived data
  const finishedGoodsEntries = finishedGoodsData?.data?.results || [];
  const finishedGoodsTotalPages = finishedGoodsData?.data?.count ? Math.ceil(finishedGoodsData.data.count / 10) : 0;

  // Filter entries based on status (client-side filtering for status)
  const filteredEntries = weightBridgeEntries.filter((entry) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "completed") return entry.truckout;
    if (statusFilter === "pending") return !entry.truckout;
    return true;
  });

  const handleView = (entry: WeightBridgeEntry) => {
    setSelectedEntry(entry);
    setShowViewModal(true);
  };

  const handleDownloadPDF = async (entry: WeightBridgeEntry) => {
    try {
      const blob = await downloadEntryPDF(entry.weight_entry_id).unwrap();

      // If S3 response, backend returns JSON; blob.type should be application/json
      if (blob && typeof (blob as any).type === 'string' && (blob as any).type.includes('application/json')) {
        const text = await (blob as Blob).text();
        try {
          const data = JSON.parse(text);
          if (data?.success && data?.download_url) {
            window.open(data.download_url, '_blank');
            return;
          }
          show({ title: 'Download failed', description: data?.error || 'Unable to get download URL', variant: 'destructive' });
          return;
        } catch {
          show({ title: 'Download failed', description: 'Invalid response while fetching PDF', variant: 'destructive' });
          return;
        }
      }

      // Otherwise, treat as a PDF blob and trigger browser download
      const pdfBlob = blob as Blob;
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      // Try to extract filename from header isn't available via blob; fallback to entry id
      a.href = url;
      a.download = `${entry.weight_entry_id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      show({ title: 'Download started', description: 'Your PDF is downloading...', variant: 'success' });
    } catch (e: any) {
      show({ title: 'Download failed', description: e?.data?.error || 'Could not download PDF', variant: 'destructive' });
    }
  };

  // Check permissions
  const canProcessOCR = ['ADMIN', 'WEIGHT_OPERATOR', 'DATA_ENTRY', 'ACCOUNTANT'].includes(currentUser?.role || '');
  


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

  const handleProcuredGoods = () => {
    setShowProcuredGoodsModal(true);
  };

  const handleTruckInComplete = () => {
    // Reset to page 1 to show the new entry (new entries appear first due to ordering: '-entry_time')
    setProcuredGoodsPage(1);
    // The mutation already invalidates the cache, so the table will auto-refresh
  };

  const handleTruckOut = (entry: FinishedGoodsEntry) => {
    setSelectedFinishedGoodsEntry(entry);
    setShowTruckOutModal(true);
  };

  const handleTruckOutComplete = () => {
    // Reset to page 1 to show updated entries
    setProcuredGoodsPage(1);
    show({
      title: "Success",
      description: "Truck marked as out successfully",
      variant: 'success',
    });
  };

  if (weightBridgeLoading || todaySummaryLoading || finishedGoodsLoading) {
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
        <div className="flex gap-2 flex-shrink-0">
          <Button 
            onClick={handleStartScanning} 
            className="bg-primary hover:bg-primary/90"
          >
            Scan Bill
          </Button>
          <Button 
            onClick={handleProcuredGoods} 
            className="bg-primary hover:bg-primary/90"
          >
            Finished Goods
          </Button>
        </div>
      </div>

      {/* Weight Bridge Entries Table */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Weight Bridge Entries
            </CardTitle>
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
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <Label htmlFor="vehicle_no">Vehicle No</Label>
              <Input
                id="vehicle_no"
                placeholder="Search vehicle number..."
                value={filters.vehicle_no}
                onChange={(e) => setFilters(prev => ({ ...prev, vehicle_no: e.target.value }))}
              />
            </div>
            
            <div>
              <Label htmlFor="po_no">PO Number</Label>
              <Input
                id="po_no"
                placeholder="Search PO number..."
                value={filters.po_no}
                onChange={(e) => setFilters(prev => ({ ...prev, po_no: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="date_from">Date From</Label>
              <Input
                id="date_from"
                type="date"
                value={filters.date_from}
                onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="date_to">Date To</Label>
              <Input
                id="date_to"
                type="date"
                value={filters.date_to}
                onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
              />
            </div>
          </div>


          {/* Clear Filters Button */}
          <div className="mb-4">
            <Button 
              variant="outline" 
              onClick={() => {
                setFilters({
                  vehicle_no: "",
                  supplier_id: "",
                  po_no: "",
                  date_from: "",
                  date_to: "",
                });
                setCurrentPage(1);
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Vehicle Number</TableHead>
                  <TableHead className="whitespace-nowrap">Supplier Name</TableHead>
                  <TableHead className="whitespace-nowrap">PO Number</TableHead>
                  <TableHead className="whitespace-nowrap">Gross Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Tare Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Bill Weight (quintal)</TableHead>
                  <TableHead className="whitespace-nowrap">Net Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Bag Quantity</TableHead>
                  <TableHead className="whitespace-nowrap">Rate (₹)</TableHead>
                  <TableHead className="whitespace-nowrap">Bill Amount (₹)</TableHead>
                  <TableHead className="whitespace-nowrap">Total Amount (₹)</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Entry Time</TableHead>
                  <TableHead className="whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isFiltersUpdating() ? (
                  // Show skeleton rows while filters are updating
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      {Array.from({ length: 14 }).map((_, cellIndex) => (
                        <TableCell key={cellIndex} className="whitespace-nowrap">
                          <Skeleton className="h-4 w-20" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : filteredEntries.length > 0 ? (
                  filteredEntries.map((entry) => (
                    <TableRow key={entry.weight_entry_id}>
                      <TableCell className="font-medium whitespace-nowrap">
                        {entry.vehicle_no}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {entry.supplier.name}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {entry.po_no || '-'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(entry.gross_weight).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(entry.tare_weight).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(entry.bill_weight).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(entry.net_weight).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {entry.bag_quantity}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        ₹{Number(entry.rate).toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        ₹{Number(entry.bill_amount).toFixed(2)}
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
                        <div className="flex items-center gap-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleView(entry)}
                          >
                            View
                          </Button>
                          <Button 
                            size="sm" 
                            onClick={() => handleDownloadPDF(entry)}
                          >
                            Download PDF
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={14} className="text-center py-8 text-muted-foreground">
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages} ({weightBridgeData?.count || 0} total entries)
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                {/* Page Selection */}
                <Select value={currentPage.toString()} onValueChange={(value) => setCurrentPage(parseInt(value))}>
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <SelectItem key={page} value={page.toString()}>
                        {page}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Procurred Goods Table */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Finished Goods Table
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Vehicle Number</TableHead>
                  <TableHead className="whitespace-nowrap">Tare Weight</TableHead>
                  <TableHead className="whitespace-nowrap">Entry Time</TableHead>
                  <TableHead className="whitespace-nowrap">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {finishedGoodsLoading ? (
                  // Show skeleton rows while loading
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      {Array.from({ length: 4 }).map((_, cellIndex) => (
                        <TableCell key={cellIndex} className="whitespace-nowrap">
                          <Skeleton className="h-4 w-20" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : finishedGoodsEntries.length > 0 ? (
                  finishedGoodsEntries.map((entry) => (
                    <TableRow key={entry.entry_id}>
                      <TableCell className="font-medium whitespace-nowrap">
                        {entry.vehicle_no}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(entry.empty_truck_weight).toFixed(2)} kg
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {new Date(entry.entry_time).toLocaleString()}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {!entry.is_loaded && (
                          <Button 
                            size="sm" 
                            onClick={() => handleTruckOut(entry)}
                          >
                            Truck Out
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No procured goods entries found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {finishedGoodsTotalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Page {procuredGoodsPage} of {finishedGoodsTotalPages} ({finishedGoodsData?.data?.count || 0} total entries)
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setProcuredGoodsPage(prev => Math.max(1, prev - 1))}
                  disabled={procuredGoodsPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                {/* Page Selection */}
                <Select value={procuredGoodsPage.toString()} onValueChange={(value) => setProcuredGoodsPage(parseInt(value))}>
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: finishedGoodsTotalPages }, (_, i) => i + 1).map((page) => (
                      <SelectItem key={page} value={page.toString()}>
                        {page}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setProcuredGoodsPage(prev => Math.min(finishedGoodsTotalPages, prev + 1))}
                  disabled={procuredGoodsPage === finishedGoodsTotalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ScanBillModal
        open={showScanModal}
        onOpenChange={setShowScanModal}
        onTruckProcessed={handleTruckProcessed}
      />
      <ProcuredGoodsModal
        open={showProcuredGoodsModal}
        onOpenChange={setShowProcuredGoodsModal}
        onTruckIn={handleTruckInComplete}
      />
      <FinishedGoodsTruckOutModal
        open={showTruckOutModal}
        onOpenChange={setShowTruckOutModal}
        entry={selectedFinishedGoodsEntry}
        onTruckOutComplete={handleTruckOutComplete}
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
            receiverName: RECEIVER_NAME,
            senderGST: selectedEntry.supplier.gst_no,
            receiverGST: RECEIVER_GST,
            hsnCode: '1001',
          }}
        />
      )}
    </div>
  );
}