import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Supplier } from '../api/apiSlice';

export interface SupplierState {
  selectedSupplier: Supplier | null;
  newlyCreatedSupplierId: string | null;
  isCreateModalOpen: boolean;
  isUpdateModalOpen: boolean;
  isDeleteModalOpen: boolean;
}

const initialState: SupplierState = {
  selectedSupplier: null,
  newlyCreatedSupplierId: null,
  isCreateModalOpen: false,
  isUpdateModalOpen: false,
  isDeleteModalOpen: false,
};

const supplierSlice = createSlice({
  name: 'suppliers',
  initialState,
  reducers: {
    setSelectedSupplier: (state, action: PayloadAction<Supplier | null>) => {
      state.selectedSupplier = action.payload;
    },
    setNewlyCreatedSupplierId: (state, action: PayloadAction<string | null>) => {
      state.newlyCreatedSupplierId = action.payload;
    },
    setCreateModalOpen: (state, action: PayloadAction<boolean>) => {
      state.isCreateModalOpen = action.payload;
    },
    setUpdateModalOpen: (state, action: PayloadAction<boolean>) => {
      state.isUpdateModalOpen = action.payload;
    },
    setDeleteModalOpen: (state, action: PayloadAction<boolean>) => {
      state.isDeleteModalOpen = action.payload;
    },
    clearNewlyCreatedSupplierId: (state) => {
      state.newlyCreatedSupplierId = null;
    },
  },
});

export const {
  setSelectedSupplier,
  setNewlyCreatedSupplierId,
  setCreateModalOpen,
  setUpdateModalOpen,
  setDeleteModalOpen,
  clearNewlyCreatedSupplierId,
} = supplierSlice.actions;

export default supplierSlice.reducer; 