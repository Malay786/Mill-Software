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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight, Filter, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";


import { useGetPOComparisonQuery, useGetSuppliersDropdownQuery } from "@/store/api";
import { POComparisonData } from "@/store/api/types";

export default function POComparison() {
  const [expandedPOs, setExpandedPOs] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState({
    supplier_id: "",
    date_from: "",
    date_to: "",
    include_details: true, // Always include details to show deductions
  });


  // Fetch PO comparison data
  const {
    data: poData = [],
    isLoading: loading,
    error,
    refetch,
  } = useGetPOComparisonQuery(filters, {
    refetchOnMountOrArgChange: true,
  });

  // Fetch suppliers
  const { data: suppliersResponse, isLoading: suppliersLoading } = useGetSuppliersDropdownQuery();
  const suppliers = suppliersResponse?.data || [];

  // Debug logging (commented out to prevent issues)
  // console.log('PO Comparison Data:', poData);
  // console.log('PO Comparison Loading:', loading);
  // console.log('PO Comparison Error:', error);
  // console.log('Suppliers Data:', suppliers);
  // console.log('Suppliers Loading:', suppliersLoading);





  const togglePOExpansion = (poNo: string) => {
    const newExpanded = new Set(expandedPOs);
    if (newExpanded.has(poNo)) {
      newExpanded.delete(poNo);
    } else {
      newExpanded.add(poNo);
    }
    setExpandedPOs(newExpanded);
  };

  const getDeliveryTypeColor = (deliveryType: string) => {
    switch (deliveryType) {
      case 'FULL':
        return 'bg-green-100 text-green-800';
      case 'PARTIAL':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getCompletionColor = (percentage: number) => {
    if (percentage >= 100) return 'text-green-600';
    if (percentage >= 75) return 'text-yellow-600';
    return 'text-red-600';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN');
  };

  const exportToCSV = () => {
    const headers = [
      'PO Number', 'Supplier', 'PO Date', 'Total Quantity', 'PO Rate', 
      'Delivery Type', 'Delivered Weight', 'Delivered Amount', 
      'Completion %', 'Entries Count'
    ];
    
    const csvData = poData.map(po => [
      po.po_no,
      po.supplier_name,
      formatDate(po.po_date),
      po.po_total_quantity,
      po.po_rate,
      po.delivery_type,
      po.total_delivered_weight,
      po.total_delivered_amount,
      po.completion_percentage,
      po.weight_entries_count
    ]);
    
    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `po_comparison_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-6 min-w-0">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">PO Comparison</h1>
          <p className="text-muted-foreground mt-1">
            Compare purchase orders with delivered weight bridge entries.
          </p>
        </div>
        <Button onClick={exportToCSV} className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
        </div>

      {/* Filters */}
      <Card className="mb-6">
              <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
              </CardHeader>
              <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
              <Label htmlFor="supplier">Supplier</Label>
              {suppliersLoading ? (
                <div className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  Loading suppliers...
                  </div>
              ) : (
                <select 
                  value={filters.supplier_id || ""} 
                  onChange={(e) => setFilters(prev => ({ ...prev, supplier_id: e.target.value }))}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">All suppliers</option>
                  {suppliers && suppliers.length > 0 ? (
                    suppliers.map((supplier) => (
                      <option key={supplier.supplier_id} value={supplier.supplier_id}>
                        {supplier.name}
                      </option>
                    ))
                  ) : (
                    <option value="" disabled>
                      No suppliers available
                    </option>
                  )}
                </select>
              )}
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
            <div className="flex items-end">
                  <Button 
                onClick={() => setFilters({ supplier_id: "", date_from: "", date_to: "", include_details: true })}
                    variant="outline" 
                className="w-full"
              >
                Clear Filters
                  </Button>
                </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {(loading || suppliersLoading) && (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      )}



      {/* Error Display */}
      {error && (
        <Card className="mb-6">
          <CardContent className="flex flex-col items-center justify-center py-8">
            <h2 className="text-xl font-semibold mb-4">Something went wrong</h2>
            <p className="text-muted-foreground mb-4">Failed to load PO comparison data</p>
            <Button onClick={() => refetch()} variant="outline">
              Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {/* PO Comparison Data */}
      {!loading && !error && (
        <div className="space-y-4">
          {poData.length === 0 ? (
            <Card>
              <CardContent className="flex justify-center items-center py-8">
                <p className="text-muted-foreground">No PO comparison data available</p>
              </CardContent>
            </Card>
          ) : (
            poData.map((po) => (
              <Card key={po.po_no}>
                <Collapsible 
                  open={expandedPOs.has(po.po_no)}
                  onOpenChange={() => togglePOExpansion(po.po_no)}
                >
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          {expandedPOs.has(po.po_no) ? (
                            <ChevronDown className="h-5 w-5" />
                          ) : (
                            <ChevronRight className="h-5 w-5" />
                          )}
                          <div>
                            <CardTitle className="text-lg">{po.po_no}</CardTitle>
                            <p className="text-sm text-muted-foreground">{po.supplier_name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <div className="text-right">
                            <p className="font-medium">Completion</p>
                            <p className={getCompletionColor(Number(po.completion_percentage) || 0)}>
                              {(Number(po.completion_percentage) || 0).toFixed(1)}%
                            </p>
                          </div>
                          <Badge className={getDeliveryTypeColor(po.delivery_type)}>
                            {po.delivery_type}
                          </Badge>
        </div>
      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent>
                    <CardContent>
                      {/* PO Summary */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-muted/30 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">PO Date</p>
                          <p className="font-medium">{formatDate(po.po_date)}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Total Quantity</p>
                          <p className="font-medium">{Number(po.po_total_quantity) || 0} kg</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">PO Rate</p>
                          <p className="font-medium">₹{Number(po.po_rate) || 0}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Delivered Weight</p>
                          <p className="font-medium">{Number(po.total_delivered_weight) || 0} kg</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Delivered Amount</p>
                          <p className="font-medium">₹{Number(po.total_delivered_amount) || 0}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Entries Count</p>
                          <p className="font-medium">{po.weight_entries_count}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Total Deductions</p>
                          <p className="font-medium text-red-600">
                            ₹{(po.weight_entries?.reduce((total, entry) => 
                              total + (Number(entry.deduction?.total_deduction_amount) || 0), 0
                            ) || 0).toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Final Amount</p>
                          <p className="font-medium text-green-600">
                            ₹{(po.weight_entries?.reduce((total, entry) => 
                              total + (Number(entry.deduction?.final_amount) || Number(entry.total_amt) || 0), 0
                            ) || 0).toFixed(2)}
            </p>
          </div>
        </div>

                      {/* Weight Bridge Entries Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                              <TableHead>Vehicle No</TableHead>
                              <TableHead>Entry Time</TableHead>
                              <TableHead>Gross Weight</TableHead>
                              <TableHead>Tare Weight</TableHead>
                              <TableHead>Net Weight</TableHead>
                              <TableHead>Bill Weight</TableHead>
                              <TableHead>Rate</TableHead>
                              <TableHead>Total Amount</TableHead>
                              <TableHead>Deductions</TableHead>
                              <TableHead>Final Amount</TableHead>
                              <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                            {po.weight_entries && po.weight_entries.length > 0 ? (
                              po.weight_entries.map((entry) => (
                                <TableRow key={entry.weight_entry_id}>
                                <TableCell className="font-medium">{entry.vehicle_no}</TableCell>
                                <TableCell>{formatDateTime(entry.entry_time)}</TableCell>
                                <TableCell>{Number(entry.gross_weight) || 0} kg</TableCell>
                                <TableCell>{Number(entry.tare_weight) || 0} kg</TableCell>
                                <TableCell>{Number(entry.net_weight) || 0} kg</TableCell>
                                <TableCell>{Number(entry.bill_weight) || 0} kg</TableCell>
                                <TableCell>₹{Number(entry.rate) || 0}</TableCell>
                                <TableCell>₹{Number(entry.total_amt) || 0}</TableCell>
                                <TableCell>
                                  {entry.deduction ? (
                                    <div className="text-sm">
                                      <div>Total: ₹{Number(entry.deduction.total_deduction_amount) || 0}</div>
                                      <div className="text-muted-foreground">
                                        Dalali: ₹{Number(entry.deduction.dalali_amount) || 0}
                                      </div>
                                      <div className="text-muted-foreground">
                                        Labour: ₹{Number(entry.deduction.labour_amount) || 0}
                                      </div>
                                      {(Number(entry.deduction.tds_amount) || 0) > 0 && (
                                        <div className="text-muted-foreground">
                                          TDS: ₹{Number(entry.deduction.tds_amount) || 0}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-muted-foreground">No deductions</span>
                                  )}
                    </TableCell>
                                <TableCell>
                                  {entry.deduction ? (
                                    <span className="font-medium">₹{Number(entry.deduction.final_amount) || 0}</span>
                                  ) : (
                                    <span className="text-muted-foreground">-</span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-col gap-1">
                                    <Badge variant={entry.truckout ? "default" : "secondary"}>
                                      {entry.truckout ? "Truck Out" : "Truck In"}
                                    </Badge>
                                    <Badge variant={entry.qa_status ? "default" : "destructive"}>
                                      {entry.qa_status ? "QA Passed" : "QA Pending"}
                        </Badge>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                            ) : (
                              <TableRow>
                                <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                                  No weight bridge entries found for this PO
                                </TableCell>
                              </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}