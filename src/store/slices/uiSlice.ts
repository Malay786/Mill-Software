import { createSlice, PayloadAction } from '@reduxjs/toolkit';

// Types
export interface UIState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  toast: {
    show: boolean;
    title: string;
    description: string;
    variant: 'default' | 'destructive' | 'success';
  };
  loading: {
    global: boolean;
    suppliers: boolean;
    products: boolean;
  };
}

const initialState: UIState = {
  sidebarOpen: false,
  theme: 'light',
  toast: {
    show: false,
    title: '',
    description: '',
    variant: 'default',
  },
  loading: {
    global: false,
    suppliers: false,
    products: false,
  },
};

// Slice
const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload;
    },
    showToast: (state, action: PayloadAction<{
      title: string;
      description: string;
      variant?: 'default' | 'destructive' | 'success';
    }>) => {
      state.toast = {
        show: true,
        title: action.payload.title,
        description: action.payload.description,
        variant: action.payload.variant || 'default',
      };
    },
    hideToast: (state) => {
      state.toast.show = false;
    },
    setGlobalLoading: (state, action: PayloadAction<boolean>) => {
      state.loading.global = action.payload;
    },
    setSuppliersLoading: (state, action: PayloadAction<boolean>) => {
      state.loading.suppliers = action.payload;
    },
    setProductsLoading: (state, action: PayloadAction<boolean>) => {
      state.loading.products = action.payload;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarOpen,
  setTheme,
  showToast,
  hideToast,
  setGlobalLoading,
  setSuppliersLoading,
  setProductsLoading,
} = uiSlice.actions;

export default uiSlice.reducer; 