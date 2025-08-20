import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useGetTruckoutEntriesQuery, WeightBridgeEntry } from "@/store/api";

export default function TruckOut() {
  const { data, isLoading, error } = useGetTruckoutEntriesQuery({ page: 1 });
  const entries: WeightBridgeEntry[] = data?.results || [];
  const navigate = useNavigate();

  const handleQAPanel = (entry: WeightBridgeEntry) => {
    navigate(`/qa-panel/${entry.weight_entry_id}`, { state: { entry } });
  };

  const handleCompare = (entry: WeightBridgeEntry) => {
    navigate('/po-comparison', { state: { selectedEntry: entry } });
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Truck Out</h1>
        <p className="text-muted-foreground mt-1">List of all truck-out entries.</p>
      </div>

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">Vehicle No</TableHead>
              <TableHead className="whitespace-nowrap">Supplier</TableHead>
              <TableHead className="whitespace-nowrap">Gross Wt</TableHead>
              <TableHead className="whitespace-nowrap">Tare Wt</TableHead>
              <TableHead className="whitespace-nowrap">Net Wt</TableHead>
              <TableHead className="whitespace-nowrap">Bill Wt</TableHead>
              <TableHead className="whitespace-nowrap">Bags</TableHead>
              <TableHead className="whitespace-nowrap">Rate</TableHead>
              <TableHead className="whitespace-nowrap">Total Amount</TableHead>
              <TableHead className="whitespace-nowrap">PO No</TableHead>
              <TableHead className="whitespace-nowrap">Bill No</TableHead>
              <TableHead className="whitespace-nowrap">Bill Amount</TableHead>
              <TableHead className="whitespace-nowrap">Entry Time</TableHead>
              <TableHead className="whitespace-nowrap">Truckout Time</TableHead>
              <TableHead className="whitespace-nowrap">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={15} className="text-center py-8 text-muted-foreground">
                  Loading...
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={15} className="text-center py-8 text-destructive">
                  Failed to load entries
                </TableCell>
              </TableRow>
            ) : entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={15} className="text-center py-8 text-muted-foreground">
                  No truck-out entries found
                </TableCell>
              </TableRow>
            ) : (
              entries.map((entry) => (
                <TableRow key={entry.weight_entry_id}>
                  <TableCell className="font-medium whitespace-nowrap">{entry.vehicle_no}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.supplier.name}</TableCell>
                  <TableCell className="whitespace-nowrap">{Number(entry.gross_weight).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{Number(entry.tare_weight).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{Number(entry.net_weight).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{Number(entry.bill_weight).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.bag_quantity}</TableCell>
                  <TableCell className="whitespace-nowrap">₹{Number(entry.rate).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">₹{Number(entry.total_amt ?? entry.total_amount).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.po_no || '-'}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.bill_no || '-'}</TableCell>
                  <TableCell className="whitespace-nowrap">₹{Number(entry.bill_amount).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{new Date(entry.entry_time).toLocaleString()}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.truckout_time ? new Date(entry.truckout_time).toLocaleString() : '-'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    <div className="flex space-x-2">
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
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}