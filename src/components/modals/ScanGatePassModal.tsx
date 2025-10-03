import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

import { WeightBridgeComparisonModal } from "./WeightBridgeComparisonModal";
import { ScanBiltiModal } from "./ScanBiltiModal";
import { TruckImageCaptureModal, type CapturedImage } from "./TruckImageCaptureModal";
import { X } from "lucide-react";
import { ScannerInput } from "@/components/ScannerInput";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useScanGatePassDocumentMutation,
  useValidateGatePassDocumentMutation,
  useSaveGatePassDocumentMutation,
  useCleanupSessionMutation,
  useUploadTruckImageMutation,
  DocumentUploadRequest,
  ValidationRequest,
} from "@/store/api";
import { RECEIVER_NAME } from "@/constants";

interface ScanGatePassModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: { id?: string; vehicleNumber?: string }) => void;
  sessionId?: string; // Add sessionId prop
  poNo?: string; // Add poNo prop
}

interface GatePassData {
  supplierName: string;
  receiverName: string;
  product: string;
  vehicleNumber: string;
  weight: string;
  bag: string;
  gatePassNo: string;
}

// Helper function to check document type match with flexible matching
const checkDocumentTypeMatch = (extractedType: string, expectedType: string): boolean => {
  if (!extractedType) return false;
  
  const normalized = extractedType.toLowerCase().trim();
  
  switch (expectedType) {
    case "bill":
      return normalized === "bill" || normalized === "bill of supply" || normalized.includes("bill");
    case "9r":
      return normalized === "9r" || normalized.includes("prapatra") || normalized.includes("9r");
    case "gatepass":
      // Accept "Gate Pass" and variations
      return normalized === "gate pass" || normalized === "gatepass" || 
             normalized.includes("gate") || normalized.includes("pass");
    case "anugya":
      return normalized === "anugya patra" || normalized === "anugyapatra" || 
             normalized.includes("anugya");
    default:
      return false;
  }
};

export function ScanGatePassModal({ open, onOpenChange, onComplete, onTruckProcessed, sessionId, poNo }: ScanGatePassModalProps) {
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  
  // Cleanup function
  const handleCleanup = async () => {
    if (currentSessionId) {
      try {
        await cleanupSession(currentSessionId).unwrap();
        console.log('Session cleaned up successfully');
      } catch (error) {
        console.error('Failed to cleanup session:', error);
      }
    }
  };
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  const [showWeightBridgeModal, setShowWeightBridgeModal] = useState(false);
  const [showBiltiModal, setShowBiltiModal] = useState(false);
  const [showTruckImageModal, setShowTruckImageModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string>(sessionId || "");
  const [hasDocumentTypeMismatch, setHasDocumentTypeMismatch] = useState(false);

  // OCR Processing hooks
  const [scanGatePass, { isLoading: isScanningGatePass }] = useScanGatePassDocumentMutation();
  const [validateGatePass, { isLoading: isValidatingGatePass }] = useValidateGatePassDocumentMutation();
  const [saveGatePass, { isLoading: isSavingGatePass }] = useSaveGatePassDocumentMutation();
  const [cleanupSession] = useCleanupSessionMutation();
  const [uploadTruckImage, { isLoading: isUploadingTruckImage }] = useUploadTruckImageMutation();

  const [gatePassData, setGatePassData] = useState<GatePassData>({
    supplierName: "",
    receiverName: RECEIVER_NAME,
    product: "",
    vehicleNumber: "",
    weight: "",
    bag: "",
    gatePassNo: ""
  });

  const handleDocumentCapture = async (file: File) => {
    setUploadedFile(file);
    setIsScanning(true);
    
    try {
      // Create upload request
      const uploadRequest: DocumentUploadRequest = {
        image: file,
        document_type: 'GATE_PASS',
        // Only pass session_id if it's not a temp session (for reupload scenarios)
        session_id: (currentSessionId && !currentSessionId.startsWith('temp-')) ? currentSessionId : undefined,
      };

      const result = await scanGatePass(uploadRequest).unwrap();
      
      if (result.success) {
        // Extract data from OCR result and update form
        const extractedData = result.data.extracted_data;
        const sessionId = result.data.session_id;
        const documentType = result.data.document_type || extractedData?.document_type || "";
        
        // Check if document type matches
        const isValidDocumentType = checkDocumentTypeMatch(documentType, "gatepass");
        let localHasDocumentTypeMismatch = false;

        if (!isValidDocumentType) {
          localHasDocumentTypeMismatch = true;
          setHasDocumentTypeMismatch(true);
          const detectedType = documentType || "Unknown document type";
          show({
            title: "Document Type Mismatch",
            description: `Expected Gate Pass document, but detected: "${detectedType}". Please upload the correct document.`,
            variant: 'destructive',
          });
        } else {
          setHasDocumentTypeMismatch(false);
        }

        // Store session ID for validation
        if (sessionId) {
          setCurrentSessionId(sessionId);
        }

        // Only populate form fields if document type is correct
        if (!localHasDocumentTypeMismatch) {
          setGatePassData(prev => ({
            ...prev,
            supplierName: extractedData?.supplier_name || "Sample Supplier",
            product: extractedData?.product_name || "Wheat",
            vehicleNumber: extractedData?.vehicle_number || "UP80AB1234",
            weight: extractedData?.weight || "100000",
            bag: extractedData?.bag_count || "50",
            gatePassNo: extractedData?.gate_pass_no || ""
          }));
        }

        // Only show success toast if document type is correct
        if (!localHasDocumentTypeMismatch) {
          show({
            title: "Gate Pass Document Scanned",
            description: "Data extracted successfully.",
            variant: 'success',
          });
        }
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
      gatePassData.supplierName,
      gatePassData.product,
      gatePassData.vehicleNumber,
      gatePassData.weight,
      gatePassData.bag,
      gatePassData.gatePassNo
    ];

    return requiredFields.every(field => {
      const stringValue = String(field || '');
      return stringValue.trim() !== "";
    });
  };

  const handleValidateAndSave = async () => {
    if (!areAllFieldsFilled()) {
      show({
        title: "Missing Required Fields",
        description: "Please fill in all required fields before proceeding.",
        variant: 'destructive',
      });
      return;
    }

    setIsValidating(true);
    
    // If no session ID exists, create one without requiring file upload
    let sessionIdToUse = currentSessionId;
    
    if (!sessionIdToUse) {
      // For creating session without upload, we'll use a temporary approach
      sessionIdToUse = 'temp-gatepass-' + Date.now() + '-' + Math.random().toString(36).substring(2, 11);
      setCurrentSessionId(sessionIdToUse);
      
      show({
        title: "Session Created",
        description: "Manual gate pass entry session created successfully.",
        variant: 'success',
      });
    }
    
    try {
      // First validate the gate pass data
      const validationResult = await validateGatePass({
        session_id: sessionIdToUse,
        validated_by: currentUser?.user_id || "",
        validation_data: {
          supplier_name: gatePassData.supplierName,
          receiver_name: gatePassData.receiverName,
          weight: gatePassData.weight,
          product_name: gatePassData.product,
          gate_pass_no: gatePassData.gatePassNo
        }
      } as any).unwrap();
      
      if (validationResult.success) {
        // Update session ID if it was converted from temp to UUID
        const finalSessionId = validationResult.data?.session_id || sessionIdToUse;
        setCurrentSessionId(finalSessionId);
        
        // Save the validated gate pass data
        const saveResult = await saveGatePass({
          session_id: finalSessionId,
          validated_by: currentUser?.user_id || "",
          extracted_data: {
            supplier_name: gatePassData.supplierName,
            receiver_name: gatePassData.receiverName,
            weight: gatePassData.weight,
            product_name: gatePassData.product,
            gate_pass_no: gatePassData.gatePassNo
          },
          confidence_score: 88.5
        } as any).unwrap();
        
        if (saveResult.success) {
          // Update session data in localStorage for frontend comparison
          const existingSessionData = JSON.parse(localStorage.getItem('sessionData') || '{}');
          const updatedSessionData = {
            ...existingSessionData,
            gate_pass_data: {
              supplier_name: gatePassData.supplierName,
              receiver_name: gatePassData.receiverName,
              weight: gatePassData.weight,
              product_name: gatePassData.product,
              vehicle_number: gatePassData.vehicleNumber,
              bag_count: gatePassData.bag,
              gate_pass_no: gatePassData.gatePassNo
            }
          };
          
          localStorage.setItem('sessionData', JSON.stringify(updatedSessionData));
  
          
          // Store in localStorage for backward compatibility
          const existingData = JSON.parse(localStorage.getItem('billData') || '{}');
          localStorage.setItem('billData', JSON.stringify({...existingData, ...gatePassData}));
          
          show({
            title: "Validation Successful",
            description: "Gate Pass data validated and saved successfully.",
            variant: 'success',
          });
          
          // Show Bilti modal first
          setShowBiltiModal(true);
        }
      }
    } catch (error: any) {
      show({
        title: "Validation Failed",
        description: error.data?.error || "Failed to validate gate pass data",
        variant: 'destructive',
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleBiltiComplete = () => {
    setShowBiltiModal(false);
    // After bilti completion, show truck image capture modal
    setShowTruckImageModal(true);
  };

  const handleTruckImageComplete = () => {
    setShowTruckImageModal(false);
    // After truck image capture, show weight bridge modal
    setShowWeightBridgeModal(true);
  };

  const handleTruckImageCaptured = async (imageFile: File) => {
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
    // Extract files and metadata from captured images
    const imageFiles = images.map(img => img.file);
    const cameraIds = images.map(img => img.cameraId);
    const cameraLabels = images.map(img => img.cameraLabel);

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

  const handleWeightBridgeComplete = () => {
    setShowWeightBridgeModal(false);
    onComplete();
  };

  return (
    <>
      <Dialog open={open && !showWeightBridgeModal && !showBiltiModal && !showTruckImageModal} onOpenChange={async (newOpen) => {
        if (!newOpen) {
          // Show confirmation dialog instead of closing directly
          setShowCloseConfirm(true);
        } else {
          onOpenChange(newOpen);
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Scan Gate Pass</DialogTitle>
            {poNo && (
              <div className="mt-2 text-sm text-muted-foreground">
                <span className="font-medium">PO Number:</span> {poNo}
              </div>
            )}
          </DialogHeader>

          <div className="space-y-6">
            <ScannerInput
              onImageCaptured={handleDocumentCapture}
              isProcessing={isScanning}
              label="Scan Gate Pass Document"
              acceptedFormats=".pdf,.jpg,.jpeg,.png"
            />

            {isScanning && (
              <div className="flex items-center justify-center p-4 bg-blue-50 border border-blue-200 rounded-md">
                <div className="flex items-center gap-3">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
                  <p className="text-sm text-blue-700 font-medium">Processing gate pass document...</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="supplierName">Supplier Name</Label>
                <Input
                  id="supplierName"
                  value={gatePassData.supplierName}
                  onChange={(e) => setGatePassData(prev => ({...prev, supplierName: e.target.value}))}
                  placeholder="Enter supplier name"
                />
              </div>

              <div>
                <Label htmlFor="receiverName">Receiver Name</Label>
                <Input
                  id="receiverName"
                  value={gatePassData.receiverName}
                  readOnly
                  className="bg-muted"
                />
              </div>


              <div>
                <Label htmlFor="product">Product</Label>
                <Input
                  id="product"
                  value={gatePassData.product}
                  onChange={(e) => setGatePassData(prev => ({...prev, product: e.target.value}))}
                  placeholder="Enter product name"
                />
              </div>

              <div>
                <Label htmlFor="vehicleNumber">Vehicle Number</Label>
                <Input
                  id="vehicleNumber"
                  value={gatePassData.vehicleNumber}
                  onChange={(e) => setGatePassData(prev => ({...prev, vehicleNumber: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="weight">Weight</Label>
                <Input
                  id="weight"
                  value={gatePassData.weight}
                  onChange={(e) => setGatePassData(prev => ({...prev, weight: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="bag">Bag</Label>
                <Input
                  id="bag"
                  value={gatePassData.bag}
                  onChange={(e) => setGatePassData(prev => ({...prev, bag: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="gatePassNo">Gate Pass Number</Label>
                <Input
                  id="gatePassNo"
                  value={gatePassData.gatePassNo}
                  onChange={(e) => setGatePassData(prev => ({...prev, gatePassNo: e.target.value}))}
                  placeholder="Enter gate pass number"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={handleValidateAndSave}
                disabled={
                  isValidating || 
                  isSaving || 
                  hasDocumentTypeMismatch ||
                  !areAllFieldsFilled() // Disable if any required field is empty
                }
              >
                {isValidating ? 'Validating...' : isSaving ? 'Saving...' : 'Validate and Save'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Close Confirmation Dialog */}
      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close Gate Pass Scanner?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to close this window? Any unsaved data will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await handleCleanup();
                onOpenChange(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {showBiltiModal && (
        <ScanBiltiModal
          open={showBiltiModal}
          onOpenChange={(open) => {
            if (!open) {
              handleBiltiComplete();
            } else {
              setShowBiltiModal(open);
            }
          }}
          onComplete={handleBiltiComplete}
          sessionId={currentSessionId}
        />
      )}

      {showTruckImageModal && (
        <TruckImageCaptureModal
          open={showTruckImageModal}
          onOpenChange={(open) => {
            if (!open) {
              setShowTruckImageModal(false);
              // Close all parent modals when truck image modal is closed
              onOpenChange(false);
            } else {
              setShowTruckImageModal(open);
            }
          }}
          onComplete={handleTruckImageComplete}
          sessionId={currentSessionId}
          vehicleNumber="" // You might want to get this from gate pass data
          onImageCaptured={handleTruckImageCaptured}
          onMultipleImagesCaptured={handleMultipleTruckImagesCaptured}
          requiredImageCount={3}
        />
      )}

      {showWeightBridgeModal && (
        <WeightBridgeComparisonModal
          open={showWeightBridgeModal}
          onOpenChange={(open) => {
            if (!open) {
              // Close everything when WeightBridge modal is closed
              setShowWeightBridgeModal(false);
              onOpenChange(false); // Close this modal too
            } else {
              setShowWeightBridgeModal(open);
            }
          }}
          onComplete={handleWeightBridgeComplete}
          onTruckProcessed={onTruckProcessed}
          sessionId={currentSessionId}
        />
      )}
    </>
  );
}