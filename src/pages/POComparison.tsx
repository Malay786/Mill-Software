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
import { POMatchModal } from "@/components/modals/POMatchModal";
import { useLocation } from "react-router-dom";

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

export default function POComparison() {
  const [trucks, setTrucks] = useState<TruckData[]>([]);
  const [selectedTruck, setSelectedTruck] = useState<TruckData | null>(null);
  const [showModal, setShowModal] = useState(false);
  const location = useLocation();

  useEffect(() => {
    // Load all processed trucks
    const processedTrucks = localStorage.getItem('processedTrucks');
    if (processedTrucks) {
      setTrucks(JSON.parse(processedTrucks));
    }

    // If coming from Truck In page with selected truck
    if (location.state?.selectedTruck) {
      setSelectedTruck(location.state.selectedTruck);
      setShowModal(true);
    }
  }, [location.state]);

  const handleMatchPO = (truck: TruckData) => {
    setSelectedTruck(truck);
    setShowModal(true);
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">PO Comparison</h1>
        <p className="text-muted-foreground mt-1">
          Compare truck entries with purchase orders.
        </p>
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
                  No truck entries available for PO comparison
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
                    <Button
                      size="sm"
                      onClick={() => handleMatchPO(truck)}
                    >
                      Match PO
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {selectedTruck && (
        <POMatchModal
          open={showModal}
          onOpenChange={setShowModal}
          truck={selectedTruck}
        />
      )}
    </div>
  );
}