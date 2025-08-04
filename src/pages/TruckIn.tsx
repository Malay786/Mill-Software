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
import { ScanBillModal } from "@/components/modals/ScanBillModal";
import { ViewTruckModal } from "@/components/modals/ViewTruckModal";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

interface TruckData {
  id: string;
  vehicleNumber: string;
  supplierName: string;
  product: string;
  quantity: number;
  bag: number;
  rate: number;
  grossWeight: number;
  scannedWeight: number;
  totalAmount: number;
  state: string;
  entryTime: string;
}

export default function TruckIn() {
  const [showScanModal, setShowScanModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedTruck, setSelectedTruck] = useState<TruckData | null>(null);
  const [trucks, setTrucks] = useState<TruckData[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Load trucks from localStorage or API
    const savedTrucks = localStorage.getItem('processedTrucks');
    if (savedTrucks) {
      setTrucks(JSON.parse(savedTrucks));
    }
  }, []);

  const handleQAPanel = (truck: TruckData) => {
    navigate(`/qa-panel/${truck.id}`, { state: { truck } });
  };

  const handleView = (truck: TruckData) => {
    setSelectedTruck(truck);
    setShowViewModal(true);
  };

  const handleCompare = (truck: TruckData) => {
    navigate('/po-comparison', { state: { selectedTruck: truck } });
  };

  const handleTruckProcessed = (newTruck: TruckData) => {
    const updatedTrucks = [...trucks, newTruck];
    setTrucks(updatedTrucks);
    localStorage.setItem('processedTrucks', JSON.stringify(updatedTrucks));
    toast({
      title: "Success",
      description: "Truck In completed successfully.",
    });
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Truck In Process</h1>
          <p className="text-muted-foreground mt-1">
            Manage incoming trucks, scan documents, and process weighing.
          </p>
        </div>
        <Button onClick={() => setShowScanModal(true)} className="bg-primary hover:bg-primary/90">
          Scan Bill
        </Button>
      </div>

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vehicle Number</TableHead>
              <TableHead>Supplier Name</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead>Bag</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>Gross Weight</TableHead>
              <TableHead>Scanned Weight</TableHead>
              <TableHead>Total Amount</TableHead>
              <TableHead>State</TableHead>
              <TableHead>Entry Time</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trucks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={12} className="text-center py-8 text-muted-foreground">
                  No processed trucks for today
                </TableCell>
              </TableRow>
            ) : (
              trucks.map((truck) => (
                <TableRow key={truck.id}>
                  <TableCell className="font-medium">{truck.vehicleNumber}</TableCell>
                  <TableCell>{truck.supplierName}</TableCell>
                  <TableCell>{truck.product}</TableCell>
                  <TableCell>{truck.quantity}</TableCell>
                  <TableCell>{truck.bag}</TableCell>
                  <TableCell>₹{truck.rate}</TableCell>
                  <TableCell>{truck.grossWeight} kg</TableCell>
                  <TableCell>{truck.scannedWeight} kg</TableCell>
                  <TableCell>₹{truck.totalAmount}</TableCell>
                  <TableCell>{truck.state}</TableCell>
                  <TableCell>{new Date(truck.entryTime).toLocaleString()}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleQAPanel(truck)}
                      >
                        QA Panel
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleView(truck)}
                      >
                        View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCompare(truck)}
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

      <ScanBillModal
        open={showScanModal}
        onOpenChange={setShowScanModal}
        onTruckProcessed={handleTruckProcessed}
      />

      {selectedTruck && (
        <ViewTruckModal
          open={showViewModal}
          onOpenChange={setShowViewModal}
          truck={selectedTruck}
        />
      )}
    </div>
  );
}