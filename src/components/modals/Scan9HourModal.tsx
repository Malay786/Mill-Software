import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, AlertCircle, X } from "lucide-react";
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

import { ScanGatePassModal } from "./ScanGatePassModal";
import { ScannerInput } from "@/components/ScannerInput";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useScanNineHourDocumentMutation,
  useValidateNineHourDocumentMutation,
  useSaveNineHourDocumentMutation,
  useCleanupSessionMutation,
  DocumentUploadRequest,
  ValidationRequest,
} from "@/store/api";
import { RECEIVER_NAME, EXPECTED_RECEIVER_LICENSE } from "@/constants";

interface Scan9HourModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: { id?: string; vehicleNumber?: string }) => void;
  initialData?: Partial<NineHourData> & { poNo?: string; supplierLicenseNo?: string };
  sessionId?: string; // Add sessionId prop
}

interface NineHourData {
  supplierName: string;
  receiverName: string;
  productName: string;
  rate: string;
  totalAmount: string;
  senderMandiLicense: string;
  receiverMandiLicense: string;
  weight: string;
  nineHourNo: string;
}

// Helper function to check document type match with flexible matching
const checkDocumentTypeMatch = (extractedType: string, expectedType: string): boolean => {
  if (!extractedType) return false;
  
  const normalized = extractedType.toLowerCase().trim();
  
  switch (expectedType) {
    case "bill":
      return normalized === "bill" || normalized === "bill of supply" || normalized.includes("bill");
    case "9r":
      // Accept "9R" or "Prapatra-9" or variations
      return normalized === "9r" || normalized.includes("prapatra") || normalized.includes("9r");
    case "gatepass":
      return normalized === "gate pass" || normalized === "gatepass" || 
             normalized.includes("gate") || normalized.includes("pass");
    case "anugya":
      return normalized === "anugya patra" || normalized === "anugyapatra" || 
             normalized.includes("anugya");
    default:
      return false;
  }
};

export function Scan9HourModal({ open, onOpenChange, onComplete, onTruckProcessed, initialData, sessionId }: Scan9HourModalProps) {
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [receiverLicenseMismatch, setReceiverLicenseMismatch] = useState(false);
  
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
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  const [showGatePassModal, setShowGatePassModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string>(sessionId || "");
  const [hasDocumentTypeMismatch, setHasDocumentTypeMismatch] = useState(false);
  const [mandiLicenseValidationStatus, setMandiLicenseValidationStatus] = useState<'valid' | 'invalid' | null>(null);

  // Update currentSessionId when sessionId prop changes
  useEffect(() => {
    if (sessionId) {
      setCurrentSessionId(sessionId);
    }
  }, [sessionId]);

  // OCR Processing hooks
  const [scanNineHour, { isLoading: isScanningNineHour }] = useScanNineHourDocumentMutation();
  const [validateNineHour, { isLoading: isValidatingNineHour }] = useValidateNineHourDocumentMutation();
  const [saveNineHour, { isLoading: isSavingNineHour }] = useSaveNineHourDocumentMutation();
  const [cleanupSession] = useCleanupSessionMutation();

  const [nineHourData, setNineHourData] = useState<NineHourData>({
    supplierName: initialData?.supplierName || "",
    receiverName: initialData?.receiverName || RECEIVER_NAME,
    productName: initialData?.productName || "",
    rate: initialData?.rate || "",
    totalAmount: initialData?.totalAmount || "",
    senderMandiLicense: initialData?.senderMandiLicense || "",
    receiverMandiLicense: initialData?.receiverMandiLicense || "",
    weight: initialData?.weight || "",
    nineHourNo: initialData?.nineHourNo || ""
  });


  const handleDocumentCapture = async (file: File) => {
    setUploadedFile(file);
    setIsScanning(true);
    
    try {
      // Create upload request
      const uploadRequest: DocumentUploadRequest = {
        image: file,
        document_type: 'NINE_HOUR',
        // Only pass session_id if it's not a temp session (for reupload scenarios)
        session_id: (currentSessionId && !currentSessionId.startsWith('temp-')) ? currentSessionId : undefined,
      };

      const result = await scanNineHour(uploadRequest).unwrap();
      
      if (result.success) {
        // Extract data from OCR result and update form
        const extractedData = result.data.extracted_data;
        const sessionId = result.data.session_id;
        const documentType = result.data.document_type || extractedData?.document_type || "";
        
        // Check if document type matches
        const isValidDocumentType = checkDocumentTypeMatch(documentType, "9r");
        let localHasDocumentTypeMismatch = false;

        if (!isValidDocumentType) {
          localHasDocumentTypeMismatch = true;
          setHasDocumentTypeMismatch(true);
          const detectedType = documentType || "Unknown document type";
          show({
            title: "Document Type Mismatch",
            description: `Expected 9R (Prapatra-9) document, but detected: "${detectedType}". Please upload the correct document.`,
            variant: 'destructive',
          });
        } else {
          setHasDocumentTypeMismatch(false);
        }
        
        // Store session ID for validation
        if (sessionId) {
          setCurrentSessionId(sessionId);
        }
        
        // Check receiver mandi license mismatch
        const ocrReceiverLicense = extractedData?.receiver_mandi_license || "";
        
        if (ocrReceiverLicense && ocrReceiverLicense !== EXPECTED_RECEIVER_LICENSE) {
          setReceiverLicenseMismatch(true);
          show({
            title: "License Mismatch",
            description: `Receiver mandi license mismatch detected! Expected: ${EXPECTED_RECEIVER_LICENSE}, OCR Found: ${ocrReceiverLicense}`,
            variant: 'destructive',
          });
        } else {
          setReceiverLicenseMismatch(false);
        }
        
        // Only populate form fields if document type is correct
        if (!localHasDocumentTypeMismatch) {
          const scannedSenderLicense = extractedData?.sender_mandi_license || "ML123456";

          setNineHourData(prev => ({
            ...prev,
            supplierName: extractedData?.supplier_name || "Sample Supplier",
            productName: extractedData?.product_name || "",
            rate: extractedData?.rate || "2500",
            totalAmount: extractedData?.total_amount || "250000",
            weight: extractedData?.weight || "100000",
            senderMandiLicense: scannedSenderLicense,
            receiverMandiLicense: ocrReceiverLicense || EXPECTED_RECEIVER_LICENSE,
            nineHourNo: extractedData?.nine_hour_no || "",
          }));

          // Validate mandi license if we have supplier license from PO
          if (initialData?.supplierLicenseNo && scannedSenderLicense) {
            validateMandiLicenseMatch(scannedSenderLicense, initialData.supplierLicenseNo);
          }
        }
        
        // Only show success toast if document type is correct
        if (!localHasDocumentTypeMismatch) {
          show({
            title: "9R Document Scanned",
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

  // Validate mandi license match between scanned license and PO supplier license
  const validateMandiLicenseMatch = (scannedLicense: string, supplierLicense: string) => {
    if (!scannedLicense || !supplierLicense) {
      setMandiLicenseValidationStatus(null);
      return;
    }

    // Normalize license numbers (remove spaces, convert to uppercase)
    const normalizedScanned = scannedLicense.replace(/\s/g, '').toUpperCase();
    const normalizedSupplier = supplierLicense.replace(/\s/g, '').toUpperCase();

    if (normalizedScanned === normalizedSupplier) {
      setMandiLicenseValidationStatus('valid');
    } else {
      setMandiLicenseValidationStatus('invalid');
    }
  };

  // Helper function to check if all required fields have data
  const areAllFieldsFilled = () => {
    const requiredFields = [
      nineHourData.supplierName,
      nineHourData.productName,
      nineHourData.rate,
      nineHourData.totalAmount,
      nineHourData.senderMandiLicense,
      nineHourData.receiverMandiLicense,
      nineHourData.weight,
      nineHourData.nineHourNo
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
      sessionIdToUse = 'temp-9hour-' + Date.now() + '-' + Math.random().toString(36).substring(2, 11);
      setCurrentSessionId(sessionIdToUse);
      
      show({
        title: "Session Created",
        description: "Manual 9-hour entry session created successfully.",
        variant: 'success',
      });
    }
    
    try {
      // First validate the 9-hour data
      const validationResult = await validateNineHour({
        session_id: sessionIdToUse,
        validated_by: currentUser?.user_id || "",
        validation_data: {
          supplier_name: nineHourData.supplierName,
          receiver_name: nineHourData.receiverName,
          product_name: nineHourData.productName,
          rate: nineHourData.rate,
          total_amount: nineHourData.totalAmount,
          weight: nineHourData.weight,
          nine_hour_no: nineHourData.nineHourNo
        }
      }).unwrap();
      
      if (validationResult.success) {
        // Update session ID if it was converted from temp to UUID
        const finalSessionId = validationResult.data?.session_id || sessionIdToUse;
        setCurrentSessionId(finalSessionId);
        
        // Save the validated 9-hour data
        const saveResult = await saveNineHour({
          session_id: finalSessionId,
          validated_by: currentUser?.user_id || "",
          extracted_data: {
            supplier_name: nineHourData.supplierName,
            receiver_name: nineHourData.receiverName,
            product_name: nineHourData.productName,
            rate: nineHourData.rate,
            total_amount: nineHourData.totalAmount,
            weight: nineHourData.weight,
            nine_hour_no: nineHourData.nineHourNo
          },
          confidence_score: 92.0
        }).unwrap();
        
        if (saveResult.success) {
          // Update session data in localStorage for frontend comparison
          const existingSessionData = JSON.parse(localStorage.getItem('sessionData') || '{}');
          const updatedSessionData = {
            ...existingSessionData,
            nine_hour_data: {
              supplier_name: nineHourData.supplierName,
              receiver_name: nineHourData.receiverName,
              product_name: nineHourData.productName,
              rate: nineHourData.rate,
              total_amount: nineHourData.totalAmount,
              weight: nineHourData.weight,
              sender_mandi_license: nineHourData.senderMandiLicense,
              receiver_mandi_license: nineHourData.receiverMandiLicense,
              nine_hour_no: nineHourData.nineHourNo
            }
          };
          
          localStorage.setItem('sessionData', JSON.stringify(updatedSessionData));
  
          
          // Store in localStorage for backward compatibility
          const existingData = JSON.parse(localStorage.getItem('billData') || '{}');
          localStorage.setItem('billData', JSON.stringify({...existingData, ...nineHourData}));
          
          show({
            title: "Validation Successful",
            description: "9-Hour data validated and saved successfully.",
            variant: 'success',
          });
          
          // Show Gate Pass modal
          setShowGatePassModal(true);
        }
      }
    } catch (error: any) {
      show({
        title: "Validation Failed",
        description: error.data?.error || "Failed to validate 9-hour data",
        variant: 'destructive',
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleGatePassComplete = () => {
    setShowGatePassModal(false);
    onComplete();
  };

  return (
    <>
      <Dialog open={open && !showGatePassModal} onOpenChange={async (newOpen) => {
        if (!newOpen) {
          // Show confirmation dialog instead of closing directly
          setShowCloseConfirm(true);
        } else {
          onOpenChange(newOpen);
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          {isCleaningUp && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
              <div className="flex flex-col items-center space-y-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm text-muted-foreground">Cleaning up session...</p>
              </div>
            </div>
          )}
          <DialogHeader className="flex-shrink-0">
            <DialogTitle>Scan 9R Document</DialogTitle>
            {initialData?.poNo && (
              <div className="mt-2 text-sm text-muted-foreground">
                <span className="font-medium">PO Number:</span> {initialData.poNo}
              </div>
            )}
          </DialogHeader>

          <div className="space-y-6 overflow-y-auto flex-1 px-1">
            <ScannerInput
              onImageCaptured={handleDocumentCapture}
              isProcessing={isScanning}
              label="Scan 9R Document"
              acceptedFormats=".pdf,.jpg,.jpeg,.png"
            />

            {isScanning && (
              <div className="flex items-center justify-center p-4 bg-blue-50 border border-blue-200 rounded-md">
                <div className="flex items-center gap-3">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
                  <p className="text-sm text-blue-700 font-medium">Processing 9R document...</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="supplierName">Supplier Name</Label>
                <Input
                  id="supplierName"
                  value={nineHourData.supplierName}
                  onChange={(e) => setNineHourData(prev => ({...prev, supplierName: e.target.value}))}
                  placeholder="Enter supplier name"
                />
              </div>

              <div>
                <Label htmlFor="receiverName">Receiver Name</Label>
                <Input
                  id="receiverName"
                  value={nineHourData.receiverName}
                  readOnly
                  className="bg-muted"
                />
              </div>

              <div>
                <Label htmlFor="productName">Product Name</Label>
                <Input
                  id="productName"
                  value={nineHourData.productName}
                  onChange={(e) => setNineHourData(prev => ({...prev, productName: e.target.value}))}
                  placeholder="Enter product name"
                />
              </div>

              <div>
                <Label htmlFor="rate">Rate</Label>
                <Input
                  id="rate"
                  value={nineHourData.rate}
                  onChange={(e) => setNineHourData(prev => ({...prev, rate: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="totalAmount">Total Amount</Label>
                <Input
                  id="totalAmount"
                  value={nineHourData.totalAmount}
                  onChange={(e) => setNineHourData(prev => ({...prev, totalAmount: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="senderMandiLicense">
                  Sender Mandi License
                </Label>
                <div className="relative">
                  <Input
                    id="senderMandiLicense"
                    value={nineHourData.senderMandiLicense}
                    onChange={(e) => {
                      const newLicense = e.target.value;
                      setNineHourData(prev => ({...prev, senderMandiLicense: newLicense}));

                      // Validate mandi license if we have supplier license from PO
                      if (initialData?.supplierLicenseNo) {
                        validateMandiLicenseMatch(newLicense, initialData.supplierLicenseNo);
                      }
                    }}
                    placeholder="Enter sender mandi license"
                    className={`${
                      mandiLicenseValidationStatus === 'valid' ? 'border-green-500' :
                      mandiLicenseValidationStatus === 'invalid' ? 'border-red-500' :
                      ''
                    }`}
                  />

                  {/* Mandi License Validation Indicator */}
                  {initialData?.supplierLicenseNo && mandiLicenseValidationStatus && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      {mandiLicenseValidationStatus === 'valid' ? (
                        <Check className="h-5 w-5 text-green-500" />
                      ) : (
                        <X className="h-5 w-5 text-red-500" />
                      )}
                    </div>
                  )}
                </div>
                {/* Mandi License Mismatch Message */}
                {initialData?.supplierLicenseNo && mandiLicenseValidationStatus === 'invalid' && (
                  <p className="text-sm text-red-600 mt-1">✗ Mismatch</p>
                )}
              </div>

              <div>
                <Label htmlFor="receiverMandiLicense">Receiver Mandi License</Label>
                <div className="relative">
                  <Input
                    id="receiverMandiLicense"
                    value={nineHourData.receiverMandiLicense}
                    onChange={(e) => {
                      setNineHourData(prev => ({...prev, receiverMandiLicense: e.target.value}));
                      // Check mismatch when manually edited
                      setReceiverLicenseMismatch(e.target.value !== EXPECTED_RECEIVER_LICENSE);
                    }}
                    className={`${
                      nineHourData.receiverMandiLicense && receiverLicenseMismatch ? 'border-red-500' :
                      nineHourData.receiverMandiLicense && !receiverLicenseMismatch ? 'border-green-500' : ''
                    } bg-muted`}
                  />

                  {/* Receiver License Validation Indicator - Only show when field has value */}
                  {nineHourData.receiverMandiLicense && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      {receiverLicenseMismatch ? (
                        <X className="h-5 w-5 text-red-500" />
                      ) : (
                        <Check className="h-5 w-5 text-green-500" />
                      )}
                    </div>
                  )}
                </div>
                {/* Receiver License Mismatch Message */}
                {receiverLicenseMismatch && (
                  <p className="text-sm text-red-600 mt-1">
                    ✗ Mismatch
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="nineHourNo">Serial Number/Kram Sankhya</Label>
                <Input
                  id="nineHourNo"
                  value={nineHourData.nineHourNo}
                  onChange={(e) => setNineHourData(prev => ({...prev, nineHourNo: e.target.value}))}
                  placeholder="Enter serial number"
                />
              </div>

              <div>
                <Label htmlFor="weight">Weight</Label>
                <Input
                  id="weight"
                  value={nineHourData.weight}
                  onChange={(e) => setNineHourData(prev => ({...prev, weight: e.target.value}))}
                />
              </div>
            </div>
          </div>
          
          <div className="flex justify-end pt-4 border-t flex-shrink-0">
            <Button
              onClick={handleValidateAndSave}
              disabled={
                isValidating ||
                isSaving ||
                receiverLicenseMismatch ||
                hasDocumentTypeMismatch ||
                (initialData?.supplierLicenseNo && mandiLicenseValidationStatus === 'invalid') || // Disable if mandi license doesn't match
                !areAllFieldsFilled() // Disable if any required field is empty
              }
            >
              {isValidating ? 'Validating...' : isSaving ? 'Saving...' : 'Validate and Continue'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Close Confirmation Dialog */}
      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close 9R Document Scanner?</AlertDialogTitle>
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

      {showGatePassModal && (
        <ScanGatePassModal
          open={showGatePassModal}
          onOpenChange={(open) => {
            if (!open) {
              // Close everything when GatePass modal is closed
              setShowGatePassModal(false);
              onOpenChange(false); // Close this modal too
            } else {
              setShowGatePassModal(open);
            }
          }}
          onComplete={handleGatePassComplete}
          onTruckProcessed={onTruckProcessed}
          sessionId={currentSessionId}
          poNo={initialData?.poNo}
        />
      )}
    </>
  );
}