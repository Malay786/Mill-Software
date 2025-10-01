import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Settings as SettingsIcon, Save, AlertCircle, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import { Navigate } from "react-router-dom";
import { 
  useGetDeductionConfigQuery, 
  useUpdateDeductionConfigMutation 
} from "@/store/api";

export default function Settings() {
  const { show } = useToast();
  const { user } = useAppSelector((state) => state.auth);
  
  const [labourFactor, setLabourFactor] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [originalValue, setOriginalValue] = useState<string>("");
  const [configId, setConfigId] = useState<string | undefined>(undefined);
  const [configExists, setConfigExists] = useState<boolean>(true);
  
  // Check if user is admin
  if (user?.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }
  
  // Fetch current deduction config
  const { 
    data: configData, 
    isLoading: isLoadingConfig, 
    error: configError,
    refetch: refetchConfig 
  } = useGetDeductionConfigQuery();
  
  // Update deduction config mutation
  const [updateConfig, { isLoading: isUpdating }] = useUpdateDeductionConfigMutation();
  
  // Set initial value when config data is loaded
  useEffect(() => {
    if (configData?.data) {
      const value = configData.data.labour_factor?.toString() || "6.00";
      setLabourFactor(value);
      setOriginalValue(value);
      setConfigId(configData.data.config_id);
      setConfigExists(configData.exists !== false);
      setHasChanges(false);
    }
  }, [configData]);
  
  // Track changes
  useEffect(() => {
    setHasChanges(labourFactor !== originalValue);
  }, [labourFactor, originalValue]);
  
  const handleLabourFactorChange = (value: string) => {
    // Allow empty string for clearing
    if (value === '') {
      setLabourFactor(value);
      return;
    }
    
    // Allow only numbers and decimal point
    const regex = /^\d*\.?\d{0,2}$/;
    if (regex.test(value)) {
      setLabourFactor(value);
    }
  };
  
  const validateLabourFactor = (): boolean => {
    const value = parseFloat(labourFactor);
    if (isNaN(value)) {
      show({
        title: "Invalid Input",
        description: "Labour factor must be a valid number",
        variant: "destructive"
      });
      return false;
    }
    
    if (value < 0) {
      show({
        title: "Invalid Input",
        description: "Labour factor cannot be negative",
        variant: "destructive"
      });
      return false;
    }
    
    if (value > 999.99) {
      show({
        title: "Invalid Input",
        description: "Labour factor cannot exceed 999.99",
        variant: "destructive"
      });
      return false;
    }
    
    return true;
  };
  
  const handleSave = async () => {
    if (!validateLabourFactor()) {
      return;
    }
    
    setIsSaving(true);
    
    try {
      const result = await updateConfig({
        labour_factor: parseFloat(labourFactor),
        config_id: configId
      }).unwrap();
      
      // The result from PATCH/POST will be the updated/created config object
      if (result) {
        const actionText = configExists ? "updated" : "created";
        show({
          title: "Success",
          description: `Labour factor ${actionText} successfully`,
          variant: "success"
        });
        
        // Update local state with the new values
        const newValue = result.labour_factor?.toString() || labourFactor;
        setOriginalValue(newValue);
        setLabourFactor(newValue);
        setConfigId(result.config_id);
        setConfigExists(true); // Now it exists
        setHasChanges(false);
        
        // Refetch to ensure we have the latest data
        refetchConfig();
      } else {
        throw new Error("Failed to update configuration");
      }
    } catch (error: any) {
      console.error("Error updating config:", error);

      // Extract backend errors into a readable string
      const data = error?.data;
      let description = 'Failed to update labour factor. Please try again.';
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
      } else if (error?.message) {
        description = error.message;
      }

      show({
        title: "Error",
        description,
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleReset = () => {
    setLabourFactor(originalValue);
    setHasChanges(false);
  };
  
  if (isLoadingConfig) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  if (configError) {
    return (
      <div className="p-6">
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            Failed to load configuration. Please try again later.
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2">
          <SettingsIcon className="h-6 w-6" />
          Admin Settings
        </h1>
        <p className="text-muted-foreground mt-1">
          Configure system-wide settings and parameters
        </p>
      </div>
      
      {/* No Config Alert */}
      {!configExists && !hasChanges && (
        <Alert className="mb-4 border-blue-200 bg-blue-50">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            No configuration found in database. Showing default values. Changes will create a new configuration.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Success Alert */}
      {!hasChanges && labourFactor === originalValue && originalValue !== "" && configExists && (
        <Alert className="mb-4 border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            All settings are saved and up to date.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Unsaved Changes Alert */}
      {hasChanges && (
        <Alert className="mb-4 border-yellow-200 bg-yellow-50">
          <AlertCircle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            You have unsaved changes. Don't forget to save before leaving this page.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Deduction Configuration Card */}
      <Card>
        <CardHeader>
          <CardTitle>Deduction Configuration</CardTitle>
          <CardDescription>
            Configure deduction parameters used in weight bridge calculations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Labour Factor Field */}
          <div className="space-y-2">
            <Label htmlFor="labour-factor">
              Labour Factor
              <span className="text-muted-foreground text-sm ml-2">
                (Multiplied with bill weight for labour deduction)
              </span>
            </Label>
            <div className="flex gap-2 items-start">
              <div className="flex-1 max-w-sm">
                <Input
                  id="labour-factor"
                  type="text"
                  value={labourFactor}
                  onChange={(e) => handleLabourFactorChange(e.target.value)}
                  placeholder="Enter labour factor (e.g., 6.00)"
                  className={hasChanges ? "border-yellow-400" : ""}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Current formula: Labour Deduction = Labour Factor × Bill Weight
                </p>
                {labourFactor && parseFloat(labourFactor) > 0 && (
                  <p className="text-xs text-green-600 mt-1">
                    Example: {labourFactor} × 100 qtl = {(parseFloat(labourFactor) * 100).toFixed(2)} ₹
                  </p>
                )}
              </div>
            </div>
          </div>
          
          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-blue-900 mb-2">How it works:</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• The labour factor is multiplied with the bill weight to calculate labour deduction</li>
              <li>• This value is applied to all new weight bridge entries</li>
              <li>• Existing entries will not be affected by changes</li>
              <li>• Default value is 6.00 if not configured</li>
            </ul>
          </div>
          
          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <Button
              onClick={handleSave}
              disabled={!hasChanges || isSaving || isUpdating}
              className="flex items-center gap-2"
            >
              {(isSaving || isUpdating) ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  {configExists ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {configExists ? "Save Changes" : "Create Configuration"}
                </>
              )}
            </Button>
            
            <Button
              variant="outline"
              onClick={handleReset}
              disabled={!hasChanges || isSaving || isUpdating}
            >
              Reset
            </Button>
            
            <div className="ml-auto text-sm text-muted-foreground flex items-center">
              {configData?.data?.updated_at && (
                <>
                  Last updated: {new Date(configData.data.updated_at).toLocaleString('en-IN')}
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Additional Settings Cards can be added here */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>More Settings</CardTitle>
          <CardDescription>
            Additional configuration options will be available here
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            More configuration options coming soon...
          </p>
        </CardContent>
      </Card>
    </div>
  );
}