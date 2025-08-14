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
import { Plus, Search, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useGetOrderItemsQuery } from "@/store/api/apiSlice";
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
  let stats = null;

  if (orderItemsData) {
    console.log('📋 AllOrders - Raw orderItemsData:', orderItemsData);
    
    if (orderItemsData.data && orderItemsData.data.results) {
      orderItems = orderItemsData.data.results || [];
      totalCount = orderItemsData.data.count || 0;
      stats = orderItemsData.data.stats;
    }
  }

  console.log('📋 AllOrders - Processed orderItems:', orderItems);
  console.log('📋 AllOrders - Total count:', totalCount);
  console.log('📋 AllOrders - Stats:', stats);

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

        {stats && (
          <>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total_items}</div>
                <p className="text-xs text-muted-foreground">
                  Total quantity: {stats.total_quantity} tonnes
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Value</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">₹{parseFloat(stats.total_value).toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">
                  Avg rate: ₹{stats.avg_rate}
                </p>
              </CardContent>
            </Card>
          </>
        )}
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  <LoadingSpinner />
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-red-500">
                  Error loading orders: {JSON.stringify(error)}
                </TableCell>
              </TableRow>
            ) : orderItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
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
                  <TableCell>{orderItem.quantity} tonnes</TableCell>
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