import React, { useState, useEffect } from 'react';
import { apiService } from '../lib/api';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

interface SupplierDropdownProps {
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function SupplierDropdown({ 
  value, 
  onValueChange, 
  placeholder = "Select supplier", 
  disabled = false 
}: SupplierDropdownProps) {
  const [suppliers, setSuppliers] = useState<{supplier_id: string, name: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    setIsLoading(true);
    try {
      const response = await apiService.getSuppliersDropdown();
      if (response.success && response.data) {
        setSuppliers(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch suppliers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled || isLoading}>
      <SelectTrigger>
        <SelectValue placeholder={isLoading ? "Loading..." : placeholder} />
      </SelectTrigger>
      <SelectContent>
        {suppliers.length === 0 ? (
          <SelectItem value="" disabled>
            {isLoading ? "Loading suppliers..." : "No suppliers available"}
          </SelectItem>
        ) : (
          suppliers.map((supplier) => (
            <SelectItem key={supplier.supplier_id} value={supplier.supplier_id}>
              {supplier.name}
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
} 