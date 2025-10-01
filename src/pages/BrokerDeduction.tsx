import { useState, useEffect, useCallback } from "react";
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
import { Filter, Download, Search, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { 
  useGetBrokerDeductionsQuery, 
  useGetSuppliersDropdownQuery 
} from "@/store/api";
import { BrokerDeductionEntry } from "@/store/api/types";

export default function BrokerDeduction() {
  // Helper function to get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Helper function to get yesterday's date in YYYY-MM-DD format
  const getYesterdayDate = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().split('T')[0];
  };

  const [dateSelection, setDateSelection] = useState("today");
  const [filters, setFilters] = useState({
    vehicle_no: "",
    supplier_id: "",
    po_no: "",
    date_from: getTodayDate(),
    date_to: getTodayDate(),
  });

  const [currentPage, setCurrentPage] = useState(1);
  // Debounced filters for API calls
  const [debouncedFilters, setDebouncedFilters] = useState({
    vehicle_no: "",
    supplier_id: "",
    po_no: "",
    date_from: getTodayDate(),
    date_to: getTodayDate(),
  });

  // Handle date selection dropdown change
  const handleDateSelectionChange = (value: string) => {
    setDateSelection(value);
    let newDateFrom = "";
    let newDateTo = "";

    switch (value) {
      case "today":
        newDateFrom = getTodayDate();
        newDateTo = getTodayDate();
        break;
      case "yesterday":
        newDateFrom = getYesterdayDate();
        newDateTo = getYesterdayDate();
        break;
      case "custom":
        // Keep current values for custom selection
        return;
    }

    setFilters(prev => ({
      ...prev,
      date_from: newDateFrom,
      date_to: newDateTo
    }));
  };

  // Debouncing effect for search fields
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      // Only update debounced filters if search fields have at least 3 characters or are empty
      const shouldUpdate = 
        (filters.vehicle_no.length >= 3 || filters.vehicle_no.length === 0) &&
        (filters.po_no.length >= 3 || filters.po_no.length === 0);
      
      if (shouldUpdate) {
        setDebouncedFilters(filters);
      }
    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);
  }, [filters]);

  // Check if filters are updating to show skeleton
  const isFiltersUpdating = () => {
    // For dropdown filters (supplier_id, date_from, date_to) - show skeleton immediately when changed
    const dropdownFiltersChanged = 
      filters.supplier_id !== debouncedFilters.supplier_id ||
      filters.date_from !== debouncedFilters.date_from ||
      filters.date_to !== debouncedFilters.date_to;
    
    // For text inputs - only show skeleton if they meet the 3-character rule and are different
    const textFiltersChanged = 
      (filters.vehicle_no !== debouncedFilters.vehicle_no && (filters.vehicle_no.length >= 3 || filters.vehicle_no.length === 0)) ||
      (filters.po_no !== debouncedFilters.po_no && (filters.po_no.length >= 3 || filters.po_no.length === 0));
    
    return dropdownFiltersChanged || textFiltersChanged;
  };

  // Fetch broker deduction data using debounced filters
  const {
    data: brokerDeductionData,
    isLoading: loading,
    error,
    refetch,
  } = useGetBrokerDeductionsQuery({
    ...debouncedFilters,
    page: currentPage
  }, {
    refetchOnMountOrArgChange: true,
  });

  // Fetch suppliers
  const { data: suppliersResponse, isLoading: suppliersLoading } = useGetSuppliersDropdownQuery();
  const suppliers = suppliersResponse?.data || [];

  const entries = brokerDeductionData?.results || [];
  const totalPages = brokerDeductionData?.count ? Math.ceil(brokerDeductionData.count / 10) : 0;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-IN').format(num);
  };

  const exportToCSV = () => {
    const headers = [
      'Sr.No', 'PO Number', 'Supplier Name', 'PO Date', 'Receive Date',
      'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'Total Deduction'
    ];
    
    const csvData = entries.map((entry, index) => {
      const totalDeduction = entry.d1 + entry.d2 + entry.d3 + entry.d4 + entry.d5 + 
                           entry.d6 + entry.d7 + entry.d8 + entry.d9;
      return [
        index + 1,
        entry.po_number,
        entry.supplier_name,
        entry.po_date ? formatDate(entry.po_date) : "-",
        entry.receive_date ? formatDate(entry.receive_date) : "-",
        entry.d1,
        entry.d2,
        entry.d3,
        entry.d4,
        entry.d5,
        entry.d6,
        entry.d7,
        entry.d8,
        entry.d9,
        totalDeduction
      ];
    });
    
    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `broker_deductions_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    const clearedFilters = {
      vehicle_no: "",
      supplier_id: "",
      po_no: "",
      date_from: getTodayDate(),
      date_to: getTodayDate(),
    };
    setFilters(clearedFilters);
    setDebouncedFilters(clearedFilters);
    setDateSelection("today");
    setCurrentPage(1);
  };

  return (
    <div className="p-4 md:p-6 min-w-0">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Broker Deductions</h1>
          <p className="text-muted-foreground mt-1">
            View deduction details for broker transactions with D1-D9 breakdown.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => refetch()} variant="outline" className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button onClick={exportToCSV} className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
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
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <Label htmlFor="vehicle_no">Vehicle No</Label>
              <Input
                id="vehicle_no"
                placeholder="Search vehicle number... (min 3 chars)"
                value={filters.vehicle_no}
                onChange={(e) => setFilters(prev => ({ ...prev, vehicle_no: e.target.value }))}
                className={filters.vehicle_no.length > 0 && filters.vehicle_no.length < 3 ? "border-yellow-500" : ""}
              />
              {filters.vehicle_no.length > 0 && filters.vehicle_no.length < 3 && (
                <p className="text-xs text-yellow-600 mt-1">Type at least 3 characters to search</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="supplier">Supplier</Label>
              {suppliersLoading ? (
                <div className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  Loading suppliers...
                </div>
              ) : (
                <Select 
                  value={filters.supplier_id || "all"} 
                  onValueChange={(value) => setFilters(prev => ({ ...prev, supplier_id: value === "all" ? "" : value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All suppliers" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All suppliers</SelectItem>
                    {suppliers.map((supplier) => (
                      <SelectItem key={supplier.supplier_id} value={supplier.supplier_id}>
                        {supplier.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div>
              <Label htmlFor="po_no">PO Number</Label>
              <Input
                id="po_no"
                placeholder="Search PO number... (min 3 chars)"
                value={filters.po_no}
                onChange={(e) => setFilters(prev => ({ ...prev, po_no: e.target.value }))}
                className={filters.po_no.length > 0 && filters.po_no.length < 3 ? "border-yellow-500" : ""}
              />
              {filters.po_no.length > 0 && filters.po_no.length < 3 && (
                <p className="text-xs text-yellow-600 mt-1">Type at least 3 characters to search</p>
              )}
            </div>

            <div>
              <Label htmlFor="dateSelection">Date Range</Label>
              <Select value={dateSelection} onValueChange={handleDateSelectionChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select date range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="yesterday">Yesterday</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {dateSelection === "custom" && (
              <>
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
              </>
            )}

            <div className="flex items-end">
              <Button onClick={clearFilters} variant="outline" className="w-full">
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
            <p className="text-muted-foreground mb-4">Failed to load broker deduction data</p>
            <Button onClick={() => refetch()} variant="outline">
              Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Summary Stats */}
      {!loading && !error && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Summary Statistics</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-2xl font-bold text-blue-600">{entries.length}</p>
                <p className="text-sm text-muted-foreground">Total Entries</p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
                <p className="text-xl font-bold text-red-600">
                  {formatCurrency(entries.reduce((sum, entry) => 
                    sum + entry.d1 + entry.d2 + entry.d3 + entry.d4 + entry.d5 + 
                    entry.d6 + entry.d7 + entry.d8 + entry.d9, 0))}
                </p>
                <p className="text-sm text-muted-foreground">Total Deductions</p>
              </div>
              <div className="text-center p-4 bg-indigo-50 rounded-lg border border-indigo-200">
                <p className="text-xl font-bold text-indigo-600">
                  {formatCurrency(entries.reduce((sum, entry) => sum + entry.d1, 0))}
                </p>
                <p className="text-sm text-muted-foreground">Total D1</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-xl font-bold text-green-600">
                  {formatCurrency(entries.reduce((sum, entry) => sum + entry.d2, 0))}
                </p>
                <p className="text-sm text-muted-foreground">Total D2</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Deduction Table */}
      {!loading && !error && (
        <Card>
          <CardHeader>
            <CardTitle>Broker Deduction Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">Sr.No</TableHead>
                    <TableHead>PO Number</TableHead>
                    <TableHead>Supplier Name</TableHead>
                    <TableHead>PO Date</TableHead>
                    <TableHead>Receive Date</TableHead>
                    <TableHead>D1</TableHead>
                    <TableHead>D2</TableHead>
                    <TableHead>D3</TableHead>
                    <TableHead>D4</TableHead>
                    <TableHead>D5</TableHead>
                    <TableHead>D6</TableHead>
                    <TableHead>D7</TableHead>
                    <TableHead>D8</TableHead>
                    <TableHead>D9</TableHead>
                    <TableHead className="font-medium">Total Deduction</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isFiltersUpdating() ? (
                    // Show skeleton rows while filters are updating
                    Array.from({ length: 5 }).map((_, index) => (
                      <TableRow key={`skeleton-${index}`}>
                        {Array.from({ length: 15 }).map((_, cellIndex) => (
                          <TableCell key={cellIndex} className="whitespace-nowrap">
                            <Skeleton className="h-4 w-16" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : entries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={15} className="text-center py-8 text-muted-foreground">
                        No broker deduction entries found
                      </TableCell>
                    </TableRow>
                  ) : (
                    entries.map((entry, index) => {
                      const totalDeduction = entry.d1 + entry.d2 + entry.d3 + entry.d4 + entry.d5 + 
                                           entry.d6 + entry.d7 + entry.d8 + entry.d9;
                      return (
                        <TableRow key={`${entry.po_number}-${index}`}>
                          <TableCell className="font-medium">{index + 1}</TableCell>
                          <TableCell className="font-medium">{entry.po_number}</TableCell>
                          <TableCell>{entry.supplier_name}</TableCell>
                          <TableCell>
                            {entry.po_date ? formatDate(entry.po_date) : "-"}
                          </TableCell>
                          <TableCell>{entry.receive_date ? formatDate(entry.receive_date) : "-"}</TableCell>
                          <TableCell>{formatCurrency(entry.d1)}</TableCell>
                          <TableCell>{formatCurrency(entry.d2)}</TableCell>
                          <TableCell>{formatCurrency(entry.d3)}</TableCell>
                          <TableCell>{formatCurrency(entry.d4)}</TableCell>
                          <TableCell>{formatCurrency(entry.d5)}</TableCell>
                          <TableCell>{formatCurrency(entry.d6)}</TableCell>
                          <TableCell>{formatCurrency(entry.d7)}</TableCell>
                          <TableCell>{formatCurrency(entry.d8)}</TableCell>
                          <TableCell>{formatCurrency(entry.d9)}</TableCell>
                          <TableCell className="font-medium text-red-600">
                            {formatCurrency(totalDeduction)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 p-4">
                <div className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages} ({brokerDeductionData?.count || 0} total entries)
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
          </CardContent>
        </Card>
      )}
    </div>
  );
}
