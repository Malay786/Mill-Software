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

export default function DailyOrders() {
  const [todayOrders, setTodayOrders] = useState<OrderData[]>([]);

  useEffect(() => {
    // Load orders for today
    const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');
    const today = new Date().toDateString();
    
    const todaysOrders = allOrders.filter((order: OrderData) => {
      const orderDate = new Date(order.expectedDeliveryDate).toDateString();
      return orderDate === today;
    });
    
    setTodayOrders(todaysOrders);
  }, []);

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Daily Orders</h1>
        <p className="text-muted-foreground mt-1">
          Orders scheduled for today - {new Date().toLocaleDateString()}
        </p>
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
            {todayOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No orders scheduled for today
                </TableCell>
              </TableRow>
            ) : (
              todayOrders.map((order) => (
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

      {todayOrders.length > 0 && (
        <div className="mt-6 p-4 bg-muted rounded-lg">
          <h3 className="font-semibold mb-2">Today's Summary</h3>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Total Orders: </span>
              <span className="font-medium">{todayOrders.length}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Total Quantity: </span>
              <span className="font-medium">
                {todayOrders.reduce((sum, order) => sum + order.totalQuantity, 0)} tonnes
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Total Value: </span>
              <span className="font-medium">
                ₹{todayOrders.reduce((sum, order) => sum + order.totalValue, 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}