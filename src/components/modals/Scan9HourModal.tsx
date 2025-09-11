import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, AlertCircle } from "lucide-react";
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
import { Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useScanNineHourDocumentMutation,
  useValidateNineHourDocumentMutation,
  useSaveNineHourDocumentMutation,
  useCleanupSessionMutation,
  useValidatePOAndGetSupplierMutation,
  DocumentUploadRequest,
  ValidationRequest,
} from "@/store/api";

interface Scan9HourModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: { id?: string; vehicleNumber?: string }) => void;
  initialData?: Partial<NineHourData> & { poNo?: string };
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
  const [isVerifyingLicense, setIsVerifyingLicense] = useState(false);
  const [licenseVerified, setLicenseVerified] = useState(false);
  const [licenseMismatch, setLicenseMismatch] = useState(false);
  const [receiverLicenseMismatch, setReceiverLicenseMismatch] = useState(false);
  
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
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  const [showGatePassModal, setShowGatePassModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string>(sessionId || "");

  // OCR Processing hooks
  const [scanNineHour, { isLoading: isScanningNineHour }] = useScanNineHourDocumentMutation();
  const [validateNineHour, { isLoading: isValidatingNineHour }] = useValidateNineHourDocumentMutation();
  const [saveNineHour, { isLoading: isSavingNineHour }] = useSaveNineHourDocumentMutation();
  const [cleanupSession] = useCleanupSessionMutation();
  const [validatePOAndGetSupplier] = useValidatePOAndGetSupplierMutation();

  const EXPECTED_RECEIVER_LICENSE = "L/2004/3/83528503";
  
  const [nineHourData, setNineHourData] = useState<NineHourData>({
    supplierName: initialData?.supplierName || "",
    receiverName: initialData?.receiverName || "Agra Rollers",
    productName: initialData?.productName || "",
    rate: initialData?.rate || "",
    totalAmount: initialData?.totalAmount || "",
    senderMandiLicense: initialData?.senderMandiLicense || "",
    receiverMandiLicense: initialData?.receiverMandiLicense || EXPECTED_RECEIVER_LICENSE,
    weight: initialData?.weight || "",
    nineHourNo: initialData?.nineHourNo || ""
  });

  // Handle verify mandi license
  const handleVerifyMandiLicense = async () => {
    if (!initialData?.poNo) {
      show({
        title: "Error",
        description: "PO number not available for verification",
        variant: 'destructive',
      });
      return;
    }

    setIsVerifyingLicense(true);
    setLicenseVerified(false);
    setLicenseMismatch(false);

    try {
      const result = await validatePOAndGetSupplier(initialData.poNo).unwrap();
      
      if (result.success && result.data) {
        const supplierMandiLicense = result.data.mandi_license || result.data.license_no || "";
        
        // Compare with entered mandi license
        if (supplierMandiLicense && nineHourData.senderMandiLicense) {
          if (supplierMandiLicense.toLowerCase() === nineHourData.senderMandiLicense.toLowerCase()) {
            setLicenseVerified(true);
            setLicenseMismatch(false);
            show({
              title: "Success",
              description: "Mandi license verified successfully!",
              variant: 'success',
            });
          } else {
            setLicenseVerified(false);
            setLicenseMismatch(true);
            show({
              title: "Mismatch",
              description: `Mandi license mismatch! Expected: ${supplierMandiLicense}, Entered: ${nineHourData.senderMandiLicense}`,
              variant: 'destructive',
            });
          }
        } else if (!supplierMandiLicense) {
          show({
            title: "Warning",
            description: "No mandi license found for this supplier",
            variant: 'destructive',
          });
        }
      } else {
        show({
          title: "Error",
          description: "Failed to fetch supplier data",
          variant: 'destructive',
        });
      }
    } catch (error) {
      show({
        title: "Error",
        description: "Failed to verify mandi license",
        variant: 'destructive',
      });
    } finally {
      setIsVerifyingLicense(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setIsScanning(true);
      
      // Reset the input value to allow re-uploading the same file
      event.target.value = '';
      
      try {
        // Create upload request
        const uploadRequest: DocumentUploadRequest = {
          image: file,
          document_type: 'NINE_HOUR',
          session_id: currentSessionId, // Use current session ID if available
        };

        const result = await scanNineHour(uploadRequest).unwrap();
        
        if (result.success) {
          // Extract data from OCR result and update form
          const extractedData = result.data.extracted_data;
          const sessionId = result.data.session_id;
          const documentType = result.data.document_type || extractedData?.document_type || "";
          
          // Debug logging
          console.log("🔍 9-Hour Modal - Document Type Detection:");
          console.log("  - Detected type:", documentType);
          console.log("  - Expected type: 9R (Prapatra-9)");
          console.log("  - Full response:", result.data);
          
          // Check if document type matches
          const isValidDocumentType = checkDocumentTypeMatch(documentType, "9r");
          console.log("  - Validation result:", isValidDocumentType);
          
          let hasDocumentTypeMismatch = false;
          
          if (!isValidDocumentType && documentType) {
            hasDocumentTypeMismatch = true;
            show({
              title: "Document Type Mismatch",
              description: `Expected 9R (Prapatra-9) document, but detected: "${documentType}". Please upload the correct document.`,
              variant: 'destructive',
            });
          } else if (!documentType) {
            console.warn("⚠️ No document type detected in response");
            // Don't set mismatch flag for missing type, just warn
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
          
          setNineHourData(prev => ({
            ...prev,
            supplierName: extractedData?.supplier_name || "Sample Supplier",
            productName: extractedData?.product_name || "",
            rate: extractedData?.rate || "2500",
            totalAmount: extractedData?.total_amount || "250000",
            weight: extractedData?.weight || "100000",
            senderMandiLicense: extractedData?.sender_mandi_license || "ML123456",
            receiverMandiLicense: ocrReceiverLicense || EXPECTED_RECEIVER_LICENSE,
            nineHourNo: extractedData?.nine_hour_no || "",
          }));
          
          // Only show success toast if document type is correct
          if (!hasDocumentTypeMismatch) {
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
    }
  };

  const handleValidateAndSave = async () => {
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
            <div>
              <Label className="text-base font-medium">Upload 9R Document</Label>
              <div className="mt-2 border-2 border-dashed border-border rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                <div className="mt-4">
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="ninehour-upload"
                  />
                  <Label
                    htmlFor="ninehour-upload"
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
                <Label htmlFor="senderMandiLicense">Sender Mandi License</Label>
                <div className="flex gap-2">
                  <Input
                    id="senderMandiLicense"
                    value={nineHourData.senderMandiLicense}
                    onChange={(e) => {
                      setNineHourData(prev => ({...prev, senderMandiLicense: e.target.value}));
                      // Reset verification state when input changes
                      setLicenseVerified(false);
                      setLicenseMismatch(false);
                    }}
                    placeholder="Enter sender mandi license"
                    className={licenseMismatch ? "border-red-500" : licenseVerified ? "border-green-500" : ""}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleVerifyMandiLicense}
                    disabled={!nineHourData.senderMandiLicense || isVerifyingLicense || !initialData?.poNo}
                  >
                    {isVerifyingLicense ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    ) : licenseVerified ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : licenseMismatch ? (
                      <AlertCircle className="h-4 w-4 text-red-600" />
                    ) : (
                      "Verify"
                    )}
                  </Button>
                </div>
                {licenseVerified && (
                  <p className="text-sm text-green-600 mt-1">✓ License verified</p>
                )}
                {licenseMismatch && (
                  <p className="text-sm text-red-600 mt-1">✗ License mismatch</p>
                )}
              </div>

              <div>
                <Label htmlFor="receiverMandiLicense">Receiver Mandi License</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="receiverMandiLicense"
                    value={nineHourData.receiverMandiLicense}
                    onChange={(e) => {
                      setNineHourData(prev => ({...prev, receiverMandiLicense: e.target.value}));
                      // Check mismatch when manually edited
                      setReceiverLicenseMismatch(e.target.value !== EXPECTED_RECEIVER_LICENSE);
                    }}
                    className={receiverLicenseMismatch ? "border-red-500" : "bg-muted"}
                  />
                  {receiverLicenseMismatch && (
                    <AlertCircle className="h-5 w-5 text-red-600" />
                  )}
                </div>
                {receiverLicenseMismatch && (
                  <p className="text-sm text-red-600 mt-1">
                    ✗ Mismatch! Expected: {EXPECTED_RECEIVER_LICENSE}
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
              disabled={isValidating || isSaving}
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