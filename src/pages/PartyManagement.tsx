import React, { useState } from 'react';
import { 
  useGetPartiesQuery, 
  useCreatePartyMutation,
  useUpdatePartyMutation, 
  useDeletePartyMutation 
} from '../store/api';
import { Party, CreatePartyRequest } from '../store/api/partyApi';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '../components/ui/dialog';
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
} from '../components/ui/alert-dialog';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import {
  Edit,
  Trash2,
  Plus,
  Search,
  RefreshCw,
  AlertCircle,
  XCircle,
  Download
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

const PartyManagement: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState<Party | null>(null);
  const [deletingParty, setDeletingParty] = useState<Party | null>(null);
  const [isFetchingGST, setIsFetchingGST] = useState(false);
  const [isFetchingGSTEdit, setIsFetchingGSTEdit] = useState(false);
  const [gstStatus, setGstStatus] = useState<string>('');
  const [gstStatusEdit, setGstStatusEdit] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);
  
  const [createFormData, setCreateFormData] = useState<CreatePartyRequest>({
    particulars: '',
    gstin_uin: '',
    pan_it_no: '',
    address: '',
    state: '',
    country: '',
    registration_type: '',
  });

  const [editFormData, setEditFormData] = useState<Partial<CreatePartyRequest>>({
    particulars: '',
    gstin_uin: '',
    pan_it_no: '',
    address: '',
    state: '',
    country: '',
    registration_type: '',
  });

  // API hooks
  const {
    data: partiesData,
    isLoading,
    error
  } = useGetPartiesQuery({ page: currentPage, search: searchTerm }, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });

  // Debug logging
  React.useEffect(() => {
    if (error) {
      console.error('Party API Error:', error);
    }
    if (partiesData) {
      console.log('Party API Data:', partiesData);
    }
  }, [error, partiesData]);

  const [createParty, { isLoading: isCreating }] = useCreatePartyMutation();
  const [updateParty, { isLoading: isUpdating }] = useUpdatePartyMutation();
  const [deleteParty, { isLoading: isDeleting }] = useDeletePartyMutation();

  // Map GST API dealer type to registration type
  const mapGSTDealerTypeToRegistrationType = (dealerType: string): string => {
    if (!dealerType) return '';
    
    const normalizedType = dealerType.toUpperCase().trim();
    
    // Map common GST dealer types to our registration types
    if (normalizedType.includes('REGULAR') || normalizedType === 'REGULAR') {
      return 'REGULAR';
    }
    if (normalizedType.includes('UNREGISTERED') || normalizedType.includes('CONSUMER')) {
      return 'UNREGISTERED_CONSUMER';
    }
    if (normalizedType.includes('ECOMMERCE') || normalizedType.includes('ECOMMERCE_OPERATOR')) {
      return 'ECOMMERCE_OPERATOR';
    }
    if (normalizedType.includes('COMPOSITION')) {
      return 'REGULAR'; // Composition dealers are typically regular
    }
    
    // Default to REGULAR if no match
    return 'REGULAR';
  };

  // Fetch all party details from GST API
  const fetchAddressFromGST = async (isEdit: boolean = false) => {
    const gstNo = isEdit 
      ? editFormData.gstin_uin?.trim() 
      : createFormData.gstin_uin?.trim();
    
    if (!gstNo) {
      toast.error('Please enter a GST number first');
      return;
    }

    // Basic GST number validation (15 characters)
    if (gstNo.length !== 15) {
      toast.error('GST number should be 15 characters');
      return;
    }

    if (isEdit) {
      setIsFetchingGSTEdit(true);
    } else {
      setIsFetchingGST(true);
    }
    
    try {
      const apiKey = import.meta.env.VITE_GST_API_KEY;
      const response = await fetch(`https://sheet.gstincheck.co.in/check/${apiKey}/${gstNo}`);
      const data = await response.json();

      if (data.flag && data.data) {
        const gstData = data.data;
        
        // Extract GST status
        const status = gstData.sts || '';
        
        // Check if GST is active
        const isActive = status.toLowerCase() === 'active';
        
        if (!isActive) {
          toast.error(`GST number is not active. Status: ${status || 'Unknown'}. Cannot proceed with party creation/update.`);
          if (isEdit) {
            setGstStatusEdit(status);
          } else {
            setGstStatus(status);
          }
          return;
        }
        
        // Extract all available fields from GST API
        const tradeName = gstData.tradeNam || gstData.lgnm || ''; // Trade name or Legal name
        // Address is in pradr.adr (principal address)
        const address = gstData.pradr?.adr || gstData.adr || ''; // Address from principal address or direct address
        // State is in pradr.addr.stcd (state code)
        const state = gstData.pradr?.addr?.stcd || gstData.stj?.split(',')[0]?.replace('State - ', '').trim() || ''; // State code or extract from jurisdiction
        const country = 'India'; // Default to India for Indian GST numbers
        // PAN number: if not in API response, extract from GST number (characters 2-12)
        let pan = gstData.pan || '';
        if (!pan && gstNo.length >= 12) {
          pan = gstNo.substring(2, 12); // Extract PAN from GST number
        }
        const dealerType = gstData.dty || '';
        const registrationType = mapGSTDealerTypeToRegistrationType(dealerType);
        
        // Update form data with all fetched details
        if (isEdit) {
          setEditFormData(prev => ({
            ...prev,
            particulars: tradeName || prev.particulars,
            address: address || prev.address,
            state: state || prev.state,
            country: country || prev.country || 'India',
            pan_it_no: pan || prev.pan_it_no,
            registration_type: registrationType || prev.registration_type,
          }));
          setGstStatusEdit('Active');
        } else {
          setCreateFormData(prev => ({
            ...prev,
            particulars: tradeName || prev.particulars,
            address: address || prev.address,
            state: state || prev.state,
            country: country || prev.country || 'India',
            pan_it_no: pan || prev.pan_it_no,
            registration_type: registrationType || prev.registration_type,
          }));
          setGstStatus('Active');
        }

        toast.success('Party details fetched successfully from GST');
      } else {
        toast.error(data.message || 'Invalid GST number or GST not found');
      }
    } catch (error) {
      console.error('Error fetching GST data:', error);
      toast.error('Failed to fetch GST data. Please try again.');
    } finally {
      if (isEdit) {
        setIsFetchingGSTEdit(false);
      } else {
        setIsFetchingGST(false);
      }
    }
  };

  // Reset create form
  const resetCreateForm = () => {
    setCreateFormData({
      particulars: '',
      gstin_uin: '',
      pan_it_no: '',
      address: '',
      state: '',
      country: '',
      registration_type: '',
    });
    setGstStatus('');
  };

  // Helper function to format field names for display
  const formatFieldName = (field: string): string => {
    const fieldMap: { [key: string]: string } = {
      'gstin_uin': 'GSTIN/UIN',
      'pan_it_no': 'PAN/IT No',
      'registration_type': 'Registration Type',
      'particulars': 'Party Name',
    };
    return fieldMap[field] || field.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  // Helper function to extract error messages from backend response
  const extractErrorMessage = (error: any): string => {
    // Check for field-specific validation errors
    if (error?.data?.error?.details) {
      const details = error.data.error.details;
      const errorMessages: string[] = [];
      
      // Extract all field errors
      Object.keys(details).forEach((field) => {
        const fieldErrors = details[field];
        const formattedFieldName = formatFieldName(field);
        
        if (Array.isArray(fieldErrors)) {
          fieldErrors.forEach((msg: string) => {
            errorMessages.push(`${formattedFieldName}: ${msg}`);
          });
        } else if (typeof fieldErrors === 'string') {
          errorMessages.push(`${formattedFieldName}: ${fieldErrors}`);
        }
      });
      
      if (errorMessages.length > 0) {
        return errorMessages.join('. ');
      }
    }
    
    // Check for general error message
    if (error?.data?.error?.message) {
      return error.data.error.message;
    }
    
    // Fallback to other possible error formats
    if (error?.data?.message) {
      return error.data.message;
    }
    
    if (error?.data?.detail) {
      return error.data.detail;
    }
    
    if (error?.message) {
      return error.message;
    }
    
    return 'Failed to create party';
  };

  // Handle create form submission
  const handleCreateSubmit = async () => {
    if (!createFormData.particulars.trim()) {
      toast.error('Party name (Particulars) is required');
      return;
    }

    // Validate GST status if GST number is provided
    if (createFormData.gstin_uin && createFormData.gstin_uin.trim()) {
      // If GST status is not set or not active, fetch and validate
      if (!gstStatus || gstStatus.toLowerCase() !== 'active') {
        toast.error('GST number must be active to create a party. Please fetch the registration type first to verify GST status.');
        return;
      }
    }

    try {
      await createParty(createFormData).unwrap();
      toast.success('Party created successfully');
      setIsCreateModalOpen(false);
      resetCreateForm();
    } catch (error: any) {
      const errorMessage = extractErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  // Handle edit dialog open
  const handleEditOpen = (party: Party) => {
    setEditingParty(party);
    setEditFormData({
      particulars: party.particulars,
      gstin_uin: party.gstin_uin || '',
      pan_it_no: party.pan_it_no || '',
      address: party.address || '',
      state: party.state || '',
      country: party.country || '',
      registration_type: party.registration_type || '',
    });
    setGstStatusEdit('');
  };

  // Handle edit form submission
  const handleEditSubmit = async () => {
    if (!editingParty) return;

    if (!editFormData.particulars?.trim()) {
      toast.error('Party name (Particulars) is required');
      return;
    }

    // Validate GST status if GST number is provided and has changed
    if (editFormData.gstin_uin && editFormData.gstin_uin.trim()) {
      // If GST number changed or status is not set, check if it's active
      const gstChanged = editFormData.gstin_uin !== editingParty.gstin_uin;
      if (gstChanged || !gstStatusEdit || gstStatusEdit.toLowerCase() !== 'active') {
        // If GST number changed, we need to validate it
        if (gstChanged) {
          toast.error('GST number has changed. Please fetch the registration type first to verify GST status.');
          return;
        }
        // If status is not active
        if (gstStatusEdit && gstStatusEdit.toLowerCase() !== 'active') {
          toast.error(`GST number is not active. Status: ${gstStatusEdit}. Cannot update party.`);
          return;
        }
      }
    }

    try {
      await updateParty({
        id: editingParty.party_id,
        data: editFormData
      }).unwrap();

      toast.success('Party updated successfully');
      setEditingParty(null);
      setEditFormData({
        particulars: '',
        gstin_uin: '',
        pan_it_no: '',
        address: '',
        state: '',
        country: '',
        registration_type: '',
      });
      setGstStatusEdit('');
    } catch (error: any) {
      const errorMessage = extractErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  // Handle delete confirmation
  const handleDeleteConfirm = async () => {
    if (!deletingParty) return;

    try {
      await deleteParty(deletingParty.party_id).unwrap();
      toast.success('Party deleted successfully');
      setDeletingParty(null);
    } catch (error: any) {
      const errorMessage = error?.data?.message || error?.data?.detail || 'Failed to delete party';
      toast.error(errorMessage);
    }
  };

  // Handle page change
  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  // Handle Excel export
  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        toast.error('Authentication required. Please login again.');
        return;
      }

      const response = await fetch(`${apiUrl}/parties/export-excel/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          toast.error('Authentication failed. Please login again.');
          return;
        }
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData?.message || errorData?.detail || 'Failed to export parties data';
        toast.error(errorMessage);
        return;
      }

      // Get the blob from the response
      const blob = await response.blob();
      
      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'parties_master_list.xlsx';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success('Parties data exported successfully');
    } catch (error: any) {
      console.error('Export error:', error);
      toast.error('Failed to export parties data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  if (error) {
    // Extract error message
    const errorMessage = (error as any)?.data?.message || 
                        (error as any)?.data?.detail || 
                        (error as any)?.data?.error || 
                        (error as any)?.message || 
                        'Error loading parties. Please try again.';
    
    return (
      <div className="container mx-auto p-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2 text-red-600">
              <XCircle className="h-5 w-5" />
              <div>
                <p className="font-semibold">Error loading parties</p>
                <p className="text-sm mt-1">{errorMessage}</p>
                <p className="text-xs mt-2 text-gray-500">Please check the console for more details.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const parties = partiesData?.data?.results || [];
  const totalCount = partiesData?.data?.count || 0;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Party Management</h1>
          <p className="text-gray-600 mt-2">
            Manage party information, GSTIN, PAN, and registration details
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExportExcel}
            disabled={isExporting}
          >
            {isExporting ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export to Excel
              </>
            )}
          </Button>
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create New Party
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Party</DialogTitle>
              <DialogDescription>
                Add a new party to the system.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="create-gstin">GSTIN/UIN</Label>
                <div className="flex gap-2">
                  <Input
                    id="create-gstin"
                    value={createFormData.gstin_uin}
                    onChange={(e) => {
                      setCreateFormData({
                        ...createFormData,
                        gstin_uin: e.target.value
                      });
                      // Reset GST status when GST number is manually changed
                      setGstStatus('');
                    }}
                    placeholder="Enter GST number"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fetchAddressFromGST(false)}
                    disabled={isFetchingGST || !createFormData.gstin_uin}
                  >
                    {isFetchingGST ? 'Fetching...' : 'Fetch Details'}
                  </Button>
                </div>
              </div>
              <div className="col-span-2">
                <Label htmlFor="create-particulars">
                  Particulars (Party Name) *
                  {gstStatus && (
                    <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                      gstStatus === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {gstStatus}
                    </span>
                  )}
                </Label>
                <Input
                  id="create-particulars"
                  value={createFormData.particulars}
                  onChange={(e) => setCreateFormData({
                    ...createFormData,
                    particulars: e.target.value
                  })}
                  placeholder="Party name (auto-filled from GST)"
                />
              </div>
              <div>
                <Label htmlFor="create-pan">PAN/IT No</Label>
                <Input
                  id="create-pan"
                  value={createFormData.pan_it_no}
                  onChange={(e) => setCreateFormData({
                    ...createFormData,
                    pan_it_no: e.target.value
                  })}
                  placeholder="PAN or IT number"
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="create-address">Address</Label>
                <Input
                  id="create-address"
                  value={createFormData.address}
                  onChange={(e) => setCreateFormData({
                    ...createFormData,
                    address: e.target.value
                  })}
                  placeholder="Address"
                />
              </div>
              <div>
                <Label htmlFor="create-state">State</Label>
                <Input
                  id="create-state"
                  value={createFormData.state}
                  onChange={(e) => setCreateFormData({
                    ...createFormData,
                    state: e.target.value
                  })}
                  placeholder="State"
                />
              </div>
              <div>
                <Label htmlFor="create-country">Country</Label>
                <Input
                  id="create-country"
                  value={createFormData.country}
                  onChange={(e) => setCreateFormData({
                    ...createFormData,
                    country: e.target.value
                  })}
                  placeholder="Country"
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="create-registration-type">Registration Type</Label>
                <Input
                  id="create-registration-type"
                  value={createFormData.registration_type}
                  onChange={(e) => setCreateFormData({
                    ...createFormData,
                    registration_type: e.target.value
                  })}
                  placeholder="Auto-filled from GST"
                  readOnly
                  className="bg-gray-50"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateModalOpen(false);
                  resetCreateForm();
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateSubmit}
                disabled={isCreating}
              >
                {isCreating ? 'Creating...' : 'Create Party'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search parties by name, GSTIN, or PAN..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Parties Table */}
      <Card>
        <CardHeader>
          <CardTitle>Parties</CardTitle>
          <CardDescription>
            {totalCount} total parties
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
              <span className="ml-2 text-gray-600">Loading parties...</span>
            </div>
          ) : parties.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No parties found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Particulars</TableHead>
                    <TableHead>GSTIN/UIN</TableHead>
                    <TableHead>PAN/IT No</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Registration Type</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parties.map((party) => (
                    <TableRow key={party.party_id}>
                      <TableCell className="font-medium">
                        {party.particulars}
                      </TableCell>
                      <TableCell>
                        {party.gstin_uin ? (
                          <Badge variant="secondary">{party.gstin_uin}</Badge>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {party.pan_it_no || <span className="text-gray-400">—</span>}
                      </TableCell>
                      <TableCell>
                        {party.state || <span className="text-gray-400">—</span>}
                      </TableCell>
                      <TableCell>
                        {party.country || <span className="text-gray-400">—</span>}
                      </TableCell>
                      <TableCell>
                        {party.registration_type ? (
                          <Badge variant="outline">{party.registration_type}</Badge>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {format(new Date(party.created_at), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {/* Edit Dialog */}
                          <Dialog open={editingParty?.party_id === party.party_id} onOpenChange={(open) => {
                            if (!open) {
                              setEditingParty(null);
                              setEditFormData({
                                particulars: '',
                                gstin_uin: '',
                                pan_it_no: '',
                                address: '',
                                state: '',
                                country: '',
                                registration_type: '',
                              });
                            }
                          }}>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditOpen(party)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Edit Party</DialogTitle>
                                <DialogDescription>
                                  Update party information.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                  <Label htmlFor="edit-gstin">GSTIN/UIN</Label>
                                  <div className="flex gap-2">
                                    <Input
                                      id="edit-gstin"
                                      value={editFormData.gstin_uin}
                                      onChange={(e) => {
                                        setEditFormData({
                                          ...editFormData,
                                          gstin_uin: e.target.value
                                        });
                                        // Reset GST status when GST number is manually changed
                                        setGstStatusEdit('');
                                      }}
                                      placeholder="Enter GST number"
                                      className="flex-1"
                                    />
                                    <Button
                                      type="button"
                                      variant="outline"
                                      onClick={() => fetchAddressFromGST(true)}
                                      disabled={isFetchingGSTEdit || !editFormData.gstin_uin}
                                    >
                                      {isFetchingGSTEdit ? 'Fetching...' : 'Fetch Details'}
                                    </Button>
                                  </div>
                                </div>
                                <div className="col-span-2">
                                  <Label htmlFor="edit-particulars">
                                    Particulars (Party Name) *
                                    {gstStatusEdit && (
                                      <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                                        gstStatusEdit === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                      }`}>
                                        {gstStatusEdit}
                                      </span>
                                    )}
                                  </Label>
                                  <Input
                                    id="edit-particulars"
                                    value={editFormData.particulars}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      particulars: e.target.value
                                    })}
                                    placeholder="Party name (auto-filled from GST)"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="edit-pan">PAN/IT No</Label>
                                  <Input
                                    id="edit-pan"
                                    value={editFormData.pan_it_no}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      pan_it_no: e.target.value
                                    })}
                                    placeholder="PAN or IT number"
                                  />
                                </div>
                                <div className="col-span-2">
                                  <Label htmlFor="edit-address">Address</Label>
                                  <Input
                                    id="edit-address"
                                    value={editFormData.address}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      address: e.target.value
                                    })}
                                    placeholder="Address"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="edit-state">State</Label>
                                  <Input
                                    id="edit-state"
                                    value={editFormData.state}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      state: e.target.value
                                    })}
                                    placeholder="State"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="edit-country">Country</Label>
                                  <Input
                                    id="edit-country"
                                    value={editFormData.country}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      country: e.target.value
                                    })}
                                    placeholder="Country"
                                  />
                                </div>
                                <div className="col-span-2">
                                  <Label htmlFor="edit-registration-type">Registration Type</Label>
                                  <Input
                                    id="edit-registration-type"
                                    value={editFormData.registration_type}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      registration_type: e.target.value
                                    })}
                                    placeholder="Auto-filled from GST"
                                    readOnly
                                    className="bg-gray-50"
                                  />
                                </div>
                              </div>
                              <DialogFooter>
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setEditingParty(null);
                                    setEditFormData({
                                      particulars: '',
                                      gstin_uin: '',
                                      pan_it_no: '',
                                      address: '',
                                      state: '',
                                      country: '',
                                      registration_type: '',
                                    });
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  onClick={handleEditSubmit}
                                  disabled={isUpdating}
                                >
                                  {isUpdating ? 'Updating...' : 'Update Party'}
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>

                          {/* Delete Dialog */}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setDeletingParty(party)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Party</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete party "{party.particulars}"? 
                                  This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel onClick={() => setDeletingParty(null)}>
                                  Cancel
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={handleDeleteConfirm}
                                  disabled={isDeleting}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  {isDeleting ? 'Deleting...' : 'Delete'}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {partiesData && totalCount > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Showing {((currentPage - 1) * 10) + 1} to {Math.min(currentPage * 10, totalCount)} of {totalCount} parties
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage * 10 >= totalCount}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default PartyManagement;

