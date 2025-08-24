import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, CheckCircle, AlertCircle, Scale, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
  supplier_id: string;
  supplier_name: string;
  product_name: string;
  bag_quantity: number;
  rate: number;
  total_amt: number;
  net_weight: number;
}

interface FieldMismatch {
  field: string;
  documents: string[];
  values: Record<string, any>;
}

interface DocumentComparison {
  documentType: string;
  data: Record<string, any>;
  status: 'valid' | 'warning' | 'error';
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
  const [documentComparisons, setDocumentComparisons] = useState<DocumentComparison[]>([]);
  const [activeTab, setActiveTab] = useState("comparison");

  // API hooks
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
    return fieldMismatches.some(mismatch => 
      mismatch.field.toLowerCase() === fieldName.toLowerCase()
    );
  };

  const isAnyRequiredFieldEmpty = (): boolean => {
    const required = [
      comparisonData.supplierName,
      comparisonData.product,
      comparisonData.quantity,
      comparisonData.rate,
      comparisonData.grossWeight,
      comparisonData.vehicleNumber
    ];
    return required.some(v => !v || String(v).trim() === '');
  };

  const getComparisonStatus = (field: string): 'match' | 'mismatch' | 'warning' => {
    if (hasFieldMismatch(field)) return 'mismatch';
    if (warnings.some(w => w.toLowerCase().includes(field.toLowerCase()))) return 'warning';
    return 'match';
  };

  const getStatusIcon = (status: 'match' | 'mismatch' | 'warning') => {
    switch (status) {
      case 'match':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'mismatch':
        return <X className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    }
  };

  const handleCompareDocuments = () => {
    setIsComparing(true);
    
    try {
      // Get session data from localStorage
      const sessionData = localStorage.getItem('sessionData');
      if (!sessionData) {
        show({
          title: "No Session Data",
          description: "No session data found. Please scan documents first.",
          variant: 'destructive',
        });
        return;
      }

      const session = JSON.parse(sessionData);
      
      // Create document comparisons for display
      const comparisons: DocumentComparison[] = [];
      const mismatches: FieldMismatch[] = [];
      const errors: string[] = [];
      const warnings: string[] = [];

      // Add Bill document if available
      if (session.bill_data) {
        comparisons.push({
          documentType: 'Bill',
          data: session.bill_data,
          status: 'valid'
        });
      }

      // Add 9-Hour document if available
      if (session.nine_hour_data) {
        comparisons.push({
          documentType: '9-Hour Document',
          data: session.nine_hour_data,
          status: 'valid'
        });
      }

      // Add Gate Pass document if available
      if (session.gate_pass_data) {
        comparisons.push({
          documentType: 'Gate Pass',
          data: session.gate_pass_data,
          status: 'valid'
        });
      }

      // Frontend comparison logic
      if (comparisons.length >= 2) {
        const fieldsToCompare = [
          'supplier_name', 'vehicle_number', 'product_name', 
          'quantity', 'bag_count', 'rate', 'value_of_supply'
        ];

        fieldsToCompare.forEach(field => {
          const values = comparisons.map(doc => doc.data[field]).filter(val => val !== undefined && val !== null && val !== '');
          
          if (values.length > 1) {
            const uniqueValues = [...new Set(values)];
            if (uniqueValues.length > 1) {
              // Mismatch detected
              mismatches.push({
                field: field,
                documents: comparisons.map(doc => doc.documentType.toUpperCase()),
                values: comparisons.reduce((acc, doc, index) => {
                  acc[doc.documentType] = doc.data[field];
                  return acc;
                }, {} as Record<string, any>)
              });
              
              errors.push(`${field.replace('_', ' ')} mismatch detected across documents`);
              
              // Update document statuses to show errors
              comparisons.forEach(doc => {
                if (doc.data[field] !== undefined && doc.data[field] !== null && doc.data[field] !== '') {
                  doc.status = 'error';
                }
              });
            }
          }
        });

        // Check for missing required fields
        comparisons.forEach(doc => {
          const requiredFields = ['supplier_name', 'vehicle_number', 'product_name'];
          const missingFields = requiredFields.filter(field => 
            !doc.data[field] || doc.data[field] === '' || doc.data[field] === null
          );
          
          if (missingFields.length > 0) {
            warnings.push(`${doc.documentType}: Missing required fields: ${missingFields.join(', ')}`);
            if (doc.status === 'valid') {
              doc.status = 'warning';
            }
          }
        });
      }

      // Extract common data for weight bridge entry
      const commonData = {
        supplierName: comparisons.find(doc => doc.data.supplier_name)?.data.supplier_name || '',
        vehicleNumber: comparisons.find(doc => doc.data.vehicle_number)?.data.vehicle_number || '',
        product: comparisons.find(doc => doc.data.product_name)?.data.product_name || '',
        quantity: comparisons.find(doc => doc.data.quantity)?.data.quantity?.toString() || '',
        bag: comparisons.find(doc => doc.data.bag_count)?.data.bag_count || '',
        rate: comparisons.find(doc => doc.data.rate)?.data.rate?.toString() || '',
        totalAmount: comparisons.find(doc => doc.data.value_of_supply)?.data.value_of_supply?.toString() || '',
        scannedWeight: comparisons.find(doc => doc.data.quantity)?.data.quantity?.toString() || '',
      };

      setDocumentComparisons(comparisons);
      setComparisonData(prev => ({
        ...prev,
        ...commonData
      }));
      setValidationErrors(errors);
      setWarnings(warnings);
      setFieldMismatches(mismatches);
      setHasMismatch(mismatches.length > 0);
      setDocumentsCompared(true);

      show({
        title: "Comparison Complete",
        description: `Compared ${comparisons.length} documents. Found ${mismatches.length} mismatches and ${warnings.length} warnings.`,
        variant: mismatches.length > 0 ? 'destructive' : warnings.length > 0 ? 'default' : 'success',
      });

    } catch (error: any) {
      console.error("🔍 Frontend comparison error:", error);
      show({
        title: "Comparison Error",
        description: "Failed to compare documents",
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
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5" />
            Weight Bridge Document Comparison & Entry
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="text-sm text-muted-foreground">
            Frontend Document Comparison
          </div>

          <div className="flex justify-end">
            <Button 
              onClick={handleCompareDocuments}
              disabled={isComparing}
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

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="comparison" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Document Comparison
              </TabsTrigger>
              <TabsTrigger value="entry" className="flex items-center gap-2">
                <Scale className="h-4 w-4" />
                Weight Bridge Entry
              </TabsTrigger>
            </TabsList>

            <TabsContent value="comparison" className="space-y-4">
              {documentsCompared && documentComparisons.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Document Comparison Results</CardTitle>
                    <CardDescription>
                      Comparison of data extracted from {documentComparisons.length} scanned documents
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Field</TableHead>
                          {documentComparisons.map((doc, index) => (
                            <TableHead key={index} className="text-center">
                              <div className="flex items-center justify-center gap-1">
                                {getStatusIcon(doc.status)}
                                {doc.documentType}
                              </div>
                            </TableHead>
                          ))}
                          <TableHead className="text-center">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[
                          { key: 'supplier_name', label: 'Supplier Name' },
                          { key: 'vehicle_number', label: 'Vehicle Number' },
                          { key: 'product_name', label: 'Product' },
                          { key: 'quantity', label: 'Quantity' },
                          { key: 'bag_count', label: 'Bag Count' },
                          { key: 'rate', label: 'Rate' },
                          { key: 'value_of_supply', label: 'Total Amount' },
                        ].map(({ key, label }) => (
                          <TableRow key={key}>
                            <TableCell className="font-medium">{label}</TableCell>
                            {documentComparisons.map((doc, index) => (
                              <TableCell key={index} className="text-center">
                                <div className="flex flex-col items-center">
                                  <span>{doc.data[key] || '-'}</span>
                                  {fieldMismatches.some(m => m.field === key && m.values[doc.documentType]) && (
                                    <Badge variant="destructive" className="text-xs mt-1">
                                      {doc.documentType}
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                            ))}
                            <TableCell className="text-center">
                              <Badge 
                                variant={
                                  getComparisonStatus(key) === 'match' ? 'default' :
                                  getComparisonStatus(key) === 'warning' ? 'secondary' : 'destructive'
                                }
                              >
                                {getComparisonStatus(key) === 'match' ? 'Match' :
                                 getComparisonStatus(key) === 'warning' ? 'Warning' : 'Mismatch'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}

              {!documentsCompared && (
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center text-muted-foreground">
                      Click "Compare Documents" to see the comparison results
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="entry" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Weight Bridge Entry Form</CardTitle>
                  <CardDescription>
                    Create weight bridge entry with validated data from scanned documents
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="supplierName">Supplier Name *</Label>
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
                    </div>

                    <div>
                      <Label htmlFor="product">Product *</Label>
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
                    </div>

                    <div>
                      <Label htmlFor="quantity">Quantity (Net Weight) *</Label>
                      <Input
                        id="quantity"
                        value={comparisonData.quantity}
                        onChange={(e) => setComparisonData(prev => ({...prev, quantity: e.target.value}))}
                        className={hasFieldMismatch('quantity') ? "border-destructive" : ""}
                      />
                    </div>

                    <div>
                      <Label htmlFor="bag">Bag Count</Label>
                      <Input
                        id="bag"
                        value={comparisonData.bag}
                        onChange={(e) => setComparisonData(prev => ({...prev, bag: e.target.value}))}
                        className={hasFieldMismatch('bag_count') ? "border-destructive" : ""}
                      />
                    </div>

                    <div>
                      <Label htmlFor="rate">Rate *</Label>
                      <Input
                        id="rate"
                        value={comparisonData.rate}
                        onChange={(e) => setComparisonData(prev => ({...prev, rate: e.target.value}))}
                        className={hasFieldMismatch('rate') ? "border-destructive" : ""}
                      />
                    </div>

                    <div>
                      <Label htmlFor="totalAmount">Total Amount</Label>
                      <Input
                        id="totalAmount"
                        value={comparisonData.totalAmount}
                        onChange={(e) => setComparisonData(prev => ({...prev, totalAmount: e.target.value}))}
                        className={hasFieldMismatch('value_of_supply') ? "border-destructive" : ""}
                      />
                    </div>

                    <div>
                      <Label htmlFor="scannedWeight">Scanned Weight (Net Weight)</Label>
                      <Input
                        id="scannedWeight"
                        value={comparisonData.scannedWeight}
                        onChange={(e) => setComparisonData(prev => ({...prev, scannedWeight: e.target.value}))}
                        readOnly
                        className="bg-muted"
                      />
                    </div>

                    <div>
                      <Label htmlFor="grossWeight">Gross Weight of Truck *</Label>
                      <Input
                        id="grossWeight"
                        value={comparisonData.grossWeight}
                        onChange={(e) => setComparisonData(prev => ({...prev, grossWeight: e.target.value}))}
                        placeholder="Enter gross weight"
                      />
                    </div>

                    <div>
                      <Label htmlFor="vehicleNumber">Vehicle Number *</Label>
                      <Input
                        id="vehicleNumber"
                        value={comparisonData.vehicleNumber}
                        onChange={(e) => setComparisonData(prev => ({...prev, vehicleNumber: e.target.value}))}
                        className={hasFieldMismatch('vehicle_number') ? "border-destructive" : ""}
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
                  </div>

                  <div className="flex justify-end mt-6">
                    <Button 
                      onClick={handleFinalSave}
                      disabled={isFinalizing || isAnyRequiredFieldEmpty()}
                      className="flex items-center gap-2"
                    >
                      {isFinalizing ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                          Creating Entry...
                        </>
                      ) : (
                        <>
                          <Scale className="h-4 w-4" />
                          Add Weight Entry
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex justify-between">
            <Button variant="destructive" onClick={handleDiscardAndGoToStep1}>
              Discard and Go to Step 1
            </Button>
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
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