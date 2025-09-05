import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAppSelector } from "@/store/hooks";
import { useCreateOperatorDeductionsMutation, useCreateAdminDeductionsMutation, useUpdateOperatorDeductionsMutation, useGetEntryDeductionQuery, useAdminUpdateDeductionMutation } from "@/store/api";
import { DeductionDetailResponse } from "@/store/api/types";

interface QAModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  truck: { 
    id?: string; 
    vehicleNumber?: string;
    supplierName?: string;
    product?: string;
    quantity?: number;
    bag?: number;
    rate?: number;
    grossWeight?: number;
    scannedWeight?: number;
    totalAmount?: number;
    state?: string;
    entryTime?: string;
    receiverName?: string;
    senderGST?: string;
    receiverGST?: string;
    hsnCode?: string;
  } | null;
}

interface ProteinData {
  stackName: string;
  proteinContent: string;
  remark: string;
  deduction: string;
  noOfBags: string;
}

interface MoistureData {
  stackName: string;
  moistureContent: string;
  remark: string;
  deduction: string;
  noOfBags: string;
}

interface BardanaCountData {
  numberOfBags: string;
  typeOfBag: string;
  quality: string;
  remark: string;
}

interface RemarkData {
  remark: string;
  deduction: string;
  noOfBags: string;
}

export function QAModal({ open, onOpenChange, truck }: QAModalProps) {
  const { user } = useAppSelector((state) => state.auth);
  const { toast } = useToast();
  const [createOperatorDeductions, { isLoading: isCreatingOperator }] = useCreateOperatorDeductionsMutation();
  const [createAdminDeductions, { isLoading: isCreatingAdmin }] = useCreateAdminDeductionsMutation();
  const [updateOperatorDeductions, { isLoading: isUpdatingOperator }] = useUpdateOperatorDeductionsMutation();
  const [adminUpdateDeduction, { isLoading: isSavingAdmin }] = useAdminUpdateDeductionMutation();

  // Fetch existing deduction data if truck ID is available
  const { data: existingDeduction, isLoading: isLoadingDeduction } = useGetEntryDeductionQuery(
    truck?.id || '', 
    { skip: !truck?.id || !open }
  );



  // Protein Section - converted to dynamic rows
  const [proteinRows, setProteinRows] = useState<ProteinData[]>([
    { stackName: "Stack1", proteinContent: "", remark: "", deduction: "", noOfBags: "" }
  ]);

  // Moisture Section - converted to dynamic rows
  const [moistureRows, setMoistureRows] = useState<MoistureData[]>([
    { stackName: "Stack1", moistureContent: "", remark: "", deduction: "", noOfBags: "" }
  ]);

  // Bardana Count Section
  const [bardanaCountData, setBardanaCountData] = useState<BardanaCountData[]>([
    { numberOfBags: "", typeOfBag: "", quality: "", remark: "" }
  ]);

  // Extra Section - dynamic rows with Remark and % Deduction
  const [remarkRows, setRemarkRows] = useState<RemarkData[]>([
    { remark: "", deduction: "", noOfBags: "" }
  ]);

  // OP/INOP Section - only for admin
  const [opInopValue, setOpInopValue] = useState<string>("");

  // Validation helper functions
  const isValidDecimalNumber = (value: string): boolean => {
    const num = parseFloat(value);
    return !isNaN(num) && num >= 0;
  };

  const isValidPositiveInteger = (value: string): boolean => {
    const num = parseInt(value);
    return !isNaN(num) && num >= 0 && Number.isInteger(Number(value));
  };

  const handleDecimalInput = (value: string): string => {
    // Allow empty string for clearing
    if (value === '') return value;
    // Allow only numbers and decimal point, up to 2 decimal places
    const decimalRegex = /^\d*\.?\d{0,2}$/;
    return decimalRegex.test(value) ? value : '';
  };

  const handleIntegerInput = (value: string): string => {
    // Allow empty string for clearing
    if (value === '') return value;
    // Allow only positive integers
    const integerRegex = /^\d*$/;
    return integerRegex.test(value) ? value : '';
  };

  // Auto-select all text when focus on input field
  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
  };

  // Calculate total bags from bardana count data
  const getTotalBags = (): number => {
    return bardanaCountData.reduce((total, row) => {
      const bagCount = parseInt(row.numberOfBags) || 0;
      return total + bagCount;
    }, 0);
  };

  // Check if total bags in bardana section matches exactly with truck bag count
  const isBagCountValid = (): boolean => {
    const totalBags = getTotalBags();
    const entryBags = truck?.bag || 0;
    return totalBags === entryBags;
  };

  // Validation function to check if at least one row is filled in each section
  const validateRequiredSections = (): { isValid: boolean; message?: string } => {
    // Only validate when creating new deductions (no existing data)
    if (existingDeduction) {
      return { isValid: true };
    }

    // Check if at least one protein row is filled
    const hasValidProteinRow = proteinRows.some(row => 
      row.stackName.trim() !== '' && row.proteinContent.trim() !== ''
    );

    // Check if at least one moisture row is filled  
    const hasValidMoistureRow = moistureRows.some(row => 
      row.stackName.trim() !== '' && row.moistureContent.trim() !== ''
    );

    // Check if at least one bardana row is filled
    const hasValidBardanaRow = bardanaCountData.some(row => 
      row.numberOfBags.trim() !== '' && row.typeOfBag.trim() !== ''
    );

    // Validate total bags matches exactly with entry bag quantity
    const totalBags = getTotalBags();
    const entryBags = truck?.bag || 0;
    if (totalBags !== entryBags) {
      return { isValid: false, message: `Total bags (${totalBags}) must equal entry bag quantity (${entryBags}) exactly` };
    }

    if (!hasValidProteinRow) {
      return { isValid: false, message: "At least one protein deduction row must be filled (Stack Name and Protein Content)" };
    }

    if (!hasValidMoistureRow) {
      return { isValid: false, message: "At least one moisture deduction row must be filled (Stack Name and Moisture Content)" };
    }

    if (!hasValidBardanaRow) {
      return { isValid: false, message: "At least one bardana count row must be filled (Number of Bags and Type of Bag)" };
    }

    return { isValid: true };
  };

  // Effect to populate form with existing deduction data or reset to defaults
  useEffect(() => {
    if (open) {
      if (existingDeduction) {
              // Populate protein deductions
      if (existingDeduction.protein_deductions && existingDeduction.protein_deductions.length > 0) {
        const proteinData = existingDeduction.protein_deductions.map(item => ({
          stackName: `Stack${item.stack_no}`,
          proteinContent: item.protein_percentage,
          remark: item.remark,
          deduction: item.deduction_percentage.toString(),
          noOfBags: item.no_of_bags?.toString() || "0"
        }));
        setProteinRows(proteinData);
      } else {
        setProteinRows([{ stackName: "Stack1", proteinContent: "", remark: "", deduction: "", noOfBags: "" }]);
      }

      // Populate moisture deductions
      if (existingDeduction.moisture_deductions && existingDeduction.moisture_deductions.length > 0) {
        const moistureData = existingDeduction.moisture_deductions.map(item => ({
          stackName: `Stack${item.stack_no}`,
          moistureContent: item.moisture_percentage,
          remark: item.remark,
          deduction: item.deduction_percentage.toString(),
          noOfBags: item.no_of_bags?.toString() || "0"
        }));
        setMoistureRows(moistureData);
      } else {
        setMoistureRows([{ stackName: "Stack1", moistureContent: "", remark: "", deduction: "", noOfBags: "" }]);
      }

      // Populate bardana deductions
      if (existingDeduction.bardana_deductions && existingDeduction.bardana_deductions.length > 0) {
        const bardanaData = existingDeduction.bardana_deductions.map(item => {
          const mappedData = {
            numberOfBags: item.number_of_bags.toString(),
            typeOfBag: item.bag_type, // Now jute or plastic
            quality: item.quality, // Now numeric value (0,2,3,4,5,6,7)
            remark: item.remark
          };

          return mappedData;
        });
        setBardanaCountData(bardanaData);
      } else {
        setBardanaCountData([{ numberOfBags: "", typeOfBag: "", quality: "", remark: "" }]);
      }

      // Populate extra deductions
      if (existingDeduction.extra_deductions && existingDeduction.extra_deductions.length > 0) {
        const extraData = existingDeduction.extra_deductions.map(item => ({
          remark: item.remark,
          deduction: item.deduction_percentage.toString(),
          noOfBags: item.no_of_bags?.toString() || "0"
        }));
        setRemarkRows(extraData);
      } else {
        setRemarkRows([{ remark: "", deduction: "", noOfBags: "" }]);
      }

      // Populate OP/INOP value
      if (existingDeduction.op_inop) {
        setOpInopValue(existingDeduction.op_inop);
      } else {
        setOpInopValue("");
      }
      } else if (!isLoadingDeduction) {
        // Reset to default values when no existing data
        setProteinRows([{ stackName: "Stack1", proteinContent: "", remark: "", deduction: "", noOfBags: "" }]);
        setMoistureRows([{ stackName: "Stack1", moistureContent: "", remark: "", deduction: "", noOfBags: "" }]);
        setBardanaCountData([{ numberOfBags: "", typeOfBag: "", quality: "", remark: "" }]);
        setRemarkRows([{ remark: "", deduction: "", noOfBags: "" }]);
        setOpInopValue("");
      }
    }
  }, [existingDeduction, open, isLoadingDeduction]);

  if (!truck) {
    return null;
  }

  // Protein row controls
  const addProteinRow = () => {
    const nextStackNumber = proteinRows.length + 1;
    setProteinRows([...proteinRows, { stackName: `Stack${nextStackNumber}`, proteinContent: "", remark: "", deduction: "", noOfBags: "" }]);
  };

  const removeProteinRow = (index: number) => {
    if (proteinRows.length > 1) {
      const updated = proteinRows.filter((_, i) => i !== index).map((row, idx) => ({
        ...row,
        stackName: `Stack${idx + 1}`
      }));
      setProteinRows(updated);
    }
  };

  // Moisture row controls
  const addMoistureRow = () => {
    const nextStackNumber = moistureRows.length + 1;
    setMoistureRows([...moistureRows, { stackName: `Stack${nextStackNumber}`, moistureContent: "", remark: "", deduction: "", noOfBags: "" }]);
  };

  const removeMoistureRow = (index: number) => {
    if (moistureRows.length > 1) {
      const updated = moistureRows.filter((_, i) => i !== index).map((row, idx) => ({
        ...row,
        stackName: `Stack${idx + 1}`
      }));
      setMoistureRows(updated);
    }
  };

  const addBardanaCountRow = () => {
    setBardanaCountData([...bardanaCountData, { numberOfBags: "", typeOfBag: "", quality: "", remark: "" }]);
  };

  const removeBardanaCountRow = (index: number) => {
    if (bardanaCountData.length > 1) {
      setBardanaCountData(bardanaCountData.filter((_, i) => i !== index));
    }
  };

  const handleSave = async () => {
    // Validate required sections when creating new deductions
    const validation = validateRequiredSections();
    if (!validation.isValid) {
      toast({
        title: "Validation Error",
        description: validation.message,
        variant: "destructive",
      });
      return;
    }
    
    // If weight operator, create deductions
    if (user?.role === 'WEIGHT_OPERATOR' && truck?.id) {
      console.log('🔍 Taking WEIGHT_OPERATOR path');
      try {
        const protein_deductions = proteinRows
          .filter((row) => (row.proteinContent?.trim() || row.remark?.trim()))
          .map((row, index) => ({
            stack_no: index + 1,
            protein_percentage: (row.proteinContent || '').toString(),
            remark: row.remark || '',
            no_of_bags: Number(row.noOfBags) || 0
          }));

        const moisture_deductions = moistureRows
          .filter((row) => (row.moistureContent?.trim() || row.remark?.trim()))
          .map((row, index) => ({
            stack_no: index + 1,
            moisture_percentage: (row.moistureContent || '').toString(),
            remark: row.remark || '',
            no_of_bags: Number(row.noOfBags) || 0
          }));

        const bardana_deductions = bardanaCountData
          .filter((row) => row.numberOfBags?.toString().trim() && row.typeOfBag?.trim())
          .map((row) => ({
            number_of_bags: Number(row.numberOfBags) || 0,
            bag_type: row.typeOfBag, // Now jute or plastic
            quality: row.quality || '0', // Now numeric value
            remark: row.remark || ''
          }));

        const extra_deductions = remarkRows
          .filter((row) => row.remark?.trim())
          .map((row) => ({ remark: row.remark, no_of_bags: Number(row.noOfBags) || 0 }));

        const payload = {
          weight_entry_id: truck.id,
          protein_deductions,
          moisture_deductions,
          bardana_deductions,
          extra_deductions
        };

        // Use update if existing data exists, create if not
        if (existingDeduction) {
          // Use the deduction ID for updating
          const updatePayload = {
            protein_deductions: protein_deductions.map(p => ({
              stack_no: p.stack_no,
              protein_percentage: p.protein_percentage,
              remark: p.remark,
              no_of_bags: p.no_of_bags
            })),
            moisture_deductions: moisture_deductions.map(m => ({
              stack_no: m.stack_no,
              moisture_percentage: m.moisture_percentage,
              remark: m.remark,
              no_of_bags: m.no_of_bags
            })),
            bardana_deductions: bardana_deductions,
            extra_deductions: extra_deductions.map(e => ({
              remark: e.remark,
              no_of_bags: e.no_of_bags
            }))
          };
          
          await updateOperatorDeductions({ 
            deductionId: existingDeduction.deduction_id, 
            payload: updatePayload 
          }).unwrap();
          toast({ title: 'QA Data Updated', description: 'Deductions updated successfully.' });
        } else {
          await createOperatorDeductions(payload).unwrap();
          toast({ title: 'QA Data Submitted', description: 'Deductions submitted successfully.' });
        }
        onOpenChange(false);
        return;
      } catch (error: any) {
        // Extract backend errors into a readable string
        const data = error?.data;
        let description = 'Could not submit deductions. Please try again.';
        if (data) {
          if (typeof data.detail === 'string') {
            description = data.detail;
          } else if (typeof data.message === 'string') {
            description = data.message;
          } else if (typeof data === 'object') {
            try {
              // Flatten field errors like { field: ["msg1", "msg2"], ... }
              const parts: string[] = [];
              Object.entries(data).forEach(([key, val]) => {
                const msgs = Array.isArray(val) ? val.join(', ') : String(val);
                parts.push(`${key}: ${msgs}`);
              });
              if (parts.length) description = parts.join(' | ');
            } catch {}
          }
        }
        toast({ title: 'Submission failed', description, variant: 'destructive' });
        return;
      }
    }

    // If admin, update deduction percentages (or create if none exist)
    if (user?.role === 'ADMIN' && truck?.id) {
      console.log('🔍 Taking ADMIN path');
      
      if (!existingDeduction) {
        // No existing deduction - use create operator deduction approach for admin
        console.log('🔍 No existing deduction found, creating new deduction as admin');
        try {
          const createPayload = {
            weight_entry_id: truck.id,
            protein_deductions: proteinRows
              .filter((row) => row.proteinContent?.trim() && row.deduction?.trim())
              .map((row, index) => ({
                stack_no: index + 1,
                protein_percentage: row.proteinContent,
                remark: row.remark || "",
                deduction_percentage: parseFloat(row.deduction) || 0,
                no_of_bags: Number(row.noOfBags) || 0
              })),
            moisture_deductions: moistureRows
              .filter((row) => row.moistureContent?.trim() && row.deduction?.trim())
              .map((row, index) => ({
                stack_no: index + 1,
                moisture_percentage: row.moistureContent,
                remark: row.remark || "",
                deduction_percentage: parseFloat(row.deduction) || 0,
                no_of_bags: Number(row.noOfBags) || 0
              })),
            bardana_deductions: bardanaCountData
              .filter((row) => row.numberOfBags?.trim() && row.typeOfBag?.trim())
              .map((row) => ({
                number_of_bags: Number(row.numberOfBags) || 0,
                bag_type: row.typeOfBag,
                quality: row.quality || "",
                remark: row.remark || ""
              })),
            extra_deductions: remarkRows
              .filter((row) => row.remark?.trim() && row.deduction?.trim())
              .map((row) => ({
                remark: row.remark,
                deduction_percentage: parseFloat(row.deduction) || 0,
                no_of_bags: Number(row.noOfBags) || 0
              })),
            op_inop: opInopValue || 'op'
          };

          console.log('🔍 Admin create payload:', createPayload);
          const result = await createAdminDeductions(createPayload).unwrap();
          console.log('🔍 Admin create result:', result);

          toast({ 
            title: 'Deductions Created', 
            description: 'Deduction data created successfully by admin.' 
          });
          onOpenChange(false);
          return;
        } catch (error: any) {
          const data = error?.data;
          let description = 'Could not create deductions. Please try again.';
          if (data) {
            if (typeof data.detail === 'string') {
              description = data.detail;
            } else if (typeof data.message === 'string') {
              description = data.message;
            } else if (typeof data === 'object') {
              try {
                const parts: string[] = [];
                Object.entries(data).forEach(([key, val]) => {
                  const msgs = Array.isArray(val) ? val.join(', ') : String(val);
                  parts.push(`${key}: ${msgs}`);
                });
                if (parts.length) description = parts.join(' | ');
              } catch {}
            }
          }
          toast({ title: 'Creation failed', description, variant: 'destructive' });
          return;
        }
      }
      try {
        const protein_deductions = proteinRows
          .filter((row) => row.deduction?.trim())
          .map((row, index) => {
            const existingProtein = existingDeduction.protein_deductions?.find(p => p.stack_no === index + 1);
            return {
              id: existingProtein?.id || '',
              deduction_percentage: parseFloat(row.deduction) || 0,
              no_of_bags: Number(row.noOfBags) || 0
            };
          })
          .filter(item => item.id); // Only include items with valid IDs

        const moisture_deductions = moistureRows
          .filter((row) => row.deduction?.trim())
          .map((row, index) => {
            const existingMoisture = existingDeduction.moisture_deductions?.find(m => m.stack_no === index + 1);
            return {
              id: existingMoisture?.id || '',
              deduction_percentage: parseFloat(row.deduction) || 0,
              no_of_bags: Number(row.noOfBags) || 0
            };
          })
          .filter(item => item.id);

        const extra_deductions = remarkRows
          .filter((row) => row.deduction?.trim())
          .map((row, index) => {
            const existingExtra = existingDeduction.extra_deductions[index];
            return {
              id: existingExtra?.id || '',
              deduction_percentage: parseFloat(row.deduction) || 0,
              no_of_bags: Number(row.noOfBags) || 0
            };
          })
          .filter(item => item.id);

        const payload = {
          protein_deductions,
          moisture_deductions,
          extra_deductions,
          op_inop: opInopValue || undefined
        };

        // Only proceed if there are deductions to update
        if (protein_deductions.length === 0 && moisture_deductions.length === 0 && extra_deductions.length === 0) {
          toast({ 
            title: 'No Changes', 
            description: 'No deduction percentages to update. Please enter deduction percentages first.', 
            variant: 'destructive' 
          });
          return;
        }

        console.log('🔍 Admin update payload:', payload);
        console.log('🔍 Calling adminUpdateDeduction mutation...');
        const result = await adminUpdateDeduction({ weightEntryId: truck.id, payload }).unwrap();
        console.log('🔍 Admin update result:', result);

        toast({ title: 'Deduction Percentages Updated', description: 'Deduction percentages updated successfully.' });
        onOpenChange(false);
        return;
      } catch (error: any) {
        // Extract backend errors into a readable string
        const data = error?.data;
        let description = 'Could not update deduction percentages. Please try again.';
        if (data) {
          if (typeof data.detail === 'string') {
            description = data.detail;
          } else if (typeof data.message === 'string') {
            description = data.message;
          } else if (typeof data === 'object') {
            try {
              // Flatten field errors like { field: ["msg1", "msg2"], ... }
              const parts: string[] = [];
              Object.entries(data).forEach(([key, val]) => {
                const msgs = Array.isArray(val) ? val.join(', ') : String(val);
                parts.push(`${key}: ${msgs}`);
              });
              if (parts.length) description = parts.join(' | ');
            } catch {}
          }
        }
        toast({ title: 'Update failed', description, variant: 'destructive' });
        return;
      }
    }

    // Non-operator fallback: local save
    const qaData = {
      truckId: truck?.id || 'unknown',
      protein: proteinRows,
      moisture: moistureRows,
      bardanaCount: bardanaCountData,
      remark: remarkRows,
      timestamp: new Date().toISOString()
    };

    const existingQAData = JSON.parse(localStorage.getItem('qaData') || '[]');
    existingQAData.push(qaData);
    localStorage.setItem('qaData', JSON.stringify(existingQAData));

    toast({ title: 'QA Data Saved', description: 'Quality assurance data has been saved successfully.' });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>QA Panel - {truck?.vehicleNumber || 'Unknown Vehicle'}</DialogTitle>
          {isLoadingDeduction && (
            <p className="text-sm text-muted-foreground">Loading existing deduction data...</p>
          )}
          {existingDeduction && !isLoadingDeduction && (
            <p className="text-sm text-green-600">✓ Existing deduction data loaded</p>
          )}
          {!existingDeduction && !isLoadingDeduction && truck?.id && (
            <p className="text-sm text-blue-600">No existing deduction data found - enter new data</p>
          )}
        </DialogHeader>

        <Tabs defaultValue="protein" className="w-full">
          <TabsList className={`grid w-full ${user?.role === 'ADMIN' ? 'grid-cols-2 md:grid-cols-5' : 'grid-cols-2 md:grid-cols-4'}`}>
            <TabsTrigger value="protein">Protein</TabsTrigger>
            <TabsTrigger value="moisture">Moisture</TabsTrigger>
            <TabsTrigger value="bardana-count">Bardana Count</TabsTrigger>
            <TabsTrigger value="remark">Extra</TabsTrigger>
            {user?.role === 'ADMIN' && (
              <TabsTrigger value="op-inop">OP/INOP</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="protein" className="space-y-4">
            <h3 className="text-lg font-semibold">Protein Section</h3>
            <div className="flex justify-end mb-4">
              <Button size="sm" onClick={addProteinRow}>
                <Plus className="h-4 w-4 mr-2" />
                Add Stack
              </Button>
            </div>
            <div className="space-y-4">
              <div className="grid gap-4">
                <div className={`grid gap-4 items-end grid-cols-1 md:grid-cols-2 ${user?.role !== 'WEIGHT_OPERATOR' ? 'lg:grid-cols-6' : 'lg:grid-cols-4'}` }>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Stack</Label>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Protein Content (%)</Label>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Remark</Label>
                  </div>
                  {user?.role !== 'WEIGHT_OPERATOR' && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">% Deductions</Label>
                  </div>
                  )}
                  {user?.role === 'ADMIN' && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">No. of Bags</Label>
                  </div>
                  )}
                </div>
                {proteinRows.map((row, index) => (
                  <div key={index} className={`grid gap-4 items-end grid-cols-1 md:grid-cols-2 ${user?.role !== 'WEIGHT_OPERATOR' ? 'lg:grid-cols-6' : 'lg:grid-cols-4'}` }>
                    <div>
                      <Input
                        id={`proteinStack-${index}`}
                        value={row.stackName}
                        onFocus={handleInputFocus}
                        onChange={(e) => {
                          const updated = [...proteinRows];
                          updated[index].stackName = e.target.value;
                          setProteinRows(updated);
                        }}
                        placeholder=""
                      />
                    </div>
                    <div>
                      <Input
                        id={`proteinContent-${index}`}
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        onFocus={handleInputFocus}
                        value={row.proteinContent}
                        onFocus={handleInputFocus}
                        onChange={(e) => {
                          const newValue = handleDecimalInput(e.target.value);
                          if (newValue !== '' || e.target.value === '') {
                            const updated = [...proteinRows];
                            updated[index].proteinContent = newValue;
                            setProteinRows(updated);
                          }
                        }}
                        placeholder="Enter protein content % (0-100)"
                        className={row.proteinContent && !isValidDecimalNumber(row.proteinContent) ? "border-destructive" : ""}
                      />
                      {row.proteinContent && !isValidDecimalNumber(row.proteinContent) && (
                        <p className="text-destructive text-xs mt-1">
                          Protein content must be a valid decimal number
                        </p>
                      )}
                    </div>
                    <div>
                      <Input
                        id={`proteinRemark-${index}`}
                        onFocus={handleInputFocus}
                        value={row.remark}
                        onChange={(e) => {
                          const updated = [...proteinRows];
                          updated[index].remark = e.target.value;
                          setProteinRows(updated);
                        }}
                        placeholder="Enter remark"
                      />
                    </div>
                    {user?.role !== 'WEIGHT_OPERATOR' && (
                    <div>
                      <Input
                        id={`proteinDeduction-${index}`}
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        onFocus={handleInputFocus}
                        value={row.deduction}
                        onChange={(e) => {
                          const newValue = handleDecimalInput(e.target.value);
                          if (newValue !== '' || e.target.value === '') {
                            const updated = [...proteinRows];
                            updated[index].deduction = newValue;
                            setProteinRows(updated);
                          }
                        }}
                        placeholder="Enter deduction % (0-100)"
                        className={row.deduction && !isValidDecimalNumber(row.deduction) ? "border-destructive" : ""}
                      />
                      {row.deduction && !isValidDecimalNumber(row.deduction) && (
                        <p className="text-destructive text-xs mt-1">
                          Deduction must be a valid decimal number
                        </p>
                      )}
                    </div>
                    )}
                    {user?.role === 'ADMIN' && (
                    <div>
                      <Input
                        id={`proteinBags-${index}`}
                        type="number"
                        min="0"
                        step="1"
                        onFocus={handleInputFocus}
                        value={row.noOfBags}
                        onChange={(e) => {
                          const newValue = handleIntegerInput(e.target.value);
                          if (newValue !== '' || e.target.value === '') {
                            const updated = [...proteinRows];
                            updated[index].noOfBags = newValue;
                            setProteinRows(updated);
                          }
                        }}
                        placeholder="Enter number of bags (integer)"
                        className={row.noOfBags && !isValidPositiveInteger(row.noOfBags) ? "border-destructive" : ""}
                      />
                      {row.noOfBags && !isValidPositiveInteger(row.noOfBags) && (
                        <p className="text-destructive text-xs mt-1">
                          No of bags must be a positive integer
                        </p>
                      )}
                    </div>
                    )}
                    <div className="flex justify-center">
                      {proteinRows.length > 1 && (
                        <Button variant="destructive" size="sm" onClick={() => removeProteinRow(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="moisture" className="space-y-4">
            <h3 className="text-lg font-semibold">Moisture Section</h3>
            <div className="flex justify-end mb-4">
              <Button size="sm" onClick={addMoistureRow}>
                <Plus className="h-4 w-4 mr-2" />
                Add Stack
              </Button>
            </div>
            <div className="space-y-4">
              <div className="grid gap-4">
                <div className={`grid gap-4 items-end grid-cols-1 md:grid-cols-2 ${user?.role !== 'WEIGHT_OPERATOR' ? 'lg:grid-cols-6' : 'lg:grid-cols-4'}` }>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Stack</Label>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Moisture Content (%)</Label>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Remark</Label>
                  </div>
                  {user?.role !== 'WEIGHT_OPERATOR' && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">% Deductions</Label>
                  </div>
                  )}
                  {user?.role === 'ADMIN' && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">No. of Bags</Label>
                  </div>
                  )}
                </div>
                {moistureRows.map((row, index) => (
                  <div key={index} className={`grid gap-4 items-end grid-cols-1 md:grid-cols-2 ${user?.role !== 'WEIGHT_OPERATOR' ? 'lg:grid-cols-6' : 'lg:grid-cols-4'}` }>
                    <div>
                      <Input
                        id={`moistureStack-${index}`}
                        onFocus={handleInputFocus}
                        value={row.stackName}
                        onChange={(e) => {
                          const updated = [...moistureRows];
                          updated[index].stackName = e.target.value;
                          setMoistureRows(updated);
                        }}
                        placeholder=""
                      />
                    </div>
                    <div>
                      <Input
                        id={`moistureContent-${index}`}
                        onFocus={handleInputFocus}
                        value={row.moistureContent}
                        onChange={(e) => {
                          const updated = [...moistureRows];
                          updated[index].moistureContent = e.target.value;
                          setMoistureRows(updated);
                        }}
                        placeholder="Enter moisture content"
                      />
                    </div>
                    <div>
                      <Input
                        id={`moistureRemark-${index}`}
                        onFocus={handleInputFocus}
                        value={row.remark}
                        onChange={(e) => {
                          const updated = [...moistureRows];
                          updated[index].remark = e.target.value;
                          setMoistureRows(updated);
                        }}
                        placeholder="Enter remark"
                      />
                    </div>
                    {user?.role !== 'WEIGHT_OPERATOR' && (
                    <div>
                      <Input
                        id={`moistureDeduction-${index}`}
                        onFocus={handleInputFocus}
                        value={row.deduction}
                        onChange={(e) => {
                          const updated = [...moistureRows];
                          updated[index].deduction = e.target.value;
                          setMoistureRows(updated);
                        }}
                        placeholder="Enter deduction"
                      />
                    </div>
                    )}
                    {user?.role === 'ADMIN' && (
                    <div>
                      <Input
                        id={`moistureBags-${index}`}
                        onFocus={handleInputFocus}
                        value={row.noOfBags}
                        onChange={(e) => {
                          const updated = [...moistureRows];
                          updated[index].noOfBags = e.target.value;
                          setMoistureRows(updated);
                        }}
                        placeholder="Enter number of bags"
                      />
                    </div>
                    )}
                    <div className="flex justify-center">
                      {moistureRows.length > 1 && (
                        <Button variant="destructive" size="sm" onClick={() => removeMoistureRow(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="bardana-count" className="space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Bardana Count Section</h3>
              <div className="flex items-center gap-4">
                <div className="text-sm text-muted-foreground">
                  <span className="font-medium">Total Bags: </span>
                  <span className={`font-bold ${!isBagCountValid() ? 'text-destructive' : 'text-green-600'}`}>
                    {getTotalBags()}
                  </span>
                  <span className="mx-1">of</span>
                  <span className="font-bold">{truck?.bag || 0}</span>
                  {isBagCountValid() && (
                    <span className="ml-2 text-green-600 text-xs">✓ Match</span>
                  )}
                </div>
                <Button size="sm" onClick={addBardanaCountRow}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Row
                </Button>
              </div>
            </div>
            {!isBagCountValid() && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-destructive font-medium">⚠️ Warning:</span>
                  <span className="text-sm text-destructive">
                    {getTotalBags() > (truck?.bag || 0) 
                      ? `Total bags (${getTotalBags()}) exceeds entry bag quantity (${truck?.bag || 0})` 
                      : `Total bags (${getTotalBags()}) is less than entry bag quantity (${truck?.bag || 0})`}
                    . Must be exactly {truck?.bag || 0} bags.
                  </span>
                </div>
              </div>
            )}
            
            <div className="space-y-4">
              <div className="grid gap-4">
                <div className="grid gap-4 items-end grid-cols-1 md:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Number of Bags</Label>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Bag Type</Label>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Quality Value</Label>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Remark</Label>
                  </div>
                  
                </div>
                {bardanaCountData.map((row, index) => (
                  <div key={index} className="grid gap-4 items-end grid-cols-1 md:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <Input
                        type="number"
                        min="0"
                        step="1"
                        onFocus={handleInputFocus}
                        value={row.numberOfBags}
                        onChange={(e) => {
                          const newValue = handleIntegerInput(e.target.value);
                          if (newValue !== '' || e.target.value === '') {
                            const updated = [...bardanaCountData];
                            updated[index].numberOfBags = newValue;
                            setBardanaCountData(updated);
                          }
                        }}
                        placeholder="Enter number of bags"
                        className={row.numberOfBags && !isValidPositiveInteger(row.numberOfBags) ? "border-destructive" : ""}
                      />
                      {row.numberOfBags && !isValidPositiveInteger(row.numberOfBags) && (
                        <p className="text-destructive text-xs mt-1">
                          Number of bags must be a positive integer
                        </p>
                      )}
                    </div>
                    <div>
                      <Select
                        onFocus={handleInputFocus}
                        value={row.typeOfBag}
                        onValueChange={(value) => {
                          const updated = [...bardanaCountData];
                          updated[index].typeOfBag = value;
                          
                          // Reset quality to "0" if changing to plastic and current quality is not 0 or 7
                          if (value === 'plastic' && !['0', '7'].includes(updated[index].quality)) {
                            updated[index].quality = '0';
                          }
                          
                          setBardanaCountData(updated);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select bag type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="jute">Jute</SelectItem>
                          <SelectItem value="plastic">Plastic</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Select
                        onFocus={handleInputFocus}
                        value={row.quality}
                        onValueChange={(value) => {
                          const updated = [...bardanaCountData];
                          updated[index].quality = value;
                          setBardanaCountData(updated);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select quality" />
                        </SelectTrigger>
                        <SelectContent>
                          {row.typeOfBag === 'plastic' ? (
                            <>
                              <SelectItem value="0">0</SelectItem>
                              <SelectItem value="7">7</SelectItem>
                            </>
                          ) : (
                            <>
                              <SelectItem value="0">0</SelectItem>
                              <SelectItem value="2">2</SelectItem>
                              <SelectItem value="3">3</SelectItem>
                              <SelectItem value="4">4</SelectItem>
                              <SelectItem value="5">5</SelectItem>
                              <SelectItem value="6">6</SelectItem>
                              <SelectItem value="7">7</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Input
                        onFocus={handleInputFocus}
                        value={row.remark}
                        onChange={(e) => {
                          const updated = [...bardanaCountData];
                          updated[index].remark = e.target.value;
                          setBardanaCountData(updated);
                        }}
                        placeholder="Enter remark"
                      />
                    </div>
                    <div className="flex justify-center">
                      {bardanaCountData.length > 1 && (
                        <Button variant="destructive" size="sm" onClick={() => removeBardanaCountRow(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="remark" className="space-y-4">
            <h3 className="text-lg font-semibold">Extra Section</h3>
            <div className="flex justify-end mb-4">
              <Button size="sm" onClick={() => setRemarkRows([...remarkRows, { remark: "", deduction: "", noOfBags: "" }])}>
                <Plus className="h-4 w-4 mr-2" />
                Add Row
              </Button>
            </div>
            <div className="space-y-4">
              <div className="grid gap-4">
                <div className={`grid gap-4 items-end grid-cols-1 md:grid-cols-2 ${user?.role !== 'WEIGHT_OPERATOR' ? 'lg:grid-cols-4' : 'lg:grid-cols-2'} ${user?.role === 'ADMIN' ? 'xl:grid-cols-5' : ''}`}>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Remark</Label>
                  </div>
                  {user?.role !== 'WEIGHT_OPERATOR' && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">% Deduction</Label>
                  </div>
                  )}
                  {user?.role === 'ADMIN' && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">No. of Bags</Label>
                  </div>
                  )}
                </div>
                {remarkRows.map((row, index) => (
                  <div key={index} className={`grid gap-4 items-end grid-cols-1 md:grid-cols-2 ${user?.role !== 'WEIGHT_OPERATOR' ? 'lg:grid-cols-4' : 'lg:grid-cols-2'} ${user?.role === 'ADMIN' ? 'xl:grid-cols-5' : ''}`}>
                    <div>
                      <Input
                        id={`extraRemark-${index}`}
                        onFocus={handleInputFocus}
                        value={row.remark}
                        onChange={(e) => {
                          const updated = [...remarkRows];
                          updated[index].remark = e.target.value;
                          setRemarkRows(updated);
                        }}
                        placeholder="Enter remark"
                      />
                    </div>
                    {user?.role !== 'WEIGHT_OPERATOR' && (
                      <div>
                        <Input
                          id={`extraDeduction-${index}`}
                          onFocus={handleInputFocus}
                        value={row.deduction}
                          onChange={(e) => {
                            const updated = [...remarkRows];
                            updated[index].deduction = e.target.value;
                            setRemarkRows(updated);
                          }}
                          placeholder="Enter deduction"
                        />
                      </div>
                    )}
                    {user?.role === 'ADMIN' && (
                      <div>
                        <Input
                          id={`extraBags-${index}`}
                          onFocus={handleInputFocus}
                        value={row.noOfBags}
                          onChange={(e) => {
                            const updated = [...remarkRows];
                            updated[index].noOfBags = e.target.value;
                            setRemarkRows(updated);
                          }}
                          placeholder="Enter number of bags"
                        />
                      </div>
                    )}
                    <div className="flex justify-center">
                      {remarkRows.length > 1 && (
                        <Button variant="destructive" size="sm" onClick={() => {
                          const updated = remarkRows.filter((_, i) => i !== index);
                          setRemarkRows(updated);
                        }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {user?.role === 'ADMIN' && (
            <TabsContent value="op-inop" className="space-y-4">
              <h3 className="text-lg font-semibold">OP/INOP Section</h3>
              <div className="space-y-4">
                <div className="grid gap-4">
                  <div className="grid gap-4 items-center grid-cols-1 md:grid-cols-2">
                    <div>
                      <Label htmlFor="opInopSelect" className="text-sm font-medium">Select OP/INOP Status</Label>
                    </div>
                    <div>
                      <Select
                        value={opInopValue}
                        onValueChange={(value) => setOpInopValue(value)}
                      >
                        <SelectTrigger id="opInopSelect">
                          <SelectValue placeholder="Select OP/INOP status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="OP">OP</SelectItem>
                          <SelectItem value="INOP">INOP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          )}
        </Tabs>

        <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Cancel
          </Button>
                <Button 
        onClick={handleSave} 
        className="w-full sm:w-auto" 
        disabled={isCreatingOperator || isCreatingAdmin || isUpdatingOperator || isSavingAdmin || isLoadingDeduction || !isBagCountValid()}
      >
        {isCreatingOperator ? 'Saving...' : isCreatingAdmin ? 'Creating...' : isUpdatingOperator ? 'Updating...' : isSavingAdmin ? 'Updating...' : 
         user?.role === 'ADMIN' ? (existingDeduction ? 'Update Deduction Percentages' : 'Create Deductions') : 
         (existingDeduction ? 'Update QA Data' : 'Save QA Data')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}