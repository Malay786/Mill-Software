import { useState, useEffect, useCallback } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { useGetTruckoutEntriesQuery, WeightBridgeEntry, useGetFinishedGoodsEntriesQuery, FinishedGoodsEntry, useDownloadFinishedGoodsPDFMutation } from "@/store/api";
import { useAppSelector } from "@/store/hooks";
import { useToast } from "@/hooks/use-toast";

export default function TruckOut() {
  const [currentPage, setCurrentPage] = useState(1);
  const [finishedGoodsPage, setFinishedGoodsPage] = useState(1);
  const [filters, setFilters] = useState({
    vehicle_no: "",
    supplier_id: "",
    po_no: "",
    date_from: "",
    date_to: "",
  });

  // Finished Goods filters
  const [finishedGoodsFilters, setFinishedGoodsFilters] = useState({
    date: "",
  });

  // Debounced filters for API calls
  const [debouncedFilters, setDebouncedFilters] = useState({
    vehicle_no: "",
    supplier_id: "",
    po_no: "",
    date_from: "",
    date_to: "",
  });

  // Debounced filters for Finished Goods
  const [debouncedFinishedGoodsFilters, setDebouncedFinishedGoodsFilters] = useState({
    date: "",
  });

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

  // Debouncing effect for Finished Goods filters
  useEffect(() => {
    // Date filter updates immediately
    setDebouncedFinishedGoodsFilters(finishedGoodsFilters);
  }, [finishedGoodsFilters]);

  // Check if filters are updating to show skeleton
  const isFiltersUpdating = () => {
    // For dropdown filters (date_from, date_to) - show skeleton immediately when changed
    const dropdownFiltersChanged = 
      filters.date_from !== debouncedFilters.date_from ||
      filters.date_to !== debouncedFilters.date_to;
    
    // For text inputs - only show skeleton if they meet the 3-character rule and are different
    const textFiltersChanged = 
      (filters.vehicle_no !== debouncedFilters.vehicle_no && (filters.vehicle_no.length >= 3 || filters.vehicle_no.length === 0)) ||
      (filters.po_no !== debouncedFilters.po_no && (filters.po_no.length >= 3 || filters.po_no.length === 0));
    
    return dropdownFiltersChanged || textFiltersChanged;
  };

  // Check if Finished Goods filters are updating
  const isFinishedGoodsFiltersUpdating = () => {
    return finishedGoodsFilters.date !== debouncedFinishedGoodsFilters.date;
  };

  const { data, isLoading, error } = useGetTruckoutEntriesQuery({ 
    page: currentPage,
    ...debouncedFilters
  });
  const entries: WeightBridgeEntry[] = data?.results || [];
  const totalPages = data?.count ? Math.ceil(data.count / 10) : 0;

  // Finished Goods query - only show entries that have completed truck out
  const finishedGoodsQueryParams: any = {
    page: finishedGoodsPage,
    ordering: '-entry_time',
    is_loaded: true, // Only show entries that have completed truck out (when "Mark Truck OUT" is clicked)
  };

  // Add date filter if provided - filter for entries on that specific date
  if (debouncedFinishedGoodsFilters.date) {
    // Filter for entries on the selected date (from 00:00:00 to 23:59:59)
    const selectedDate = debouncedFinishedGoodsFilters.date;
    // Start of day
    finishedGoodsQueryParams.entry_time__gte = `${selectedDate}T00:00:00`;
    // End of day
    finishedGoodsQueryParams.entry_time__lte = `${selectedDate}T23:59:59`;
  }

  const { 
    data: finishedGoodsData, 
    isLoading: finishedGoodsLoading, 
    error: finishedGoodsError 
  } = useGetFinishedGoodsEntriesQuery(finishedGoodsQueryParams);
  
  const finishedGoodsEntries: FinishedGoodsEntry[] = finishedGoodsData?.data?.results || [];
  const finishedGoodsTotalPages = finishedGoodsData?.data?.count ? Math.ceil(finishedGoodsData.data.count / 10) : 0;
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { toast } = useToast();
  const [downloadFinishedGoodsPDF] = useDownloadFinishedGoodsPDFMutation();

  const handleQAPanel = (entry: WeightBridgeEntry) => {
    // Check if user is accountant and deny access
    if (user?.role === 'ACCOUNTANT') {
      toast({
        title: "Access Denied",
        description: "You can't access QA panel - no permission",
        variant: "destructive",
      });
      return;
    }
    
    navigate(`/qa-panel/${entry.weight_entry_id}`, { state: { entry } });
  };

  const handleDownloadFinishedGoodsPDF = async (entry: FinishedGoodsEntry) => {
    try {
      // Check if entry has bill image
      if (!entry.bill_image_path) {
        toast({
          title: "No Bill Image",
          description: "This entry doesn't have a bill image to download",
          variant: "destructive",
        });
        return;
      }

      const blob = await downloadFinishedGoodsPDF(entry.entry_id).unwrap();

      // If S3 response, backend returns JSON; blob.type should be application/json
      if (blob && typeof (blob as any).type === 'string' && (blob as any).type.includes('application/json')) {
        const text = await (blob as Blob).text();
        try {
          const data = JSON.parse(text);
          if (data?.success && data?.download_url) {
            window.open(data.download_url, '_blank');
            return;
          }
          toast({ 
            title: 'Download failed', 
            description: data?.error || 'Unable to get download URL', 
            variant: 'destructive' 
          });
          return;
        } catch {
          toast({ 
            title: 'Download failed', 
            description: 'Invalid response while fetching PDF', 
            variant: 'destructive' 
          });
          return;
        }
      }

      // Otherwise, treat as a PDF blob and trigger browser download
      const pdfBlob = blob as Blob;
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finished_goods_${entry.entry_id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ 
        title: 'Download started', 
        description: 'Your PDF is downloading...', 
        variant: 'default' 
      });
    } catch (e: any) {
      toast({ 
        title: 'Download failed', 
        description: e?.data?.error || 'Could not download PDF', 
        variant: 'destructive' 
      });
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Truck Out</h1>
        <p className="text-muted-foreground mt-1">List of all truck-out entries.</p>
      </div>

      <Card className="mb-6">
        <CardHeader>
                      <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filters */}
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
          <div className="mb-4">
            <Button 
              variant="outline" 
              onClick={() => {
                const clearedFilters = {
                  vehicle_no: "",
                  supplier_id: "",
                  po_no: "",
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

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">Vehicle No</TableHead>
              <TableHead className="whitespace-nowrap">Supplier</TableHead>
              <TableHead className="whitespace-nowrap">Gross Wt (kg)</TableHead>
              <TableHead className="whitespace-nowrap">Tare Wt (kg)</TableHead>
              <TableHead className="whitespace-nowrap">Net Wt (kg)</TableHead>
              <TableHead className="whitespace-nowrap">Bill Wt (quintal)</TableHead>
              <TableHead className="whitespace-nowrap">Bags</TableHead>
              <TableHead className="whitespace-nowrap">Rate</TableHead>
              <TableHead className="whitespace-nowrap">Total Amount</TableHead>
              <TableHead className="whitespace-nowrap">PO No</TableHead>
              <TableHead className="whitespace-nowrap">Bill No</TableHead>
              <TableHead className="whitespace-nowrap">Entry Time</TableHead>
              <TableHead className="whitespace-nowrap">Truckout Time</TableHead>
              <TableHead className="whitespace-nowrap">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isFiltersUpdating() ? (
              // Show skeleton rows while filters are updating
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={`skeleton-${index}`}>
                  {Array.from({ length: 14 }).map((_, cellIndex) => (
                    <TableCell key={cellIndex} className="whitespace-nowrap">
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : isLoading ? (
              <TableRow>
                <TableCell colSpan={14} className="text-center py-8 text-muted-foreground">
                  Loading...
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={14} className="text-center py-8 text-destructive">
                  Failed to load entries
                </TableCell>
              </TableRow>
            ) : entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={14} className="text-center py-8 text-muted-foreground">
                  No truck-out entries found
                </TableCell>
              </TableRow>
            ) : (
              entries.map((entry) => (
                <TableRow key={entry.weight_entry_id}>
                  <TableCell className="font-medium whitespace-nowrap">{entry.vehicle_no}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.supplier.name}</TableCell>
                  <TableCell className="whitespace-nowrap">{Number(entry.gross_weight).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{Number(entry.tare_weight).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{Number(entry.net_weight).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{Number(entry.bill_weight).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.bag_quantity}</TableCell>
                  <TableCell className="whitespace-nowrap">₹{Number(entry.rate).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">₹{Number(entry.total_amt ?? entry.total_amount).toFixed(2)}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.po_no || '-'}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.bill_no || '-'}</TableCell>
                  <TableCell className="whitespace-nowrap">{new Date(entry.entry_time).toLocaleString()}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.truckout_time ? new Date(entry.truckout_time).toLocaleString() : '-'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => handleQAPanel(entry)}
                    >
                      QA Panel
                    </Button>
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
            Page {currentPage} of {totalPages} ({data?.count || 0} total entries)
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

      {/* Finished Goods Truck Out Section */}
      <div className="mb-6 mt-8">
        <h2 className="text-2xl font-bold text-foreground mb-2">Finished Goods Truck Out</h2>
        <p className="text-muted-foreground mb-4">List of all finished goods truck-out entries.</p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <Label htmlFor="fg_date">Date</Label>
              <Input
                id="fg_date"
                type="date"
                value={finishedGoodsFilters.date}
                onChange={(e) => setFinishedGoodsFilters(prev => ({ ...prev, date: e.target.value }))}
              />
            </div>
          </div>

          {/* Clear Filters Button */}
          <div className="mb-4">
            <Button 
              variant="outline" 
              onClick={() => {
                const clearedFilters = {
                  date: "",
                };
                setFinishedGoodsFilters(clearedFilters);
                setDebouncedFinishedGoodsFilters(clearedFilters);
                setFinishedGoodsPage(1);
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Vehicle Number</TableHead>
                  <TableHead className="whitespace-nowrap">Empty Truck Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Entry Time</TableHead>
                  <TableHead className="whitespace-nowrap">Loaded Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Departure Time</TableHead>
                  <TableHead className="whitespace-nowrap">Party</TableHead>
                  <TableHead className="whitespace-nowrap">Bill Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Number of Bags</TableHead>
                  <TableHead className="whitespace-nowrap">Net Weight (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Variance (kg)</TableHead>
                  <TableHead className="whitespace-nowrap">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isFinishedGoodsFiltersUpdating() ? (
                  // Show skeleton rows while filters are updating
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`skeleton-fg-${index}`}>
                      {Array.from({ length: 11 }).map((_, cellIndex) => (
                        <TableCell key={cellIndex} className="whitespace-nowrap">
                          <Skeleton className="h-4 w-20" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : finishedGoodsLoading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : finishedGoodsError ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-destructive">
                      Failed to load entries
                    </TableCell>
                  </TableRow>
                ) : finishedGoodsEntries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                      No finished goods entries found
                    </TableCell>
                  </TableRow>
                ) : (
                  finishedGoodsEntries.map((entry) => {
                    const totalBags = entry.bag_50kg_count + entry.bag_30kg_count + entry.bag_20kg_count;
                    return (
                      <TableRow key={entry.entry_id}>
                        <TableCell className="font-medium whitespace-nowrap">{entry.vehicle_no}</TableCell>
                        <TableCell className="whitespace-nowrap">{Number(entry.empty_truck_weight).toFixed(2)}</TableCell>
                        <TableCell className="whitespace-nowrap">{new Date(entry.entry_time).toLocaleString()}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {entry.loaded_weight ? Number(entry.loaded_weight).toFixed(2) : '-'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {entry.departure_time ? new Date(entry.departure_time).toLocaleString() : '-'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{entry.party_name || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {entry.bill_weight ? Number(entry.bill_weight).toFixed(2) : '-'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{totalBags}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {entry.net_weight ? Number(entry.net_weight).toFixed(2) : '-'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {entry.variance !== null && entry.variance !== undefined ? Number(entry.variance).toFixed(2) : '-'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {entry.bill_image_path ? (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleDownloadFinishedGoodsPDF(entry)}
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Download
                            </Button>
                          ) : (
                            <span className="text-muted-foreground text-sm">No bill</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {finishedGoodsTotalPages > 1 && (
            <div className="flex items-center justify-between mt-4 p-4">
              <div className="text-sm text-muted-foreground">
                Page {finishedGoodsPage} of {finishedGoodsTotalPages} ({finishedGoodsData?.data?.count || 0} total entries)
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFinishedGoodsPage(prev => Math.max(1, prev - 1))}
                  disabled={finishedGoodsPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                {/* Page Selection */}
                <Select value={finishedGoodsPage.toString()} onValueChange={(value) => setFinishedGoodsPage(parseInt(value))}>
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: finishedGoodsTotalPages }, (_, i) => i + 1).map((page) => (
                      <SelectItem key={page} value={page.toString()}>
                        {page}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFinishedGoodsPage(prev => Math.min(finishedGoodsTotalPages, prev + 1))}
                  disabled={finishedGoodsPage === finishedGoodsTotalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}