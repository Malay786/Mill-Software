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
  useCreateWeightBridgeEntryMutation,
  useGetSuppliersDropdownQuery,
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
  const [weightBridgeData, setWeightBridgeData] = useState<WeightBridgeData | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [fieldMismatches, setFieldMismatches] = useState<FieldMismatch[]>([]);
  const [isComparing, setIsComparing] = useState(false);
  const [hasMismatch, setHasMismatch] = useState(false);
  const [documentsCompared, setDocumentsCompared] = useState(false);
  const [showConfirmFinalize, setShowConfirmFinalize] = useState(false);
  const [documentComparisons, setDocumentComparisons] = useState<DocumentComparison[]>([]);
  const [activeTab, setActiveTab] = useState("comparison");
  const [selectedData, setSelectedData] = useState<Record<string, string>>({}); // Track which document's data is selected for each field

  // API hooks
  const [createWeightBridgeEntry, { isLoading: isCreatingEntry }] = useCreateWeightBridgeEntryMutation();
  const { data: suppliersData, isLoading: isLoadingSuppliers } = useGetSuppliersDropdownQuery();

  // Update form data when selections change
  useEffect(() => {
    if (documentComparisons.length > 0 && Object.keys(selectedData).length > 0) {
      updateFormDataFromSelections();
    }
  }, [selectedData, documentComparisons]);

  // Auto-select supplier based on scanned documents
  useEffect(() => {
    if (documentComparisons.length > 0 && suppliersData?.data?.length > 0) {
      const supplierNames = documentComparisons
        .map(doc => doc.data.supplier_name)
        .filter(name => name && name.trim() !== '');
      
      if (supplierNames.length > 0) {
        // Find the best matching supplier from the dropdown
        const representativeName = getRepresentativeString(supplierNames, 'supplier_name');
        console.log('🔍 Representative supplier name from documents:', representativeName);
        
        const bestMatch = suppliersData.data.find(supplier => 
          areStringsSimilar(supplier.name, representativeName, 0.8, 'supplier_name')
        );
        
        if (bestMatch) {
          console.log('🔍 Found matching supplier:', bestMatch.name);
          setComparisonData(prev => ({
            ...prev,
            supplierId: bestMatch.supplier_id,
            supplierName: bestMatch.name
          }));
        } else {
          console.log('🔍 No matching supplier found for:', representativeName);
        }
      }
    }
  }, [documentComparisons, suppliersData]);

  // Populate PO and Bill numbers from Bill document when available
  useEffect(() => {
    if (documentComparisons.length > 0) {
      const billDocument = documentComparisons.find(doc => doc.documentType === 'Bill');
      console.log('🔍 Found bill document:', billDocument);
      if (billDocument) {
        const billPoNo = billDocument.data?.po_no || '';
        const billBillNo = billDocument.data?.bill_no || '';
        console.log('🔍 Bill PO number:', billPoNo);
        console.log('🔍 Bill Bill number:', billBillNo);
        console.log('🔍 Bill full data:', billDocument.data);
        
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
    return required.some(v => !v || String(v).trim() === '');
  };

  const getComparisonStatus = (field: string): 'match' | 'mismatch' | 'warning' => {
    // Handle special field mappings
    const fieldToCheck = field === 'quantity/weight' ? 'quantity/weight' : 
                        field === 'total_amount' ? 'total_amount' :
                        field === 'po_no' ? 'po_no' :
                        field === 'bill_no' ? 'bill_no' :
                        field === '9r_number' ? '9r_number' :
                        field === 'gate_pass_number' ? 'gate_pass_number' : field;
    
    // Use string similarity for all text fields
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
      console.log('🔍 Starting document comparison...');
      
      // Get session data from localStorage
      const sessionData = localStorage.getItem('sessionData');
      if (!sessionData) {
        console.log('🔍 No session data found in localStorage');
        show({
          title: "No Session Data",
          description: "No session data found. Please scan documents first.",
          variant: 'destructive',
        });
        return;
      }

      const session = JSON.parse(sessionData);
      console.log('🔍 Session data from localStorage:', session);
      console.log('🔍 Raw sessionData string:', sessionData);
      console.log('🔍 Session keys:', Object.keys(session));
      
      // Validate session structure
      if (!session || typeof session !== 'object') {
        throw new Error('Invalid session data structure');
      }
      
      if (session.bill_data) {
        console.log('🔍 Bill data keys:', Object.keys(session.bill_data));
      }
      if (session.nine_hour_data) {
        console.log('🔍 9-Hour data keys:', Object.keys(session.nine_hour_data));
      }
      if (session.gate_pass_data) {
        console.log('🔍 Gate Pass data keys:', Object.keys(session.gate_pass_data));
      }
      
      // Create document comparisons for display

      // Add Bill document if available
      if (session.bill_data) {
        console.log('🔍 Bill data:', session.bill_data);
        console.log('🔍 Bill PO number:', session.bill_data.po_no);
        console.log('🔍 Bill Bill number:', session.bill_data.bill_no);
        console.log('🔍 Bill 9R number:', session.bill_data.nine_hour_no);
        console.log('🔍 Bill gate pass number:', session.bill_data.gate_pass_no);
        console.log('🔍 Bill data keys:', Object.keys(session.bill_data));
        console.log('🔍 Bill nine_hour_no type:', typeof session.bill_data.nine_hour_no);
        console.log('🔍 Bill nine_hour_no value:', session.bill_data.nine_hour_no);
        console.log('🔍 Bill nine_hour_no === undefined:', session.bill_data.nine_hour_no === undefined);
        console.log('🔍 Bill nine_hour_no === null:', session.bill_data.nine_hour_no === null);
        console.log('🔍 Bill nine_hour_no === "":', session.bill_data.nine_hour_no === "");
        comparisons.push({
          documentType: 'Bill',
          data: session.bill_data,
          status: 'match'
        });
      }

      // Add 9-Hour document if available
      if (session.nine_hour_data) {
        console.log('🔍 9-Hour data:', session.nine_hour_data);
        console.log('🔍 9-Hour 9R number:', session.nine_hour_data.nine_hour_no);
        comparisons.push({
          documentType: '9-Hour Document',
          data: session.nine_hour_data,
          status: 'match'
        });
      }

      // Add Gate Pass document if available
      if (session.gate_pass_data) {
        console.log('🔍 Gate Pass data:', session.gate_pass_data);
        console.log('🔍 Gate Pass gate pass number:', session.gate_pass_data.gate_pass_no);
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

        // Special handling for quantity/weight comparison
        const quantityValues = comparisons.map(doc => {
          // Bill uses 'quantity', others use 'weight'
          const value = doc.data.quantity || doc.data.weight;
          console.log(`🔍 ${doc.documentType} quantity/weight:`, value);
          return value;
        }).filter(val => val !== undefined && val !== null && val !== '');
        
        console.log('🔍 All quantity/weight values:', quantityValues);
        
        if (quantityValues.length > 1) {
          console.log(`🔍 Comparing quantity/weight with similarity check:`, quantityValues);
          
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
          } else {
            console.log(`🔍 Quantity/weight values are similar enough to be considered a match`);
                          const representativeValue = getRepresentativeString(quantityValues, 'quantity/weight');
            const allExact = quantityValues.every(val => val === representativeValue);
            if (!allExact) {
              warnings.push(`Quantity/weight values are similar but not identical: ${quantityValues.join(' vs ')}`);
            }
          }
        }

        // Special handling for total amount comparison
        const totalAmountValues = comparisons.map(doc => {
          // Bill uses 'value_of_supply', others use 'total_amount'
          const value = doc.data.value_of_supply || doc.data.total_amount;
          console.log(`🔍 ${doc.documentType} total amount:`, value);
          return value;
        }).filter(val => val !== undefined && val !== null && val !== '');
        
        console.log('🔍 All total amount values:', totalAmountValues);
        
        if (totalAmountValues.length > 1) {
          console.log(`🔍 Comparing total amount with similarity check:`, totalAmountValues);
          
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
          } else {
            console.log(`🔍 Total amount values are similar enough to be considered a match`);
                          const representativeValue = getRepresentativeString(totalAmountValues, 'total_amount');
            const allExact = totalAmountValues.every(val => val === representativeValue);
            if (!allExact) {
              warnings.push(`Total amount values are similar but not identical: ${totalAmountValues.join(' vs ')}`);
            }
          }
        }

        // Special handling for 9R number comparison (Bill vs 9-Hour)
        console.log('🔍 Starting 9R number comparison...');
        const nineHourNumbers = comparisons.map(doc => {
          // Both Bill and 9-Hour use 'nine_hour_no'
          const value = doc.data.nine_hour_no;
          console.log(`🔍 ${doc.documentType} 9R number:`, value);
          console.log(`🔍 ${doc.documentType} full data:`, doc.data);
          console.log(`🔍 ${doc.documentType} 9R number type:`, typeof value);
          console.log(`🔍 ${doc.documentType} 9R number === undefined:`, value === undefined);
          console.log(`🔍 ${doc.documentType} 9R number === null:`, value === null);
          console.log(`🔍 ${doc.documentType} 9R number === "":`, value === "");
          return value;
        }).filter(val => {
          console.log(`🔍 Filtering 9R value:`, val, `type:`, typeof val);
          const shouldKeep = val !== undefined && val !== null && val !== '';
          console.log(`🔍 Should keep 9R value:`, shouldKeep);
          return shouldKeep;
        });
        
        console.log('🔍 All 9R number values:', nineHourNumbers);
        console.log('🔍 Number of 9R values found:', nineHourNumbers.length);
        
        // Always add 9R numbers to the comparison data for display
        comparisons.forEach(doc => {
          if (doc.data.nine_hour_no) {
            console.log(`🔍 Adding 9R number for ${doc.documentType}:`, doc.data.nine_hour_no);
          }
        });
        
        if (nineHourNumbers.length > 1) {
          console.log(`🔍 Comparing 9R numbers with similarity check:`, nineHourNumbers);
          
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
            console.log(`🔍 9R numbers are similar enough to be considered a match`);
                          const representativeValue = getRepresentativeString(nineHourNumbers, 'nine_hour_no');
            const allExact = nineHourNumbers.every(val => val === representativeValue);
            if (!allExact) {
              warnings.push(`9R numbers are similar but not identical: ${nineHourNumbers.join(' vs ')}`);
            }
          }
        }

        // Special handling for gate pass number comparison (Bill vs Gate Pass)
        console.log('🔍 Starting gate pass number comparison...');
        const gatePassNumbers = comparisons.map(doc => {
          // Bill uses 'gate_pass_no', Gate Pass uses 'gate_pass_no'
          const value = doc.data.gate_pass_no;
          console.log(`🔍 ${doc.documentType} gate pass number:`, value);
          console.log(`🔍 ${doc.documentType} full data:`, doc.data);
          return value;
        }).filter(val => val !== undefined && val !== null && val !== '');
        
        console.log('🔍 All gate pass number values:', gatePassNumbers);
        console.log('🔍 Number of gate pass values found:', gatePassNumbers.length);
        
        // Always add gate pass numbers to the comparison data for display
        comparisons.forEach(doc => {
          if (doc.data.gate_pass_no) {
            console.log(`🔍 Adding gate pass number for ${doc.documentType}:`, doc.data.gate_pass_no);
          }
        });
        
        if (gatePassNumbers.length > 1) {
          console.log(`🔍 Comparing gate pass numbers with similarity check:`, gatePassNumbers);
          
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
            console.log(`🔍 Gate pass numbers are similar enough to be considered a match`);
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
          
          // Always log the field values for debugging
          console.log(`🔍 Field ${field} values:`, values);
          
          if (values.length > 1) {
            // Use string similarity for all text fields
            console.log(`🔍 Comparing ${field} with similarity check:`, values);
            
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
              console.log(`🔍 ${field} values are similar enough to be considered a match`);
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
      
      console.log('🔍 Common data extracted:', commonData);

      // Debug: Show all available fields for each document
      comparisons.forEach(doc => {
        console.log(`🔍 ${doc.documentType} all fields:`, Object.keys(doc.data));
        console.log(`🔍 ${doc.documentType} all values:`, doc.data);
      });

      setDocumentComparisons(comparisons);
      setComparisonData(prev => ({
        ...prev,
        ...commonData
      }));
      console.log('🔍 Comparison completed successfully');
      console.log('🔍 Comparisons:', comparisons);
      console.log('🔍 Mismatches:', mismatches);
      console.log('🔍 Errors:', errors);
      console.log('🔍 Warnings:', warnings);
      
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
      console.error("🔍 Error details:", error.message, error.stack);
      show({
        title: "Comparison Error",
        description: error.message || "Failed to compare documents",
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

    if (grossWeight <= 0) {
      show({
        title: "Invalid Weight",
        description: "Gross weight must be greater than 0.",
        variant: 'destructive',
      });
      return;
    }

    const createRequest = {
      vehicle_no: comparisonData.vehicleNumber,
      gross_weight: grossWeight,
      supplier_id: comparisonData.supplierId,
      entry_time: new Date().toISOString(),
      bill_weight: parseFloat(comparisonData.scannedWeight) || undefined,
      bill_amount: parseFloat(comparisonData.scannedWeight) * parseFloat(comparisonData.rate) || undefined,
      bag_quantity: parseInt(comparisonData.bag) || 0,
      rate: parseFloat(comparisonData.rate) || undefined,
      po_no: comparisonData.poNo || undefined,
      bill_no: comparisonData.billNo || undefined,
    };

    const result = await createWeightBridgeEntry(createRequest).unwrap();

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

    localStorage.removeItem('billData');
    onTruckProcessed(truckEntry);
    show({
      title: "Success",
      description: "Weight bridge entry created successfully.",
      variant: 'success',
    });
    onOpenChange(false);
    onComplete();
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
      await finalizeEntry();
    } catch (error: any) {
      show({
        title: "Creation Failed",
        description: error.data?.detail || error.data?.error || "Failed to create weight bridge entry",
        variant: 'destructive',
      });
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
                          { key: 'rate', label: 'Rate' },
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
                                        console.log(`🔍 Table: ${doc.documentType} PO number value:`, value);
                                        console.log(`🔍 Table: ${doc.documentType} full data for PO:`, doc.data);
                                      } else if (key === 'bill_no') {
                                        value = doc.data.bill_no || '-';
                                        console.log(`🔍 Table: ${doc.documentType} Bill number value:`, value);
                                        console.log(`🔍 Table: ${doc.documentType} full data for Bill:`, doc.data);
                                      } else if (key === '9r_number') {
                                        value = doc.data.nine_hour_no || '-';
                                        console.log(`🔍 Table: ${doc.documentType} 9R number value:`, value);
                                        console.log(`🔍 Table: ${doc.documentType} full data for 9R:`, doc.data);
                                        console.log(`🔍 Table: ${doc.documentType} nine_hour_no field:`, doc.data.nine_hour_no);
                                      } else if (key === 'gate_pass_number') {
                                        value = doc.data.gate_pass_no || '-';
                                        console.log(`🔍 Table: ${doc.documentType} gate pass number value:`, value);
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
                        <SelectTrigger className={hasFieldMismatch('supplier_name') ? "border-destructive" : ""}>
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
                      {hasFieldMismatch('supplier_name') && (
                        <p className="text-destructive text-xs mt-1">
                          Mismatch detected in supplier name across documents
                        </p>
                      )}
                      {comparisonData.supplierId && !hasFieldMismatch('supplier_name') && (
                        <p className="text-green-600 text-xs mt-1">
                          ✓ Supplier auto-selected based on scanned documents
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
                      <Label htmlFor="rate">Rate</Label>
                      <Input
                        id="rate"
                        value={comparisonData.rate}
                        onChange={(e) => setComparisonData(prev => ({...prev, rate: e.target.value}))}
                        placeholder="Enter rate"
                      />
                    </div>

                    <div>
                      <Label htmlFor="bag">Bag Count</Label>
                      <Input
                        id="bag"
                        value={comparisonData.bag}
                        onChange={(e) => setComparisonData(prev => ({...prev, bag: e.target.value}))}
                        placeholder="Enter bag count"
                      />
                    </div>

                    <div>
                      <Label htmlFor="scannedWeight">Bill Weight</Label>
                      <Input
                        id="scannedWeight"
                        value={comparisonData.scannedWeight}
                        onChange={(e) => setComparisonData(prev => ({...prev, scannedWeight: e.target.value}))}
                        placeholder="Enter bill weight"
                      />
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

                  <div className="flex justify-end mt-6">
                    <Button 
                      onClick={handleFinalSave}
                      disabled={isCreatingEntry || isAnyRequiredFieldEmpty()}
                      className="flex items-center gap-2"
                    >
                      {isCreatingEntry ? (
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
            <AlertDialogAction onClick={async () => { setShowConfirmFinalize(false); try { await finalizeEntry(); } catch (e) { /* handled upstream */ } }}>Proceed Anyway</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}