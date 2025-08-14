import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { useGetSuppliersDropdownQuery } from '@/store/api/apiSlice';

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
  const { data, isLoading } = useGetSuppliersDropdownQuery();
  const suppliers = data?.data ?? [];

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