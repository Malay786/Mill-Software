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
import { POMatchModal } from "@/components/modals/POMatchModal";
import { ViewTruckModal } from "@/components/modals/ViewTruckModal";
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
  const [showPOModal, setShowPOModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewTruck, setViewTruck] = useState<TruckData | null>(null);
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
      setShowPOModal(true);
    }
  }, [location.state]);

  const handleMatchPO = (truck: TruckData) => {
    setSelectedTruck(truck);
    setShowPOModal(true);
  };

  const handleView = (truck: TruckData) => {
    setViewTruck(truck);
    setShowViewModal(true);
  };

  return (
    <div className="p-4 md:p-6 min-w-0">
      {/* Mobile Header */}
      <div className="md:hidden">
        <div className="flex flex-col space-y-4 mb-6">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-foreground truncate">PO Comparison</h1>
            <p className="text-muted-foreground mt-1 break-words">
              Compare truck entries with purchase orders.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {trucks.map((truck) => (
            <Card key={truck.id}>
              <CardHeader>
                <div className="flex justify-between items-start min-w-0">
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-lg truncate">{truck.vehicleNumber}</CardTitle>
                    <p className="text-sm text-muted-foreground truncate">{truck.supplierName}</p>
                  </div>
                  <Badge variant={truck.state === 'Pending QA' ? 'destructive' : 'default'} className="flex-shrink-0 ml-2">
                    {truck.state}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="min-w-0">
                    <span className="font-medium">Product:</span> 
                    <span className="truncate block">{truck.product}</span>
                  </div>
                  <div>
                    <span className="font-medium">Quantity:</span> {truck.quantity}
                  </div>
                  <div>
                    <span className="font-medium">Bag:</span> {truck.bag}
                  </div>
                  <div>
                    <span className="font-medium">Rate:</span> ₹{truck.rate}
                  </div>
                  <div>
                    <span className="font-medium">Gross Weight:</span> {truck.grossWeight}kg
                  </div>
                  <div>
                    <span className="font-medium">Scanned Weight:</span> {truck.scannedWeight}kg
                  </div>
                  <div className="col-span-2">
                    <span className="font-medium">Total Amount:</span> ₹{truck.totalAmount}
                  </div>
                  <div className="col-span-2">
                    <span className="font-medium">Entry Time:</span> {truck.entryTime}
                  </div>
                </div>
                <div className="flex space-x-2 mt-4">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => handleMatchPO(truck)}
                    className="flex-1"
                  >
                    Match PO
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => handleView(truck)}
                    className="flex-1"
                  >
                    View
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden md:block">
        <div className="flex justify-between items-center mb-6">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-foreground">PO Comparison</h1>
            <p className="text-muted-foreground mt-1">
              Compare truck entries with purchase orders.
            </p>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Vehicle Number</TableHead>
                  <TableHead className="whitespace-nowrap">Supplier Name</TableHead>
                  <TableHead className="whitespace-nowrap">Product</TableHead>
                  <TableHead className="whitespace-nowrap">Quantity</TableHead>
                  <TableHead className="whitespace-nowrap">Bag</TableHead>
                  <TableHead className="whitespace-nowrap">Rate</TableHead>
                  <TableHead className="whitespace-nowrap">Gross Weight</TableHead>
                  <TableHead className="whitespace-nowrap">Scanned Weight</TableHead>
                  <TableHead className="whitespace-nowrap">Total Amount</TableHead>
                  <TableHead className="whitespace-nowrap">State</TableHead>
                  <TableHead className="whitespace-nowrap">Entry Time</TableHead>
                  <TableHead className="whitespace-nowrap">Actions</TableHead>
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
                      <TableCell className="font-medium whitespace-nowrap">{truck.vehicleNumber}</TableCell>
                      <TableCell className="whitespace-nowrap">{truck.supplierName}</TableCell>
                      <TableCell className="whitespace-nowrap">{truck.product}</TableCell>
                      <TableCell className="whitespace-nowrap">{truck.quantity}</TableCell>
                      <TableCell className="whitespace-nowrap">{truck.bag}</TableCell>
                      <TableCell className="whitespace-nowrap">₹{truck.rate}</TableCell>
                      <TableCell className="whitespace-nowrap">{truck.grossWeight}kg</TableCell>
                      <TableCell className="whitespace-nowrap">{truck.scannedWeight}kg</TableCell>
                      <TableCell className="whitespace-nowrap">₹{truck.totalAmount}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant={truck.state === 'Pending QA' ? 'destructive' : 'default'}>
                          {truck.state}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{truck.entryTime}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex space-x-2">
                          <Button size="sm" variant="outline" onClick={() => handleMatchPO(truck)}>
                            Match PO
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleView(truck)}>
                            View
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
      </div>

      <POMatchModal
        open={showPOModal}
        onOpenChange={setShowPOModal}
        truck={selectedTruck}
      />
      {viewTruck && (
        <ViewTruckModal
          open={showViewModal}
          onOpenChange={setShowViewModal}
          truck={viewTruck}
        />
      )}
    </div>
  );
}