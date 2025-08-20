import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateOrderModal } from "@/components/modals/CreateOrderModal";
import { Plus, Search, Filter, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useGetOrderItemsQuery } from "@/store/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";

interface OrderData {
  id: string;
  supplierName: string;
  expectedDeliveryDate: string;
  numberOfProducts: number;
  totalQuantity: number;
  totalValue: number;
  status: string;
  timestamp: string;
}

export default function AllOrders() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);
  const { show } = useToast();

  // RTK Query hook for order items
  const { data: orderItemsData, isLoading, error } = useGetOrderItemsQuery({ 
    page: currentPage, 
    search: searchQuery 
  });

  // Process order items data
  let orderItems: Array<{
    order_item_id: string;
    po_no: string;
    supplier_name: string;
    po_date: string;
    product_name: string;
    quantity: string;
    total_value: string;
    po_status: string;
    created_at: string;
  }> = [];
  let totalCount = 0;


  if (orderItemsData) {
    console.log('📋 AllOrders - Raw orderItemsData:', orderItemsData);
    
    if (orderItemsData.data && orderItemsData.data.results) {
      orderItems = orderItemsData.data.results || [];
      totalCount = orderItemsData.data.count || 0;
    }
  }

  console.log('📋 AllOrders - Processed orderItems:', orderItems);
  console.log('📋 AllOrders - Total count:', totalCount);

  const handleDownloadInvoice = async (poNo: string) => {
    try {
      // Validate PO number format (should be like PO-YYYY-XXXX)
      const poNumberPattern = /^PO-\d{4}-\d{4}$/;
      if (!poNumberPattern.test(poNo)) {
        show({
          title: "Error",
          description: `Invalid PO number format: ${poNo}. Expected format: PO-YYYY-XXXX`,
          variant: "destructive",
        });
        return;
      }

      // Set loading state
      setDownloadingInvoice(poNo);

      // Get the access token from localStorage or auth context
      const token = localStorage.getItem('access_token') || sessionStorage.getItem('access_token');
      
      if (!token) {
        show({
          title: "Error",
          description: "Authentication required. Please log in again.",
          variant: "destructive",
        });
        return;
      }

      // Call the download invoice API
      const apiUrl = `http://localhost:8000/api/v1/purchase-orders/download-invoice/${poNo}/`;
      console.log('Downloading invoice from:', apiUrl);
      console.log('PO Number:', poNo);
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Get the blob from the response
      const blob = await response.blob();
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Set filename based on PO number
      const filename = `invoice_${poNo}.pdf`;
      a.download = filename;
      
      // Trigger download
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      // Clean up
      URL.revokeObjectURL(url);
      
      show({
        title: "Success",
        description: `Invoice downloaded successfully for PO: ${poNo}`,
        variant: "success",
      });
      
    } catch (error) {
      console.error('Error downloading invoice:', error);
      show({
        title: "Error",
        description: "Failed to download invoice. Please try again.",
        variant: "destructive",
      });
    } finally {
      // Clear loading state
      setDownloadingInvoice(null);
    }
  };

  const handleOrderCreated = (newOrder: { po_id: string; po_no: string; supplier: string }) => {
    show({
      title: "Order Created",
      description: "New order has been created successfully.",
      variant: "success"
    });
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">All Orders</h1>
          <p className="text-muted-foreground mt-1">
            Manage all order items in the system.
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create New Order
        </Button>
      </div>

      {/* Search and Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search orders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCount || 0}</div>
            <p className="text-xs text-muted-foreground">
              Purchase orders in system
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>PO Number</TableHead>
              <TableHead>Supplier Name</TableHead>
              <TableHead>PO Date</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead>Total Value</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  <LoadingSpinner />
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-red-500">
                  Error loading orders: {JSON.stringify(error)}
                </TableCell>
              </TableRow>
                         ) : orderItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  No orders found. Create your first order to get started.
                </TableCell>
              </TableRow>
                          ) : (
                orderItems.map((orderItem) => (
                  <TableRow key={orderItem.order_item_id}>
                    <TableCell className="font-medium">{orderItem.po_no}</TableCell>
                    <TableCell>{orderItem.supplier_name}</TableCell>
                    <TableCell>{new Date(orderItem.po_date).toLocaleDateString()}</TableCell>
                    <TableCell>{orderItem.product_name}</TableCell>
                    <TableCell>{orderItem.quantity} quintals</TableCell>
                    <TableCell>₹{parseFloat(orderItem.total_value).toLocaleString()}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        orderItem.po_status === 'OPEN' ? 'bg-warning/10 text-warning' :
                        orderItem.po_status === 'COMPLETED' ? 'bg-success/10 text-success' :
                        orderItem.po_status === 'CANCELLED' ? 'bg-destructive/10 text-destructive' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {orderItem.po_status}
                      </span>
                    </TableCell>
                    <TableCell>{new Date(orderItem.created_at).toLocaleString()}</TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownloadInvoice(orderItem.po_no)}
                        disabled={downloadingInvoice === orderItem.po_no}
                      >
                        <Download className="h-4 w-4 mr-1" />
                        {downloadingInvoice === orderItem.po_no ? 'Downloading...' : 'Invoice'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
          </TableBody>
        </Table>
      </div>

      <CreateOrderModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onOrderCreated={handleOrderCreated}
      />
    </div>
  );
}