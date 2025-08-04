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
import { QAModal } from "@/components/modals/QAModal";
import { useParams, useLocation } from "react-router-dom";

interface TruckData {
  id: string;
  vehicleNumber: string;
  supplierName: string;
  product: string;
  state: string;
  scannedWeight: number;
  grossWeight: number;
  entryTime: string;
}

export default function QAPanel() {
  const [trucks, setTrucks] = useState<TruckData[]>([]);
  const [selectedTruck, setSelectedTruck] = useState<TruckData | null>(null);
  const [showModal, setShowModal] = useState(false);
  const { truckId } = useParams();
  const location = useLocation();

  useEffect(() => {
    // Load all processed trucks
    const processedTrucks = localStorage.getItem('processedTrucks');
    if (processedTrucks) {
      setTrucks(JSON.parse(processedTrucks));
    }

    // If coming from Truck In page with specific truck
    if (truckId && location.state?.truck) {
      setSelectedTruck(location.state.truck);
      setShowModal(true);
    }
  }, [truckId, location.state]);

  const handleQA = (truck: TruckData) => {
    setSelectedTruck(truck);
    setShowModal(true);
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">QA Panel</h1>
        <p className="text-muted-foreground mt-1">
          Quality assurance panel for processed trucks.
        </p>
      </div>

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vehicle Number</TableHead>
              <TableHead>Supplier Name</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>State</TableHead>
              <TableHead>Scanned Weight</TableHead>
              <TableHead>Gross Weight</TableHead>
              <TableHead>Entry Time</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trucks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No trucks available for QA
                </TableCell>
              </TableRow>
            ) : (
              trucks.map((truck) => (
                <TableRow key={truck.id}>
                  <TableCell className="font-medium">{truck.vehicleNumber}</TableCell>
                  <TableCell>{truck.supplierName}</TableCell>
                  <TableCell>{truck.product}</TableCell>
                  <TableCell>{truck.state}</TableCell>
                  <TableCell>{truck.scannedWeight} kg</TableCell>
                  <TableCell>{truck.grossWeight} kg</TableCell>
                  <TableCell>{new Date(truck.entryTime).toLocaleString()}</TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      onClick={() => handleQA(truck)}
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

      {selectedTruck && (
        <QAModal
          open={showModal}
          onOpenChange={setShowModal}
          truck={selectedTruck}
        />
      )}
    </div>
  );
}