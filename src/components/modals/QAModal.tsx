import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface QAModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  truck: { id?: string; vehicleNumber?: string } | null;
}

interface ProteinData {
  numberOfBags: string;
  proteinContent: string;
  remark: string;
  deduction: string;
}

interface MoistureData {
  numberOfBags: string;
  moistureContent: string;
  remark: string;
  deduction: string;
}

interface BardanaCountData {
  totalBags: string;
  typeOfBag: string;
  input: string;
  remark: string;
}

interface BardanaDeductionData {
  totalSpoiledBags: string;
  bagType: string;
  input: string;
  remark: string;
  deduction: string;
}

// Added: remark row type
interface RemarkData {
  numberOfBags: string;
  remark: string;
  deduction: string;
}

export function QAModal({ open, onOpenChange, truck }: QAModalProps) {
  const [userRole] = useState<"user" | "admin">("user"); // This would come from auth context
  const { toast } = useToast();

  // Protein Section
  const [proteinData, setProteinData] = useState<ProteinData>({
    numberOfBags: "",
    proteinContent: "",
    remark: "",
    deduction: ""
  });

  // Moisture Section -> converted to dynamic rows
  const [moistureRows, setMoistureRows] = useState<MoistureData[]>([
    { numberOfBags: "", moistureContent: "", remark: "", deduction: "" }
  ]);

  // Bardana Count Section
  const [bardanaCountData, setBardanaCountData] = useState<BardanaCountData[]>([
    { totalBags: "", typeOfBag: "", input: "", remark: "" }
  ]);

  // Bardana Deductions Section
  const [bardanaDeductionData, setBardanaDeductionData] = useState<BardanaDeductionData[]>([
    { totalSpoiledBags: "", bagType: "", input: "", remark: "", deduction: "" }
  ]);

  // New: Remark Section rows
  const [remarkRows, setRemarkRows] = useState<RemarkData[]>([
    { numberOfBags: "", remark: "", deduction: "" }
  ]);

  if (!truck) {
    return null;
  }

  const addBardanaCountRow = () => {
    setBardanaCountData([...bardanaCountData, { totalBags: "", typeOfBag: "", input: "", remark: "" }]);
  };

  const removeBardanaCountRow = (index: number) => {
    if (bardanaCountData.length > 1) {
      setBardanaCountData(bardanaCountData.filter((_, i) => i !== index));
    }
  };

  const addBardanaDeductionRow = () => {
    setBardanaDeductionData([...bardanaDeductionData, { totalSpoiledBags: "", bagType: "", input: "", remark: "", deduction: "" }]);
  };

  const removeBardanaDeductionRow = (index: number) => {
    if (bardanaDeductionData.length > 1) {
      setBardanaDeductionData(bardanaDeductionData.filter((_, i) => i !== index));
    }
  };

  // New: Moisture row controls
  const addMoistureRow = () => {
    setMoistureRows([...moistureRows, { numberOfBags: "", moistureContent: "", remark: "", deduction: "" }]);
  };

  const removeMoistureRow = (index: number) => {
    if (moistureRows.length > 1) {
      setMoistureRows(moistureRows.filter((_, i) => i !== index));
    }
  };

  // New: Remark row controls
  const addRemarkRow = () => {
    setRemarkRows([...remarkRows, { numberOfBags: "", remark: "", deduction: "" }]);
  };

  const removeRemarkRow = (index: number) => {
    if (remarkRows.length > 1) {
      setRemarkRows(remarkRows.filter((_, i) => i !== index));
    }
  };

  const handleSave = () => {
    // Save QA data
    const qaData = {
      truckId: truck?.id || 'unknown',
      protein: proteinData,
      moisture: moistureRows,
      bardanaCount: bardanaCountData,
      bardanaDeductions: bardanaDeductionData,
      remarks: remarkRows,
      timestamp: new Date().toISOString()
    };

    // Store in localStorage (in real app, this would go to backend)
    const existingQAData = JSON.parse(localStorage.getItem('qaData') || '[]');
    existingQAData.push(qaData);
    localStorage.setItem('qaData', JSON.stringify(existingQAData));

    toast({
      title: "QA Data Saved",
      description: "Quality assurance data has been saved successfully."
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>QA Panel - {truck?.vehicleNumber || 'Unknown Vehicle'}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="protein" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
            <TabsTrigger value="protein">Protein</TabsTrigger>
            <TabsTrigger value="moisture">Moisture</TabsTrigger>
            <TabsTrigger value="bardana-count">Bardana Count</TabsTrigger>
            <TabsTrigger value="bardana-deductions">Bardana Deductions</TabsTrigger>
            <TabsTrigger value="remark">Remark</TabsTrigger>
          </TabsList>

          <TabsContent value="protein" className="space-y-4">
            <h3 className="text-lg font-semibold">Protein Section</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="proteinBags">Number of Bags</Label>
                <Input
                  id="proteinBags"
                  value={proteinData.numberOfBags}
                  onChange={(e) => setProteinData(prev => ({...prev, numberOfBags: e.target.value}))}
                />
              </div>
              <div>
                <Label htmlFor="proteinContent">Protein Content (%)</Label>
                <Input
                  id="proteinContent"
                  value={proteinData.proteinContent}
                  onChange={(e) => setProteinData(prev => ({...prev, proteinContent: e.target.value}))}
                />
              </div>
              <div>
                <Label htmlFor="proteinRemark">Remark</Label>
                <Input
                  id="proteinRemark"
                  value={proteinData.remark}
                  onChange={(e) => setProteinData(prev => ({...prev, remark: e.target.value}))}
                />
              </div>
              {userRole === "admin" && (
                <div>
                  <Label htmlFor="proteinDeduction">% Deductions</Label>
                  <Input
                    id="proteinDeduction"
                    value={proteinData.deduction}
                    onChange={(e) => setProteinData(prev => ({...prev, deduction: e.target.value}))}
                  />
                </div>
              )}
            </div>
          </TabsContent>

          {/* Moisture dynamic rows */}
          <TabsContent value="moisture" className="space-y-4">
            <h3 className="text-lg font-semibold">Moisture Section</h3>
            <div className="flex justify-end mb-4">
              <Button size="sm" onClick={addMoistureRow}>
                <Plus className="h-4 w-4 mr-2" />
                Add Row
              </Button>
            </div>
            <div className="space-y-4">
              {moistureRows.map((row, index) => (
                <div key={index} className={`grid gap-4 items-end ${
                  userRole === "admin" 
                    ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-5" 
                    : "grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
                }`}>
                  <div>
                    <Label htmlFor={`moistureBags-${index}`}>Number of Bags</Label>
                    <Input
                      id={`moistureBags-${index}`}
                      value={row.numberOfBags}
                      onChange={(e) => {
                        const updated = [...moistureRows];
                        updated[index].numberOfBags = e.target.value;
                        setMoistureRows(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor={`moistureContent-${index}`}>Moisture Content (%)</Label>
                    <Input
                      id={`moistureContent-${index}`}
                      value={row.moistureContent}
                      onChange={(e) => {
                        const updated = [...moistureRows];
                        updated[index].moistureContent = e.target.value;
                        setMoistureRows(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor={`moistureRemark-${index}`}>Remark</Label>
                    <Input
                      id={`moistureRemark-${index}`}
                      value={row.remark}
                      onChange={(e) => {
                        const updated = [...moistureRows];
                        updated[index].remark = e.target.value;
                        setMoistureRows(updated);
                      }}
                    />
                  </div>
                  {userRole === "admin" && (
                    <div>
                      <Label htmlFor={`moistureDeduction-${index}`}>% Deductions</Label>
                      <Input
                        id={`moistureDeduction-${index}`}
                        value={row.deduction}
                        onChange={(e) => {
                          const updated = [...moistureRows];
                          updated[index].deduction = e.target.value;
                          setMoistureRows(updated);
                        }}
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
          </TabsContent>

          <TabsContent value="bardana-count" className="space-y-4">
            <h3 className="text-lg font-semibold">Bardana Count Section</h3>
            <div className="flex justify-end mb-4">
              <Button size="sm" onClick={addBardanaCountRow}>
                <Plus className="h-4 w-4 mr-2" />
                Add Row
              </Button>
            </div>
            
            <div className="space-y-4">
              {bardanaCountData.map((row, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                  <div>
                    <Label>Total Bags</Label>
                    <Input
                      value={row.totalBags}
                      onChange={(e) => {
                        const updated = [...bardanaCountData];
                        updated[index].totalBags = e.target.value;
                        setBardanaCountData(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Type of Bag</Label>
                    <Select
                      value={row.typeOfBag}
                      onValueChange={(value) => {
                        const updated = [...bardanaCountData];
                        updated[index].typeOfBag = value;
                        setBardanaCountData(updated);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Jute">Jute</SelectItem>
                        <SelectItem value="Plastic">Plastic</SelectItem>
                        <SelectItem value="Paper">Paper</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Input (Number of bags)</Label>
                    <Input
                      value={row.input}
                      onChange={(e) => {
                        const updated = [...bardanaCountData];
                        updated[index].input = e.target.value;
                        setBardanaCountData(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Remark</Label>
                    <Input
                      value={row.remark}
                      onChange={(e) => {
                        const updated = [...bardanaCountData];
                        updated[index].remark = e.target.value;
                        setBardanaCountData(updated);
                      }}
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
          </TabsContent>

          <TabsContent value="bardana-deductions" className="space-y-4">
            <h3 className="text-lg font-semibold">Bardana Deductions (₹) Section</h3>
            <div className="flex justify-end mb-4">
              <Button size="sm" onClick={addBardanaDeductionRow}>
                <Plus className="h-4 w-4 mr-2" />
                Add Row
              </Button>
            </div>
            
            <div className="space-y-4">
              {bardanaDeductionData.map((row, index) => (
                <div key={index} className={`grid gap-4 items-end ${
                  userRole === "admin" 
                    ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-6" 
                    : "grid-cols-1 md:grid-cols-2 lg:grid-cols-5"
                }`}>
                  <div>
                    <Label>Total Spoiled Bags</Label>
                    <Input
                      value={row.totalSpoiledBags}
                      onChange={(e) => {
                        const updated = [...bardanaDeductionData];
                        updated[index].totalSpoiledBags = e.target.value;
                        setBardanaDeductionData(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Bag Type</Label>
                    <Select
                      value={row.bagType}
                      onValueChange={(value) => {
                        const updated = [...bardanaDeductionData];
                        updated[index].bagType = value;
                        setBardanaDeductionData(updated);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Jute">Jute</SelectItem>
                        <SelectItem value="Plastic">Plastic</SelectItem>
                        <SelectItem value="Paper">Paper</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Input (Number of spoiled bags)</Label>
                    <Input
                      value={row.input}
                      onChange={(e) => {
                        const updated = [...bardanaDeductionData];
                        updated[index].input = e.target.value;
                        setBardanaDeductionData(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Remark</Label>
                    <Input
                      value={row.remark}
                      onChange={(e) => {
                        const updated = [...bardanaDeductionData];
                        updated[index].remark = e.target.value;
                        setBardanaDeductionData(updated);
                      }}
                    />
                  </div>
                  {userRole === "admin" && (
                    <div>
                      <Label>% Deductions</Label>
                      <Input
                        value={row.deduction}
                        onChange={(e) => {
                          const updated = [...bardanaDeductionData];
                          updated[index].deduction = e.target.value;
                          setBardanaDeductionData(updated);
                        }}
                      />
                    </div>
                  )}
                  <div className="flex justify-center">
                    {bardanaDeductionData.length > 1 && userRole === "admin" && (
                      <Button variant="destructive" size="sm" onClick={() => removeBardanaDeductionRow(index)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* New: Remark Section */}
          <TabsContent value="remark" className="space-y-4">
            <h3 className="text-lg font-semibold">Remark Section</h3>
            <div className="flex justify-end mb-4">
              <Button size="sm" onClick={addRemarkRow}>
                <Plus className="h-4 w-4 mr-2" />
                Add Row
              </Button>
            </div>
            <div className="space-y-4">
              {remarkRows.map((row, index) => (
                <div key={index} className={`grid gap-4 items-end ${
                  userRole === "admin" 
                    ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-4" 
                    : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                }`}>
                  <div>
                    <Label htmlFor={`remarkBags-${index}`}>Number of Bags</Label>
                    <Input
                      id={`remarkBags-${index}`}
                      value={row.numberOfBags}
                      onChange={(e) => {
                        const updated = [...remarkRows];
                        updated[index].numberOfBags = e.target.value;
                        setRemarkRows(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor={`remarkText-${index}`}>Remark</Label>
                    <Input
                      id={`remarkText-${index}`}
                      value={row.remark}
                      onChange={(e) => {
                        const updated = [...remarkRows];
                        updated[index].remark = e.target.value;
                        setRemarkRows(updated);
                      }}
                    />
                  </div>
                  {userRole === "admin" && (
                    <div>
                      <Label htmlFor={`remarkDeduction-${index}`}>% Deductions</Label>
                      <Input
                        id={`remarkDeduction-${index}`}
                        value={row.deduction}
                        onChange={(e) => {
                          const updated = [...remarkRows];
                          updated[index].deduction = e.target.value;
                          setRemarkRows(updated);
                        }}
                      />
                    </div>
                  )}
                  <div className="flex justify-center">
                    {remarkRows.length > 1 && (
                      <Button variant="destructive" size="sm" onClick={() => removeRemarkRow(index)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button onClick={handleSave} className="w-full sm:w-auto">
            Save QA Data
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}