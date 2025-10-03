import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, CheckCircle, AlertCircle, Scale, FileText, Scan, Wifi, WifiOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useCreateWeightBridgeEntryMutation,
  useGenerateEntryPDFMutation,
  useGetSuppliersDropdownQuery,
  useCleanupSessionMutation,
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
import { areStringsSimilar, areAllStringsSimilar, getRepresentativeString } from "@/lib/stringUtils";
import { weighbridgeService, type WeightReading } from "@/services/weighbridgeService";
import { SerialPortSelectionDialog } from "./SerialPortSelectionDialog";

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
  supplierId: string;
  product: string;
  bag: string;
  rate: string;
  scannedWeight: string;
  grossWeight: string;
  vehicleNumber: string;
  poNo: string;
  billNo: string;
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
  status: 'match' | 'warning' | 'error';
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
    supplierId: "",
    product: "",
    bag: "",
    rate: "",
    scannedWeight: "",
    grossWeight: "",
    vehicleNumber: "",
    poNo: "",
    billNo: ""
  });

  const [currentSessionId, setCurrentSessionId] = useState<string>(sessionId || "");
  
  // Debug logging for session ID
  const [weightBridgeData, setWeightBridgeData] = useState<WeightBridgeData | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [fieldMismatches, setFieldMismatches] = useState<FieldMismatch[]>([]);
  const [isComparing, setIsComparing] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [hasMismatch, setHasMismatch] = useState(false);
  const [documentsCompared, setDocumentsCompared] = useState(false);
  const [showConfirmFinalize, setShowConfirmFinalize] = useState(false);
  const [documentComparisons, setDocumentComparisons] = useState<DocumentComparison[]>([]);
  const [activeTab, setActiveTab] = useState("comparison");
  const [allFieldsFinalized, setAllFieldsFinalized] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [canAccessWeightEntry, setCanAccessWeightEntry] = useState(false);
  const [selectedData, setSelectedData] = useState<Record<string, string>>({}); // Track which document's data is selected for each field
  const [errorDialog, setErrorDialog] = useState<{ show: boolean; title: string; message: string }>({
    show: false,
    title: "",
    message: ""
  });
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  
  // Weighbridge connection state
  const [weighbridgeConnected, setWeighbridgeConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScannedWeight, setLastScannedWeight] = useState<WeightReading | null>(null);
  const [showPortSelection, setShowPortSelection] = useState(false);
  const [connectedDeviceName, setConnectedDeviceName] = useState<string>("");
  const [liveWeight, setLiveWeight] = useState<WeightReading | null>(null);

  // API hooks
  const [createWeightBridgeEntry, { isLoading: isCreatingEntry }] = useCreateWeightBridgeEntryMutation();
  const [generateEntryPDF, { isLoading: isGeneratingPDF }] = useGenerateEntryPDFMutation();
  const { data: suppliersData, isLoading: isLoadingSuppliers } = useGetSuppliersDropdownQuery();
  const [cleanupSession] = useCleanupSessionMutation();

  // Update form data when selections change
  useEffect(() => {
    if (documentComparisons.length > 0 && Object.keys(selectedData).length > 0) {
      updateFormDataFromSelections();
    }
  }, [selectedData, documentComparisons]);

  // Check if all mismatch fields have been finalized with dropdown selections
  useEffect(() => {
    if (fieldMismatches.length > 0) {
      const allFieldsSelected = fieldMismatches.every(mismatch => 
        selectedData[mismatch.field] !== undefined && selectedData[mismatch.field] !== ''
      );
      setAllFieldsFinalized(allFieldsSelected);
    } else {
      setAllFieldsFinalized(true); // No mismatches means all fields are finalized
    }
  }, [selectedData, fieldMismatches]);

  // Auto-compare documents when modal opens
  useEffect(() => {
    if (open && !documentsCompared) {
      // Small delay to ensure data is loaded
      const timer = setTimeout(() => {
        handleCompareDocuments();
        setIsInitialLoading(false);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // Auto-select matching fields
  useEffect(() => {
    if (documentComparisons.length > 0 && Object.keys(selectedData).length === 0) {
      const autoSelections: Record<string, string> = {};
      const fieldsToCheck = [
        'supplier_name', 'vehicle_number', 'product_name', 
        'quantity/weight', 'bag_count', 'rate', 'total_amount',
        'po_no', 'bill_no', '9r_number', 'gate_pass_number'
      ];
      
      fieldsToCheck.forEach(field => {
        const status = getComparisonStatus(field);
        if (status === 'match') {
          // Auto-select the first document that has this field
          const docWithField = documentComparisons.find(doc => {
            if (field === 'quantity/weight') {
              return doc.data.quantity || doc.data.weight;
            } else if (field === 'total_amount') {
              return doc.data.value_of_supply || doc.data.total_amount;
            } else if (field === '9r_number') {
              return doc.data.nine_hour_no;
            } else if (field === 'gate_pass_number') {
              return doc.data.gate_pass_no;
            } else {
              return doc.data[field];
            }
          });
          
          if (docWithField) {
            autoSelections[field] = docWithField.documentType;
          }
        }
      });
      
      if (Object.keys(autoSelections).length > 0) {
        setSelectedData(autoSelections);
      }
    }
  }, [documentComparisons]);

  // Reset states when modal opens
  useEffect(() => {
    if (open) {
      setIsInitialLoading(true);
      setDocumentsCompared(false);
      setCanAccessWeightEntry(false);
      setActiveTab("comparison");
    }
  }, [open]);

  // Helper function to show error dialog
  const showErrorDialog = (title: string, message: string) => {
    setErrorDialog({
      show: true,
      title,
      message
    });
  };

  // Auto-select supplier based on scanned documents
  useEffect(() => {
    if (documentComparisons.length > 0 && suppliersData?.data?.length > 0) {
      const supplierNames = documentComparisons
        .map(doc => doc.data.supplier_name)
        .filter(name => name && name.trim() !== '');
      
      if (supplierNames.length > 0) {
        // Find the best matching supplier from the dropdown
        const representativeName = getRepresentativeString(supplierNames, 'supplier_name');

        
        const bestMatch = suppliersData.data.find(supplier => 
          areStringsSimilar(supplier.name, representativeName, 0.8, 'supplier_name')
        );
        
        if (bestMatch) {
          setComparisonData(prev => ({
            ...prev,
            supplierId: bestMatch.supplier_id,
            supplierName: bestMatch.name
          }));
        }
      }
    }
  }, [documentComparisons, suppliersData]);

  // Populate PO and Bill numbers from Bill document when available
  useEffect(() => {
    if (documentComparisons.length > 0) {
      const billDocument = documentComparisons.find(doc => doc.documentType === 'Bill');
      if (billDocument) {
        const billPoNo = billDocument.data?.po_no || '';
        const billBillNo = billDocument.data?.bill_no || '';
        
        setComparisonData(prev => ({
          ...prev,
          poNo: billPoNo,
          billNo: billBillNo,
        }));
      }
    }
  }, [documentComparisons]);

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
      mismatch.field.toLowerCase() === fieldName.toLowerCase() ||
      (fieldName === 'quantity/weight' && mismatch.field === 'quantity/weight') ||
      (fieldName === 'total_amount' && mismatch.field === 'total_amount') ||
      (fieldName === 'po_no' && mismatch.field === 'po_no') ||
      (fieldName === 'bill_no' && mismatch.field === 'bill_no') ||
      (fieldName === '9r_number' && mismatch.field === '9r_number') ||
      (fieldName === 'gate_pass_number' && mismatch.field === 'gate_pass_number')
    );
  };

  const isAnyRequiredFieldEmpty = (): boolean => {
    const required = [
      comparisonData.grossWeight,
      comparisonData.vehicleNumber,
      comparisonData.supplierId
    ];
    return required.some(v => !v || (typeof v === 'string' ? v.trim() === '' : String(v).trim() === ''));
  };

  // Validate that a value is a positive number (> 0)
  const isValidPositiveNumber = (value: string): boolean => {
    const num = parseFloat(value);
    return !isNaN(num) && num > 0;
  };

  // Handle numeric input with validation for positive numbers only
  const handleNumericInput = (value: string, field: keyof ComparisonData) => {
    // Allow empty string for clearing the field
    if (value === '') {
      setComparisonData(prev => ({...prev, [field]: value}));
      return;
    }

    // Allow only numbers and decimal point
    const numericRegex = /^\d*\.?\d*$/;
    if (numericRegex.test(value)) {
      setComparisonData(prev => ({...prev, [field]: value}));
    }
  };

  // Handle integer input (for bag count) with validation for positive numbers only
  const handleIntegerInput = (value: string, field: keyof ComparisonData) => {
    // Allow empty string for clearing the field
    if (value === '') {
      setComparisonData(prev => ({...prev, [field]: value}));
      return;
    }

    // Allow only integers
    const integerRegex = /^\d+$/;
    if (integerRegex.test(value)) {
      setComparisonData(prev => ({...prev, [field]: value}));
    }
  };

  // Check if numeric fields have valid positive values
  const hasValidNumericFields = (): boolean => {
    const numericFields = {
      grossWeight: comparisonData.grossWeight,
      scannedWeight: comparisonData.scannedWeight,
      rate: comparisonData.rate,
      bag: comparisonData.bag
    };

    // All numeric fields that have values should be positive
    for (const [fieldName, value] of Object.entries(numericFields)) {
      const stringValue = String(value || '');
      if (value && stringValue.trim() !== '') {
        if (fieldName === 'bag') {
          // Bag count should be a positive integer
          const num = parseInt(stringValue);
          if (isNaN(num) || num <= 0) {
            return false;
          }
        } else {
          // Other fields should be positive numbers (can be decimal)
          if (!isValidPositiveNumber(stringValue)) {
            return false;
          }
        }
      }
    }
    return true;
  };

  const getComparisonStatus = (field: string): 'match' | 'mismatch' | 'warning' => {
    // Handle special field mappings
    const fieldToCheck = field === 'quantity/weight' ? 'quantity/weight' : 
                        field === 'total_amount' ? 'total_amount' :
                        field === 'po_no' ? 'po_no' :
                        field === 'bill_no' ? 'bill_no' :
                        field === '9r_number' ? '9r_number' :
                        field === 'gate_pass_number' ? 'gate_pass_number' : field;
    
    // Determine if field is numeric
    const numericFields = ['quantity/weight', 'total_amount', 'rate', 'bag_count'];
    const isNumericField = numericFields.includes(field);
    
    const fieldValues = documentComparisons
      .map(doc => {
        if (field === 'quantity/weight') {
          return doc.data.quantity || doc.data.weight;
        } else if (field === 'total_amount') {
          return doc.data.value_of_supply || doc.data.total_amount;
        } else if (field === 'po_no') {
          return doc.data.po_no;
        } else if (field === 'bill_no') {
          return doc.data.bill_no;
        } else if (field === '9r_number') {
          return doc.data.nine_hour_no;
        } else if (field === 'gate_pass_number') {
          return doc.data.gate_pass_no;
        } else {
          return doc.data[field];
        }
      })
      .filter(val => val !== undefined && val !== null && val !== '');
    
    if (fieldValues.length > 1) {
      if (isNumericField) {
        // For numeric fields, convert to numbers and compare with precision tolerance
        const numericValues = fieldValues.map(val => parseFloat(String(val)));
        const allValid = numericValues.every(num => !isNaN(num));
        
        if (allValid) {
          const firstValue = numericValues[0];
          // Use precision tolerance for floating point comparison
          const tolerance = 0.001; // Allow small differences due to floating point precision
          const allExact = numericValues.every(val => Math.abs(val - firstValue) <= tolerance);
          
          return allExact ? 'match' : 'mismatch';
        }
      }
      
      // For text fields, use string similarity
      if (areAllStringsSimilar(fieldValues, 0.8, field)) {
        // Check if they're similar but not exact
        const representativeValue = getRepresentativeString(fieldValues, field);
        const allExact = fieldValues.every(val => val === representativeValue);
        return allExact ? 'match' : 'warning';
      } else {
        return 'mismatch';
      }
    }
    return 'match';
  };

  const getStatusIcon = (status: 'match' | 'warning' | 'error') => {
    switch (status) {
      case 'match':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <X className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    }
  };

  // Handle data selection for each field
  const handleDataSelection = (field: string, documentType: string) => {
    setSelectedData(prev => ({
      ...prev,
      [field]: documentType
    }));
  };

  // Get the selected value for a field
  const getSelectedValue = (field: string) => {
    const selectedDoc = selectedData[field];
    if (!selectedDoc) return null;
    
    const doc = documentComparisons.find(d => d.documentType === selectedDoc);
    if (!doc) return null;

    // Handle special field mappings
    if (field === 'quantity/weight') {
      return doc.data.quantity || doc.data.weight || null;
    } else if (field === 'total_amount') {
      return doc.data.value_of_supply || doc.data.total_amount || null;
    } else if (field === 'po_no') {
      return doc.data.po_no || null;
    } else if (field === 'bill_no') {
      return doc.data.bill_no || null;
    } else if (field === '9r_number') {
      return doc.data.nine_hour_no || null;
    } else if (field === 'gate_pass_number') {
      return doc.data.gate_pass_no || null;
    } else {
      return doc.data[field] || null;
    }
  };

  // Update form data based on selected data
  const updateFormDataFromSelections = () => {
    // Get PO and Bill numbers from the Bill document in comparison data
    const billDocument = documentComparisons.find(doc => doc.documentType === 'Bill');
    const billPoNo = billDocument?.data?.po_no || '';
    const billBillNo = billDocument?.data?.bill_no || '';

    setComparisonData(prev => ({
      ...prev,
      // Use selected data for these fields
      product: getSelectedValue('product_name') || prev.product,
      rate: getSelectedValue('rate') || prev.rate,
      bag: getSelectedValue('bag_count') || prev.bag,
      scannedWeight: getSelectedValue('quantity/weight') || prev.scannedWeight,
      // Always use scanned Bill data for PO and Bill numbers
      poNo: billPoNo,
      billNo: billBillNo,
    }));
  };

  const handleCompareDocuments = () => {
    setIsComparing(true);
    
    let comparisons: DocumentComparison[] = [];
    let mismatches: FieldMismatch[] = [];
    let errors: string[] = [];
    let warnings: string[] = [];
    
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
      
      // Validate session structure
      if (!session || typeof session !== 'object') {
        throw new Error('Invalid session data structure');
      }
      

      
      // Create document comparisons for display

      // Add Bill document if available
      if (session.bill_data) {
        comparisons.push({
          documentType: 'Bill',
          data: session.bill_data,
          status: 'match'
        });
      }

      // Add 9-Hour document if available
      if (session.nine_hour_data) {
        comparisons.push({
          documentType: '9-Hour Document',
          data: session.nine_hour_data,
          status: 'match'
        });
      }

      // Add Gate Pass document if available
      if (session.gate_pass_data) {
        comparisons.push({
          documentType: 'Gate Pass',
          data: session.gate_pass_data,
          status: 'match'
        });
      }

      // Frontend comparison logic
      if (comparisons.length >= 1) {
        const fieldsToCompare = [
          'supplier_name', 'vehicle_number', 'product_name', 
          'bag_count', 'rate'
        ];

                // Special handling for quantity/weight comparison (numeric)
        const quantityValues = comparisons.map(doc => {
          // Bill uses 'quantity', others use 'weight'
          const value = doc.data.quantity || doc.data.weight;
          return value;
        }).filter(val => val !== undefined && val !== null && val !== '');
        
        if (quantityValues.length > 1) {
          const numericQuantities = quantityValues.map(val => parseFloat(String(val)));
          const allValidNumbers = numericQuantities.every(num => !isNaN(num));
          
          if (allValidNumbers) {
            const firstValue = numericQuantities[0];
            // Use precision tolerance for floating point comparison
            const tolerance = 0.001;
            const allExact = numericQuantities.every(val => Math.abs(val - firstValue) <= tolerance);
            
            if (!allExact) {
              mismatches.push({
                field: 'quantity/weight',
                documents: comparisons.map(doc => doc.documentType.toUpperCase()),
                values: comparisons.reduce((acc, doc) => {
                  acc[doc.documentType] = doc.data.quantity || doc.data.weight;
                  return acc;
                }, {} as Record<string, any>)
              });
              errors.push('Quantity/weight mismatch detected across documents');
            }
          } else {
            // Not all values are valid numbers, fall back to string comparison
            if (!areAllStringsSimilar(quantityValues, 0.8, 'quantity/weight')) {
              mismatches.push({
                field: 'quantity/weight',
                documents: comparisons.map(doc => doc.documentType.toUpperCase()),
                values: comparisons.reduce((acc, doc) => {
                  acc[doc.documentType] = doc.data.quantity || doc.data.weight;
                  return acc;
                }, {} as Record<string, any>)
              });
              errors.push('Quantity/weight mismatch detected across documents');
            }
          }
        }

        // Special handling for total amount comparison (numeric)
        const totalAmountValues = comparisons.map(doc => {
          // Bill uses 'value_of_supply', others use 'total_amount'
          const value = doc.data.value_of_supply || doc.data.total_amount;
          return value;
        }).filter(val => val !== undefined && val !== null && val !== '');
        
        if (totalAmountValues.length > 1) {
          const numericAmounts = totalAmountValues.map(val => parseFloat(String(val)));
          const allValidNumbers = numericAmounts.every(num => !isNaN(num));
          
          if (allValidNumbers) {
            const firstValue = numericAmounts[0];
            // Use precision tolerance for floating point comparison
            const tolerance = 0.001;
            const allExact = numericAmounts.every(val => Math.abs(val - firstValue) <= tolerance);
            
            if (!allExact) {
              mismatches.push({
                field: 'total_amount',
                documents: comparisons.map(doc => doc.documentType.toUpperCase()),
                values: comparisons.reduce((acc, doc) => {
                  acc[doc.documentType] = doc.data.value_of_supply || doc.data.total_amount;
                  return acc;
                }, {} as Record<string, any>)
              });
              errors.push('Total amount mismatch detected across documents');
            }
          } else {
            // Not all values are valid numbers, fall back to string comparison
            if (!areAllStringsSimilar(totalAmountValues, 0.8, 'total_amount')) {
              mismatches.push({
                field: 'total_amount',
                documents: comparisons.map(doc => doc.documentType.toUpperCase()),
                values: comparisons.reduce((acc, doc) => {
                  acc[doc.documentType] = doc.data.value_of_supply || doc.data.total_amount;
                  return acc;
                }, {} as Record<string, any>)
              });
              errors.push('Total amount mismatch detected across documents');
            }
          }
        }

        // Special handling for 9R number comparison (Bill vs 9-Hour)
        const nineHourNumbers = comparisons.map(doc => {
          // Both Bill and 9-Hour use 'nine_hour_no'
          const value = doc.data.nine_hour_no;
          return value;
        }).filter(val => val !== undefined && val !== null && val !== '');
        
        if (nineHourNumbers.length > 1) {
          if (!areAllStringsSimilar(nineHourNumbers, 0.8, 'nine_hour_no')) {
            mismatches.push({
              field: '9r_number',
              documents: comparisons.map(doc => doc.documentType.toUpperCase()),
              values: comparisons.reduce((acc, doc) => {
                acc[doc.documentType] = doc.data.nine_hour_no;
                return acc;
              }, {} as Record<string, any>)
            });
            errors.push('9R number mismatch detected between Bill and 9-Hour documents');
          } else {
            const representativeValue = getRepresentativeString(nineHourNumbers, 'nine_hour_no');
            const allExact = nineHourNumbers.every(val => val === representativeValue);
            if (!allExact) {
              warnings.push(`9R numbers are similar but not identical: ${nineHourNumbers.join(' vs ')}`);
            }
          }
        }

        // Special handling for gate pass number comparison (Bill vs Gate Pass)
        const gatePassNumbers = comparisons.map(doc => {
          // Bill uses 'gate_pass_no', Gate Pass uses 'gate_pass_no'
          const value = doc.data.gate_pass_no;
          return value;
        }).filter(val => val !== undefined && val !== null && val !== '');
        
        if (gatePassNumbers.length > 1) {
          if (!areAllStringsSimilar(gatePassNumbers, 0.8, 'gate_pass_no')) {
            mismatches.push({
              field: 'gate_pass_number',
              documents: comparisons.map(doc => doc.documentType.toUpperCase()),
              values: comparisons.reduce((acc, doc) => {
                acc[doc.documentType] = doc.data.gate_pass_no;
                return acc;
              }, {} as Record<string, any>)
            });
            errors.push('Gate pass number mismatch detected between Bill and Gate Pass documents');
          } else {
            const representativeValue = getRepresentativeString(gatePassNumbers, 'gate_pass_no');
            const allExact = gatePassNumbers.every(val => val === representativeValue);
            if (!allExact) {
              warnings.push(`Gate pass numbers are similar but not identical: ${gatePassNumbers.join(' vs ')}`);
            }
          }
        }

        // Compare other fields
        fieldsToCompare.forEach(field => {
          const values = comparisons.map(doc => doc.data[field]).filter(val => val !== undefined && val !== null && val !== '');
          
          if (values.length > 1) {
            // Use string similarity for all text fields
            
            if (!areAllStringsSimilar(values, 0.8, field)) {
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
            } else {
              // Add a warning if they're similar but not exact
              const representativeValue = getRepresentativeString(values, field);
              const allExact = values.every(val => val === representativeValue);
              if (!allExact) {
                warnings.push(`${field.replace('_', ' ')} values are similar but not identical: ${values.join(' vs ')}`);
              }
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
            if (doc.status === 'match') {
              doc.status = 'warning';
            }
          }
        });
      }

      // Extract common data for weight bridge entry
      const commonData = {
        supplierName: comparisons.find(doc => doc.data.supplier_name)?.data.supplier_name || '',
        supplierId: '', // Will need to be resolved from supplier name
        vehicleNumber: comparisons.find(doc => doc.data.vehicle_number)?.data.vehicle_number || '',
        product: comparisons.find(doc => doc.data.product_name)?.data.product_name || '',
        bag: comparisons.find(doc => doc.data.bag_count)?.data.bag_count || '',
        rate: comparisons.find(doc => doc.data.rate)?.data.rate?.toString() || '',
        scannedWeight: comparisons.find(doc => doc.data.quantity || doc.data.weight)?.data.quantity || comparisons.find(doc => doc.data.weight)?.data.weight || '',
        grossWeight: '', // Will be filled by user input
        poNo: comparisons.find(doc => doc.data.po_no)?.data.po_no || '',
        billNo: comparisons.find(doc => doc.data.bill_no)?.data.bill_no || ''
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
      show({
        title: "Comparison Error",
        description: error.message || "Failed to compare documents",
        variant: 'destructive',
      });
    } finally {
      setIsComparing(false);
    }
  };

  const handleDiscardAndGoToStep1 = async () => {
    await performCleanup();
    
    show({
      title: "Data Discarded",
      description: "Session cleared. Returning to step 1.",
      variant: 'default',
    });
    onOpenChange(false);
    if (onGoToStep1) {
      onGoToStep1();
    } else {
      onComplete();
    }
  };

  const performCleanup = async () => {
    // Prevent multiple cleanup calls
    if (isCleaningUp) return;
    
    localStorage.removeItem('billData');
    
    // Clean up session and images
    if (currentSessionId) {
      setIsCleaningUp(true);
      try {
        await cleanupSession(currentSessionId).unwrap();
      } catch (error) {
      } finally {
        setIsCleaningUp(false);
      }
    }
  };

  const handleCancelAndClose = async () => {
    await performCleanup();
    onOpenChange(false);
  };

  const handleNextClick = () => {
    if (allFieldsFinalized) {
      setCanAccessWeightEntry(true);
      setActiveTab('entry');
    }
  };

  const finalizeEntry = async () => {
    const grossWeight = parseFloat(comparisonData.grossWeight);

    if (grossWeight <= 0) {
      showErrorDialog("Invalid Weight", "Gross weight must be greater than 0.");
      return;
    }

    const createRequest = {
      vehicle_no: comparisonData.vehicleNumber,
      gross_weight: grossWeight,
      supplier_id: comparisonData.supplierId,
      entry_time: new Date().toISOString(),
      bill_weight: parseFloat(comparisonData.scannedWeight) || undefined,
      bill_amount: comparisonData.scannedWeight && comparisonData.rate 
        ? parseFloat((parseFloat(comparisonData.scannedWeight) * parseFloat(comparisonData.rate)).toFixed(2))
        : undefined,
      bag_quantity: parseInt(comparisonData.bag) || 0,
      rate: parseFloat(comparisonData.rate) || undefined,
      po_no: comparisonData.poNo ? comparisonData.poNo.trim() : undefined,
      bill_no: comparisonData.billNo || undefined,
    };


    try {
      const result = await createWeightBridgeEntry(createRequest).unwrap();
      // Generate PDF after successful entry creation
      
      // Always try to generate PDF, even if some documents are manual entries
      const sessionData = localStorage.getItem('sessionData');
      const parsedSessionData = sessionData ? JSON.parse(sessionData) : null;
      const effectiveSessionId = currentSessionId || parsedSessionData?.session_id || `manual_${Date.now()}`;
      
      
      if (effectiveSessionId) {
        try {
          let biltiData = null;
          if (parsedSessionData) {
            biltiData = parsedSessionData.bilti_data;
          }
          
          // Include all document data (both scanned and manual) for PDF generation
          const pdfRequestData = {
            entryId: result.weight_entry_id,
            sessionId: effectiveSessionId,
            biltiData: biltiData,
            sessionData: parsedSessionData // Pass entire session data including manual entries
          };
          
          
          const pdfResult = await generateEntryPDF(pdfRequestData).unwrap();

          if (pdfResult.success) {
            show({
              title: "Success",
              description: `Weight bridge entry created and PDF generated successfully.`,
              variant: 'success',
            });
          } else {
            show({
              title: "Entry Created",
              description: `Weight bridge entry created successfully, but PDF generation failed.`,
              variant: 'default',
            });
          }
        } catch (pdfError: any) {
          let pdfErrorMessage = "Unknown PDF generation error";
          
          if (pdfError?.data?.error) {
            pdfErrorMessage = pdfError.data.error;
          } else if (pdfError?.data?.detail) {
            pdfErrorMessage = pdfError.data.detail;
          } else if (pdfError?.status === 400) {
            pdfErrorMessage = "Invalid PDF generation request";
          } else if (pdfError?.status === 404) {
            pdfErrorMessage = "Entry not found for PDF generation";
          } else if (pdfError?.status >= 500) {
            pdfErrorMessage = "Server error during PDF generation";
          } else if (pdfError?.message) {
            pdfErrorMessage = pdfError.message;
          }

          showErrorDialog(
            "PDF Generation Failed",
            `Weight bridge entry was created successfully, but PDF generation failed: ${pdfErrorMessage}`
          );
        }
      }

      const truckEntry = {
        id: result.weight_entry_id,
        vehicleNumber: result.vehicle_no,
        supplierName: result.supplier.name,
        product: comparisonData.product,
        quantity: result.net_weight,
        bag: result.bag_quantity,
        rate: result.rate,
        totalAmount: result.total_amt,
        entryTime: result.entry_time,
        grossWeight: grossWeight,
        netWeight: result.net_weight
      };

      // Clear all modal data
      localStorage.removeItem('billData');
      localStorage.removeItem('sessionData');
      localStorage.removeItem('nineHourData');
      localStorage.removeItem('gatePassData');
      localStorage.removeItem('anugyaPatraData');
      
      onTruckProcessed(truckEntry);
      onOpenChange(false);
      onComplete();

    } catch (error: any) {
      let errorMessage = "Failed to create weight bridge entry";
      
      if (error?.data?.error) {
        errorMessage = error.data.error;
      } else if (error?.data?.detail) {
        errorMessage = error.data.detail;
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.status === 400) {
        errorMessage = "Invalid entry data - please check your input";
      } else if (error?.status === 401) {
        errorMessage = "Unauthorized - please login again";
      } else if (error?.status === 403) {
        errorMessage = "Forbidden - you do not have permission to create entries";
      } else if (error?.status === 404) {
        errorMessage = "Supplier or resource not found";
      } else if (error?.status >= 500) {
        errorMessage = "Server error - please try again later";
      } else if (error?.message) {
        errorMessage = error.message;
      }

      showErrorDialog("Entry Creation Failed", errorMessage);
      throw error; // Re-throw to be caught by handleFinalSave
    }
  };

  const handleFinalSave = async () => {
    if (isAnyRequiredFieldEmpty()) {
      showErrorDialog("Missing Data", "Please fill all required fields before final save.");
      return;
    }

    // Since data is finalized with dropdown selections, no need to show mismatch warning
    if (allFieldsFinalized || !hasMismatch) {
      try {
        await finalizeEntry();
      } catch (error: any) {
        // Error already handled in finalizeEntry, no need to handle again
      }
    } else {
      setShowConfirmFinalize(true);
      return;
    }
  };

  // Connect to weighbridge
  const handleConnectWeighbridge = async () => {
    if (!weighbridgeService.isSupported()) {
      show({
        title: "Not Supported",
        description: "Web Serial API is not supported in this browser. Please use Chrome, Edge, or Opera.",
        variant: 'destructive',
      });
      return;
    }
    
    // Show port selection dialog
    setShowPortSelection(true);
  };

  // Handle port selection from dialog
  const handlePortSelected = async (port: SerialPort) => {
    setIsConnecting(true);
    setShowPortSelection(false);
    
    try {
      // Get port info for display
      const portInfo = await weighbridgeService.getPortInfo(port);
      const deviceName = weighbridgeService.identifyDevice(portInfo);
      setConnectedDeviceName(deviceName);
      
      // Try connecting with auto-configuration for Mettler Toledo 8142
      await weighbridgeService.connectWithAutoConfig(port);
      
      setWeighbridgeConnected(true);
      
      // Immediately try to get current weight reading
      setTimeout(() => {
        const currentReading = weighbridgeService.getLastReading();
        if (currentReading) {
          setLiveWeight(currentReading);
          console.log('Initial weight reading after connection:', currentReading);
        }
      }, 1000); // Wait 1 second for initial data
      
      show({
        title: "Connected",
        description: `Successfully connected to ${deviceName}. The system automatically configured the optimal settings.`,
        variant: 'success',
      });
    } catch (error: any) {
      console.error('Failed to connect to weighbridge:', error);
      
      // Show diagnostic information
      const diagnostics = weighbridgeService.getConnectionDiagnostics();
      console.log('Connection Diagnostics:', diagnostics);
      
      show({
        title: "Connection Failed",
        description: `${error.message}\n\nPlease check the connection guide for troubleshooting steps.`,
        variant: 'destructive',
      });
      setConnectedDeviceName("");
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect from weighbridge
  const handleDisconnectWeighbridge = async () => {
    try {
      await weighbridgeService.disconnect();
      setWeighbridgeConnected(false);
      setLastScannedWeight(null);
      show({
        title: "Disconnected",
        description: "Disconnected from weighbridge",
        variant: 'default',
      });
    } catch (error: any) {
      console.error('Failed to disconnect from weighbridge:', error);
      show({
        title: "Disconnect Error",
        description: error.message || "Error disconnecting from weighbridge",
        variant: 'destructive',
      });
    }
  };

  // Scan weight from weighbridge
  const handleScanWeight = async () => {
    if (!weighbridgeConnected) {
      show({
        title: "Not Connected",
        description: "Please connect to the weighbridge first",
        variant: 'destructive',
      });
      return;
    }

    setIsScanning(true);
    try {
      // Get stable weight reading
      const reading = await weighbridgeService.getStableWeight();
      
      if (reading && reading.weight > 0) {
        // Convert to string for input field
        const weightValue = reading.weight.toString();
        
        // Update form with scanned weight
        setComparisonData(prev => ({
          ...prev,
          grossWeight: weightValue
        }));
        
        setLastScannedWeight(reading);
        
        show({
          title: "Weight Scanned",
          description: `Gross weight: ${reading.weight} ${reading.unit} ${reading.stable ? '(Stable)' : '(Unstable)'}`,
          variant: 'success',
        });
      } else {
        show({
          title: "Invalid Reading",
          description: "Unable to get a valid weight reading. Please ensure there is weight on the scale.",
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Failed to scan weight:', error);
      show({
        title: "Scan Failed",
        description: error.message || "Failed to read weight from weighbridge",
        variant: 'destructive',
      });
    } finally {
      setIsScanning(false);
    }
  };

  // Real-time weight monitoring
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (weighbridgeConnected) {
      // Poll for weight updates every 200ms for more responsive updates
      interval = setInterval(() => {
        const currentReading = weighbridgeService.getLastReading();
        console.log('Polling for weight updates:', currentReading);
        
        if (currentReading) {
          // Always update if we get a reading, even if it's the same
          setLiveWeight(currentReading);
          console.log('Updated live weight:', currentReading.weight, currentReading.unit);
        } else {
          console.log('No current reading available');
        }
      }, 200);
    } else {
      // Clear live weight when disconnected
      setLiveWeight(null);
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [weighbridgeConnected]);

  // Cleanup weighbridge connection when modal closes
  useEffect(() => {
    return () => {
      if (weighbridgeConnected) {
        weighbridgeService.disconnect().catch(() => {});
      }
    };
  }, [weighbridgeConnected]);

  const handleOutsideClick = () => {
    // Show confirmation dialog when clicking outside
    setShowCloseConfirm(true);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={handleOutsideClick}>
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

          {isInitialLoading && (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="ml-2">Loading and comparing documents...</span>
            </div>
          )}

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

          <Tabs value={activeTab} onValueChange={(value) => {
            // Only allow tab change to 'entry' if canAccessWeightEntry is true
            if (value === 'entry' && !canAccessWeightEntry) {
              return; // Prevent tab change
            }
            setActiveTab(value);
          }}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="comparison" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Document Comparison
              </TabsTrigger>
              <TabsTrigger 
                value="entry" 
                className={`flex items-center gap-2 ${!canAccessWeightEntry ? 'opacity-50 cursor-not-allowed' : ''}`}
                disabled={!canAccessWeightEntry}
              >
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
                          <TableHead className="text-center">Selected Data</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[
                          { key: 'supplier_name', label: 'Supplier Name' },
                          { key: 'vehicle_number', label: 'Vehicle Number' },
                          { key: 'product_name', label: 'Product' },
                          { key: 'quantity/weight', label: 'Quantity/Weight' },
                          { key: 'bag_count', label: 'Bag Count' },
                          { key: 'rate', label: 'Bill Rate' },
                          { key: 'total_amount', label: 'Total Amount' },
                          { key: 'po_no', label: 'PO Number' },
                          { key: 'bill_no', label: 'Bill Number' },
                          { key: '9r_number', label: '9R Number' },
                          { key: 'gate_pass_number', label: 'Gate Pass Number' },
                        ].map(({ key, label }) => (
                          <TableRow key={key}>
                            <TableCell className="font-medium">{label}</TableCell>
                            {documentComparisons.map((doc, index) => (
                              <TableCell key={index} className="text-center">
                                <div className="flex flex-col items-center">
                                  <span>
                                    {(() => {
                                      let value;
                                      if (key === 'quantity/weight') {
                                        value = doc.data.quantity || doc.data.weight || '-';
                                      } else if (key === 'total_amount') {
                                        value = doc.data.value_of_supply || doc.data.total_amount || '-';
                                      } else if (key === 'po_no') {
                                        value = doc.data.po_no || '-';
                                      } else if (key === 'bill_no') {
                                        value = doc.data.bill_no || '-';
                                      } else if (key === '9r_number') {
                                        value = doc.data.nine_hour_no || '-';
                                      } else if (key === 'gate_pass_number') {
                                        value = doc.data.gate_pass_no || '-';
                                      } else {
                                        value = doc.data[key] || '-';
                                      }
                                      return value;
                                    })()}
                                  </span>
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
                            <TableCell className="text-center">
                              <div className="flex flex-col items-center gap-2">
                                <Select
                                  value={selectedData[key] || ''}
                                  onValueChange={(value) => handleDataSelection(key, value)}
                                >
                                  <SelectTrigger className="w-32 h-8 text-xs">
                                    <SelectValue placeholder="Select" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {documentComparisons.map((doc) => (
                                      <SelectItem key={doc.documentType} value={doc.documentType}>
                                        {doc.documentType}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                {selectedData[key] && (
                                  <div className="text-xs text-green-600 font-medium">
                                    {getSelectedValue(key) || 'No data'}
                                  </div>
                                )}
                              </div>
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
                      <Label htmlFor="grossWeight">Gross Weight of Truck *</Label>
                      <div className="flex gap-2">
                        <Input
                          id="grossWeight"
                          type="number"
                          min="0"
                          step="0.01"
                          value={comparisonData.grossWeight}
                          onChange={(e) => handleNumericInput(e.target.value, 'grossWeight')}
                          placeholder="Enter gross weight (must be > 0)"
                          className={`flex-1 ${comparisonData.grossWeight && !isValidPositiveNumber(String(comparisonData.grossWeight)) ? "border-destructive" : ""}`}
                        />
                        <div className="flex gap-1">
                          {!weighbridgeConnected ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={handleConnectWeighbridge}
                              disabled={isConnecting}
                              title="Connect to Mettler Toledo weighbridge"
                            >
                              {isConnecting ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                              ) : (
                                <WifiOff className="h-4 w-4" />
                              )}
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={handleDisconnectWeighbridge}
                              title="Disconnect from weighbridge"
                              className="text-green-600 border-green-600"
                            >
                              <Wifi className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant={weighbridgeConnected ? "default" : "outline"}
                            onClick={handleScanWeight}
                            disabled={!weighbridgeConnected || isScanning}
                            title={weighbridgeConnected ? "Scan weight from weighbridge" : "Connect to weighbridge first"}
                          >
                            {isScanning ? (
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                            ) : (
                              <Scan className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                      {comparisonData.grossWeight && !isValidPositiveNumber(String(comparisonData.grossWeight)) && (
                        <p className="text-destructive text-xs mt-1">
                          Gross weight must be a positive number greater than 0
                        </p>
                      )}
                      {weighbridgeConnected && (
                        <p className="text-green-600 text-xs mt-1 flex items-center gap-1">
                          <Wifi className="h-3 w-3" />
                          Connected to {connectedDeviceName || "Weighbridge"}
                        </p>
                      )}
                      {lastScannedWeight && (
                        <p className="text-muted-foreground text-xs mt-1">
                          Last scanned: {lastScannedWeight.weight} {lastScannedWeight.unit} at {lastScannedWeight.timestamp.toLocaleTimeString()}
                        </p>
                      )}
                      {/* Live Weight Display */}
                      {weighbridgeConnected && liveWeight && (
                        <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-md">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-green-800 font-medium text-sm">Live Weight:</p>
                              <p className="text-green-900 font-bold text-lg">
                                {liveWeight.weight} {liveWeight.unit}
                                {liveWeight.stable ? (
                                  <span className="ml-2 text-green-600 text-xs">✓ Stable</span>
                                ) : (
                                  <span className="ml-2 text-yellow-600 text-xs">⚡ Changing</span>
                                )}
                              </p>
                              <p className="text-green-600 text-xs">
                                Updated: {liveWeight.timestamp.toLocaleTimeString()}
                              </p>
                              {/* Debug info */}
                              <p className="text-gray-500 text-xs">
                                Raw: {JSON.stringify(liveWeight.raw?.substring(0, 20))}
                                {(liveWeight as any)?.foxProValue !== undefined && (
                                  <span className="ml-2">FoxPro: {(liveWeight as any).foxProValue}</span>
                                )}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="default"
                              onClick={() => {
                                setComparisonData(prev => ({
                                  ...prev,
                                  grossWeight: liveWeight.weight.toString()
                                }));
                                show({
                                  title: "Weight Updated",
                                  description: `Gross weight set to ${liveWeight.weight} ${liveWeight.unit}`,
                                  variant: 'success',
                                });
                              }}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              Use This Weight
                            </Button>
                          </div>
                        </div>
                      )}
                      
                      {/* Debug: Show connection status */}
                      {weighbridgeConnected && (
                        <div className="mt-1 text-xs text-gray-500">
                          Debug: Connected={weighbridgeConnected.toString()}, LiveWeight={liveWeight ? 'exists' : 'null'}
                        </div>
                      )}
                    </div>



                    <div>
                      <Label htmlFor="vehicleNumber">Vehicle Number *</Label>
                      <Input
                        id="vehicleNumber"
                        value={comparisonData.vehicleNumber}
                        onChange={(e) => setComparisonData(prev => ({...prev, vehicleNumber: e.target.value}))}
                        placeholder="Enter vehicle number"
                      />
                    </div>

                    <div>
                      <Label htmlFor="supplierId">Supplier *</Label>
                      <Select 
                        value={comparisonData.supplierId} 
                        onValueChange={(value) => setComparisonData(prev => ({...prev, supplierId: value}))}
                        disabled={isLoadingSuppliers}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={isLoadingSuppliers ? "Loading suppliers..." : "Select supplier"} />
                        </SelectTrigger>
                        <SelectContent>
                          {isLoadingSuppliers ? (
                            <SelectItem value="loading" disabled>
                              Loading suppliers...
                            </SelectItem>
                          ) : suppliersData?.data?.length > 0 ? (
                            suppliersData.data.map((supplier) => {
                              // Check if this supplier was auto-selected based on similarity
                              const supplierNames = documentComparisons
                                .map(doc => doc.data.supplier_name)
                                .filter(name => name && name.trim() !== '');
                              const representativeName = supplierNames.length > 0 ? getRepresentativeString(supplierNames, 'supplier_name') : '';
                              const isAutoSelected = areStringsSimilar(supplier.name, representativeName, 0.8, 'supplier_name');
                              
                              return (
                                <SelectItem key={supplier.supplier_id} value={supplier.supplier_id}>
                                  <div className="flex items-center gap-2">
                                    <span>{supplier.name}</span>
                                    {isAutoSelected && (
                                      <Badge variant="secondary" className="text-xs">
                                        Auto-matched
                                      </Badge>
                                    )}
                                  </div>
                                </SelectItem>
                              );
                            })
                          ) : (
                            <SelectItem value="no-suppliers" disabled>
                              No suppliers available
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      {comparisonData.supplierId && (
                        <p className="text-green-600 text-xs mt-1">
                          ✓ Supplier selected based on document data
                        </p>
                      )}
                    </div>
                    </div>

                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div>
                      <Label htmlFor="product">Product</Label>
                      <Input
                        id="product"
                        value={comparisonData.product}
                        onChange={(e) => setComparisonData(prev => ({...prev, product: e.target.value}))}
                        placeholder="Enter product name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="rate">Bill Rate</Label>
                      <Input
                        id="rate"
                        type="number"
                        min="0"
                        step="0.01"
                        value={comparisonData.rate}
                        onChange={(e) => handleNumericInput(e.target.value, 'rate')}
                        placeholder="Enter bill rate (must be > 0)"
                        className={comparisonData.rate && !isValidPositiveNumber(String(comparisonData.rate)) ? "border-destructive" : ""}
                      />
                      {comparisonData.rate && !isValidPositiveNumber(String(comparisonData.rate)) && (
                        <p className="text-destructive text-xs mt-1">
                          Bill rate must be a positive number greater than 0
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="bag">Bag Count</Label>
                      <Input
                        id="bag"
                        type="number"
                        min="1"
                        step="1"
                        value={comparisonData.bag}
                        onChange={(e) => handleIntegerInput(e.target.value, 'bag')}
                        placeholder="Enter bag count (must be > 0)"
                        className={comparisonData.bag && (isNaN(parseInt(String(comparisonData.bag))) || parseInt(String(comparisonData.bag)) <= 0) ? "border-destructive" : ""}
                      />
                      {comparisonData.bag && (isNaN(parseInt(String(comparisonData.bag))) || parseInt(String(comparisonData.bag)) <= 0) && (
                        <p className="text-destructive text-xs mt-1">
                          Bag count must be a positive integer greater than 0
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="scannedWeight">Bill Weight</Label>
                      <Input
                        id="scannedWeight"
                        type="number"
                        min="0"
                        step="0.01"
                        value={comparisonData.scannedWeight}
                        onChange={(e) => handleNumericInput(e.target.value, 'scannedWeight')}
                        placeholder="Enter bill weight (must be > 0)"
                        className={comparisonData.scannedWeight && !isValidPositiveNumber(String(comparisonData.scannedWeight)) ? "border-destructive" : ""}
                      />
                      {comparisonData.scannedWeight && !isValidPositiveNumber(String(comparisonData.scannedWeight)) && (
                        <p className="text-destructive text-xs mt-1">
                          Bill weight must be a positive number greater than 0
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="poNo">PO Number</Label>
                      <Input
                        id="poNo"
                        value={comparisonData.poNo}
                        onChange={(e) => setComparisonData(prev => ({...prev, poNo: e.target.value}))}
                        placeholder="Enter PO number"
                      />
                    </div>

                    <div>
                      <Label htmlFor="billNo">Bill Number</Label>
                      <Input
                        id="billNo"
                        value={comparisonData.billNo}
                        onChange={(e) => setComparisonData(prev => ({...prev, billNo: e.target.value}))}
                        placeholder="Enter bill number"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between mt-6">
                    <Button 
                      variant="outline"
                      onClick={handleCancelAndClose}
                      disabled={isCleaningUp}
                    >
                      {isCleaningUp ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2"></div>
                          Cleaning...
                        </>
                      ) : (
                        "Cancel"
                      )}
                    </Button>
                    <Button 
                      onClick={handleFinalSave}
                      disabled={isCreatingEntry || isGeneratingPDF || isAnyRequiredFieldEmpty() || !hasValidNumericFields()}
                      className="flex items-center gap-2"
                    >
                      {isCreatingEntry ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                          Creating Entry...
                        </>
                      ) : isGeneratingPDF ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                          Generating PDF...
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

          {activeTab === 'comparison' && (
            <div className="flex justify-between">
              <Button variant="outline" onClick={handleCancelAndClose} disabled={isCleaningUp}>
                {isCleaningUp ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2"></div>
                    Cleaning...
                  </>
                ) : (
                  "Cancel"
                )}
              </Button>
              <Button 
                onClick={handleNextClick}
                disabled={!documentsCompared || (hasMismatch && !allFieldsFinalized)}
              >
                Next
              </Button>
            </div>
          )}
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
            <AlertDialogAction 
              onClick={async () => { 
                setShowConfirmFinalize(false); 
                try { 
                  await finalizeEntry(); 
                } catch (error: any) {
                  // Error already handled in finalizeEntry
                }
              }}
              disabled={isCreatingEntry || isGeneratingPDF}
            >
              {isCreatingEntry ? 'Creating Entry...' : isGeneratingPDF ? 'Generating PDF...' : 'Proceed Anyway'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Error Dialog */}
      <AlertDialog open={errorDialog.show} onOpenChange={(open) => setErrorDialog(prev => ({ ...prev, show: open }))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600">{errorDialog.title}</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-700">
              {errorDialog.message}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setErrorDialog(prev => ({ ...prev, show: false }))}>
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Serial Port Selection Dialog */}
      <SerialPortSelectionDialog
        open={showPortSelection}
        onOpenChange={setShowPortSelection}
        onPortSelected={handlePortSelected}
      />
    </Dialog>

    {/* Close Confirmation Dialog */}
    <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Close Weight Bridge Comparison?</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to close? Any unsaved changes will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={async () => {
              setShowCloseConfirm(false);
              // Call cleanup when dialog is being closed
              await performCleanup();
              onOpenChange(false);
            }}
          >
            Yes, Close
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}