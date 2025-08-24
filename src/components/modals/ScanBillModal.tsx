import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Scan9HourModal } from "./Scan9HourModal";
import { ScanAnugyaPatraModal } from "./ScanAnugyaPatraModal";
import { Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useScanBillDocumentMutation,
  useValidateBillDocumentMutation,
  DocumentUploadRequest,
  ValidationRequest,
} from "@/store/api";

interface ScanBillModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTruckProcessed: (truck: { id?: string; vehicleNumber?: string }) => void;
  initialData?: Partial<BillData>;
}

interface BillData {
  supplierName: string;
  receiverName: string;
  bag: string;
  hsnCode: string;
  rate: string;
  valueOfSupply: string;
  product: string;
  vehicleNumber: string;
  senderGST: string;
  receiverGST: string;
  state: string;
  scannedWeight: string;
}

export function ScanBillModal({ open, onOpenChange, onTruckProcessed, initialData }: ScanBillModalProps) {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  const [showNextModal, setShowNextModal] = useState(false);
  const [modalType, setModalType] = useState<"9hour" | "anugya">("9hour");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [stateError, setStateError] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string>("");

  // OCR Processing hooks
  const [scanBill, { isLoading: isScanningBill }] = useScanBillDocumentMutation();
  const [validateBill, { isLoading: isValidatingBill }] = useValidateBillDocumentMutation();

  const [billData, setBillData] = useState<BillData>({
    supplierName: initialData?.supplierName || "",
    receiverName: initialData?.receiverName || "Agra Rollers",
    bag: initialData?.bag || "",
    hsnCode: initialData?.hsnCode || "",
    rate: initialData?.rate || "",
    valueOfSupply: initialData?.valueOfSupply || "",
    product: initialData?.product || "",
    vehicleNumber: initialData?.vehicleNumber || "",
    senderGST: initialData?.senderGST || "",
    receiverGST: initialData?.receiverGST || "09AABCA1234E1Z5",
    state: initialData?.state || "",
    scannedWeight: initialData?.scannedWeight || ""
  });

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setIsScanning(true);
      
      try {
        // Create upload request
        const uploadRequest: DocumentUploadRequest = {
          image: file,
          document_type: 'BILL',
        };

        const result = await scanBill(uploadRequest).unwrap();
        console.log("ScanBillModal result", result);
        console.log("Result success:", result.success);
        console.log("Result data:", result.data);
        console.log("Result data type:", typeof result.data);
        
        if (result.success && result.data) {
          // Extract data from OCR result and update form
          const extractedData = result.data.extracted_data;
          const sessionId = result.data.session_id;
          
          console.log("result: ", result);
          console.log("Extracted data:", extractedData);
          console.log("Session ID:", sessionId);
          console.log("Extracted data type:", typeof extractedData);
          console.log("Supplier name: ", extractedData?.supplier_name);
          console.log("vehicle number: ", extractedData?.vehicle_number);
          console.log("state: ", extractedData?.state);
          console.log("is_up_vehicle: ", extractedData?.is_up_vehicle);
          
          // Store session ID for validation
          if (sessionId) {
            setCurrentSessionId(sessionId);
          }
          
          // Determine state based on is_up_vehicle field
          let autoSelectedState = "";
          if (extractedData?.is_up_vehicle === true) {
            autoSelectedState = "UP";
          } else if (extractedData?.is_up_vehicle === false) {
            autoSelectedState = "xUP";
          }
          
          console.log("Auto-selected state: ", autoSelectedState);
          
          setBillData(prev => ({
            ...prev,
            supplierName: extractedData?.supplier_name || "Sample Supplier",
            scannedWeight: extractedData?.quantity || "", // Use quantity as scanned weight
            bag: extractedData?.bag_count || "",
            rate: extractedData?.rate || "",
            product: extractedData?.product || "",
            vehicleNumber: extractedData?.vehicle_number || "",
            hsnCode: extractedData?.hsn_code || "",
            valueOfSupply: extractedData?.value_of_supply || "",
            senderGST: extractedData?.sender_gst || "",
            state: autoSelectedState, // Auto-select state based on is_up_vehicle
          }));
          
          show({
            title: "Document Scanned",
            description: "Data extracted successfully from the bill.",
            variant: 'success',
          });
        } else {
          show({
            title: "Scan Failed",
            description: result.message || "Failed to scan document - no data received",
            variant: 'destructive',
          });
        }
      } catch (error: any) {
        show({
          title: "Scan Failed",
          description: error.data?.error || "Failed to scan document",
          variant: 'destructive',
        });
      } finally {
        setIsScanning(false);
      }
    }
  };

  const handleValidateAndSave = async () => {
    if (!billData.state) {
      setStateError("State is required.");
      return;
    }
    
    setStateError("");
    setIsValidating(true);
    
    try {
      // Check if we have a session ID
      if (!currentSessionId) {
        show({
          title: "Validation Failed",
          description: "No active session found. Please scan a document first.",
          variant: 'destructive',
        });
        return;
      }
      
      // First validate the bill data
      const validationRequest: ValidationRequest & { validation_data?: Record<string, any> } = {
        session_id: currentSessionId,
        validated_by: currentUser?.user_id || "",
        validation_data: {
          supplier_name: billData.supplierName,
          receiver_name: billData.receiverName,
          vehicle_number: billData.vehicleNumber,
          product_name: billData.product,
          quantity: billData.scannedWeight,
          rate: billData.rate,
          value_of_supply: billData.valueOfSupply,
          bag_count: billData.bag,
          hsn_code: billData.hsnCode,
          sender_gst: billData.senderGST,
          receiver_gst: billData.receiverGST,
          state: billData.state
        }
      };

      console.log("🔍 Sending validation request:", validationRequest);

      const validationResult = await validateBill(validationRequest).unwrap();
      
      console.log("🔍 Validation result:", validationResult);
      
      if (validationResult.success) {
        // Save session data to localStorage for frontend comparison
        const sessionData = {
          session_id: currentSessionId,
          bill_data: {
            supplier_name: billData.supplierName,
            receiver_name: billData.receiverName,
            vehicle_number: billData.vehicleNumber,
            product_name: billData.product,
            quantity: billData.scannedWeight,
            rate: billData.rate,
            value_of_supply: billData.valueOfSupply,
            bag_count: billData.bag,
            hsn_code: billData.hsnCode,
            sender_gst: billData.senderGST,
            receiver_gst: billData.receiverGST,
            state: billData.state
          },
          timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('sessionData', JSON.stringify(sessionData));
        console.log("🔍 Session data saved to localStorage:", sessionData);
        
        show({
          title: "Validation Successful",
          description: validationResult.message || "Bill data validated successfully.",
          variant: 'success',
        });
        
        // Show next modal based on state
        if (billData.state === "UP") {
          setModalType("9hour");
        } else {
          setModalType("anugya");
        }
        setShowNextModal(true);
      } else {
        // Handle validation failure from backend
        show({
          title: "Validation Failed",
          description: validationResult.message || validationResult.error || "Validation failed",
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error("🔍 Validation error:", error);
      
      let errorMessage = "Failed to validate bill data";
      
      // Handle different error response formats from backend
      if (error?.data?.error) {
        errorMessage = error.data.error;
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.status === 400) {
        errorMessage = "Bad request - please check your input data";
      } else if (error?.status === 401) {
        errorMessage = "Unauthorized - please login again";
      } else if (error?.status === 403) {
        errorMessage = "Forbidden - you do not have permission";
      } else if (error?.status === 404) {
        errorMessage = "Session or document not found";
      } else if (error?.status >= 500) {
        errorMessage = "Server error - please try again later";
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      show({
        title: "Validation Failed",
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleModalClose = () => {
    setBillData({
      supplierName: "",
      receiverName: "Agra Rollers",
      bag: "",
      hsnCode: "",
      rate: "",
      valueOfSupply: "",
      product: "",
      vehicleNumber: "",
      senderGST: "",
      receiverGST: "09AABCA1234E1Z5",
      state: "",
      scannedWeight: ""
    });
    setUploadedFile(null);
    setStateError("");
    setCurrentSessionId("");
    onOpenChange(false);
  };

  const handleNextModalComplete = () => {
    setShowNextModal(false);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open && !showNextModal} onOpenChange={handleModalClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Scan Bill Document</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div>
              <Label className="text-base font-medium">Upload Bill Document</Label>
              <div className="mt-2 border-2 border-dashed border-border rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                <div className="mt-4">
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="bill-upload"
                  />
                  <Label
                    htmlFor="bill-upload"
                    className="cursor-pointer inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-primary-foreground bg-primary hover:bg-primary/90"
                  >
                    Choose File
                  </Label>
                  {uploadedFile && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Uploaded: {uploadedFile.name}
                    </p>
                  )}
                  {isScanning && (
                    <p className="mt-2 text-sm text-blue-600">
                      Scanning document...
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="supplierName">Supplier Name</Label>
                <Select value={billData.supplierName} onValueChange={(value) => setBillData(prev => ({...prev, supplierName: value}))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sample Supplier">Sample Supplier</SelectItem>
                    <SelectItem value="ABC Corp">ABC Corp</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="receiverName">Receiver Name</Label>
                <Input
                  id="receiverName"
                  value={billData.receiverName}
                  readOnly
                  className="bg-muted"
                />
              </div>



              <div>
                <Label htmlFor="bag">Bag</Label>
                <Input
                  id="bag"
                  value={billData.bag}
                  onChange={(e) => setBillData(prev => ({...prev, bag: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="hsnCode">HSN Code</Label>
                <Select value={billData.hsnCode} onValueChange={(value) => setBillData(prev => ({...prev, hsnCode: value}))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select HSN code" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1001">1001 - Wheat</SelectItem>
                    <SelectItem value="1006">1006 - Rice</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="rate">Rate</Label>
                <Input
                  id="rate"
                  value={billData.rate}
                  onChange={(e) => setBillData(prev => ({...prev, rate: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="valueOfSupply">Value of Supply</Label>
                <Input
                  id="valueOfSupply"
                  value={billData.valueOfSupply}
                  onChange={(e) => setBillData(prev => ({...prev, valueOfSupply: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="product">Product</Label>
                <Select value={billData.product} onValueChange={(value) => setBillData(prev => ({...prev, product: value}))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Wheat">Wheat</SelectItem>
                    <SelectItem value="Rice">Rice</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="vehicleNumber">Vehicle Number</Label>
                <Input
                  id="vehicleNumber"
                  value={billData.vehicleNumber}
                  onChange={(e) => setBillData(prev => ({...prev, vehicleNumber: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="senderGST">Sender GST</Label>
                <Select value={billData.senderGST} onValueChange={(value) => setBillData(prev => ({...prev, senderGST: value}))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select GST" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="09AABCA1234E1Z1">09AABCA1234E1Z1</SelectItem>
                    <SelectItem value="27AABCA1234E1Z2">27AABCA1234E1Z2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="receiverGST">Receiver GST</Label>
                <Input
                  id="receiverGST"
                  value={billData.receiverGST}
                  readOnly
                  className="bg-muted"
                />
              </div>

              <div>
                <Label htmlFor="state">State</Label>
                <Select value={billData.state} onValueChange={(value) => setBillData(prev => ({...prev, state: value}))}>
                  <SelectTrigger className={stateError ? "border-destructive" : ""}>
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UP">UP</SelectItem>
                    <SelectItem value="xUP">xUP</SelectItem>
                  </SelectContent>
                </Select>
                {stateError && (
                  <p className="text-sm text-destructive mt-1">{stateError}</p>
                )}
              </div>

              <div>
                <Label htmlFor="scannedWeight">Scanned Weight</Label>
                <Input
                  id="scannedWeight"
                  value={billData.scannedWeight}
                  onChange={(e) => setBillData(prev => ({...prev, scannedWeight: e.target.value}))}
                />
              </div>
            </div>

            <div className="flex justify-between items-center">
              {currentSessionId && (
                <div className="text-sm text-muted-foreground">
                  Session: {currentSessionId.slice(0, 8)}...
                </div>
              )}
              <Button 
                onClick={handleValidateAndSave}
                disabled={isValidating || !currentSessionId}
              >
                {isValidating ? 'Validating...' : 'Validate and Continue'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {showNextModal && modalType === "9hour" && (
        <Scan9HourModal
          open={showNextModal}
          onOpenChange={setShowNextModal}
          onComplete={handleNextModalComplete}
          onTruckProcessed={onTruckProcessed}
          sessionId={currentSessionId}
          initialData={{
            supplierName: billData.supplierName,
            rate: billData.rate
          }}
        />
      )}

      {showNextModal && modalType === "anugya" && (
        <ScanAnugyaPatraModal
          open={showNextModal}
          onOpenChange={setShowNextModal}
          onComplete={handleNextModalComplete}
          onTruckProcessed={onTruckProcessed}
        />
      )}
    </>
  );
}