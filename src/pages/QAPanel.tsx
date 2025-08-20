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
import { Download } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { QAModal } from "@/components/modals/QAModal";
import { useParams, useLocation } from "react-router-dom";
import { useGetWeightBridgeEntriesQuery, WeightBridgeEntry } from "@/store/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";

export default function QAPanel() {
  const [selectedEntry, setSelectedEntry] = useState<WeightBridgeEntry | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { truckId } = useParams();
  const location = useLocation();
  const { toast } = useToast();

  // Fetch weight bridge entries from API
  const { 
    data: weightBridgeData, 
    isLoading: weightBridgeLoading, 
    error: weightBridgeError 
  } = useGetWeightBridgeEntriesQuery({
    page: 1,
    ordering: '-entry_time'
  });

  const entries: WeightBridgeEntry[] = weightBridgeData?.results || [];

  // Filter entries based on status
  const filteredEntries = entries.filter((entry) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "completed") return entry.truckout;
    if (statusFilter === "pending") return !entry.truckout;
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

  const handleDownloadInvoice = async (entry: WeightBridgeEntry) => {
    try {
      // Check if PO number exists and has correct format
      if (!entry.po_no) {
        toast({
          title: "Error",
          description: "No PO number found for this entry",
          variant: "destructive",
        });
        return;
      }

      // Validate PO number format (should be like PO-YYYY-XXXX)
      const poNumberPattern = /^PO-\d{4}-\d{4}$/;
      if (!poNumberPattern.test(entry.po_no)) {
        toast({
          title: "Error",
          description: `Invalid PO number format: ${entry.po_no}. Expected format: PO-YYYY-XXXX`,
          variant: "destructive",
        });
        return;
      }

      // Set loading state
      setDownloadingInvoice(entry.weight_entry_id);

      // Get the access token from localStorage or auth context
      const token = localStorage.getItem('access_token') || sessionStorage.getItem('access_token');
      
      if (!token) {
        toast({
          title: "Error",
          description: "Authentication required. Please log in again.",
          variant: "destructive",
        });
        return;
      }

      // Call the download invoice API
      const apiUrl = `http://localhost:8000/api/v1/purchase-orders/download-invoice/${entry.po_no}/`;
      console.log('Downloading invoice from:', apiUrl);
      console.log('PO Number:', entry.po_no);
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Get the blob from the response
      const blob = await response.blob();
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Set filename based on PO number
      const filename = `invoice_${entry.po_no}.pdf`;
      a.download = filename;
      
      // Trigger download
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      // Clean up
      URL.revokeObjectURL(url);
      
      toast({
        title: "Success",
        description: `Invoice downloaded successfully for PO: ${entry.po_no}`,
      });
      
    } catch (error) {
      console.error('Error downloading invoice:', error);
      toast({
        title: "Error",
        description: "Failed to download invoice. Please try again.",
        variant: "destructive",
      });
    } finally {
      // Clear loading state
      setDownloadingInvoice(null);
    }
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
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">Vehicle Number</TableHead>
              <TableHead className="whitespace-nowrap">Supplier Name</TableHead>
              <TableHead className="whitespace-nowrap">Gross Weight</TableHead>
              <TableHead className="whitespace-nowrap">Tare Weight</TableHead>
              <TableHead className="whitespace-nowrap">Net Weight</TableHead>
              <TableHead className="whitespace-nowrap">Bill Weight</TableHead>
              <TableHead className="whitespace-nowrap">Bag Quantity</TableHead>
              <TableHead className="whitespace-nowrap">Rate</TableHead>
              <TableHead className="whitespace-nowrap">Total Amount</TableHead>
              <TableHead className="whitespace-nowrap">Status</TableHead>
              <TableHead className="whitespace-nowrap">Entry Time</TableHead>
              <TableHead className="whitespace-nowrap">Actions</TableHead>
              <TableHead className="whitespace-nowrap">Download Invoice</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
                         {filteredEntries.length === 0 ? (
               <TableRow>
                 <TableCell colSpan={13} className="text-center py-8 text-muted-foreground">
                   {entries.length === 0 
                     ? "No weight bridge entries available for QA" 
                     : `No entries found with status: ${statusFilter}`
                   }
                 </TableCell>
               </TableRow>
            ) : (
              filteredEntries.map((entry) => (
                <TableRow key={entry.weight_entry_id}>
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
                    ₹{Number(entry.total_amt ?? entry.total_amount).toFixed(2)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant={entry.truckout ? 'default' : 'destructive'}>
                      {entry.truckout ? 'Completed' : 'Pending QA'}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {new Date(entry.entry_time).toLocaleString()}
                  </TableCell>
                                     <TableCell className="whitespace-nowrap">
                     <Button
                       size="sm"
                       onClick={() => handleQA(entry)}
                       disabled={entry.truckout}
                     >
                       QA
                     </Button>
                   </TableCell>
                   <TableCell className="whitespace-nowrap">
                     <Button
                       size="sm"
                       variant="outline"
                       onClick={() => handleDownloadInvoice(entry)}
                       disabled={!entry.truckout || downloadingInvoice === entry.weight_entry_id}
                     >
                       <Download className="h-4 w-4 mr-1" />
                       {downloadingInvoice === entry.weight_entry_id ? 'Downloading...' : 'Invoice'}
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