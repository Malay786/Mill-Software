import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Search, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { QAModal } from "@/components/modals/QAModal";
import { useParams, useLocation } from "react-router-dom";
import { useGetQAPanelEntriesQuery, WeightBridgeEntry } from "@/store/api";
import { RECEIVER_NAME, RECEIVER_GST } from "@/constants";
import { LoadingSpinner } from "@/components/LoadingSpinner";

export default function QAPanel() {
  const [selectedEntry, setSelectedEntry] = useState<WeightBridgeEntry | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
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
  const { truckId } = useParams();
  const location = useLocation();
  const { toast } = useToast();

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

  // Fetch QA panel entries from API
  const { 
    data: weightBridgeData, 
    isLoading: weightBridgeLoading, 
    error: weightBridgeError 
  } = useGetQAPanelEntriesQuery({
    page: currentPage,
    ordering: '-entry_time',
    ...debouncedFilters
  });

  const entries: WeightBridgeEntry[] = weightBridgeData?.results || [];
  const totalPages = weightBridgeData?.count ? Math.ceil(weightBridgeData.count / 10) : 0;

  // Filter entries based on status
  const filteredEntries = entries.filter((entry) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "completed") return entry.qa_status;
    if (statusFilter === "pending") return !entry.qa_status;
    return true;
  });

  useEffect(() => {
    // If coming from Truck In page with specific entry
    if (truckId && location.state?.entry) {
      setSelectedEntry(location.state.entry);
      setShowModal(true);
    }
  }, [truckId, location.state]);

  const handleQA = (entry: WeightBridgeEntry) => {
    setSelectedEntry(entry);
    setShowModal(true);
  };

  if (weightBridgeLoading) {
    return <LoadingSpinner />;
  }

  if (weightBridgeError) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <p className="text-destructive">Failed to load weight bridge entries</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-foreground">QA Panel</h1>
            <p className="text-muted-foreground mt-1">
              Quality assurance panel for weight bridge entries.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Label htmlFor="status-filter" className="text-sm font-medium">Status:</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="completed">QA Completed</SelectItem>
                <SelectItem value="pending">Pending QA</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 p-4 border rounded-lg">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="h-5 w-5" />
          <h3 className="font-medium">Filters</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <Label htmlFor="vehicle_no">Vehicle No</Label>
            <Input
              id="vehicle_no"
              placeholder="Search vehicle number... (min 3 chars)"
              value={filters.vehicle_no}
              onChange={(e) => setFilters(prev => ({ ...prev, vehicle_no: e.target.value }))}
              className={filters.vehicle_no.length > 0 && filters.vehicle_no.length < 3 ? "border-yellow-500" : ""}
            />
            {filters.vehicle_no.length > 0 && filters.vehicle_no.length < 3 && (
              <p className="text-xs text-yellow-600 mt-1">Type at least 3 characters to search</p>
            )}
          </div>
          
          <div>
            <Label htmlFor="po_no">PO Number</Label>
            <Input
              id="po_no"
              placeholder="Search PO number... (min 3 chars)"
              value={filters.po_no}
              onChange={(e) => setFilters(prev => ({ ...prev, po_no: e.target.value }))}
              className={filters.po_no.length > 0 && filters.po_no.length < 3 ? "border-yellow-500" : ""}
            />
            {filters.po_no.length > 0 && filters.po_no.length < 3 && (
              <p className="text-xs text-yellow-600 mt-1">Type at least 3 characters to search</p>
            )}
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
        <div>
          <Button 
            variant="outline" 
            onClick={() => {
              const clearedFilters = {
                vehicle_no: "",
                supplier_id: "",
                po_no: "",
                date_from: "",
                date_to: "",
              };
              setFilters(clearedFilters);
              setDebouncedFilters(clearedFilters);
              setCurrentPage(1);
            }}
          >
            Clear Filters
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">PO No</TableHead>
              <TableHead className="whitespace-nowrap">Vehicle Number</TableHead>
              <TableHead className="whitespace-nowrap">Supplier Name</TableHead>
              <TableHead className="whitespace-nowrap">Gross Weight (kg)</TableHead>
              <TableHead className="whitespace-nowrap">Tare Weight (kg)</TableHead>
              <TableHead className="whitespace-nowrap">Net Weight (kg)</TableHead>
              <TableHead className="whitespace-nowrap">Bill Weight (quintal)</TableHead>
              <TableHead className="whitespace-nowrap">Bag Quantity</TableHead>
              <TableHead className="whitespace-nowrap">Rate</TableHead>
              <TableHead className="whitespace-nowrap">Bill Amount</TableHead>
              <TableHead className="whitespace-nowrap">Total Amount</TableHead>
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
            ) : filteredEntries.length === 0 ? (
               <TableRow>
                 <TableCell colSpan={14} className="text-center py-8 text-muted-foreground">
                   {entries.length === 0 
                     ? "No trucked out entries pending QA" 
                     : `No entries found with status: ${statusFilter}`
                   }
                 </TableCell>
               </TableRow>
            ) : (
              filteredEntries.map((entry) => (
                <TableRow key={entry.weight_entry_id}>
                  <TableCell className="whitespace-nowrap">
                    {entry.po_no || '-'}
                  </TableCell>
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
                    ₹{Number(entry.bill_amount).toFixed(2)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    ₹{Number(entry.total_amt ?? entry.total_amount).toFixed(2)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant={entry.qa_status ? 'default' : 'destructive'}>
                      {entry.qa_status ? 'QA Completed' : 'Pending QA'}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {new Date(entry.entry_time).toLocaleString()}
                  </TableCell>
                                     <TableCell className="whitespace-nowrap">
                     <Button
                       size="sm"
                       onClick={() => handleQA(entry)}
                       disabled={entry.qa_status}
                     >
                       QA
                     </Button>
                   </TableCell>
                 </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 p-4">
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

      {selectedEntry && (
        <QAModal
          open={showModal}
          onOpenChange={setShowModal}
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