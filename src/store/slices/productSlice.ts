import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

// Types
export interface Product {
  product_id: string;
  name: string;
  hsn_code: string;
  created_at: string;
  updated_at: string;
}

export interface CreateProductRequest {
  name: string;
  hsn_code: string;
}

export interface ProductState {
  products: Product[];
  loading: boolean;
  error: string | null;
  currentPage: number;
  totalPages: number;
  searchQuery: string;
  selectedProduct: Product | null;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  newlyCreatedProductId: string | null;
  hsnCodes: Array<{ hsn_code: string; count: number }>;
  dropdownProducts: Array<{ product_id: string; name: string; hsn_code: string }>;
}

const initialState: ProductState = {
  products: [],
  loading: false,
  error: null,
  currentPage: 1,
  totalPages: 1,
  searchQuery: '',
  selectedProduct: null,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  newlyCreatedProductId: null,
  hsnCodes: [],
  dropdownProducts: [],
};

// Async thunks
export const fetchProducts = createAsyncThunk(
  'products/fetchProducts',
  async ({ page, search }: { page: number; search: string }, { rejectWithValue }) => {
    try {
      // This will be implemented when we add product APIs to apiService
      // const response = await apiService.getProducts(page, search);
      // if (response.success && response.data) {
      //   return {
      //     products: response.data.results || [],
      //     count: response.data.count || 0,
      //     page,
      //     search,
      //   };
      // } else {
      //   return rejectWithValue('Failed to fetch products');
      // }
      
      // Placeholder for now
      return {
        products: [],
        count: 0,
        page,
        search,
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch products');
    }
  }
);

export const createProduct = createAsyncThunk(
  'products/createProduct',
  async (productData: CreateProductRequest, { rejectWithValue }) => {
    try {
      // This will be implemented when we add product APIs to apiService
      // const response = await apiService.createProduct(productData);
      // if (response.success && response.data) {
      //   return response.data;
      // } else {
      //   return rejectWithValue('Failed to create product');
      // }
      
      // Placeholder for now
      return rejectWithValue('Product APIs not yet implemented');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create product');
    }
  }
);

export const updateProduct = createAsyncThunk(
  'products/updateProduct',
  async ({ productId, data }: { productId: string; data: Partial<CreateProductRequest> }, { rejectWithValue }) => {
    try {
      // This will be implemented when we add product APIs to apiService
      // const response = await apiService.updateProduct(productId, data);
      // if (response.success && response.data) {
      //   return response.data;
      // } else {
      //   return rejectWithValue('Failed to update product');
      // }
      
      // Placeholder for now
      return rejectWithValue('Product APIs not yet implemented');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update product');
    }
  }
);

export const deleteProduct = createAsyncThunk(
  'products/deleteProduct',
  async (productId: string, { rejectWithValue }) => {
    try {
      // This will be implemented when we add product APIs to apiService
      // const response = await apiService.deleteProduct(productId);
      // if (response.success) {
      //   return productId;
      // } else {
      //   return rejectWithValue('Failed to delete product');
      // }
      
      // Placeholder for now
      return rejectWithValue('Product APIs not yet implemented');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete product');
    }
  }
);

export const fetchHsnCodes = createAsyncThunk(
  'products/fetchHsnCodes',
  async (_, { rejectWithValue }) => {
    try {
      // This will be implemented when we add product APIs to apiService
      // const response = await apiService.getHsnCodes();
      // if (response.success && response.data) {
      //   return response.data;
      // } else {
      //   return rejectWithValue('Failed to fetch HSN codes');
      // }
      
      // Placeholder for now
      return rejectWithValue('Product APIs not yet implemented');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch HSN codes');
    }
  }
);

export const fetchProductsDropdown = createAsyncThunk(
  'products/fetchProductsDropdown',
  async (_, { rejectWithValue }) => {
    try {
      // This will be implemented when we add product APIs to apiService
      // const response = await apiService.getProductsDropdown();
      // if (response.success && response.data) {
      //   return response.data;
      // } else {
      //   return rejectWithValue('Failed to fetch products dropdown');
      // }
      
      // Placeholder for now
      return rejectWithValue('Product APIs not yet implemented');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch products dropdown');
    }
  }
);

// Slice
const productSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    setCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    setSelectedProduct: (state, action: PayloadAction<Product | null>) => {
      state.selectedProduct = action.payload;
    },
    clearNewlyCreatedProduct: (state) => {
      state.newlyCreatedProductId = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Products
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = action.payload.products;
        state.totalPages = Math.ceil(action.payload.count / 20);
        state.currentPage = action.payload.page;
        state.searchQuery = action.payload.search;
        state.error = null;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      
      // Create Product
      .addCase(createProduct.pending, (state) => {
        state.isCreating = true;
        state.error = null;
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.isCreating = false;
        state.newlyCreatedProductId = action.payload.product_id;
        state.error = null;
        // Clear the highlight after 3 seconds
        setTimeout(() => {
          state.newlyCreatedProductId = null;
        }, 3000);
      })
      .addCase(createProduct.rejected, (state, action) => {
        state.isCreating = false;
        state.error = action.payload as string;
      })
      
      // Update Product
      .addCase(updateProduct.pending, (state) => {
        state.isUpdating = true;
        state.error = null;
      })
      .addCase(updateProduct.fulfilled, (state, action) => {
        state.isUpdating = false;
        state.selectedProduct = null;
        state.error = null;
      })
      .addCase(updateProduct.rejected, (state, action) => {
        state.isUpdating = false;
        state.error = action.payload as string;
      })
      
      // Delete Product
      .addCase(deleteProduct.pending, (state) => {
        state.isDeleting = true;
        state.error = null;
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.isDeleting = false;
        state.products = state.products.filter(p => p.product_id !== action.payload);
        state.error = null;
      })
      .addCase(deleteProduct.rejected, (state, action) => {
        state.isDeleting = false;
        state.error = action.payload as string;
      })
      
      // Fetch HSN Codes
      .addCase(fetchHsnCodes.fulfilled, (state, action) => {
        state.hsnCodes = action.payload;
        state.error = null;
      })
      .addCase(fetchHsnCodes.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      
      // Fetch Products Dropdown
      .addCase(fetchProductsDropdown.fulfilled, (state, action) => {
        state.dropdownProducts = action.payload;
        state.error = null;
      })
      .addCase(fetchProductsDropdown.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  setCurrentPage,
  setSearchQuery,
  setSelectedProduct,
  clearNewlyCreatedProduct,
  clearError,
} = productSlice.actions;

export default productSlice.reducer; 