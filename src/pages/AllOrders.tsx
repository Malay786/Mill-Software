import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateOrderModal } from "@/components/modals/CreateOrderModal";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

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
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Load all orders
    const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');
    setOrders(allOrders);
  }, []);

  const handleOrderCreated = (newOrder: OrderData) => {
    const updatedOrders = [...orders, newOrder];
    setOrders(updatedOrders);
    localStorage.setItem('orders', JSON.stringify(updatedOrders));
    
    toast({
      title: "Order Created",
      description: "New order has been created successfully."
    });
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">All Orders</h1>
          <p className="text-muted-foreground mt-1">
            Manage all orders in the system.
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create New Order
        </Button>
      </div>

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Supplier Name</TableHead>
              <TableHead>Expected Delivery</TableHead>
              <TableHead>Number of Products</TableHead>
              <TableHead>Total Quantity</TableHead>
              <TableHead>Total Value</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No orders found. Create your first order to get started.
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.id}</TableCell>
                  <TableCell>{order.supplierName}</TableCell>
                  <TableCell>{new Date(order.expectedDeliveryDate).toLocaleDateString()}</TableCell>
                  <TableCell>{order.numberOfProducts}</TableCell>
                  <TableCell>{order.totalQuantity} tonnes</TableCell>
                  <TableCell>₹{order.totalValue.toLocaleString()}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      order.status === 'Pending' ? 'bg-warning/10 text-warning' :
                      order.status === 'Completed' ? 'bg-success/10 text-success' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {order.status}
                    </span>
                  </TableCell>
                  <TableCell>{new Date(order.timestamp).toLocaleString()}</TableCell>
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