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
import { TruckOutModal } from "@/components/modals/TruckOutModal";
import { useToast } from "@/hooks/use-toast";

interface TruckData {
  id: string;
  vehicleNumber: string;
  supplierName: string;
  product: string;
  state: string;
  grossWeight: number;
  entryTime: string;
  tearWeight?: number;
}

export default function TruckOut() {
  const [trucks, setTrucks] = useState<TruckData[]>([]);
  const [selectedTruck, setSelectedTruck] = useState<TruckData | null>(null);
  const [showModal, setShowModal] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Load trucks that completed Truck In but not marked as Out
    const processedTrucksStr = localStorage.getItem('processedTrucks');
    const outTrucksStr = localStorage.getItem('outTrucks') || '[]';

    let processedTrucks: TruckData[] = [];
    let completedOutTrucks: { id: string }[] = [];

    try {
      processedTrucks = processedTrucksStr ? JSON.parse(processedTrucksStr) : [];
    } catch {
      processedTrucks = [];
    }

    try {
      completedOutTrucks = JSON.parse(outTrucksStr);
    } catch {
      completedOutTrucks = [];
    }

    // Seed 2-3 dummy entries if none present
    if (!processedTrucks || processedTrucks.length === 0) {
      const now = new Date();
      const base = Date.now();
      const dummy: TruckData[] = [
        {
          id: `DUMMY-${base}-1`,
          vehicleNumber: "MH12AB1234",
          supplierName: "Sharma Traders",
          product: "Wheat",
          state: "Weighed-In",
          grossWeight: 18250,
          entryTime: new Date(now.getTime() - 1000 * 60 * 45).toISOString(),
        },
        {
          id: `DUMMY-${base}-2`,
          vehicleNumber: "GJ05CD5678",
          supplierName: "Patel Agro",
          product: "Rice",
          state: "Weighed-In",
          grossWeight: 20120,
          entryTime: new Date(now.getTime() - 1000 * 60 * 90).toISOString(),
        },
        {
          id: `DUMMY-${base}-3`,
          vehicleNumber: "RJ14EF9012",
          supplierName: "Verma Enterprises",
          product: "Barley",
          state: "Weighed-In",
          grossWeight: 17680,
          entryTime: new Date(now.getTime() - 1000 * 60 * 130).toISOString(),
        },
      ];
      localStorage.setItem('processedTrucks', JSON.stringify(dummy));
      processedTrucks = dummy;
    }

    const pendingTrucks = processedTrucks.filter((truck: TruckData) => 
      !completedOutTrucks.some((outTruck: { id: string }) => outTruck.id === truck.id)
    );

    // If still empty (e.g., all filtered out), generate a fresh set of dummy entries for display
    if (pendingTrucks.length === 0) {
      const now = new Date();
      const base = Date.now();
      const fallback: TruckData[] = [
        {
          id: `DUMMY-${base}-A`,
          vehicleNumber: "MH12AB1234",
          supplierName: "Sharma Traders",
          product: "Wheat",
          state: "Weighed-In",
          grossWeight: 18250,
          entryTime: new Date(now.getTime() - 1000 * 60 * 45).toISOString(),
        },
        {
          id: `DUMMY-${base}-B`,
          vehicleNumber: "GJ05CD5678",
          supplierName: "Patel Agro",
          product: "Rice",
          state: "Weighed-In",
          grossWeight: 20120,
          entryTime: new Date(now.getTime() - 1000 * 60 * 90).toISOString(),
        },
      ];
      setTrucks(fallback);
      return;
    }

    setTrucks(pendingTrucks);
  }, []);

  const handleView = (truck: TruckData) => {
    setSelectedTruck(truck);
    setShowModal(true);
  };

  const handleTruckOut = (truckId: string, tearWeight: number) => {
    const outTrucks = JSON.parse(localStorage.getItem('outTrucks') || '[]');
    const newOutTruck = { id: truckId, tearWeight, outTime: new Date().toISOString() };
    
    outTrucks.push(newOutTruck);
    localStorage.setItem('outTrucks', JSON.stringify(outTrucks));
    
    // Remove from pending trucks
    const updatedTrucks = trucks.filter(truck => truck.id !== truckId);
    setTrucks(updatedTrucks);
    
    toast({
      title: "Success",
      description: "Truck marked as Out successfully.",
    });
    
    setShowModal(false);
    setSelectedTruck(null);
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Truck Out</h1>
        <p className="text-muted-foreground mt-1">
          Process outgoing trucks and record tear weight.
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
              <TableHead>Gross Weight</TableHead>
              <TableHead>Entry Time</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trucks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No trucks pending for out process
                </TableCell>
              </TableRow>
            ) : (
              trucks.map((truck) => (
                <TableRow key={truck.id}>
                  <TableCell className="font-medium">{truck.vehicleNumber}</TableCell>
                  <TableCell>{truck.supplierName}</TableCell>
                  <TableCell>{truck.product}</TableCell>
                  <TableCell>{truck.state}</TableCell>
                  <TableCell>{truck.grossWeight} kg</TableCell>
                  <TableCell>{new Date(truck.entryTime).toLocaleString()}</TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleView(truck)}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <TruckOutModal
        open={showModal}
        onOpenChange={setShowModal}
        truck={selectedTruck}
        onTruckOut={handleTruckOut}
      />
    </div>
  );
}