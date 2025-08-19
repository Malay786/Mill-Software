import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useCompareDocumentsMutation,
  useFinalizeWeightBridgeEntryMutation,
  WeightBridgeEntryRequest,
} from "@/store/api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface WeightBridgeComparisonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: { id?: string; vehicleNumber?: string }) => void;
  sessionId?: string; // Add sessionId prop
  onGoToStep1?: () => void; // Optional callback to jump to Scan Bill
}

interface ComparisonData {
  supplierName: string;
  receiverName: string;
  product: string;
  quantity: string;
  bag: string;
  hsnCode: string;
  rate: string;
  totalAmount: string;
  scannedWeight: string;
  grossWeight: string;
  vehicleNumber: string;
  senderGST: string;
  receiverGST: string;
  state: string;
  senderMandiLicense: string;
  receiverMandiLicense: string;
}

interface WeightBridgeData {
  vehicle_no: string;
  supplier_name: string;
  supplier_id: string;
  product_name: string;
  rate: number;
  bag_quantity: string;
  total_amt: number;
  session_id: string;
  is_up_vehicle: boolean;
  documents_processed: string[];
}

interface FieldMismatch {
  field: string;
  documents: string[];
  values: Record<string, any>;
}

export function WeightBridgeComparisonModal({ 
  open, 
  onOpenChange, 
  onComplete, 
  onTruckProcessed,
  sessionId,
  onGoToStep1
}: WeightBridgeComparisonModalProps) {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);
  
  const [comparisonData, setComparisonData] = useState<ComparisonData>({
    supplierName: "",
    receiverName: "Agra Rollers",
    product: "",
    quantity: "",
    bag: "",
    hsnCode: "",
    rate: "",
    totalAmount: "",
    scannedWeight: "",
    grossWeight: "",
    vehicleNumber: "",
    senderGST: "",
    receiverGST: "09AABCA1234E1Z5",
    state: "",
    senderMandiLicense: "",
    receiverMandiLicense: "ML123456"
  });

  const [currentSessionId, setCurrentSessionId] = useState<string>(sessionId || "");
  const [weightBridgeData, setWeightBridgeData] = useState<WeightBridgeData | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [fieldMismatches, setFieldMismatches] = useState<FieldMismatch[]>([]);
  const [isComparing, setIsComparing] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [hasMismatch, setHasMismatch] = useState(false);
  const [documentsCompared, setDocumentsCompared] = useState(false);
  const [showConfirmFinalize, setShowConfirmFinalize] = useState(false);

  // API hooks
  const [compareDocuments, { isLoading: isComparingDocuments }] = useCompareDocumentsMutation();
  const [finalizeWeightBridgeEntry, { isLoading: isFinalizingEntry }] = useFinalizeWeightBridgeEntryMutation();

  useEffect(() => {
    const billData = localStorage.getItem('billData');
    if (billData) {
      const data = JSON.parse(billData);
      setComparisonData(prev => ({
        ...prev,
        ...data
      }));
    }
  }, []);

  const hasFieldMismatch = (fieldName: string): boolean => {
    return fieldMismatches.some(mismatch => mismatch.field === fieldName);
  };

  const getFieldMismatchDetails = (fieldName: string): FieldMismatch | null => {
    return fieldMismatches.find(mismatch => mismatch.field === fieldName) || null;
  };

  // Determine if any required field is empty
  const isAnyRequiredFieldEmpty = (): boolean => {
    const required: string[] = [
      currentSessionId,
      comparisonData.supplierName,
      comparisonData.receiverName,
      comparisonData.product,
      comparisonData.quantity,
      comparisonData.bag,
      comparisonData.hsnCode,
      comparisonData.rate,
      comparisonData.totalAmount,
      comparisonData.scannedWeight,
      comparisonData.grossWeight,
      comparisonData.vehicleNumber,
      comparisonData.senderGST,
      comparisonData.receiverGST,
      comparisonData.state,
    ];

    if (comparisonData.state === 'UP') {
      required.push(comparisonData.senderMandiLicense);
      required.push(comparisonData.receiverMandiLicense);
    }

    return required.some(v => !v || String(v).trim() === '');
  };

  const handleCompareDocuments = async () => {
    if (!currentSessionId) {
      show({
        title: "Session Error",
        description: "No session ID available for document comparison.",
        variant: 'destructive',
      });
      return;
    }

    setIsComparing(true);
    
    try {
      const result = await compareDocuments({
        session_id: currentSessionId
      }).unwrap();

      if (result.success) {
        const extractedData = result.data.extracted_data;
        const weightBridgeData = result.data.weight_bridge_data;
        const errors = result.data.validation_errors || [];
        const warnings = result.data.warnings || [];

        const mismatches: FieldMismatch[] = [];
        errors.forEach(error => {
          if (error.includes("mismatch") || error.includes("inconsistent")) {
            const fieldMatch = error.match(/(\w+)\s+(?:number\s+)?mismatch|inconsistent\s+(\w+)/i);
            if (fieldMatch) {
              const field = fieldMatch[1] || fieldMatch[2];
              const documents = error.match(/(BILL|NINE_HOUR|GATE_PASS)/g) || [];
              mismatches.push({
                field: field.toLowerCase(),
                documents,
                values: {}
              });
            }
          }
        });

        setComparisonData(prev => ({
          ...prev,
          supplierName: extractedData?.supplier_name || prev.supplierName,
          receiverName: extractedData?.receiver_name || prev.receiverName,
          product: extractedData?.product_name || prev.product,
          quantity: extractedData?.quantity?.toString() || prev.quantity,
          bag: extractedData?.bag_count || prev.bag,
          rate: extractedData?.rate?.toString() || prev.rate,
          totalAmount: extractedData?.value_of_supply?.toString() || prev.totalAmount,
          scannedWeight: extractedData?.quantity?.toString() || prev.scannedWeight,
          vehicleNumber: extractedData?.vehicle_number || prev.vehicleNumber,
        }));

        setWeightBridgeData(weightBridgeData);
        setValidationErrors(errors);
        setWarnings(warnings);
        setFieldMismatches(mismatches);
        setHasMismatch(errors.length > 0);
        setDocumentsCompared(true);

        if (errors.length > 0) {
          show({
            title: "Validation Errors",
            description: `Found ${errors.length} validation error(s). Please review and correct the highlighted fields.`,
            variant: 'destructive',
          });
        } else if (warnings.length > 0) {
          show({
            title: "Validation Warnings",
            description: `Found ${warnings.length} warning(s). Please review the data.`,
            variant: 'default',
          });
        } else {
          show({
            title: "Documents Compared",
            description: "All documents validated successfully.",
            variant: 'success',
          });
        }
      }
    } catch (error: any) {
      show({
        title: "Comparison Failed",
        description: error.data?.error || "Failed to compare documents",
        variant: 'destructive',
      });
    } finally {
      setIsComparing(false);
    }
  };

  const handleDiscardAndGoToStep1 = () => {
    localStorage.removeItem('billData');
    show({
      title: "Data Discarded",
      description: "Returning to step 1.",
      variant: 'default',
    });
    onOpenChange(false);
    if (onGoToStep1) {
      onGoToStep1();
    } else {
      onComplete();
    }
  };

  const finalizeEntry = async () => {
    const grossWeight = parseFloat(comparisonData.grossWeight);
    const netWeight = parseFloat(comparisonData.scannedWeight || "0");
    const tareWeight = grossWeight - netWeight;

    if (tareWeight < 0) {
      show({
        title: "Invalid Weight",
        description: "Gross weight cannot be less than scanned weight.",
        variant: 'destructive',
      });
      return;
    }

    const finalizeRequest: WeightBridgeEntryRequest = {
      session_id: currentSessionId,
      gross_weight: grossWeight,
      tare_weight: tareWeight,
      supplier_id: weightBridgeData?.supplier_id
    };

    const result = await finalizeWeightBridgeEntry(finalizeRequest).unwrap();

    if (result.success) {
      const truckEntry = {
        id: result.data.weight_bridge_entry_id,
        vehicleNumber: result.data.vehicle_no,
        supplierName: result.data.supplier_name,
        product: result.data.product_name,
        quantity: result.data.net_weight,
        bag: result.data.bag_quantity,
        rate: result.data.rate,
        totalAmount: result.data.total_amt,
        entryTime: new Date().toISOString(),
        grossWeight: grossWeight,
        tareWeight: tareWeight,
        netWeight: result.data.net_weight
      };

      localStorage.removeItem('billData');
      onTruckProcessed(truckEntry);
      show({
        title: "Success",
        description: "Weight bridge entry created successfully.",
        variant: 'success',
      });
      onOpenChange(false);
      onComplete();
    }
  };

  const handleFinalSave = async () => {
    if (isAnyRequiredFieldEmpty()) {
      show({
        title: "Missing Data",
        description: "Please fill all required fields before final save.",
        variant: 'destructive',
      });
      return;
    }

    if (hasMismatch) {
      setShowConfirmFinalize(true);
      return;
    }

    try {
      setIsFinalizing(true);
      await finalizeEntry();
    } catch (error: any) {
      show({
        title: "Finalization Failed",
        description: error.data?.error || "Failed to create weight bridge entry",
        variant: 'destructive',
      });
    } finally {
      setIsFinalizing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Weight Bridge Comparison</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {currentSessionId && (
            <div className="text-sm text-muted-foreground">
              Session: {currentSessionId.slice(0, 8)}...
            </div>
          )}

          <div className="flex justify-end">
            <Button 
              onClick={handleCompareDocuments}
              disabled={isComparing || !currentSessionId}
            >
              {isComparing ? 'Comparing Documents...' : 'Compare Documents'}
            </Button>
          </div>

          {validationErrors.length > 0 && (
            <div className="bg-destructive/10 border border-destructive rounded-lg p-4">
              <p className="text-destructive font-medium mb-2">
                Validation Errors ({validationErrors.length}):
              </p>
              <ul className="text-destructive text-sm space-y-1">
                {validationErrors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
              <p className="text-destructive text-sm mt-2">
                Please correct the highlighted fields below and click "Final Save" to proceed.
              </p>
            </div>
          )}

          {warnings.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-yellow-800 font-medium mb-2">
                Warnings ({warnings.length}):
              </p>
              <ul className="text-yellow-700 text-sm space-y-1">
                {warnings.map((warning, index) => (
                  <li key={index}>• {warning}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="supplierName">Supplier Name</Label>
              <Select 
                value={comparisonData.supplierName} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, supplierName: value}))}
              >
                <SelectTrigger className={hasFieldMismatch('supplier_name') ? "border-destructive" : ""}>
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Sample Supplier">Sample Supplier</SelectItem>
                  <SelectItem value="ABC Corp">ABC Corp</SelectItem>
                </SelectContent>
              </Select>
              {hasFieldMismatch('supplier_name') && (
                <p className="text-destructive text-xs mt-1">
                  Mismatch detected in supplier name across documents
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="receiverName">Receiver Name</Label>
              <Input
                id="receiverName"
                value={comparisonData.receiverName}
                onChange={(e) => setComparisonData(prev => ({...prev, receiverName: e.target.value}))}
                className={hasFieldMismatch('receiver_name') ? "border-destructive" : ""}
              />
              {hasFieldMismatch('receiver_name') && (
                <p className="text-destructive text-xs mt-1">
                  Mismatch detected in receiver name across documents
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="product">Product</Label>
              <Select 
                value={comparisonData.product} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, product: value}))}
              >
                <SelectTrigger className={hasFieldMismatch('product_name') ? "border-destructive" : ""}>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Wheat">Wheat</SelectItem>
                  <SelectItem value="Rice">Rice</SelectItem>
                </SelectContent>
              </Select>
              {hasFieldMismatch('product_name') && (
                <p className="text-destructive text-xs mt-1">
                  Mismatch detected in product name across documents
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                value={comparisonData.quantity}
                onChange={(e) => setComparisonData(prev => ({...prev, quantity: e.target.value}))}
                className={hasFieldMismatch('quantity') ? "border-destructive" : ""}
              />
              {hasFieldMismatch('quantity') && (
                <p className="text-destructive text-xs mt-1">
                  Mismatch detected in quantity across documents
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="bag">Bag</Label>
              <Input
                id="bag"
                value={comparisonData.bag}
                onChange={(e) => setComparisonData(prev => ({...prev, bag: e.target.value}))}
                className={hasFieldMismatch('bag_count') ? "border-destructive" : ""}
              />
              {hasFieldMismatch('bag_count') && (
                <p className="text-destructive text-xs mt-1">
                  Mismatch detected in bag count across documents
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="hsnCode">HSN Code</Label>
              <Select 
                value={comparisonData.hsnCode} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, hsnCode: value}))}
              >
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
                value={comparisonData.rate}
                onChange={(e) => setComparisonData(prev => ({...prev, rate: e.target.value}))}
                className={hasFieldMismatch('rate') ? "border-destructive" : ""}
              />
              {hasFieldMismatch('rate') && (
                <p className="text-destructive text-xs mt-1">
                  Mismatch detected in rate across documents
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="totalAmount">Total Amount</Label>
              <Input
                id="totalAmount"
                value={comparisonData.totalAmount}
                onChange={(e) => setComparisonData(prev => ({...prev, totalAmount: e.target.value}))}
                className={hasFieldMismatch('value_of_supply') ? "border-destructive" : ""}
              />
              {hasFieldMismatch('value_of_supply') && (
                <p className="text-destructive text-xs mt-1">
                  Mismatch detected in total amount across documents
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="scannedWeight">Scanned Weight (Net Weight)</Label>
              <Input
                id="scannedWeight"
                value={comparisonData.scannedWeight}
                onChange={(e) => setComparisonData(prev => ({...prev, scannedWeight: e.target.value}))}
              />
            </div>

            <div>
              <Label htmlFor="grossWeight">Gross Weight of Truck</Label>
              <Input
                id="grossWeight"
                value={comparisonData.grossWeight}
                onChange={(e) => setComparisonData(prev => ({...prev, grossWeight: e.target.value}))}
                placeholder="Enter gross weight"
              />
            </div>

            <div>
              <Label htmlFor="vehicleNumber">Vehicle Number</Label>
              <Input
                id="vehicleNumber"
                value={comparisonData.vehicleNumber}
                onChange={(e) => setComparisonData(prev => ({...prev, vehicleNumber: e.target.value}))}
                className={hasFieldMismatch('vehicle_number') ? "border-destructive" : ""}
              />
              {hasFieldMismatch('vehicle_number') && (
                <p className="text-destructive text-xs mt-1">
                  Mismatch detected in vehicle number across documents
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="senderGST">Sender GST</Label>
              <Select 
                value={comparisonData.senderGST} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, senderGST: value}))}
              >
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
                value={comparisonData.receiverGST}
                onChange={(e) => setComparisonData(prev => ({...prev, receiverGST: e.target.value}))}
                className="bg-muted"
              />
            </div>

            <div>
              <Label htmlFor="state">State</Label>
              <Select 
                value={comparisonData.state} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, state: value}))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UP">UP</SelectItem>
                  <SelectItem value="xUP">xUP</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {comparisonData.state === "UP" && (
              <>
                <div>
                  <Label htmlFor="senderMandiLicense">Sender Mandi License</Label>
                  <Select 
                    value={comparisonData.senderMandiLicense} 
                    onValueChange={(value) => setComparisonData(prev => ({...prev, senderMandiLicense: value}))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select license" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ML001">ML001</SelectItem>
                      <SelectItem value="ML002">ML002</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="receiverMandiLicense">Receiver Mandi License</Label>
                  <Input
                    id="receiverMandiLicense"
                    value={comparisonData.receiverMandiLicense}
                    onChange={(e) => setComparisonData(prev => ({...prev, receiverMandiLicense: e.target.value}))}
                    className="bg-muted"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-between">
            <Button variant="destructive" onClick={handleDiscardAndGoToStep1}>
              Discard and Go to Step 1
            </Button>
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleFinalSave}
                disabled={isFinalizing || isAnyRequiredFieldEmpty()}
              >
                {isFinalizing ? 'Creating Entry...' : 'Final Save'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>

      <AlertDialog open={showConfirmFinalize} onOpenChange={setShowConfirmFinalize}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Proceed with mismatches?</AlertDialogTitle>
            <AlertDialogDescription>
              There are validation mismatches between documents. You can still proceed to create the weight bridge entry. Do you want to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={async () => { setShowConfirmFinalize(false); setIsFinalizing(true); try { await finalizeEntry(); } catch (e) { /* handled upstream */ } finally { setIsFinalizing(false); } }}>Proceed Anyway</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}