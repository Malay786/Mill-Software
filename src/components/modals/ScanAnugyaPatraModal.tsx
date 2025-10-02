import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WeightBridgeComparisonModal } from "./WeightBridgeComparisonModal";
import { TruckImageCaptureModal, type CapturedImage } from "./TruckImageCaptureModal";
import { ScanBiltiModal } from "./ScanBiltiModal";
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
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useScanAnuyogPatraDocumentMutation,
  useValidateAnuyogPatraDocumentMutation,
  useSaveAnuyogPatraDocumentMutation,
  useCleanupSessionMutation,
  useUploadTruckImageMutation,
  DocumentUploadRequest,
} from "@/store/api";
import { RECEIVER_NAME } from "@/constants";

interface AnugyaPatraData {
  anugyaPatraNo: string;    // Maps to backend anugya_patra_no
  productName: string;      // Maps to backend product_name
  totalWeight: string;      // Maps to backend total_weight
  supplierName: string;
  receiverName: string;
  dateIssued: string;
}

interface ScanAnugyaPatraModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: { id?: string; vehicleNumber?: string }) => void;
  sessionId?: string;
  poNo?: string;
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
      return normalized === "gate pass" || normalized === "gatepass" || 
             normalized.includes("gate") || normalized.includes("pass");
    case "anugya":
      // Accept "Anugya Patra" and variations
      return normalized === "anugya patra" || normalized === "anugyapatra" || 
             normalized.includes("anugya");
    default:
      return false;
  }
};

export function ScanAnugyaPatraModal({ open, onOpenChange, onComplete, onTruckProcessed, sessionId, poNo }: ScanAnugyaPatraModalProps) {
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  
  // Cleanup function
  const handleCleanup = async () => {
    if (currentSessionId) {
      setIsCleaningUp(true);
      try {
        await cleanupSession(currentSessionId).unwrap();
        console.log('Session cleaned up successfully');
      } catch (error) {
        console.error('Failed to cleanup session:', error);
      } finally {
        setIsCleaningUp(false);
      }
    }
  };
  const [showWeightBridgeModal, setShowWeightBridgeModal] = useState(false);
  const [showBiltiModal, setShowBiltiModal] = useState(false);
  const [showTruckImageModal, setShowTruckImageModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string>(sessionId || "");
  const [isScanning, setIsScanning] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [hasDocumentTypeMismatch, setHasDocumentTypeMismatch] = useState(false);

  // Update currentSessionId when sessionId prop changes
  useEffect(() => {
    if (sessionId) {
      setCurrentSessionId(sessionId);
    }
  }, [sessionId]);
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((s) => s.auth);

  const [scanAnuyog, { isLoading: scanLoading }] = useScanAnuyogPatraDocumentMutation();
  const [validateAnuyog, { isLoading: validateLoading }] = useValidateAnuyogPatraDocumentMutation();
  const [saveAnuyog, { isLoading: saveLoading }] = useSaveAnuyogPatraDocumentMutation();
  const [cleanupSession] = useCleanupSessionMutation();
  const [uploadTruckImage, { isLoading: isUploadingTruckImage }] = useUploadTruckImageMutation();

  const [anugyaPatraData, setAnugyaPatraData] = useState<AnugyaPatraData>({
    anugyaPatraNo: "",
    productName: "",
    totalWeight: "",
    supplierName: "",
    receiverName: RECEIVER_NAME,
    dateIssued: ""
  });

  const handleDocumentCapture = async (file: File) => {
    setUploadedFile(file);
    setIsScanning(true);

    try {
      const payload: DocumentUploadRequest = {
        image: file,
        // Only pass session_id if it's not a temp session (for reupload scenarios)
        session_id: (currentSessionId && !currentSessionId.startsWith('temp-')) ? currentSessionId : undefined,
        document_type: 'ANUYOG_PATRA',
      };
      const res = await scanAnuyog(payload).unwrap();
      if (res?.success) {
        const newSessionId = res.data?.session_id;
        if (newSessionId) setCurrentSessionId(newSessionId);
        
        // Extract data from OCR result and update form
        const extractedData = res.data?.extracted_data;
        const documentType = res.data?.document_type || extractedData?.document_type || "";
        
        // Check if document type matches
        const isValidDocumentType = checkDocumentTypeMatch(documentType, "anugya");
        let localHasDocumentTypeMismatch = false;

        if (!isValidDocumentType) {
          localHasDocumentTypeMismatch = true;
          setHasDocumentTypeMismatch(true);
          const detectedType = documentType || "Unknown document type";
          show({
            title: "Document Type Mismatch",
            description: `Expected Anugya Patra document, but detected: "${detectedType}". Please upload the correct document.`,
            variant: 'destructive',
          });
        } else {
          setHasDocumentTypeMismatch(false);
        }
        
        // Only populate form fields if document type is correct
        if (extractedData && !localHasDocumentTypeMismatch) {
          setAnugyaPatraData(prev => ({
            ...prev,
            anugyaPatraNo: extractedData?.anugya_patra_no || "",
            productName: extractedData?.product_name || "",
            totalWeight: extractedData?.total_weight || "",
            supplierName: extractedData?.supplier_name || "",
            receiverName: extractedData?.receiver_name || RECEIVER_NAME,
            dateIssued: extractedData?.date_issued || ""
          }));
        }
        
        // Only show success toast if document type is correct
        if (!localHasDocumentTypeMismatch) {
          show({ title: "Anugya Patra Scanned", description: "Data extracted successfully.", variant: 'success' });
        }
      } else {
        show({ title: "Scan Failed", description: res?.error || "Failed to scan Anugya Patra", variant: 'destructive' });
      }
          } catch (e: any) {
        show({ title: "Scan Failed", description: e?.data?.error || "Failed to scan Anugya Patra", variant: 'destructive' });
      } finally {
      setIsScanning(false);
    }
  };

  // Helper function to check if all required fields have data
  const areAllFieldsFilled = () => {
    const requiredFields = [
      anugyaPatraData.anugyaPatraNo,
      anugyaPatraData.productName,
      anugyaPatraData.totalWeight,
      anugyaPatraData.supplierName,
      anugyaPatraData.dateIssued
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
      sessionIdToUse = 'temp-anugya-' + Date.now() + '-' + Math.random().toString(36).substring(2, 11);
      setCurrentSessionId(sessionIdToUse);
      
      show({
        title: "Session Created",
        description: "Manual Anugya Patra entry session created successfully.",
        variant: 'success',
      });
    }
    try {
      // Backend accepts form data with session_id and validated_by (validation_data optional)
      const vRes = await validateAnuyog({ 
        session_id: sessionIdToUse, 
        validated_by: currentUser?.user_id || "",
        validation_data: {
          anugya_patra_no: anugyaPatraData.anugyaPatraNo,
          product_name: anugyaPatraData.productName,
          total_weight: anugyaPatraData.totalWeight,
          supplier_name: anugyaPatraData.supplierName,
          receiver_name: anugyaPatraData.receiverName,
          date_issued: anugyaPatraData.dateIssued
        }
      }).unwrap();
      if (!vRes?.success) {
        show({ title: "Validation Failed", description: vRes?.error || "Failed to validate Anugya Patra", variant: 'destructive' });
        setIsValidating(false);
        return;
      }
      
      // Update session ID if it was converted from temp to UUID
      const finalSessionId = vRes.data?.session_id || sessionIdToUse;
      setCurrentSessionId(finalSessionId);
      
      setIsValidating(false);

      setIsSaving(true);
      // Save supports extracted_data[...] and confidence_score
      const sRes = await saveAnuyog({ 
        session_id: finalSessionId, 
        validated_by: currentUser?.user_id || "", 
        extracted_data: {
          anugya_patra_no: anugyaPatraData.anugyaPatraNo,
          product_name: anugyaPatraData.productName,
          total_weight: anugyaPatraData.totalWeight,
          supplier_name: anugyaPatraData.supplierName,
          receiver_name: anugyaPatraData.receiverName,
          date_issued: anugyaPatraData.dateIssued
        }, 
        confidence_score: 90.0 
      } as any).unwrap();
      if (sRes?.success) {
        show({ title: "Saved", description: "Anugya Patra data saved successfully.", variant: 'success' });
        // After saving, show bilti modal first
        setShowBiltiModal(true);
      } else {
        show({ title: "Save Failed", description: sRes?.error || "Failed to save Anugya Patra", variant: 'destructive' });
      }
    } catch (e: any) {
      show({ title: "Operation Failed", description: e?.data?.error || "Failed to validate/save Anugya Patra", variant: 'destructive' });
    } finally {
      setIsSaving(false);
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
          {isCleaningUp && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
              <div className="flex flex-col items-center space-y-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm text-muted-foreground">Cleaning up session...</p>
              </div>
            </div>
          )}
          <DialogHeader>
            <DialogTitle>Scan Anugya Patra</DialogTitle>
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
              label="Scan Anugya Patra Document"
              acceptedFormats=".pdf,.jpg,.jpeg,.png"
            />

            {isScanning && (
              <div className="flex items-center justify-center p-4 bg-blue-50 border border-blue-200 rounded-md">
                <div className="flex items-center gap-3">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
                  <p className="text-sm text-blue-700 font-medium">Processing Anugya Patra document...</p>
                </div>
              </div>
            )}

            {/* Form Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="anugyaPatraNo">Anugya Patra Kramank</Label>
                <Input
                  id="anugyaPatraNo"
                  value={anugyaPatraData.anugyaPatraNo}
                  onChange={(e) => setAnugyaPatraData(prev => ({...prev, anugyaPatraNo: e.target.value}))}
                  placeholder="Enter Anugya Patra number"
                />
              </div>

              <div>
                <Label htmlFor="productName">Product Name</Label>
                <Input
                  id="productName"
                  value={anugyaPatraData.productName}
                  onChange={(e) => setAnugyaPatraData(prev => ({...prev, productName: e.target.value}))}
                  placeholder="Enter product name"
                />
              </div>

              <div>
                <Label htmlFor="totalWeight">Total Weight</Label>
                <Input
                  id="totalWeight"
                  value={anugyaPatraData.totalWeight}
                  onChange={(e) => setAnugyaPatraData(prev => ({...prev, totalWeight: e.target.value}))}
                  placeholder="Enter total weight"
                />
              </div>

              <div>
                <Label htmlFor="supplierName">Supplier Name</Label>
                <Input
                  id="supplierName"
                  value={anugyaPatraData.supplierName}
                  onChange={(e) => setAnugyaPatraData(prev => ({...prev, supplierName: e.target.value}))}
                  placeholder="Enter supplier name"
                />
              </div>

              <div>
                <Label htmlFor="receiverName">Receiver Name</Label>
                <Input
                  id="receiverName"
                  value={anugyaPatraData.receiverName}
                  readOnly
                  className="bg-muted"
                />
              </div>

              <div>
                <Label htmlFor="dateIssued">Date Issued</Label>
                <Input
                  id="dateIssued"
                  value={anugyaPatraData.dateIssued}
                  onChange={(e) => setAnugyaPatraData(prev => ({...prev, dateIssued: e.target.value}))}
                  placeholder="YYYY-MM-DD"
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
            <AlertDialogTitle>Close Anugya Patra Scanner?</AlertDialogTitle>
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
            } else {
              setShowTruckImageModal(open);
            }
          }}
          onComplete={handleTruckImageComplete}
          sessionId={currentSessionId}
          vehicleNumber="" // You might want to get this from anugya data
          onImageCaptured={handleTruckImageCaptured}
          onMultipleImagesCaptured={handleMultipleTruckImagesCaptured}
          requiredImageCount={3}
        />
      )}
    </>
  );
}