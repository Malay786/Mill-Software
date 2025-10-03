import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, X } from "lucide-react";
import { ScannerInput } from "@/components/ScannerInput";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { Scan9HourModal } from "./Scan9HourModal";
import { ScanAnugyaPatraModal } from "./ScanAnugyaPatraModal";
import { ScanBiltiModal } from "./ScanBiltiModal";
import { TruckImageCaptureModal, type CapturedImage } from "./TruckImageCaptureModal";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useScanBillDocumentMutation,
  useValidateBillDocumentMutation,
  useValidatePOAndGetSupplierMutation,
  useCleanupSessionMutation,
  useUploadTruckImageMutation,
  DocumentUploadRequest,
  ValidationRequest,
} from "@/store/api";
import { RECEIVER_NAME, RECEIVER_GST } from "@/constants";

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
  billDate: string;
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
  biltiNo: string;
}

// Helper function to check document type match with flexible matching
const checkDocumentTypeMatch = (extractedType: string, expectedType: string): boolean => {
  if (!extractedType) return false;
  
  const normalized = extractedType.toLowerCase().trim();
  
  switch (expectedType) {
    case "bill":
      // Accept both "Bill" and "Bill of Supply"
      return normalized === "bill" || normalized === "bill of supply" || normalized.includes("bill");
    case "9r":
      // Accept "9R" or "Prapatra-9" or variations
      return normalized === "9r" || normalized.includes("prapatra") || normalized.includes("9r");
    case "gatepass":
      // Accept "Gate Pass" and variations
      return normalized === "gate pass" || normalized === "gatepass" || 
             normalized.includes("gatepass");
    case "anugya":
      // Accept "Anugya Patra" and variations
      return normalized === "anugya patra" || normalized === "anugyapatra" || 
             normalized.includes("anugya");
    default:
      return false;
  }
};

export function ScanBillModal({ open, onOpenChange, onTruckProcessed, initialData }: ScanBillModalProps) {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);

  const [showNextModal, setShowNextModal] = useState(false);
  const [modalType, setModalType] = useState<"9hour" | "anugya" | "bilti">("9hour");
  const [showBiltiModal, setShowBiltiModal] = useState(false);
  const [showTruckImageModal, setShowTruckImageModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [truckImageFile, setTruckImageFile] = useState<File | null>(null);
  const [stateError, setStateError] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string>("");
  const [isPOValidated, setIsPOValidated] = useState(false);
  const [localSupplierData, setLocalSupplierData] = useState<any>(null);
  const [isPOClosed, setIsPOClosed] = useState(false);
  const [hasDocumentTypeMismatch, setHasDocumentTypeMismatch] = useState(false);
  const [gstValidationStatus, setGstValidationStatus] = useState<'valid' | 'invalid' | null>(null);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const [billData, setBillData] = useState<BillData>({
    supplierName: initialData?.supplierName || "",
    supplierId: initialData?.supplierId || "",
    receiverName: initialData?.receiverName || RECEIVER_NAME,
    billNo: initialData?.billNo || "",
    billDate: initialData?.billDate || "",
    poNo: initialData?.poNo || "",
    bag: initialData?.bag || "",
    hsnCode: initialData?.hsnCode || "",
    rate: initialData?.rate || "",
    valueOfSupply: initialData?.valueOfSupply || "",
    product: initialData?.product || "",
    vehicleNumber: initialData?.vehicleNumber || "",
    senderGST: initialData?.senderGST || "",
    receiverGST: initialData?.receiverGST || RECEIVER_GST,
    state: initialData?.state || "",
    scannedWeight: initialData?.scannedWeight || "",
    nineHourNo: initialData?.nineHourNo || "",
    gatePassNo: initialData?.gatePassNo || "",
    anugyaPatraNo: initialData?.anugyaPatraNo || "",
    biltiNo: initialData?.biltiNo || ""
  });

  // OCR Processing hooks
  const [scanBill, { isLoading: isScanningBill }] = useScanBillDocumentMutation();
  const [validateBill, { isLoading: isValidatingBill }] = useValidateBillDocumentMutation();
  const [cleanupSession] = useCleanupSessionMutation();
  const [uploadTruckImage, { isLoading: isUploadingTruckImage }] = useUploadTruckImageMutation();

  // Supplier lookup by PO number - only fetch when explicitly requested
  const [validatePOAndGetSupplier, { isLoading: isLoadingSupplier }] = useValidatePOAndGetSupplierMutation();

  // Reset form data when modal closes and create session when opening
  useEffect(() => {
    if (!open) {
      resetFormData();
    } else if (open && !currentSessionId) {
      // Create a temp session when modal opens for manual entry
      // Backend expects 'temp-' prefix for manual entry sessions
      const newSessionId = 'temp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 11);
      setCurrentSessionId(newSessionId);
      console.log('Session created on modal open:', newSessionId);
    }
  }, [open, currentSessionId]);

  // Handle PO validation button click
  const handlePOValidation = async () => {

    if (billData.poNo && billData.poNo.length >= 3) {
      // Reset validation state before making the API call
      setIsPOValidated(false);
      setIsPOClosed(false);
      try {
        const result = await validatePOAndGetSupplier(billData.poNo).unwrap();
        
        if (result.success && result.data) {
          // Check if PO is closed
          if (result.data.status && result.data.status.toLowerCase() === 'closed') {
            setIsPOClosed(true);
            setLocalSupplierData(result);
            setIsPOValidated(false);
            show({
              title: "PO Closed",
              description: `PO ${billData.poNo} is closed and cannot be used for new entries.`,
              variant: 'destructive',
            });
          } else {
            setLocalSupplierData(result);
            setBillData(prev => ({
              ...prev,
              supplierName: result.data.supplier_name,
              supplierId: result.data.supplier_id
              // Don't auto-fill senderGST - let user see the scanned value
            }));
            setIsPOValidated(true);
            setIsPOClosed(false);

            // Check GST validation if we already have a scanned sender GST
            validateGSTMatch(billData.senderGST, result.data.gst_no);
          }
        } else {
          setLocalSupplierData(result);
          setIsPOValidated(false);
          setIsPOClosed(false);
        }
      } catch (error) {
  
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

  // Validate GST match between scanned GST and PO GST
  const validateGSTMatch = (scannedGST: string, poGST: string) => {
    // If we don't have PO GST to compare against, set to null
    if (!poGST) {
      setGstValidationStatus(null);
      return;
    }

    // If PO GST exists but scanned GST is empty, it's invalid
    if (!scannedGST) {
      setGstValidationStatus('invalid');
      return;
    }

    // Normalize GST numbers (remove spaces, convert to uppercase)
    const normalizedScanned = scannedGST.replace(/\s/g, '').toUpperCase();
    const normalizedPO = poGST.replace(/\s/g, '').toUpperCase();

    if (normalizedScanned === normalizedPO) {
      setGstValidationStatus('valid');
    } else {
      setGstValidationStatus('invalid');
    }
  };

  // Reset all form data
  const resetFormData = () => {
    setBillData({
      supplierName: "",
      supplierId: "",
      receiverName: RECEIVER_NAME,
      billNo: "",
      billDate: "",
      poNo: "",
      bag: "",
      hsnCode: "",
      rate: "",
      valueOfSupply: "",
      product: "",
      vehicleNumber: "",
      senderGST: "",
      receiverGST: RECEIVER_GST,
      state: "",
      scannedWeight: "",
      nineHourNo: "",
      gatePassNo: "",
      anugyaPatraNo: "",
      biltiNo: ""
    });
    setUploadedFile(null);
    setStateError("");
    setIsScanning(false);
    setIsValidating(false);
    setCurrentSessionId("");
    setIsPOValidated(false);
    setIsPOClosed(false);
    setShowNextModal(false);
    setModalType("9hour");
    setShowBiltiModal(false);
    setLocalSupplierData(null); // Clear local supplier data
    setHasDocumentTypeMismatch(false); // Reset document type mismatch
    setGstValidationStatus(null); // Reset GST validation status
  };



  const handleDocumentCapture = async (file: File) => {
    setUploadedFile(file);
    setIsScanning(true);
    
    try {
      // Create upload request
      const uploadRequest: DocumentUploadRequest = {
        image: file,
        document_type: 'BILL',
        // Only pass session_id if it's not a temp session (for reupload scenarios)
        session_id: (currentSessionId && !currentSessionId.startsWith('temp-')) ? currentSessionId : undefined,
      };

      const result = await scanBill(uploadRequest).unwrap();
      
      
      if (result.success && result.data) {
        // Extract data from OCR result and update form
        const extractedData = result.data.extracted_data;
        const sessionId = result.data.session_id;
        const documentType = result.data.document_type || extractedData?.document_type || "";
        
        // Check if document type matches
        const isValidDocumentType = checkDocumentTypeMatch(documentType, "bill");
        let localHasDocumentTypeMismatch = false;

        if (!isValidDocumentType) {
          localHasDocumentTypeMismatch = true;
          setHasDocumentTypeMismatch(true);
          const detectedType = documentType || "Unknown document type";
          show({
            title: "Document Type Mismatch",
            description: `Expected Bill or Bill of Supply document, but detected: "${detectedType}". Please upload the correct document.`,
            variant: 'destructive',
          });
        } else {
          setHasDocumentTypeMismatch(false);
        }
        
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
        


        // Only populate form fields if document type is correct
        if (!localHasDocumentTypeMismatch) {
          setBillData(prev => ({
            ...prev,
            supplierName: extractedData?.supplier_name || "Sample Supplier",
            billNo: extractedData?.bill_no || "",
            billDate: extractedData?.bill_date || "",
            poNo: extractedData?.po_no || "",
            scannedWeight: extractedData?.quantity || "", // Use quantity as scanned weight
            bag: extractedData?.bag_count || "",
            rate: extractedData?.rate || "",
            product: extractedData?.product_name || "",
            vehicleNumber: vehicleNumber,
            hsnCode: extractedData?.hsn_code || "",
            valueOfSupply: extractedData?.value_of_supply || "",
            senderGST: extractedData?.sender_gst_number || extractedData?.sender_gst || "",
            receiverGST: extractedData?.receiver_gst_number || extractedData?.receiver_gst || prev.receiverGST,
            state: autoSelectedState, // Auto-select state based on vehicle number or is_up_vehicle
            nineHourNo: extractedData?.nine_hour_no || "",
            gatePassNo: extractedData?.gate_pass_no || "",
            anugyaPatraNo: extractedData?.anugya_patra_no || "",
            biltiNo: extractedData?.bilti_no || ""
          }));
        }
        
        // Only show success toast if document type is correct
        if (!localHasDocumentTypeMismatch) {
          show({
            title: "Document Scanned",
            description: "Data extracted successfully from the bill.",
            variant: 'success',
          });
        }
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
  };

  // Helper function to check if all required fields have data
  const areAllFieldsFilled = () => {
    const requiredFields = [
      billData.supplierName,
      billData.billNo,
      billData.billDate,
      billData.poNo,
      billData.vehicleNumber,
      billData.product,
      billData.rate,
      billData.valueOfSupply,
      billData.scannedWeight,
      billData.senderGST,
      billData.state
    ];

    // For UP vehicles, also check 9R and Gate Pass
    if (billData.state === "UP") {
      requiredFields.push(billData.nineHourNo, billData.gatePassNo);
    }

    // For non-UP vehicles, check Anugya Patra
    if (billData.state === "xUP") {
      requiredFields.push(billData.anugyaPatraNo);
    }

    return requiredFields.every(field => {
      const stringValue = String(field || '');
      return stringValue.trim() !== "";
    });
  };

  const handleValidateAndSave = async () => {
    if (!billData.state) {
      setStateError("State is required.");
      return;
    }

    if (!areAllFieldsFilled()) {
      show({
        title: "Missing Required Fields",
        description: "Please fill in all required fields before proceeding.",
        variant: 'destructive',
      });
      return;
    }
    
    setStateError("");
    setIsValidating(true);

    try {
      // Use the existing session ID (created when modal opened)
      const sessionIdToUse = currentSessionId;

      if (!sessionIdToUse) {
        // This shouldn't happen since we create session on modal open, but just in case
        show({
          title: "Session Error",
          description: "No session found. Please close and reopen the modal.",
          variant: 'destructive',
        });
        setIsValidating(false);
        return;
      }

      // First validate the bill data
      const validationRequest: ValidationRequest & { validation_data?: Record<string, any> } = {
        session_id: sessionIdToUse,
        validated_by: currentUser?.user_id || "",
        validation_data: {
          supplier_name: billData.supplierName,
          supplier_id: billData.supplierId,
          receiver_name: billData.receiverName,
          bill_no: billData.billNo,
          bill_date: billData.billDate,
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
          anugya_patra_no: billData.anugyaPatraNo,
          bilti_no: billData.biltiNo
        }
      };

      const validationResult = await validateBill(validationRequest).unwrap();

      if (validationResult.success) {
        // Update session ID if backend returned a new one (temp- was converted to UUID)
        const newSessionId = validationResult.data?.session_id || sessionIdToUse;
        if (newSessionId !== sessionIdToUse) {
          setCurrentSessionId(newSessionId);
        }

        // Save session data to localStorage for frontend comparison
        const sessionData = {
          session_id: newSessionId,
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
            bill_date: billData.billDate,
            po_no: billData.poNo,
            nine_hour_no: billData.nineHourNo,
            gate_pass_no: billData.gatePassNo,
            anugya_patra_no: billData.anugyaPatraNo,
            bilti_no: billData.biltiNo
          },
          timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('sessionData', JSON.stringify(sessionData));

        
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

  // Cleanup function
  const handleCleanup = async () => {
    if (currentSessionId) {
      setIsCleaningUp(true);
      try {
        await cleanupSession(currentSessionId).unwrap();
      } catch (error) {
        console.error('Failed to cleanup session:', error);
      } finally {
        setIsCleaningUp(false);
      }
    }
  };

  const handleModalClose = async (openState?: boolean) => {
    // Direct cleanup and close without confirmation
    if (openState === false || openState === undefined) {
      await handleCleanup();
      resetFormData();
      onOpenChange(false);
    }
  };

  const handleOutsideClick = () => {
    // Show confirmation dialog when clicking outside
    setShowCloseConfirm(true);
  };

  const handleNextModalComplete = () => {
    setShowNextModal(false);
    // Show bilti modal after completing the main flow
    setShowBiltiModal(true);
  };

  const handleBiltiModalComplete = () => {
    setShowBiltiModal(false);
    // Show truck image capture modal after bilti completion (whether uploaded or skipped)
    setShowTruckImageModal(true);
  };

  const handleTruckImageComplete = () => {
    setShowTruckImageModal(false);
    onOpenChange(false);
  };

  const handleTruckImageCaptured = async (imageFile: File) => {
    setTruckImageFile(imageFile);

    // Upload the truck image to backend with session ID
    try {
      const result = await uploadTruckImage({
        sessionId: currentSessionId,
        image: imageFile
      }).unwrap();

      if (result.success) {
        show({
          title: "Truck Image Saved",
          description: "Truck image has been uploaded and will be included in the PDF.",
          variant: 'success',
        });
      } else {
        throw new Error(result.error || "Upload failed");
      }
    } catch (error: any) {
      console.error('Failed to save truck image:', error);
      show({
        title: "Image Upload Failed",
        description: error.message || error.data?.error || "Failed to upload truck image",
        variant: 'destructive',
      });
    }
  };

  const handleMultipleTruckImagesCaptured = async (images: CapturedImage[]) => {
    // Debug logging
    console.log('ScanBillModal: Received', images.length, 'images from TruckImageCaptureModal');
    console.log('ScanBillModal: Images data:', images.map(img => ({
      cameraId: img.cameraId,
      cameraLabel: img.cameraLabel,
      fileName: img.file.name,
      fileSize: img.file.size
    })));

    // Extract files and metadata from captured images
    const imageFiles = images.map(img => img.file);
    const cameraIds = images.map(img => img.cameraId);
    const cameraLabels = images.map(img => img.cameraLabel);

    console.log('ScanBillModal: About to upload', imageFiles.length, 'files');

    // Upload all truck images to backend with session ID and camera metadata
    try {
      const result = await uploadTruckImage({
        sessionId: currentSessionId,
        images: imageFiles,
        cameraIds: cameraIds,
        cameraLabels: cameraLabels
      }).unwrap();

      if (result.success) {
        show({
          title: "Truck Images Saved",
          description: `${images.length} truck image(s) from different cameras have been uploaded.`,
          variant: 'success',
        });
      } else {
        throw new Error(result.error || "Upload failed");
      }
    } catch (error: any) {
      console.error('Failed to save truck images:', error);
      show({
        title: "Images Upload Failed",
        description: error.message || error.data?.error || "Failed to upload truck images",
        variant: 'destructive',
      });
    }
  };

  return (
    <>
      <Dialog open={open && !showNextModal && !showBiltiModal && !showTruckImageModal} onOpenChange={handleOutsideClick}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {isCleaningUp && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
              <div className="flex flex-col items-center space-y-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm text-muted-foreground">Cleaning up session...</p>
              </div>
            </div>
          )}
          <DialogHeader>
            <DialogTitle>Scan Bill Document</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <ScannerInput
              onImageCaptured={handleDocumentCapture}
              isProcessing={isScanning}
              label="Scan Bill Document"
              acceptedFormats=".pdf,.jpg,.jpeg,.png"
            />

            {isScanning && (
              <div className="flex items-center justify-center p-4 bg-blue-50 border border-blue-200 rounded-md">
                <div className="flex items-center gap-3">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
                  <p className="text-sm text-blue-700 font-medium">Processing bill document...</p>
                </div>
              </div>
            )}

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
                <Label htmlFor="billDate">Bill Date</Label>
                <Input
                  id="billDate"
                  type="date"
                  value={billData.billDate ? new Date(billData.billDate.split('-').reverse().join('-')).toISOString().split('T')[0] : ''}
                  onChange={(e) => {
                    // Convert from YYYY-MM-DD to DD-MM-YYYY format
                    const dateValue = e.target.value;
                    if (dateValue) {
                      const [year, month, day] = dateValue.split('-');
                      setBillData(prev => ({...prev, billDate: `${day}-${month}-${year}`}));
                    } else {
                      setBillData(prev => ({...prev, billDate: ''}));
                    }
                  }}
                  placeholder="Select bill date"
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
                {isPOClosed && (
                  <p className="text-sm text-red-600 mt-1">✗ PO is closed</p>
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
                <Label htmlFor="rate">Bill Rate</Label>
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
                <Label htmlFor="senderGST">
                  Sender GST
                </Label>
                <div className="relative">
                  <Input
                    id="senderGST"
                    value={billData.senderGST}
                    onChange={(e) => {
                      const newGST = e.target.value;
                      setBillData(prev => ({...prev, senderGST: newGST}));

                      // Validate GST if PO is validated and we have supplier GST
                      if (isPOValidated && localSupplierData?.data?.gst_no) {
                        validateGSTMatch(newGST, localSupplierData.data.gst_no);
                      }
                    }}
                    placeholder="Enter sender GST number"
                    className={`${
                      gstValidationStatus === 'valid' ? 'border-green-500' :
                      gstValidationStatus === 'invalid' ? 'border-red-500' :
                      ''
                    }`}
                  />

                  {/* GST Validation Indicator */}
                  {isPOValidated && gstValidationStatus && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      {gstValidationStatus === 'valid' ? (
                        <Check className="h-5 w-5 text-green-500" />
                      ) : (
                        <X className="h-5 w-5 text-red-500" />
                      )}
                    </div>
                  )}
                </div>
                {/* GST Mismatch Message */}
                {isPOValidated && gstValidationStatus === 'invalid' && (
                  <p className="text-sm text-red-600 mt-1">✗ Mismatch</p>
                )}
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

              {/* Show 9R Number and Gate Pass only for UP vehicles */}
              {billData.state === "UP" && (
                <>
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
                </>
              )}

              {/* Show Anugya Patra Number only for non-UP vehicles */}
              {billData.state === "xUP" && (
                <div>
                  <Label htmlFor="anugyaPatraNo">Anugya Patra Number</Label>
                  <Input
                    id="anugyaPatraNo"
                    value={billData.anugyaPatraNo}
                    onChange={(e) => setBillData(prev => ({...prev, anugyaPatraNo: e.target.value}))}
                    placeholder="Enter Anugya Patra number"
                  />
                </div>
              )}

            </div>

            <div className="flex justify-between items-center">
              {currentSessionId && (
                <div className="text-sm text-muted-foreground">
                  Session: {currentSessionId.slice(0, 8)}...
                </div>
              )}
              <Button
                onClick={handleValidateAndSave}
                disabled={
                  isValidating ||
                  !isPOValidated ||
                  isPOClosed ||
                  hasDocumentTypeMismatch ||
                  (isPOValidated && gstValidationStatus === 'invalid') || // Disable if GST doesn't match
                  !areAllFieldsFilled() // Disable if any required field is empty
                }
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
          onOpenChange={(open) => {
            if (!open) {
              // Close everything when child modal is closed
              setShowNextModal(false);
              handleModalClose();
            } else {
              setShowNextModal(open);
            }
          }}
          onComplete={handleNextModalComplete}
          onTruckProcessed={onTruckProcessed}
          sessionId={currentSessionId}
          initialData={{
            supplierName: billData.supplierName,
            rate: billData.rate,
            poNo: billData.poNo,
            supplierLicenseNo: localSupplierData?.data?.license_no
          }}
        />
      )}

      {showNextModal && modalType === "anugya" && (
        <ScanAnugyaPatraModal
          open={showNextModal}
          onOpenChange={(open) => {
            if (!open) {
              // Close everything when child modal is closed
              setShowNextModal(false);
              handleModalClose();
            } else {
              setShowNextModal(open);
            }
          }}
          onComplete={handleNextModalComplete}
          onTruckProcessed={onTruckProcessed}
          sessionId={currentSessionId}
          poNo={billData.poNo}
        />
      )}

      {showBiltiModal && (
        <ScanBiltiModal
          open={showBiltiModal}
          onOpenChange={(open) => {
            if (!open) {
              setShowBiltiModal(false);
              // Don't close main modal here - let truck image modal show first
            } else {
              setShowBiltiModal(open);
            }
          }}
          onComplete={handleBiltiModalComplete}
          sessionId={currentSessionId}
          initialData={{
            biltiNo: billData.biltiNo
          }}
        />
      )}

      {showTruckImageModal && (
        <TruckImageCaptureModal
          open={showTruckImageModal}
          onOpenChange={(open) => {
            if (!open) {
              setShowTruckImageModal(false);
              onOpenChange(false);
            } else {
              setShowTruckImageModal(open);
            }
          }}
          onComplete={handleTruckImageComplete}
          sessionId={currentSessionId}
          vehicleNumber={billData.vehicleNumber}
          onImageCaptured={handleTruckImageCaptured}
          onMultipleImagesCaptured={handleMultipleTruckImagesCaptured}
          requiredImageCount={3}
        />
      )}

      {/* Close Confirmation Dialog */}
      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close Bill Scanner?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to close this window? Any unsaved data will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await handleCleanup();
                resetFormData();
                onOpenChange(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}