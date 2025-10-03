import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import * as XLSX from 'xlsx';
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
import { Filter, Download, Search, Scale, ChevronLeft, ChevronRight, AlertCircle, Truck, Eye, Upload, Play } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import {
  useGetAllWeightBridgeEntriesWithDeductionsQuery,
  useGetSuppliersDropdownQuery,
  useBulkUpdateOpInopMutation
} from "@/store/api";
import { WeightBridgeComprehensiveEntry } from "@/store/api/types";
import { POMatchModal } from "@/components/modals/POMatchModal";
import { POEntriesModal } from "@/components/modals/POEntriesModal";

export default function POComparison() {
  // Helper function to get today's date in YYYY-MM-DD format (Indian timezone)
  const getTodayDate = () => {
    const today = new Date();
    // Convert to Indian timezone (IST = UTC+5:30)
    const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
    const istDate = new Date(today.getTime() + istOffset);
    return istDate.toISOString().split('T')[0];
  };

  // Helper function to get yesterday's date in YYYY-MM-DD format (Indian timezone)
  const getYesterdayDate = () => {
    const today = new Date();
    // Convert to Indian timezone (IST = UTC+5:30)
    const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
    const istDate = new Date(today.getTime() + istOffset);
    istDate.setDate(istDate.getDate() - 1);
    return istDate.toISOString().split('T')[0];
  };

  const [dateSelection, setDateSelection] = useState("today");
  const [filters, setFilters] = useState({
    vehicle_no: "",
    supplier_id: "",
    po_no: "",
    date_from: getTodayDate(),
    date_to: getTodayDate(),
    truckout: "all" as string,
    qa_status: "true" as string,
  });

  const [currentPage, setCurrentPage] = useState(1);
  // Debounced filters for API calls
  const [debouncedFilters, setDebouncedFilters] = useState({
    vehicle_no: "",
    supplier_id: "",
    po_no: "",
    date_from: getTodayDate(),
    date_to: getTodayDate(),
    truckout: "all" as string,
    qa_status: "true" as string,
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

  const [poMatchModalOpen, setPoMatchModalOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<WeightBridgeComprehensiveEntry | null>(null);
  const [poEntriesModalOpen, setPoEntriesModalOpen] = useState(false);
  const [selectedPONumber, setSelectedPONumber] = useState<string | null>(null);
  const [selectedEntryForPOEntries, setSelectedEntryForPOEntries] = useState<string | null>(null);
  const [isRunningAutomation, setIsRunningAutomation] = useState(false);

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
    // For dropdown filters (supplier_id, truckout, qa_status, date_from, date_to) - show skeleton immediately when changed
    const dropdownFiltersChanged = 
      filters.supplier_id !== debouncedFilters.supplier_id ||
      filters.truckout !== debouncedFilters.truckout ||
      filters.qa_status !== debouncedFilters.qa_status ||
      filters.date_from !== debouncedFilters.date_from ||
      filters.date_to !== debouncedFilters.date_to;
    
    // For text inputs - only show skeleton if they meet the 3-character rule and are different
    const textFiltersChanged = 
      (filters.vehicle_no !== debouncedFilters.vehicle_no && (filters.vehicle_no.length >= 3 || filters.vehicle_no.length === 0)) ||
      (filters.po_no !== debouncedFilters.po_no && (filters.po_no.length >= 3 || filters.po_no.length === 0));
    
    return dropdownFiltersChanged || textFiltersChanged;
  };

  // Fetch comprehensive weight bridge data using debounced filters
  const {
    data: weightBridgeData,
    isLoading: loading,
    error,
    refetch,
  } = useGetAllWeightBridgeEntriesWithDeductionsQuery({
    ...debouncedFilters,
    page: currentPage
  }, {
    refetchOnMountOrArgChange: true,
  });

  // Debug logging

  


  // Fetch suppliers
  const { data: suppliersResponse, isLoading: suppliersLoading } = useGetSuppliersDropdownQuery();
  const suppliers = suppliersResponse?.data || [];

  // Bulk update mutation
  const [bulkUpdateOpInop, { isLoading: isUpdating }] = useBulkUpdateOpInopMutation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const entries = weightBridgeData?.results || [];
  const totalPages = weightBridgeData?.count ? Math.ceil(weightBridgeData.count / 10) : 0;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN');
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

  const getBagType = (entry: WeightBridgeComprehensiveEntry) => {
    if (!entry.deduction?.bardana_deductions?.length) return "-";
    
    // Group bardana deductions by bag type
    const bagTypes = entry.deduction.bardana_deductions.reduce((acc, bardana) => {
      const type = bardana.bag_type.charAt(0).toUpperCase() + bardana.bag_type.slice(1); // Capitalize first letter
      if (!acc[type]) {
        acc[type] = [];
      }
      acc[type].push(bardana.quality);
      return acc;
    }, {} as Record<string, string[]>);
    
    // Format output: "Plastic (2), Jute (3)" etc.
    const formattedBagTypes = Object.entries(bagTypes)
      .map(([type, qualities]) => `${type} (${qualities.join(', ')})`)
      .join(', ');
    
    return formattedBagTypes || "-";
  };

  const getBroker = (entry: WeightBridgeComprehensiveEntry) => {
    if (!entry.purchase_order?.broker_name) return "-";
    return entry.purchase_order.broker_name;
  };

  const getVehicleType = (vehicleNo: string) => {
    if (!vehicleNo) return "-";
    return vehicleNo.toUpperCase().startsWith('UP') ? 'UP' : 'Non-UP';
  };

  const getBardanaQualitySum = (entry: WeightBridgeComprehensiveEntry) => {
    if (!entry.deduction?.bardana_deductions?.length) return 0;
    
    return entry.deduction.bardana_deductions.reduce((sum, bardana) => {
      const qualityValue = parseInt(bardana.quality) || 0;
      return sum + qualityValue;
    }, 0);
  };

  const getBardanaBagCount = (entry: WeightBridgeComprehensiveEntry) => {
    if (!entry.deduction?.bardana_deductions?.length) return "-";
    
    // Group bags by bag type
    const bagCounts = entry.deduction.bardana_deductions.reduce((acc, bardana) => {
      const bagType = bardana.bag_type.charAt(0).toUpperCase() + bardana.bag_type.slice(1); // Capitalize first letter
      const bagCount = parseInt(bardana.number_of_bags) || 0;
      
      if (!acc[bagType]) {
        acc[bagType] = 0;
      }
      acc[bagType] += bagCount;
      return acc;
    }, {} as Record<string, number>);
    
    // Format output: "Jute: 5, Plastic: 3"
    const formattedBagCounts = Object.entries(bagCounts)
      .map(([type, count]) => `${type}: ${count}`)
      .join(', ');
    
    return formattedBagCounts || "-";
  };

  const exportToCSV = () => {
    const headers = [
      'Sr.No', 'Party Name', 'Vehicle No', 'Bags', 'Bill Wt', 'Bill No', 'Bill Amount',
      'Bag Type(Bar)', 'No of Bags', 'Gross', 'Tare', 'Var', 'PO Date', 'PO No', 'PO Rate', 'Bill Rate',
      'PO Rate * Bill Wt', 'Bill Extra', 'Bar', 'Bar Ded', 'Labour', 'Var Ded',
      'Bal Sauda', 'QualityDed', 'Dalali', 'Total Ded', 'Broker', 'TDS', 'OP/INOP', 'CD 1%', 'Bank Commission', 'UP/Non-UP'
    ];
    
    const csvData = entries.map((entry, index) => [
      index + 1,
      entry.supplier.name,
      entry.vehicle_no,
      entry.bag_quantity,
      entry.bill_weight,
      entry.bill_no || "-",
      entry.bill_amount,
      getBagType(entry),
      getBardanaBagCount(entry),
      entry.gross_weight,
      entry.tare_weight,
      entry.deduction?.variation || 0,
      entry.purchase_order?.po_date ? formatDate(entry.purchase_order.po_date) : "-",
      entry.po_no || "-",
      entry.po_rate,
      entry.rate,
      entry.total_amt,
      entry.deduction?.bill_extra || 0,
      getBardanaQualitySum(entry),
      entry.deduction?.bardana_deduction || 0,
      entry.deduction?.labour_amount || 0,
      entry.deduction?.variation_deduction_amount || 0,
      entry.deduction?.bal_sauda || 0,
      entry.deduction?.quality_deduction || 0,
      entry.deduction?.dalali_amount || 0,
      entry.deduction?.total_deduction_amount || 0,
      getBroker(entry),
      entry.deduction?.tds_amount || 0,
      entry.deduction?.op_inop || "-",
      entry.deduction?.cd1_percentage_amount || 0,
      entry.deduction?.bank_commission || 0,
      getVehicleType(entry.vehicle_no)
    ]);
    
    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `po_comparison_comprehensive_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const extractPanFromGst = (gstNo: string): string => {
    if (!gstNo) return "";
    const pattern = /[A-Z]{5}[0-9]{4}[A-Z]{1}/;
    const result = gstNo.match(pattern);
    return result ? result[0] : "";
  };

  const handleDownloadPan = () => {
    if (entries.length === 0) {
      alert('No entries to download');
      return;
    }

    // Prepare CSV data with only PAN numbers
    const headers = ['PAN'];

    const csvData = entries.map((entry) => {
      const gstNo = entry.supplier?.gst_no || "";
      const panNo = extractPanFromGst(gstNo);
      return [panNo];
    });

    // Create CSV content
    const csvContent = [headers, ...csvData]
      .map(row => row.join(','))
      .join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pan_numbers_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handlePanStatusUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];

      // Read without header to see the structure
      const jsonData = XLSX.utils.sheet_to_json(worksheet) as Array<any>;

      // Create a map of PAN to status
      const panStatusMap: Record<string, string> = {};

      // Skip the first row if it contains headers
      const dataRows = jsonData[0]?.__EMPTY === '#' ? jsonData.slice(1) : jsonData;

      dataRows.forEach((row: any) => {
        // Try different possible column names
        const pan = row.PAN || row.__EMPTY_1 || row['PAN'] || '';
        const panStatus = row['PAN Status'] || row.__EMPTY_3 || row['PAN Status'] || '';

        if (pan && panStatus && typeof pan === 'string' && typeof panStatus === 'string') {
          const cleanPan = pan.trim().toUpperCase();
          const cleanStatus = panStatus.trim().toLowerCase() === 'operative' ? 'op' : 'inop';
          panStatusMap[cleanPan] = cleanStatus;
        }
      });

      // Match PAN from GST and collect updates
      const updates: Array<{ entry_id: string; op_inop: string }> = [];
      const extractedPANs: string[] = [];

      entries.forEach(entry => {
        const gstNo = entry.supplier?.gst_no || "";
        const pan = extractPanFromGst(gstNo);

        if (pan) {
          extractedPANs.push(pan);
        }

        if (pan && panStatusMap[pan]) {
          updates.push({
            entry_id: entry.weight_entry_id,
            op_inop: panStatusMap[pan]
          });
        }
      });

      if (updates.length === 0) {
        alert(`No matching PANs found in current entries\n\n` +
          `Excel PANs: ${Object.keys(panStatusMap).length}\n` +
          `Current page entries: ${entries.length}\n` +
          `PANs extracted from entries: ${extractedPANs.length}`);
        return;
      }

      // Call bulk update API
      const result = await bulkUpdateOpInop({ updates }).unwrap();

      alert(`${result.message}${result.errors ? `\n\nWarnings:\n${result.errors.join('\n')}` : ''}`);

      // Refresh the data
      refetch();

    } catch (error) {
      console.error('Error processing file:', error);
      alert('Error processing file. Please check the format and try again.');
    } finally {
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const clearFilters = () => {
    const clearedFilters = {
      vehicle_no: "",
      supplier_id: "",
      po_no: "",
      date_from: getTodayDate(),
      date_to: getTodayDate(),
      truckout: "all",
      qa_status: "true",
    };
    setFilters(clearedFilters);
    setDebouncedFilters(clearedFilters);
    setDateSelection("today");
    setCurrentPage(1);
  };

  const handlePanCsvUpload = async () => {
    setIsRunningAutomation(true);
    try {
      // Show immediate feedback
      alert('PAN CSV upload automation started! This will run in the background. Check console for progress.');

      const response = await fetch('http://localhost:8000/api/pan-csv-upload/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to run PAN CSV upload automation');
      }

      const result = await response.json();
      alert(result.message || 'PAN CSV upload completed successfully');
    } catch (error) {
      console.error('Error running PAN CSV upload automation:', error);
      alert('Error running PAN CSV upload automation. Please ensure the selenium_automation.py server is running on port 8000.');
    } finally {
      setIsRunningAutomation(false);
    }
  };

  const handlePanStatusDownload = async () => {
    setIsRunningAutomation(true);
    try {
      // Show immediate feedback
      alert('PAN status download automation started! This will run in the background. Check console for progress.');

      const response = await fetch('http://localhost:8000/api/pan-status-download/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to run PAN status download automation');
      }

      const result = await response.json();
      alert(result.message || 'PAN status download completed successfully');
    } catch (error) {
      console.error('Error running PAN status download automation:', error);
      alert('Error running PAN status download automation. Please ensure the selenium_automation.py server is running on port 8000.');
    } finally {
      setIsRunningAutomation(false);
    }
  };

  return (
    <div className="p-4 md:p-6 min-w-0">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">PO Comparison - Comprehensive View</h1>
          <p className="text-muted-foreground mt-1">
            Detailed comparison of purchase orders with weight bridge entries and deductions.
          </p>
        </div>
        <div className="flex gap-2">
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

            <div>
              <Label htmlFor="truckout">Truck Status</Label>
              <Select 
                value={filters.truckout || "all"} 
                onValueChange={(value) => setFilters(prev => ({ 
                  ...prev, 
                  truckout: value === "all" ? "" : value
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="true">Truck Out</SelectItem>
                  <SelectItem value="false">Truck In</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="qa_status">QA Status</Label>
              <Select 
                value={filters.qa_status === "" ? "all" : filters.qa_status} 
                onValueChange={(value) => setFilters(prev => ({ 
                  ...prev, 
                  qa_status: value === "all" ? "" : value
                }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All QA statuses</SelectItem>
                  <SelectItem value="true">QA Passed</SelectItem>
                  <SelectItem value="false">QA Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>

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
            <p className="text-muted-foreground mb-4">Failed to load weight bridge data</p>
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
            {/* Main Summary Stats - First Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-2xl font-bold text-blue-600">{entries.length}</p>
                <p className="text-sm text-muted-foreground">Total Entries</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <p className="text-2xl font-bold text-purple-600">
                  {formatNumber(entries.reduce((sum, entry) => sum + (entry.bag_quantity || 0), 0))}
                </p>
                <p className="text-sm text-muted-foreground">Total Bags</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-xl font-bold text-green-600">
                  {formatCurrency(entries.reduce((sum, entry) => sum + entry.total_amt, 0))}
                </p>
                <p className="text-sm text-muted-foreground">Total Bill Amount</p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
                <p className="text-xl font-bold text-red-600">
                  {formatCurrency(entries.reduce((sum, entry) =>
                    sum + (entry.deduction?.total_deduction_amount || 0), 0
                  ))}
                </p>
                <p className="text-sm text-muted-foreground">Total Deductions</p>
              </div>
            </div>

            {/* Deduction Breakdown - Second Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
              <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                <p className="text-xl font-bold text-orange-600">
                  {formatCurrency(entries.reduce((sum, entry) =>
                    sum + (entry.deduction?.tds_amount || 0), 0
                  ))}
                </p>
                <p className="text-sm text-muted-foreground">Total TDS</p>
              </div>
              <div className="text-center p-4 bg-indigo-50 rounded-lg border border-indigo-200">
                <p className="text-xl font-bold text-indigo-600">
                  {formatCurrency(entries.reduce((sum, entry) =>
                    sum + (entry.deduction?.dalali_amount || 0), 0
                  ))}
                </p>
                <p className="text-sm text-muted-foreground">Total Dalali</p>
              </div>
              <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="text-xl font-bold text-yellow-600">
                  {formatCurrency(entries.reduce((sum, entry) =>
                    sum + (entry.deduction?.cd1_percentage_amount || 0), 0
                  ))}
                </p>
                <p className="text-sm text-muted-foreground">Total CD1</p>
              </div>
              <div className="text-center p-4 bg-pink-50 rounded-lg border border-pink-200">
                <p className="text-xl font-bold text-pink-600">
                  {formatCurrency(entries.reduce((sum, entry) =>
                    sum + (entry.deduction?.bank_commission || 0), 0
                  ))}
                </p>
                <p className="text-sm text-muted-foreground">Bank Commission</p>
              </div>
            </div>

            {/* Broker-wise Dalali Summary */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold text-muted-foreground mb-4">Broker-wise Dalali Summary</h3>
              {(() => {
                // Group dalali by broker
                const brokerDalali: Record<string, number> = {};
                entries.forEach(entry => {
                  const brokerName = entry.purchase_order?.broker_name || 'Unknown Broker';
                  const dalaliAmount = entry.deduction?.dalali_amount || 0;
                  brokerDalali[brokerName] = (brokerDalali[brokerName] || 0) + dalaliAmount;
                });

                // Sort by dalali amount (descending)
                const sortedBrokers = Object.entries(brokerDalali)
                  .sort(([, a], [, b]) => b - a);

                if (sortedBrokers.length === 0) {
                  return <p className="text-sm text-muted-foreground text-center py-4">No broker data available</p>;
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sortedBrokers.map(([broker, amount]) => (
                      <div key={broker} className="flex flex-col space-y-2 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow">
                        <span className="text-sm font-medium text-gray-700 break-words leading-tight">{broker}</span>
                        <span className="text-lg font-bold text-indigo-600">{formatCurrency(amount)}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Comprehensive Table */}
      {!loading && !error && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Weight Bridge Entries with Deductions</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex items-center gap-2"
                  onClick={handleDownloadPan}
                  disabled={entries.length === 0}
                >
                  <Download className="h-4 w-4" />
                  Download PAN
                </Button>
                <Button
                  variant="outline"
                  className="flex items-center gap-2"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUpdating || entries.length === 0}
                >
                  {isUpdating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Upload PAN Status
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="flex items-center gap-2"
                  onClick={handlePanStatusDownload}
                  disabled={isRunningAutomation}
                >
                  {isRunningAutomation ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                      Running...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      PAN Status Download
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="flex items-center gap-2"
                  onClick={handlePanCsvUpload}
                  disabled={isRunningAutomation}
                >
                  {isRunningAutomation ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                      Running...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      PAN CSV Upload
                    </>
                  )}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={handlePanStatusUpload}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">Sr.No</TableHead>
                    <TableHead>Party Name</TableHead>
                    <TableHead>Vehicle No</TableHead>
                    <TableHead>Bags</TableHead>
                    <TableHead>Bill Wt (quintal)</TableHead>
                    <TableHead>Bill No</TableHead>
                    <TableHead>Bill Amount</TableHead>
                    <TableHead>Bag Type(Bar)</TableHead>
                    <TableHead>No of Bags</TableHead>
                    <TableHead>Gross (kg)</TableHead>
                    <TableHead>Tare (kg)</TableHead>
                    <TableHead>Var</TableHead>
                    <TableHead>PO Date</TableHead>
                    <TableHead>PO No</TableHead>
                    <TableHead>PO Rate</TableHead>
                    <TableHead>Bill Rate</TableHead>
                    <TableHead>PO Rate * Bill Wt</TableHead>
                    <TableHead>Bill Extra</TableHead>
                    <TableHead>Bar</TableHead>
                    <TableHead>Bar Ded</TableHead>
                    <TableHead>Labour</TableHead>
                    <TableHead>Var Ded</TableHead>
                    <TableHead>Bal Sauda</TableHead>
                    <TableHead>QualityDed</TableHead>
                    <TableHead>Dalali</TableHead>
                    <TableHead>Total Ded</TableHead>
                    <TableHead>Broker</TableHead>
                    <TableHead>TDS</TableHead>
                    <TableHead>OP/INOP</TableHead>
                    <TableHead>CD 1%</TableHead>
                    <TableHead>Bank Commission</TableHead>
                    <TableHead>UP/Non-UP</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isFiltersUpdating() ? (
                    // Show skeleton rows while filters are updating
                    Array.from({ length: 5 }).map((_, index) => (
                      <TableRow key={`skeleton-${index}`}>
                        {Array.from({ length: 33 }).map((_, cellIndex) => (
                          <TableCell key={cellIndex} className="whitespace-nowrap">
                            <Skeleton className="h-4 w-16" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : entries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={33} className="text-center py-8 text-muted-foreground">
                        No weight bridge entries found
                      </TableCell>
                    </TableRow>
                  ) : (
                    entries.map((entry, index) => (
                      <TableRow key={entry.weight_entry_id}>
                        <TableCell className="font-medium">{index + 1}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{entry.supplier.name}</div>
                            <div className="text-sm text-muted-foreground">{entry.supplier.license_no}</div>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{entry.vehicle_no}</TableCell>
                        <TableCell>{formatNumber(entry.bag_quantity)}</TableCell>
                        <TableCell>{formatNumber(entry.bill_weight)}</TableCell>
                        <TableCell>{entry.bill_no || "-"}</TableCell>
                        <TableCell>{formatCurrency(entry.bill_amount)}</TableCell>
                        <TableCell>{getBagType(entry)}</TableCell>
                        <TableCell>{getBardanaBagCount(entry)}</TableCell>
                        <TableCell>{formatNumber(entry.gross_weight)}</TableCell>
                        <TableCell>{formatNumber(entry.tare_weight)}</TableCell>
                        <TableCell>{formatNumber(entry.deduction?.variation || 0)}</TableCell>
                        <TableCell>
                          {entry.purchase_order?.po_date ? formatDate(entry.purchase_order.po_date) : "-"}
                        </TableCell>
                        <TableCell>{entry.po_no || "-"}</TableCell>
                        <TableCell>{formatCurrency(entry.po_rate)}</TableCell>
                        <TableCell>{formatCurrency(entry.rate)}</TableCell>
                        <TableCell>{formatCurrency(entry.total_amt)}</TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.bill_extra || 0)}</TableCell>
                        <TableCell>{getBardanaQualitySum(entry)}</TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.bardana_deduction || 0)}</TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.labour_amount || 0)}</TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.variation_deduction_amount || 0)}</TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.bal_sauda || 0)}</TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.quality_deduction || 0)}</TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.dalali_amount || 0)}</TableCell>
                        <TableCell className="font-medium text-red-600">
                          {formatCurrency(entry.deduction?.total_deduction_amount || 0)}
                        </TableCell>
                        <TableCell>{getBroker(entry)}</TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.tds_amount || 0)}</TableCell>
                        <TableCell>
                          <Badge variant={entry.deduction?.op_inop === 'op' ? 'default' : 'secondary'}>
                            {entry.deduction?.op_inop?.toUpperCase() || "-"}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.cd1_percentage_amount || 0)}</TableCell>
                        <TableCell>{formatCurrency(entry.deduction?.bank_commission || 0)}</TableCell>
                        <TableCell>{getVehicleType(entry.vehicle_no)}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-2">
                            {!entry.qa_status ? (
                              <Badge variant="secondary" className="flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" />
                                QA Not Done
                              </Badge>
                            ) : !entry.truckout ? (
                              <Badge variant="secondary" className="flex items-center gap-1">
                                <Truck className="h-3 w-3" />
                                Not Truckout Yet
                              </Badge>
                            ) : entry.delivery_type === 'PARTIAL' ? (
                              <>
                                <Badge variant="secondary" className="flex items-center gap-1">
                                  <AlertCircle className="h-3 w-3" />
                                  Partial Order
                                </Badge>
                                <div className="flex gap-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setSelectedPONumber(entry.po_no);
                                      setSelectedEntryForPOEntries(entry.weight_entry_id);
                                      setPoEntriesModalOpen(true);
                                    }}
                                    className="flex items-center gap-1 text-xs px-2 py-1"
                                  >
                                    <Eye className="h-3 w-3" />
                                    View
                                  </Button>
                                </div>
                              </>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedEntry(entry);
                                  setPoMatchModalOpen(true);
                                }}
                                className="flex items-center gap-1"
                              >
                                <Scale className="h-3 w-3" />
                                Match PO
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 p-4">
                <div className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages} ({weightBridgeData?.count || 0} total entries)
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

      {/* PO Match Modal */}
      <POMatchModal
        open={poMatchModalOpen}
        onOpenChange={setPoMatchModalOpen}
        poNumber={selectedEntry?.po_no || null}
      />

      {/* PO Entries Modal */}
      <POEntriesModal
        open={poEntriesModalOpen}
        onOpenChange={setPoEntriesModalOpen}
        poNumber={selectedPONumber}
        currentEntryId={selectedEntryForPOEntries}
        onPOClosed={() => {
          refetch(); // Refresh data after PO is closed
        }}
      />
    </div>
  );
}