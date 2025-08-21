import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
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
import { LoadingSpinner } from "@/components/LoadingSpinner";

export default function QAPanel() {
  const [selectedEntry, setSelectedEntry] = useState<WeightBridgeEntry | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { truckId } = useParams();
  const location = useLocation();
  const { toast } = useToast();

  // Fetch QA panel entries from API
  const { 
    data: weightBridgeData, 
    isLoading: weightBridgeLoading, 
    error: weightBridgeError 
  } = useGetQAPanelEntriesQuery({
    page: 1,
    ordering: '-entry_time'
  });

  const entries: WeightBridgeEntry[] = weightBridgeData?.results || [];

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

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">PO No</TableHead>
              <TableHead className="whitespace-nowrap">Vehicle Number</TableHead>
              <TableHead className="whitespace-nowrap">Supplier Name</TableHead>
              <TableHead className="whitespace-nowrap">Gross Weight</TableHead>
              <TableHead className="whitespace-nowrap">Tare Weight</TableHead>
              <TableHead className="whitespace-nowrap">Net Weight</TableHead>
              <TableHead className="whitespace-nowrap">Bill Weight</TableHead>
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
                         {filteredEntries.length === 0 ? (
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
                    {Number(entry.gross_weight).toFixed(2)} kg
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {Number(entry.tare_weight).toFixed(2)} kg
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {Number(entry.net_weight).toFixed(2)} kg
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {Number(entry.bill_weight).toFixed(2)} kg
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