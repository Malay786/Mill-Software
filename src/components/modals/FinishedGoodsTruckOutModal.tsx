import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useState, useEffect, useMemo } from "react";
import { Scan, Wifi, WifiOff, Upload, CheckCircle2, AlertCircle, ChevronsUpDown, Check } from "lucide-react";
import { useCompleteTruckOutMutation, useGetPartiesDropdownQuery, FinishedGoodsEntry } from "@/store/api";
import { useToast } from "@/hooks/use-toast-redux";
import { weighbridgeService, type WeightReading } from "@/services/weighbridgeService";
import { SerialPortSelectionDialog } from "./SerialPortSelectionDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { ScannerInput } from "@/components/ScannerInput";

interface FinishedGoodsTruckOutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: FinishedGoodsEntry | null;
  onTruckOutComplete: () => void;
}

// Bag weight constants (in kg) - matching backend model
const BAG_50KG_EMPTY_WEIGHT = 0.080; // 80gm = 0.080kg
const BAG_30KG_EMPTY_WEIGHT = 0.070; // 70gm = 0.070kg
const BAG_20KG_EMPTY_WEIGHT = 0.060; // 60gm = 0.060kg

export function FinishedGoodsTruckOutModal({ open, onOpenChange, entry, onTruckOutComplete }: FinishedGoodsTruckOutModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  
  // Step 1 state
  const [loadedWeight, setLoadedWeight] = useState<string>("");
  const [partyId, setPartyId] = useState<string>("");
  const [billWeight, setBillWeight] = useState<string>("");
  const [totalBags, setTotalBags] = useState<string>("");
  const [bag50kgCount, setBag50kgCount] = useState<string>("0");
  const [bag30kgCount, setBag30kgCount] = useState<string>("0");
  const [bag20kgCount, setBag20kgCount] = useState<string>("0");
  
  // Party search state
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isPartyPopoverOpen, setIsPartyPopoverOpen] = useState<boolean>(false);
  
  // Step 2 state
  const [billImage, setBillImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessingBillImage, setIsProcessingBillImage] = useState(false);
  const [biltiImage, setBiltiImage] = useState<File | null>(null);
  const [biltiImagePreview, setBiltiImagePreview] = useState<string | null>(null);
  const [isProcessingBiltiImage, setIsProcessingBiltiImage] = useState(false);
  
  // Weight bridge scanning states
  const [weighbridgeConnected, setWeighbridgeConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [showPortDialog, setShowPortDialog] = useState(false);
  const [liveWeight, setLiveWeight] = useState<WeightReading | null>(null);
  
  // Error state
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const { show } = useToast();
  const [completeTruckOut, { isLoading: isSubmitting }] = useCompleteTruckOutMutation();
  const { data: partiesData, isLoading: partiesLoading } = useGetPartiesDropdownQuery();
  
  const parties = partiesData?.data || [];

  // Filtered parties based on search query
  const filteredParties = useMemo(() => {
    if (!searchQuery.trim()) return parties;
    const query = searchQuery.toLowerCase();
    return parties.filter(party =>
      party.particulars.toLowerCase().includes(query)
    );
  }, [parties, searchQuery]);

  // Get selected party details for display
  const selectedParty = useMemo(() => {
    return parties.find(p => p.party_id === partyId);
  }, [parties, partyId]);

  // Monitor weighbridge connection
  useEffect(() => {
    if (!open) return;
    
    const checkConnection = () => {
      setWeighbridgeConnected(weighbridgeService.getConnectionStatus());
    };

    checkConnection();
    const interval = setInterval(checkConnection, 2000);
    return () => clearInterval(interval);
  }, [open]);

  // Real-time weight monitoring
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (weighbridgeConnected) {
      interval = setInterval(() => {
        const currentReading = weighbridgeService.getLastReading();
        if (currentReading) {
          setLiveWeight(currentReading);
        }
      }, 200);
    } else {
      setLiveWeight(null);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [weighbridgeConnected]);

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setStep(1);
      setLoadedWeight("");
      setPartyId("");
      setBillWeight("");
      setTotalBags("");
      setBag50kgCount("0");
      setBag30kgCount("0");
      setBag20kgCount("0");
      setBillImage(null);
      setImagePreview(null);
      setIsProcessingBillImage(false);
      setBiltiImage(null);
      setBiltiImagePreview(null);
      setIsProcessingBiltiImage(false);
      setErrors({});
      setLiveWeight(null);
      setSearchQuery("");
      setIsPartyPopoverOpen(false);
    }
  }, [open]);

  // Auto-calculate total bags
  useEffect(() => {
    const count50 = parseInt(bag50kgCount) || 0;
    const count30 = parseInt(bag30kgCount) || 0;
    const count20 = parseInt(bag20kgCount) || 0;
    const total = count50 + count30 + count20;
    setTotalBags(total.toString());
  }, [bag50kgCount, bag30kgCount, bag20kgCount]);

  // Calculate empty bags weight
  const emptyBagsWeight = useMemo(() => {
    const count50 = parseInt(bag50kgCount) || 0;
    const count30 = parseInt(bag30kgCount) || 0;
    const count20 = parseInt(bag20kgCount) || 0;
    return (count50 * BAG_50KG_EMPTY_WEIGHT) + 
           (count30 * BAG_30KG_EMPTY_WEIGHT) + 
           (count20 * BAG_20KG_EMPTY_WEIGHT);
  }, [bag50kgCount, bag30kgCount, bag20kgCount]);

  // Calculate net weight = Loaded Weight - Empty Truck Weight - Empty Bags Weight
  const netWeight = useMemo(() => {
    const loaded = parseFloat(loadedWeight) || 0;
    const emptyTruck = entry?.empty_truck_weight || 0;
    if (loaded > 0 && emptyTruck > 0) {
      return loaded - emptyTruck - emptyBagsWeight;
    }
    return null;
  }, [loadedWeight, entry?.empty_truck_weight, emptyBagsWeight]);

  // Calculate variance = Net Weight - Bill Weight
  const variance = useMemo(() => {
    const bill = parseFloat(billWeight) || 0;
    if (netWeight !== null && bill > 0) {
      return netWeight - bill;
    }
    return null;
  }, [netWeight, billWeight]);

  const handleConnectWeighbridge = async () => {
    if (!weighbridgeService.isSupported()) {
      show({
        title: "Not Supported",
        description: "Web Serial API is not supported in this browser. Please use Chrome, Edge, or Opera.",
        variant: "destructive",
      });
      return;
    }

    setIsConnecting(true);
    setShowPortDialog(true);
  };

  const handlePortSelected = async (port: SerialPort) => {
    setShowPortDialog(false);
    
    try {
      await weighbridgeService.connect(port);
      setWeighbridgeConnected(true);
      setIsConnecting(false);
      
      show({
        title: "Connected",
        description: "Successfully connected to weighbridge",
        variant: "success",
      });
    } catch (error: any) {
      setIsConnecting(false);
      show({
        title: "Connection Failed",
        description: error.message || "Failed to connect to weighbridge",
        variant: "destructive",
      });
    }
  };

  const handleDisconnectWeighbridge = async () => {
    try {
      await weighbridgeService.disconnect();
      setWeighbridgeConnected(false);
      setLiveWeight(null);
      show({
        title: "Disconnected",
        description: "Weighbridge disconnected successfully",
        variant: "default",
      });
    } catch (error: any) {
      show({
        title: "Disconnect Failed",
        description: error.message || "Failed to disconnect from weighbridge",
        variant: "destructive",
      });
    }
  };

  const handleScanWeight = async () => {
    if (!weighbridgeConnected) {
      show({
        title: "Not Connected",
        description: "Please connect to the weighbridge first",
        variant: "destructive",
      });
      return;
    }

    setIsScanning(true);

    try {
      const weight = await weighbridgeService.getStableWeight();
      
      if (weight && weight.stable) {
        setLoadedWeight(weight.weight.toFixed(2));
        show({
          title: "Weight Scanned",
          description: `Loaded weight: ${weight.weight.toFixed(2)} ${weight.unit}`,
          variant: "success",
        });
      } else {
        show({
          title: "Unstable Weight",
          description: "Please wait for the weight to stabilize and try again",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      show({
        title: "Scan Failed",
        description: error.message || "Failed to read weight from weighbridge",
        variant: "destructive",
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleSelectParty = (selectedPartyId: string) => {
    setPartyId(selectedPartyId);
    setIsPartyPopoverOpen(false);
    setSearchQuery(""); // Clear search after selection
    
    // Clear validation error if exists
    if (errors.partyId) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.partyId;
        return newErrors;
      });
    }
  };

  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!loadedWeight || parseFloat(loadedWeight) <= 0) {
      newErrors.loadedWeight = "Loaded weight is required and must be greater than 0";
    } else if (entry && parseFloat(loadedWeight) <= entry.empty_truck_weight) {
      newErrors.loadedWeight = `Loaded weight must be greater than empty truck weight (${entry.empty_truck_weight} kg)`;
    }
    
    if (!partyId) {
      newErrors.partyId = "Party is required";
    }
    
    if (!billWeight || parseFloat(billWeight) <= 0) {
      newErrors.billWeight = "Bill weight is required and must be greater than 0";
    }
    
    const total = parseInt(totalBags) || 0;
    if (total <= 0) {
      newErrors.totalBags = "Total bags must be greater than 0";
    }
    
    const count50 = parseInt(bag50kgCount) || 0;
    const count30 = parseInt(bag30kgCount) || 0;
    const count20 = parseInt(bag20kgCount) || 0;
    const calculatedTotal = count50 + count30 + count20;
    
    if (total !== calculatedTotal) {
      newErrors.totalBags = `Total bags (${total}) must equal sum of individual counts (${calculatedTotal})`;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleBack = () => {
    setStep(1);
    setErrors({});
  };

  const handleBillImageCaptured = (file: File) => {
    setIsProcessingBillImage(true);
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      show({
        title: "Invalid File Type",
        description: "Please upload a JPG, PNG, or PDF file",
        variant: "destructive",
      });
      setIsProcessingBillImage(false);
      return;
    }
    
    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      show({
        title: "File Too Large",
        description: "File size must be less than 10MB",
        variant: "destructive",
      });
      setIsProcessingBillImage(false);
      return;
    }
    
    setBillImage(file);
    
    // Create preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        setIsProcessingBillImage(false);
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
      setIsProcessingBillImage(false);
    }
  };

  const handleBiltiImageCaptured = (file: File) => {
    setIsProcessingBiltiImage(true);
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      show({
        title: "Invalid File Type",
        description: "Please upload a JPG, PNG, or PDF file",
        variant: "destructive",
      });
      setIsProcessingBiltiImage(false);
      return;
    }
    
    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      show({
        title: "File Too Large",
        description: "File size must be less than 10MB",
        variant: "destructive",
      });
      setIsProcessingBiltiImage(false);
      return;
    }
    
    setBiltiImage(file);
    
    // Create preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBiltiImagePreview(reader.result as string);
        setIsProcessingBiltiImage(false);
      };
      reader.readAsDataURL(file);
    } else {
      setBiltiImagePreview(null);
      setIsProcessingBiltiImage(false);
    }
  };

  const handleSubmit = async () => {
    if (!billImage) {
      show({
        title: "Bill Image Required",
        description: "Please upload a bill image",
        variant: "destructive",
      });
      return;
    }
    
    if (!entry) return;

    try {
      const result = await completeTruckOut({
        entry_id: entry.entry_id,
        loaded_weight: parseFloat(loadedWeight),
        party: partyId,
        bill_weight: parseFloat(billWeight),
        total_bags: parseInt(totalBags),
        bag_50kg_count: parseInt(bag50kgCount) || 0,
        bag_30kg_count: parseInt(bag30kgCount) || 0,
        bag_20kg_count: parseInt(bag20kgCount) || 0,
        bill_image: billImage,
        bilti_image: biltiImage || null,
      }).unwrap();

      if (result.success) {
        show({
          title: "Success",
          description: result.message || "Truck marked as out successfully",
          variant: "success",
        });
        onTruckOutComplete();
        onOpenChange(false);
      } else {
        // Handle backend error response format
        const errorMsg = result.error || result.message || "Failed to mark truck as out";
        show({
          title: "Error",
          description: typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg),
          variant: "destructive",
        });
        return;
      }
    } catch (error: any) {
      console.error("Error completing truck out:", error);
      
      // Extract backend errors into a readable string
      const data = error?.data;
      let errorMessage = 'Failed to complete truck out. Please try again.';
      let errorTitle = 'Error';

      if (data) {
        // Check for success: false format from backend
        if (data.success === false && data.error) {
          errorMessage = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
        }
        // Check for Django REST framework validation errors (direct field errors)
        // Format: { "field_name": ["error message"], ... }
        else if (typeof data === 'object' && !data.detail && !data.message && !data.error && data.success !== false) {
          try {
            const parts: string[] = [];
            Object.entries(data).forEach(([key, val]) => {
              if (Array.isArray(val)) {
                const msgs = val.join(', ');
                // Format field name nicely (e.g., "loaded_weight" -> "Loaded Weight")
                const fieldName = key.split('_').map(word => 
                  word.charAt(0).toUpperCase() + word.slice(1)
                ).join(' ');
                parts.push(`${fieldName}: ${msgs}`);
              } else if (typeof val === 'string') {
                const fieldName = key.split('_').map(word => 
                  word.charAt(0).toUpperCase() + word.slice(1)
                ).join(' ');
                parts.push(`${fieldName}: ${val}`);
              }
            });
            if (parts.length > 0) {
              errorMessage = parts.join(' | ');
              errorTitle = 'Validation Error';
            }
          } catch (e) {
            console.error('Error parsing field errors:', e);
          }
        }
        // Check for nested error structure: { error: { message: "...", details: {...} } }
        else if (data?.error?.details) {
          const details = data.error.details;
          const errorMessages: string[] = [];
          
          Object.entries(details).forEach(([field, messages]) => {
            if (Array.isArray(messages)) {
              errorMessages.push(...messages);
            } else if (typeof messages === 'string') {
              errorMessages.push(messages);
            }
          });
          
          if (errorMessages.length > 0) {
            errorMessage = errorMessages.join(', ');
            errorTitle = 'Validation Error';
          } else if (data.error?.message) {
            errorMessage = data.error.message;
          }
        }
        // Check for error.message
        else if (data?.error?.message) {
          errorMessage = data.error.message;
        }
        // Check for direct error string
        else if (typeof data?.error === 'string') {
          errorMessage = data.error;
        }
        // Check for detail (DRF standard)
        else if (typeof data?.detail === 'string') {
          errorMessage = data.detail;
        }
        // Check for message
        else if (typeof data?.message === 'string') {
          errorMessage = data.message;
        }
      } 
      // Check for error.message (generic Error object)
      else if (error?.message) {
        errorMessage = error.message;
      }
      // Handle HTTP status codes
      else if (error?.status) {
        if (error.status === 401) {
          errorMessage = 'Unauthorized - please login again';
        } else if (error.status === 403) {
          errorMessage = 'Forbidden - you do not have permission';
        } else if (error.status === 404) {
          errorMessage = 'Entry not found';
        } else if (error.status === 400) {
          errorMessage = 'Invalid request - please check your input';
        } else if (error.status >= 500) {
          errorMessage = 'Server error - please try again later';
        }
      }

      show({
        title: errorTitle,
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  if (!entry) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Truck Out - {entry.vehicle_no} (Step {step} of 2)
            </DialogTitle>
          </DialogHeader>

          {step === 1 && (
            <div className="space-y-4">
              {/* Weighbridge Connection Status */}
              <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/50">
                <div className="flex items-center gap-2">
                  {weighbridgeConnected ? (
                    <Wifi className="h-5 w-5 text-green-500" />
                  ) : (
                    <WifiOff className="h-5 w-5 text-gray-400" />
                  )}
                  <span className="text-sm font-medium">
                    Weighbridge: {weighbridgeConnected ? "Connected" : "Not Connected"}
                  </span>
                </div>
                {!weighbridgeConnected ? (
                  <Button
                    onClick={handleConnectWeighbridge}
                    disabled={isConnecting}
                    size="sm"
                  >
                    {isConnecting ? "Connecting..." : "Connect"}
                  </Button>
                ) : (
                  <Button
                    onClick={handleDisconnectWeighbridge}
                    variant="outline"
                    size="sm"
                  >
                    Disconnect
                  </Button>
                )}
              </div>

              {/* Live Weight Display */}
              {liveWeight && (
                <Alert>
                  <AlertDescription className="flex items-center justify-between">
                    <div>
                      <span className="font-semibold">Live Weight: </span>
                      <span className="text-lg">{liveWeight.weight.toFixed(2)} {liveWeight.unit}</span>
                      {liveWeight.stable && (
                        <span className="ml-2 text-xs text-green-600 font-medium">STABLE</span>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* Loaded Weight */}
              <div>
                <Label htmlFor="loadedWeight">Loaded Weight (kg) *</Label>
                <div className="flex gap-2">
                  <Input
                    id="loadedWeight"
                    type="number"
                    step="0.01"
                    value={loadedWeight}
                    onChange={(e) => setLoadedWeight(e.target.value)}
                    placeholder="Enter loaded weight"
                    className={errors.loadedWeight ? "border-destructive" : ""}
                  />
                  <Button
                    onClick={handleScanWeight}
                    disabled={!weighbridgeConnected || isScanning}
                    type="button"
                  >
                    <Scan className="h-4 w-4 mr-2" />
                    {isScanning ? "Scanning..." : "Scan"}
                  </Button>
                </div>
                {errors.loadedWeight && (
                  <p className="text-sm text-destructive mt-1">{errors.loadedWeight}</p>
                )}
                <p className="text-sm text-muted-foreground mt-1">
                  Empty Truck Weight: {entry.empty_truck_weight} kg
                </p>
              </div>

              {/* Party Name Searchable Dropdown */}
              <div>
                <Label htmlFor="party">Party Name *</Label>
                <Popover open={isPartyPopoverOpen} onOpenChange={setIsPartyPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={isPartyPopoverOpen}
                      aria-label="Select party"
                      className={cn(
                        "w-full justify-between",
                        !partyId && "text-muted-foreground",
                        errors.partyId && "border-destructive"
                      )}
                      disabled={partiesLoading}
                    >
                      {partiesLoading ? (
                        "Loading parties..."
                      ) : selectedParty ? (
                        selectedParty.particulars
                      ) : (
                        "Select party"
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder="Search parties..."
                        value={searchQuery}
                        onValueChange={setSearchQuery}
                      />
                      <CommandList>
                        <CommandEmpty>
                          {partiesLoading ? "Loading..." : "No parties found"}
                        </CommandEmpty>
                        <CommandGroup>
                          {filteredParties.map((party) => (
                            <CommandItem
                              key={party.party_id}
                              value={party.party_id}
                              onSelect={() => handleSelectParty(party.party_id)}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  partyId === party.party_id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {party.particulars}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {errors.partyId && (
                  <p className="text-sm text-destructive mt-1">{errors.partyId}</p>
                )}
              </div>

              {/* Bill Weight */}
              <div>
                <Label htmlFor="billWeight">Bill Weight (kg) *</Label>
                <Input
                  id="billWeight"
                  type="number"
                  step="0.01"
                  value={billWeight}
                  onChange={(e) => setBillWeight(e.target.value)}
                  placeholder="Enter bill weight"
                  className={errors.billWeight ? "border-destructive" : ""}
                />
                {errors.billWeight && (
                  <p className="text-sm text-destructive mt-1">{errors.billWeight}</p>
                )}
              </div>

              {/* Bag Counts */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="bag50kg">50kg Bags</Label>
                  <Input
                    id="bag50kg"
                    type="number"
                    min="0"
                    value={bag50kgCount}
                    onChange={(e) => setBag50kgCount(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="bag30kg">30kg Bags</Label>
                  <Input
                    id="bag30kg"
                    type="number"
                    min="0"
                    value={bag30kgCount}
                    onChange={(e) => setBag30kgCount(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="bag20kg">20kg Bags</Label>
                  <Input
                    id="bag20kg"
                    type="number"
                    min="0"
                    value={bag20kgCount}
                    onChange={(e) => setBag20kgCount(e.target.value)}
                  />
                </div>
              </div>

              {/* Net Weight (Auto-calculated) */}
              <div>
                <Label htmlFor="netWeight">Net Weight (kg)</Label>
                <Input
                  id="netWeight"
                  type="text"
                  value={netWeight !== null ? netWeight.toFixed(2) : ""}
                  readOnly
                  className="bg-muted"
                  placeholder="Auto-calculated"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Net Weight = Loaded Weight - Empty Truck Weight - Empty Bags Weight
                </p>
              </div>

              {/* Variance (Auto-calculated) */}
              <div>
                <Label htmlFor="variance">Variance (kg)</Label>
                <Input
                  id="variance"
                  type="text"
                  value={variance !== null ? variance.toFixed(2) : ""}
                  readOnly
                  className={`bg-muted ${variance !== null && variance < 0 ? "text-destructive" : ""}`}
                  placeholder="Auto-calculated"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Variance = Net Weight - Bill Weight
                </p>
              </div>

              {/* Total Bags */}
              <div>
                <Label htmlFor="totalBags">Total Bags *</Label>
                <Input
                  id="totalBags"
                  type="number"
                  value={totalBags}
                  readOnly
                  className="bg-muted"
                />
                {errors.totalBags && (
                  <p className="text-sm text-destructive mt-1">{errors.totalBags}</p>
                )}
                <p className="text-sm text-muted-foreground mt-1">
                  Auto-calculated from bag counts below
                </p>
              </div>

              
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              {/* Summary */}
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-1 mt-2">
                    <p><strong>Vehicle:</strong> {entry.vehicle_no}</p>
                    <p><strong>Loaded Weight:</strong> {loadedWeight} kg</p>
                    <p><strong>Party:</strong> {parties.find(p => p.party_id === partyId)?.particulars}</p>
                    <p><strong>Bill Weight:</strong> {billWeight} kg</p>
                    <p><strong>Total Bags:</strong> {totalBags}</p>
                    {netWeight !== null && (
                      <p><strong>Net Weight:</strong> {netWeight.toFixed(2)} kg</p>
                    )}
                    {variance !== null && (
                      <p>
                        <strong>Variance:</strong>{" "}
                        <span className={variance < 0 ? "text-destructive" : ""}>
                          {variance.toFixed(2)} kg
                        </span>
                      </p>
                    )}
                  </div>
                </AlertDescription>
              </Alert>

              {/* Bill Image Upload */}
              <div>
                <ScannerInput
                  onImageCaptured={handleBillImageCaptured}
                  isProcessing={isProcessingBillImage}
                  label="Upload Bill Image *"
                  acceptedFormats=".pdf,.jpg,.jpeg,.png"
                />
              </div>

              {/* Image Preview */}
              {imagePreview && (
                <div className="border rounded-lg p-4">
                  <p className="text-sm font-medium mb-2">Bill Preview:</p>
                  <img
                    src={imagePreview}
                    alt="Bill preview"
                    className="max-w-full max-h-64 object-contain mx-auto"
                  />
                </div>
              )}

              {/* PDF File Name Display */}
              {billImage && billImage.type === 'application/pdf' && (
                <Alert>
                  <Upload className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-medium">{billImage.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(billImage.size / 1024).toFixed(2)} KB
                    </p>
                  </AlertDescription>
                </Alert>
              )}

              {/* Bilti Image Upload */}
              <div>
                <ScannerInput
                  onImageCaptured={handleBiltiImageCaptured}
                  isProcessing={isProcessingBiltiImage}
                  label="Upload Bilti Image (Optional)"
                  acceptedFormats=".pdf,.jpg,.jpeg,.png"
                />
              </div>

              {/* Bilti Image Preview */}
              {biltiImagePreview && (
                <div className="border rounded-lg p-4">
                  <p className="text-sm font-medium mb-2">Bilti Preview:</p>
                  <img
                    src={biltiImagePreview}
                    alt="Bilti preview"
                    className="max-w-full max-h-64 object-contain mx-auto"
                  />
                </div>
              )}

              {/* Bilti PDF File Name Display */}
              {biltiImage && biltiImage.type === 'application/pdf' && (
                <Alert>
                  <Upload className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-medium">{biltiImage.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(biltiImage.size / 1024).toFixed(2)} KB
                    </p>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          <DialogFooter className="flex justify-between">
            {step === 1 ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button onClick={handleNext}>
                  Next
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={handleBack}
                  disabled={isSubmitting}
                >
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting || !billImage}
                >
                  {isSubmitting ? "Submitting..." : "Mark Truck OUT"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SerialPortSelectionDialog
        open={showPortDialog}
        onOpenChange={setShowPortDialog}
        onPortSelected={handlePortSelected}
      />
    </>
  );
}

