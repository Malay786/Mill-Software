import React from 'react';
import { useGetWeightBridgeEntriesQuery, useGetTodaySummaryQuery } from '@/store/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export function WeightBridgeTest() {
  const { 
    data: weightBridgeData, 
    isLoading: weightBridgeLoading, 
    error: weightBridgeError 
  } = useGetWeightBridgeEntriesQuery({
    page: 1,
    ordering: '-entry_time'
  });

  const { 
    data: todaySummaryData, 
    isLoading: todaySummaryLoading 
  } = useGetTodaySummaryQuery(undefined);

  if (weightBridgeLoading || todaySummaryLoading) {
    return <LoadingSpinner />;
  }

  if (weightBridgeError) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-red-500">Error loading weight bridge data: {JSON.stringify(weightBridgeError)}</p>
        </CardContent>
      </Card>
    );
  }

  const entries = weightBridgeData?.data?.results || [];
  const todaySummary = todaySummaryData?.data;

  return (
    <div className="p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Weight Bridge API Test</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold">Today's Summary:</h3>
              {todaySummary ? (
                <div className="text-sm text-muted-foreground">
                  <p>Date: {todaySummary.date}</p>
                  <p>Total Entries: {todaySummary.total_entries}</p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No summary data available</p>
              )}
            </div>

            <div>
              <h3 className="font-semibold">Weight Bridge Entries ({entries.length}):</h3>
              {entries.length > 0 ? (
                <div className="space-y-2">
                  {entries.slice(0, 5).map((entry) => (
                    <div key={entry.weight_entry_id} className="border rounded p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">{entry.vehicle_no}</p>
                          <p className="text-sm text-muted-foreground">{entry.supplier.name}</p>
                        </div>
                        <Badge variant={entry.truckout ? 'default' : 'destructive'}>
                          {entry.truckout ? 'Completed' : 'Pending'}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm mt-2">
                        <div>
                          <span className="font-medium">Gross Weight:</span> {entry.gross_weight}kg
                        </div>
                        <div>
                          <span className="font-medium">Net Weight:</span> {entry.net_weight}kg
                        </div>
                        <div>
                          <span className="font-medium">Rate:</span> ₹{entry.rate}
                        </div>
                        <div>
                          <span className="font-medium">Total:</span> ₹{entry.total_amount}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Entry Time: {new Date(entry.entry_time).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No entries found</p>
              )}
            </div>

            <div>
              <h3 className="font-semibold">API Response:</h3>
              <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-40">
                {JSON.stringify(weightBridgeData, null, 2)}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 