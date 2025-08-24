import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, X, Upload } from "lucide-react";

import { Scan9HourModal } from "./Scan9HourModal";
import { ScanAnugyaPatraModal } from "./ScanAnugyaPatraModal";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useScanBillDocumentMutation,
  useValidateBillDocumentMutation,
  useValidatePOAndGetSupplierMutation,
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
  supplierId: string;
  receiverName: string;
  billNo: string;
  poNo: string;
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
  nineHourNo: string;
  gatePassNo: string;
  anugyaPatraNo: string;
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
  const [isPOValidated, setIsPOValidated] = useState(false);
  const [localSupplierData, setLocalSupplierData] = useState<any>(null);

  const [billData, setBillData] = useState<BillData>({
    supplierName: initialData?.supplierName || "",
    supplierId: initialData?.supplierId || "",
    receiverName: initialData?.receiverName || "Agra Rollers",
    billNo: initialData?.billNo || "",
    poNo: initialData?.poNo || "",
    bag: initialData?.bag || "",
    hsnCode: initialData?.hsnCode || "",
    rate: initialData?.rate || "",
    valueOfSupply: initialData?.valueOfSupply || "",
    product: initialData?.product || "",
    vehicleNumber: initialData?.vehicleNumber || "",
    senderGST: initialData?.senderGST || "",
    receiverGST: initialData?.receiverGST || "09AABCA1234E1Z5",
    state: initialData?.state || "",
    scannedWeight: initialData?.scannedWeight || "",
    nineHourNo: initialData?.nineHourNo || "",
    gatePassNo: initialData?.gatePassNo || "",
    anugyaPatraNo: initialData?.anugyaPatraNo || ""
  });

  // OCR Processing hooks
  const [scanBill, { isLoading: isScanningBill }] = useScanBillDocumentMutation();
  const [validateBill, { isLoading: isValidatingBill }] = useValidateBillDocumentMutation();

  // Supplier lookup by PO number - only fetch when explicitly requested
  const [validatePOAndGetSupplier, { isLoading: isLoadingSupplier }] = useValidatePOAndGetSupplierMutation();

  // Handle PO validation button click
  const handlePOValidation = async () => {
    console.log("🔍 PO Validation clicked with PO number:", billData.poNo);
    if (billData.poNo && billData.poNo.length >= 3) {
      // Reset validation state before making the API call
      setIsPOValidated(false);
      console.log("🔍 Calling API for PO:", billData.poNo);
      
      try {
        const result = await validatePOAndGetSupplier(billData.poNo).unwrap();
        console.log("🔍 API result:", result);
        
        if (result.success && result.data) {
          console.log("🔍 Supplier found:", result.data);
          setLocalSupplierData(result);
          setBillData(prev => ({
            ...prev,
            supplierName: result.data.supplier_name,
            supplierId: result.data.supplier_id,
            senderGST: result.data.gst_no
          }));
          setIsPOValidated(true);
        } else {
          console.log("🔍 Supplier not found for PO");
          setLocalSupplierData(result);
          setIsPOValidated(false);
        }
      } catch (error) {
        console.error("🔍 Error fetching supplier:", error);
        show({
          title: "Error",
          description: "Failed to validate PO number. Please try again.",
          variant: 'destructive',
        });
      }
    } else {
      show({
        title: "Invalid PO Number",
        description: "Please enter a valid PO number (at least 3 characters)",
        variant: 'destructive',
      });
    }
  };

  // Reset all form data
  const resetFormData = () => {
    setBillData({
      supplierName: "",
      supplierId: "",
      receiverName: "Agra Rollers",
      billNo: "",
      poNo: "",
      bag: "",
      hsnCode: "",
      rate: "",
      valueOfSupply: "",
      product: "",
      vehicleNumber: "",
      senderGST: "",
      receiverGST: "09AABCA1234E1Z5",
      state: "",
      scannedWeight: "",
      nineHourNo: "",
      gatePassNo: "",
      anugyaPatraNo: ""
    });
    setUploadedFile(null);
    setStateError("");
    setIsScanning(false);
    setIsValidating(false);
    setCurrentSessionId("");
    setIsPOValidated(false);
    setShowNextModal(false);
    setModalType("9hour");
    setLocalSupplierData(null); // Clear local supplier data
  };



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
          console.log("nine_hour_no: ", extractedData?.nine_hour_no);
          console.log("gate_pass_no: ", extractedData?.gate_pass_no);
          console.log("anugya_patra_no: ", extractedData?.anugya_patra_no);
          
          // Store session ID for validation
          if (sessionId) {
            setCurrentSessionId(sessionId);
          }
          
          // Determine state based on vehicle number (if starts with UP) or is_up_vehicle field
          let autoSelectedState = "";
          const vehicleNumber = extractedData?.vehicle_number || "";
          
          // Priority: Vehicle number check first, then OCR field
          if (vehicleNumber.toUpperCase().startsWith('UP')) {
            autoSelectedState = "UP";
          } else if (vehicleNumber && !vehicleNumber.toUpperCase().startsWith('UP')) {
            autoSelectedState = "xUP";
          } else if (extractedData?.is_up_vehicle === true) {
            autoSelectedState = "UP";
          } else if (extractedData?.is_up_vehicle === false) {
            autoSelectedState = "xUP";
          }
          
          console.log("Auto-selected state: ", autoSelectedState);
          console.log("Vehicle number: ", vehicleNumber);
          
          setBillData(prev => ({
            ...prev,
            supplierName: extractedData?.supplier_name || "Sample Supplier",
            billNo: extractedData?.bill_no || "",
            poNo: extractedData?.po_no || "",
            scannedWeight: extractedData?.quantity || "", // Use quantity as scanned weight
            bag: extractedData?.bag_count || "",
            rate: extractedData?.rate || "",
            product: extractedData?.product || "",
            vehicleNumber: vehicleNumber,
            hsnCode: extractedData?.hsn_code || "",
            valueOfSupply: extractedData?.value_of_supply || "",
            senderGST: extractedData?.sender_gst || "",
            state: autoSelectedState, // Auto-select state based on vehicle number or is_up_vehicle
            nineHourNo: extractedData?.nine_hour_no || "",
            gatePassNo: extractedData?.gate_pass_no || "",
            anugyaPatraNo: extractedData?.anugya_patra_no || ""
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
          supplier_id: billData.supplierId,
          receiver_name: billData.receiverName,
          bill_no: billData.billNo,
          po_no: billData.poNo,
          vehicle_number: billData.vehicleNumber,
          product_name: billData.product,
          quantity: billData.scannedWeight,
          rate: billData.rate,
          value_of_supply: billData.valueOfSupply,
          bag_count: billData.bag,
          hsn_code: billData.hsnCode,
          sender_gst: billData.senderGST,
          receiver_gst: billData.receiverGST,
          state: billData.state,
          nine_hour_no: billData.nineHourNo,
          gate_pass_no: billData.gatePassNo,
          anugya_patra_no: billData.anugyaPatraNo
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
            supplier_id: billData.supplierId,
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
            state: billData.state,
            bill_no: billData.billNo,
            po_no: billData.poNo,
            nine_hour_no: billData.nineHourNo,
            gate_pass_no: billData.gatePassNo,
            anugya_patra_no: billData.anugyaPatraNo
          },
          timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('sessionData', JSON.stringify(sessionData));
        console.log("🔍 Session data saved to localStorage:", sessionData);
        console.log("🔍 Bill nine_hour_no in session:", sessionData.bill_data.nine_hour_no);
        console.log("🔍 Bill gate_pass_no in session:", sessionData.bill_data.gate_pass_no);
        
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
    resetFormData();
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
                <Input
                  id="supplierName"
                  value={billData.supplierName}
                  onChange={(e) => setBillData(prev => ({...prev, supplierName: e.target.value}))}
                  placeholder="Enter supplier name"
                />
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
                <Label htmlFor="billNo">Bill No</Label>
                <Input
                  id="billNo"
                  value={billData.billNo}
                  onChange={(e) => setBillData(prev => ({...prev, billNo: e.target.value}))}
                  placeholder="Enter bill number"
                />
              </div>

              <div>
                <Label htmlFor="poNo">PO No</Label>
                <div className="flex gap-2">
                  <Input
                    id="poNo"
                    value={billData.poNo}
                    onChange={(e) => {
                      setBillData(prev => ({...prev, poNo: e.target.value}));
                    }}
                    placeholder="Enter PO number"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handlePOValidation}
                    disabled={!billData.poNo || billData.poNo.length < 3 || isLoadingSupplier}
                    className="px-3"
                  >
                    {isLoadingSupplier ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    ) : isPOValidated ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {isLoadingSupplier && (
                  <p className="text-sm text-blue-600 mt-1">🔍 Validating PO number...</p>
                )}
                {localSupplierData?.success && (
                  <p className="text-sm text-green-600 mt-1">✓ Supplier found: {localSupplierData.data.supplier_name}</p>
                )}
                {localSupplierData && !localSupplierData.success && (
                  <p className="text-sm text-red-600 mt-1">✗ PO number not found</p>
                )}
              </div>

              <div>
                <Label htmlFor="supplierId">Supplier ID</Label>
                <Input
                  id="supplierId"
                  value={billData.supplierId}
                  readOnly
                  className="bg-muted"
                  placeholder="Auto-filled from PO number"
                />
              </div>

              <div>
                <Label htmlFor="vehicleNo">Vehicle No</Label>
                <Input
                  id="vehicleNo"
                  value={billData.vehicleNumber}
                  onChange={(e) => {
                    const vehicleNo = e.target.value;
                    setBillData(prev => {
                      let newState = prev.state;
                      
                      // Auto-detect state based on vehicle number
                      if (vehicleNo.toUpperCase().startsWith('UP')) {
                        newState = 'UP';
                      } else if (vehicleNo && !vehicleNo.toUpperCase().startsWith('UP')) {
                        // If vehicle number is provided but doesn't start with UP, set to xUP
                        newState = 'xUP';
                      }
                      // If vehicle number is empty, keep the current state
                      
                      return {
                        ...prev, 
                        vehicleNumber: vehicleNo,
                        state: newState
                      };
                    });
                  }}
                  placeholder="Enter vehicle number"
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
                <Input
                  id="hsnCode"
                  value={billData.hsnCode}
                  onChange={(e) => setBillData(prev => ({...prev, hsnCode: e.target.value}))}
                  placeholder="Enter HSN code"
                />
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
                <Input
                  id="product"
                  value={billData.product}
                  onChange={(e) => setBillData(prev => ({...prev, product: e.target.value}))}
                  placeholder="Enter product name"
                />
              </div>



              <div>
                <Label htmlFor="senderGST">Sender GST</Label>
                <Input
                  id="senderGST"
                  value={billData.senderGST}
                  onChange={(e) => setBillData(prev => ({...prev, senderGST: e.target.value}))}
                  placeholder="Enter sender GST number"
                />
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
                <Input
                  id="state"
                  value={billData.state}
                  onChange={(e) => setBillData(prev => ({...prev, state: e.target.value}))}
                  placeholder="Enter state (UP or xUP)"
                  className={stateError ? "border-destructive" : ""}
                />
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

              <div>
                <Label htmlFor="nineHourNo">9R Number</Label>
                <Input
                  id="nineHourNo"
                  value={billData.nineHourNo}
                  onChange={(e) => setBillData(prev => ({...prev, nineHourNo: e.target.value}))}
                  placeholder="Enter 9R number"
                />
              </div>

              <div>
                <Label htmlFor="gatePassNo">Gate Pass Number</Label>
                <Input
                  id="gatePassNo"
                  value={billData.gatePassNo}
                  onChange={(e) => setBillData(prev => ({...prev, gatePassNo: e.target.value}))}
                  placeholder="Enter gate pass number"
                />
              </div>

              <div>
                <Label htmlFor="anugyaPatraNo">Anugya Patra Number</Label>
                <Input
                  id="anugyaPatraNo"
                  value={billData.anugyaPatraNo}
                  onChange={(e) => setBillData(prev => ({...prev, anugyaPatraNo: e.target.value}))}
                  placeholder="Enter Anugya Patra number"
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
                disabled={isValidating || !currentSessionId || !isPOValidated}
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