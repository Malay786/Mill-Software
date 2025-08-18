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
import { ScanBillModal } from "@/components/modals/ScanBillModal";
import { ViewTruckModal } from "@/components/modals/ViewTruckModal";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useCreateOCRSessionMutation,
  useGetOCRSessionsQuery,
  useGetSessionSummaryQuery,
  OCRSession,
  ProcessingStatus,
} from "@/store/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";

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
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  const [showScanModal, setShowScanModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedTruck, setSelectedTruck] = useState<TruckData | null>(null);
  const [trucks, setTrucks] = useState<TruckData[]>([]);
  const navigate = useNavigate();

  // OCR Processing hooks
  const { data: sessionsData, isLoading: sessionsLoading } = useGetOCRSessionsQuery(undefined);

  // Derived data
  const sessions = sessionsData?.data || [];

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

  // Check permissions
  const canProcessOCR = ['ADMIN', 'WEIGHT_OPERATOR', 'DATA_ENTRY'].includes(currentUser?.role || '');
  
  // Debug logging
  console.log('🔍 TruckIn - Current user:', currentUser);
  console.log('🔍 TruckIn - User role:', currentUser?.role);
  console.log('🔍 TruckIn - Can process OCR:', canProcessOCR);

  const handleTruckProcessed = (newTruck: TruckData) => {
    const updatedTrucks = [...trucks, newTruck];
    setTrucks(updatedTrucks);
    localStorage.setItem('processedTrucks', JSON.stringify(updatedTrucks));
    show({
      title: "Success",
      description: "Truck In completed successfully.",
      variant: 'success',
    });
  };

  const handleStartScanning = () => {
    setShowScanModal(true);
  };

  if (sessionsLoading) {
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
      {/* Mobile Header */}
      <div className="md:hidden">
        <div className="flex flex-col space-y-4 mb-6">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-foreground truncate">Truck In Process</h1>
            <p className="text-muted-foreground mt-1 break-words">
              Manage incoming trucks, scan documents, and process weighing.
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Current User: {currentUser?.name} ({currentUser?.role})
            </p>
          </div>
          <Button 
            onClick={handleStartScanning} 
            className="bg-primary hover:bg-primary/90 w-full"
          >
            Scan Bill
          </Button>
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
                    onClick={() => handleView(truck)}
                    className="flex-1"
                  >
                    View
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => handleQAPanel(truck)}
                    className="flex-1"
                  >
                    QA Panel
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => handleCompare(truck)}
                    className="flex-1"
                  >
                    Compare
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
            <h1 className="text-3xl font-bold text-foreground">Truck In Process</h1>
            <p className="text-muted-foreground mt-1">
              Manage incoming trucks, scan documents, and process weighing.
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Current User: {currentUser?.name} ({currentUser?.role})
            </p>
          </div>
          <Button 
            onClick={handleStartScanning} 
            className="bg-primary hover:bg-primary/90 flex-shrink-0"
          >
            Scan Bill
          </Button>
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
                {trucks.map((truck) => (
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
                        <Button size="sm" variant="outline" onClick={() => handleView(truck)}>
                          View
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleQAPanel(truck)}>
                          QA Panel
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleCompare(truck)}>
                          Compare
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Recent OCR Sessions */}
      {sessions.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Recent OCR Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {sessions.slice(0, 5).map((session: OCRSession) => (
                <div
                  key={session.session_id}
                  className="flex justify-between items-center p-3 border rounded-lg"
                >
                  <div>
                    <p className="font-medium">{session.vehicle_number || 'No Vehicle'}</p>
                    <p className="text-sm text-muted-foreground">{session.status}</p>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(session.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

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