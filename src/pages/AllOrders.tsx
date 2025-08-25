import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateOrderModal } from "@/components/modals/CreateOrderModal";
import { Plus, Search, Download, ChevronDown, ChevronUp, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import {
  useGetOrderItemsGroupedByPOQuery,
  useGetPurchaseOrdersQuery,
} from "@/store/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";

interface GroupedPO {
  po_id: string;
  po_no: string;
  po_date: string;
  delivery_date?: string;
  status: string;
  supplier: { supplier_id: string; name: string; license_no: string; gst_no: string };
  total_quantity: number;
  total_amount: number;
  created_at: string;
  updated_at: string;
  items: Array<{
    order_item_id: string;
    product: { product_id: string; name: string; hsn_code: string };
    quantity: number;
    rate: number;
    total_value: number;
    created_at: string;
    updated_at: string;
  }>;
}

export default function AllOrders() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(
    null
  );
  const [expandedPO, setExpandedPO] = useState<string | null>(null);

  // Filter state
  const [filters, setFilters] = useState({
    supplier: "",
    po_no: "",
    status: "all",
    date_from: "",
    date_to: "",
  });

  // Debounced filters for API calls
  const [debouncedFilters, setDebouncedFilters] = useState({
    supplier: "",
    po_no: "",
    status: "all",
    date_from: "",
    date_to: "",
  });

  const { show } = useToast();

  // Debouncing effect for search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      // Only update debounced search if it has at least 3 characters or is empty
      if (searchQuery.length >= 3 || searchQuery.length === 0) {
        setDebouncedSearchQuery(searchQuery);
      }
    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Debouncing effect for filters
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      // Only update debounced filters if search fields have at least 3 characters or are empty
      const shouldUpdate = 
        (filters.supplier.length >= 3 || filters.supplier.length === 0) &&
        (filters.po_no.length >= 3 || filters.po_no.length === 0);
      
      if (shouldUpdate) {
        setDebouncedFilters(filters);
      }
    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);
  }, [filters]);

  // Debug logging for API parameters
  const apiParams = {
    page: currentPage,
    filters: {
      search: debouncedSearchQuery,
      supplier: debouncedFilters.supplier,
      po_no: debouncedFilters.po_no,
      status: debouncedFilters.status === 'all' ? undefined : debouncedFilters.status,
      date_from: debouncedFilters.date_from,
      date_to: debouncedFilters.date_to,
    },
  };

  console.log('🔍 AllOrders - API Parameters:', apiParams);

  const {
    data: groupedData,
    isLoading,
    error,
  } = useGetOrderItemsGroupedByPOQuery(apiParams);

  const totalPages = groupedData?.data?.count ? Math.ceil(groupedData.data.count / 10) : 0;

  let groupedOrders: GroupedPO[] = [];
  let groupedCount = 0;

  if (groupedData) {
    try {
      const results =
        groupedData?.data?.results?.data ||
        groupedData?.results?.data ||
        groupedData?.data ||
        [];

      groupedOrders = results as GroupedPO[];
      groupedCount =
        groupedData?.data?.count ||
        groupedData?.results?.count ||
        groupedData?.count ||
        groupedOrders.length;
    } catch (err) {
      console.error("📋 Error parsing grouped data:", err);
    }
  }

  const handleDownloadInvoice = async (poNo: string) => {
    try {
      const poNumberPattern = /^PO-\d{4}-\d{4}$/;
      if (!poNumberPattern.test(poNo)) {
        show({
          title: "Error",
          description: `Invalid PO number format: ${poNo}. Expected format: PO-YYYY-XXXX`,
          variant: "destructive",
        });
        return;
      }

      setDownloadingInvoice(poNo);

      const token =
        localStorage.getItem("access_token") ||
        sessionStorage.getItem("access_token");

      if (!token) {
        show({
          title: "Error",
          description: "Authentication required. Please log in again.",
          variant: "destructive",
        });
        return;
      }

      const apiUrl = `http://localhost:8000/api/v1/purchase-orders/download-invoice/${poNo}/`;
      const response = await fetch(apiUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice_${poNo}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      show({
        title: "Success",
        description: `Invoice downloaded successfully for PO: ${poNo}`,
        variant: "success",
      });
    } catch (error) {
      console.error("Error downloading invoice:", error);
      show({
        title: "Error",
        description: "Failed to download invoice. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDownloadingInvoice(null);
    }
  };

  const handleOrderCreated = (newOrder: {
    po_id: string;
    po_no: string;
    supplier: string;
  }) => {
    show({
      title: "Order Created",
      description: "New order has been created successfully.",
      variant: "success",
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
          {searchQuery !== debouncedSearchQuery && (
            <p className="text-xs text-yellow-600 mt-1">Search updating...</p>
          )}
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
                placeholder="Search orders... (min 3 chars)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={searchQuery.length > 0 && searchQuery.length < 3 ? "border-yellow-500" : ""}
              />
              {searchQuery.length > 0 && searchQuery.length < 3 && (
                <p className="text-xs text-yellow-600 mt-1">Type at least 3 characters to search</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{groupedCount || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
            {(filters.supplier !== debouncedFilters.supplier || 
              filters.po_no !== debouncedFilters.po_no ||
              filters.status !== debouncedFilters.status || 
              filters.date_from !== debouncedFilters.date_from || 
              filters.date_to !== debouncedFilters.date_to) && (
              <Badge variant="secondary" className="ml-2">
                Updating...
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <Label htmlFor="supplier">Supplier</Label>
              <Input
                id="supplier"
                placeholder="Search by supplier... (min 3 chars)"
                value={filters.supplier}
                onChange={(e) => setFilters(prev => ({ ...prev, supplier: e.target.value }))}
                className={filters.supplier.length > 0 && filters.supplier.length < 3 ? "border-yellow-500" : ""}
              />
              {filters.supplier.length > 0 && filters.supplier.length < 3 && (
                <p className="text-xs text-yellow-600 mt-1">Type at least 3 characters to search</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="po_no">PO Number</Label>
              <Input
                id="po_no"
                placeholder="Search by PO number... (min 3 chars)"
                value={filters.po_no}
                onChange={(e) => setFilters(prev => ({ ...prev, po_no: e.target.value }))}
                className={filters.po_no.length > 0 && filters.po_no.length < 3 ? "border-yellow-500" : ""}
              />
              {filters.po_no.length > 0 && filters.po_no.length < 3 && (
                <p className="text-xs text-yellow-600 mt-1">Type at least 3 characters to search</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={filters.status} onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="OPEN">Open</SelectItem>
                  <SelectItem value="PARTIAL">Partial</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="date_from">Date From</Label>
              <Input
                id="date_from"
                type="date"
                value={filters.date_from}
                onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
              />
            </div>
            
            <div>
              <Label htmlFor="date_to">Date To</Label>
              <Input
                id="date_to"
                type="date"
                value={filters.date_to}
                onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
              />
            </div>
          </div>
          
          {/* Clear Filters Button */}
          <div className="mt-4">
            <Button 
              variant="outline" 
              onClick={() => {
                const clearedFilters = {
                  supplier: "",
                  po_no: "",
                  status: "all",
                  date_from: "",
                  date_to: "",
                };
                setFilters(clearedFilters);
                setDebouncedFilters(clearedFilters);
                setCurrentPage(1);
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead></TableHead>
              <TableHead>PO Number</TableHead>
              <TableHead>Supplier Name</TableHead>
              <TableHead>PO Date</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Total Quantity</TableHead>
              <TableHead>Total Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8">
                  <LoadingSpinner />
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-red-500">
                  Error loading orders: {JSON.stringify(error)}
                </TableCell>
              </TableRow>
            ) : groupedOrders.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={10}
                  className="text-center py-8 text-muted-foreground"
                >
                  No purchase orders found. Create your first order to get started.
                </TableCell>
              </TableRow>
            ) : (
              groupedOrders.map((po) => (
                <>
                  {/* Main PO row */}
                  <TableRow key={po.po_id}>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setExpandedPO(expandedPO === po.po_id ? null : po.po_id)
                        }
                      >
                        {expandedPO === po.po_id ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </Button>
                    </TableCell>
                    <TableCell className="font-medium">{po.po_no || "N/A"}</TableCell>
                    <TableCell>{po.supplier?.name || "N/A"}</TableCell>
                    <TableCell>
                      {po.po_date ? new Date(po.po_date).toLocaleDateString() : "-"}
                    </TableCell>
                    <TableCell>{po.items?.length ?? 0}</TableCell>
                    <TableCell>
                      {(po.total_quantity ?? 0).toLocaleString()} quintals
                    </TableCell>
                    <TableCell>₹{(po.total_amount ?? 0).toLocaleString()}</TableCell>
                    <TableCell>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          po.status === "OPEN"
                            ? "bg-warning/10 text-warning"
                            : po.status === "PARTIAL"
                            ? "bg-blue-500/10 text-blue-600"
                            : po.status === "CLOSED"
                            ? "bg-success/10 text-success"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {po.status || "N/A"}
                      </span>
                    </TableCell>
                    <TableCell>
                      {po.created_at
                        ? new Date(po.created_at).toLocaleString()
                        : "-"}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownloadInvoice(po.po_no)}
                        disabled={downloadingInvoice === po.po_no}
                      >
                        <Download className="h-4 w-4 mr-1" />
                        {downloadingInvoice === po.po_no
                          ? "Downloading..."
                          : "Invoice"}
                      </Button>
                    </TableCell>
                  </TableRow>

                  {/* Expanded items row */}
                  {expandedPO === po.po_id && (
                    <TableRow>
                      <TableCell colSpan={10} className="bg-muted/30 p-4">
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead>HSN Code</TableHead>
                                <TableHead>Quantity</TableHead>
                                <TableHead>Rate</TableHead>
                                <TableHead>Total Value</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {po.items.map((item) => (
                                <TableRow key={item.order_item_id}>
                                  <TableCell>{item.product?.name || "N/A"}</TableCell>
                                  <TableCell>{item.product?.hsn_code || "-"}</TableCell>
                                  <TableCell>{item.quantity}</TableCell>
                                  <TableCell>₹{item.rate.toLocaleString()}</TableCell>
                                  <TableCell>₹{item.total_value.toLocaleString()}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 p-4">
          <div className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages} ({groupedData?.data?.count || 0} total orders)
          </div>
                        <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                {/* Page Selection */}
                <Select value={currentPage.toString()} onValueChange={(value) => setCurrentPage(parseInt(value))}>
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <SelectItem key={page} value={page.toString()}>
                        {page}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
        </div>
      )}

      <CreateOrderModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onOrderCreated={handleOrderCreated}
      />
    </div>
  );
}
