import React, { useState } from 'react';
import { 
  useGetBrokersQuery, 
  useUpdateBrokerMutation, 
  useDeleteBrokerMutation 
} from '../store/api';
import { BrokerListItem, UpdateBrokerRequest } from '../store/api/types';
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
  CheckCircle,
  XCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

const BrokerManagement: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingBroker, setEditingBroker] = useState<BrokerListItem | null>(null);
  const [deletingBroker, setDeletingBroker] = useState<BrokerListItem | null>(null);
  const [editFormData, setEditFormData] = useState<UpdateBrokerRequest>({
    name: '',
    cd1_percentage: 0,
    dalali_factor: 6.00,
    bank_commission_factor: 0.175
  });

  // API hooks
  const { 
    data: brokersData, 
    isLoading, 
    error, 
    refetch 
  } = useGetBrokersQuery({ page: currentPage });

  const [updateBroker, { isLoading: isUpdating }] = useUpdateBrokerMutation();
  const [deleteBroker, { isLoading: isDeleting }] = useDeleteBrokerMutation();

  // Filter brokers based on search term
  const filteredBrokers = brokersData?.results?.filter(broker =>
    broker.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    broker.user_email.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Handle edit dialog open
  const handleEditOpen = (broker: BrokerListItem) => {
    setEditingBroker(broker);
    setEditFormData({
      name: broker.name,
      cd1_percentage: broker.cd1_percentage,
      dalali_factor: broker.dalali_factor,
      bank_commission_factor: broker.bank_commission_factor
    });
  };

  // Handle edit form submission
  const handleEditSubmit = async () => {
    if (!editingBroker) return;

    try {
      await updateBroker({
        brokerId: editingBroker.broker_id,
        data: editFormData
      }).unwrap();

      toast.success('Broker updated successfully');
      setEditingBroker(null);
      setEditFormData({ name: '', cd1_percentage: 0, dalali_factor: 6.00, bank_commission_factor: 0.175 });
    } catch (error) {

      toast.error('Failed to update broker');
    }
  };

  // Handle delete confirmation
  const handleDeleteConfirm = async () => {
    if (!deletingBroker) return;

    try {
      await deleteBroker(deletingBroker.broker_id).unwrap();
      toast.success('Broker deleted successfully');
      setDeletingBroker(null);
    } catch (error) {

      toast.error('Failed to delete broker');
    }
  };

  // Handle page change
  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  // Handle refresh
  const handleRefresh = () => {
    refetch();
    toast.success('Broker list refreshed');
  };

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2 text-red-600">
              <XCircle className="h-5 w-5" />
              <p>Error loading brokers. Please try again.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Broker Management</h1>
          <p className="text-gray-600 mt-2">
            Manage broker accounts, CD1 percentages, dalali factors, and bank commission factors
          </p>
        </div>
        <Button onClick={handleRefresh} disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search brokers by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Brokers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Brokers</CardTitle>
          <CardDescription>
            {brokersData?.count || 0} total brokers
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
              <span className="ml-2 text-gray-600">Loading brokers...</span>
            </div>
          ) : filteredBrokers.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No brokers found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>CD1 Percentage</TableHead>
                    <TableHead>Dalali Factor</TableHead>
                    <TableHead>Bank Commission</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBrokers.map((broker) => (
                    <TableRow key={broker.broker_id}>
                      <TableCell className="font-medium">
                        {broker.name}
                      </TableCell>
                      <TableCell>{broker.user_email}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {broker.cd1_percentage}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {broker.dalali_factor}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {broker.bank_commission_factor}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(new Date(broker.created_at), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {/* Edit Dialog */}
                          <Dialog open={editingBroker?.broker_id === broker.broker_id} onOpenChange={(open) => {
                            if (!open) {
                              setEditingBroker(null);
                              setEditFormData({ name: '', cd1_percentage: 0, dalali_factor: 6.00, bank_commission_factor: 0.175 });
                            }
                          }}>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditOpen(broker)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Edit Broker</DialogTitle>
                                <DialogDescription>
                                  Update broker information, CD1 percentage, and dalali factor.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <Label htmlFor="name">Name</Label>
                                  <Input
                                    id="name"
                                    value={editFormData.name}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      name: e.target.value
                                    })}
                                    placeholder="Broker name"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="cd1_percentage">CD1 Percentage</Label>
                                  <Input
                                    id="cd1_percentage"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    value={editFormData.cd1_percentage}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      cd1_percentage: parseFloat(e.target.value) || 0
                                    })}
                                    placeholder="0.00"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="dalali_factor">Dalali Factor</Label>
                                  <Input
                                    id="dalali_factor"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={editFormData.dalali_factor}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      dalali_factor: parseFloat(e.target.value) || 0
                                    })}
                                    placeholder="6.00"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="bank_commission_factor">Bank Commission Factor</Label>
                                  <Input
                                    id="bank_commission_factor"
                                    type="number"
                                    step="0.001"
                                    min="0"
                                    value={editFormData.bank_commission_factor}
                                    onChange={(e) => setEditFormData({
                                      ...editFormData,
                                      bank_commission_factor: parseFloat(e.target.value) || 0
                                    })}
                                    placeholder="0.175"
                                  />
                                </div>
                              </div>
                              <DialogFooter>
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setEditingBroker(null);
                                    setEditFormData({ name: '', cd1_percentage: 0, dalali_factor: 6.00, bank_commission_factor: 0.175 });
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  onClick={handleEditSubmit}
                                  disabled={isUpdating}
                                >
                                  {isUpdating ? 'Updating...' : 'Update Broker'}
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
                                onClick={() => setDeletingBroker(broker)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Broker</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete broker "{broker.name}"? 
                                  This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel onClick={() => setDeletingBroker(null)}>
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
      {brokersData && brokersData.count > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Showing {((currentPage - 1) * 10) + 1} to {Math.min(currentPage * 10, brokersData.count)} of {brokersData.count} brokers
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
                  disabled={currentPage * 10 >= brokersData.count}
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

export default BrokerManagement;
