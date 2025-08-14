import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Truck, 
  Package, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  Calendar,
  Smartphone,
  Monitor
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface DashboardStats {
  totalTrucks: number;
  pendingQA: number;
  completedToday: number;
  totalOrders: number;
  averageProcessingTime: number;
  monthlyGrowth: number;
}

export default function Index() {
  const [stats, setStats] = useState<DashboardStats>({
    totalTrucks: 0,
    pendingQA: 0,
    completedToday: 0,
    totalOrders: 0,
    averageProcessingTime: 0,
    monthlyGrowth: 0,
  });
  const isMobile = useIsMobile();

  useEffect(() => {
    // Calculate dashboard stats from localStorage
    const processedTrucks = JSON.parse(localStorage.getItem('processedTrucks') || '[]');
    const outTrucks = JSON.parse(localStorage.getItem('outTrucks') || '[]');
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    
    const today = new Date().toDateString();
    const todayTrucks = outTrucks.filter((truck: { entryTime: string }) => 
      new Date(truck.entryTime).toDateString() === today
    );

    setStats({
      totalTrucks: processedTrucks.length,
      pendingQA: processedTrucks.filter((truck: { state: string }) => truck.state === 'Pending QA').length,
      completedToday: todayTrucks.length,
      totalOrders: orders.length,
      averageProcessingTime: 45, // Mock data
      monthlyGrowth: 12.5, // Mock data
    });
  }, []);

  return (
    <div className="p-4 md:p-6 min-w-0">
      {/* Mobile Responsiveness Test */}
      <div className="mb-8 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
        <h2 className="text-lg font-semibold mb-4">Mobile Responsiveness Test</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center space-x-2">
            <Smartphone className="h-5 w-5 text-blue-600 flex-shrink-0" />
            <span className="text-sm min-w-0">
              <span className="md:hidden font-bold">Mobile View Active</span>
              <span className="hidden md:inline">Mobile View (hidden on desktop)</span>
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Monitor className="h-5 w-5 text-green-600 flex-shrink-0" />
            <span className="text-sm min-w-0">
              <span className="hidden md:inline font-bold">Desktop View Active</span>
              <span className="md:hidden">Desktop View (hidden on mobile)</span>
            </span>
          </div>
        </div>
        <div className="mt-4 text-sm text-muted-foreground">
          <p>Hook Detection: {isMobile ? 'Mobile' : 'Desktop'}</p>
          <p>Breakpoint: 768px</p>
        </div>
      </div>

      {/* Dashboard Header */}
      <div className="mb-8 min-w-0">
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-2 break-words">
          Welcome to the Order Placement System dashboard
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Trucks</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTrucks}</div>
            <p className="text-xs text-muted-foreground">
              Processed today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending QA</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingQA}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting quality check
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completedToday}</div>
            <p className="text-xs text-muted-foreground">
              Successfully processed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalOrders}</div>
            <p className="text-xs text-muted-foreground">
              Active orders
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Processing Time</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.averageProcessingTime}m</div>
            <p className="text-xs text-muted-foreground">
              Per truck
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Growth</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{stats.monthlyGrowth}%</div>
            <p className="text-xs text-muted-foreground">
              Compared to last month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Truck className="h-5 w-5 text-primary flex-shrink-0" />
              <span className="font-medium min-w-0">Scan New Truck</span>
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
              <span className="font-medium min-w-0">QA Panel</span>
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Package className="h-5 w-5 text-primary flex-shrink-0" />
              <span className="font-medium min-w-0">Create Order</span>
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5 text-primary flex-shrink-0" />
              <span className="font-medium min-w-0">View Reports</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
