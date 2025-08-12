# Redux Toolkit Integration Guide

This project has been modernized with Redux Toolkit for better state management, replacing class-based components with functional components, and implementing proper error handling with axios.

## 🚀 **What's New**

### ✅ **Modernized Architecture**
- **Redux Toolkit** for centralized state management
- **Functional Components** only (no class components)
- **Axios** instead of fetch for better HTTP handling
- **Proper Error Handling** with custom error classes
- **Error Boundaries** for graceful error recovery
- **Loading States** with reusable components

### ✅ **Enhanced Developer Experience**
- **TypeScript** support throughout
- **Redux DevTools** integration
- **Automatic action creators**
- **Immutable updates** with Immer
- **Async thunks** for API calls

## 📁 **Project Structure**

```
src/
├── store/                          # Redux store configuration
│   ├── index.ts                    # Main store setup
│   ├── hooks.ts                    # Typed Redux hooks
│   └── slices/                     # Redux slices
│       ├── authSlice.ts            # Authentication state
│       ├── supplierSlice.ts        # Supplier management
│       ├── productSlice.ts         # Product management (ready)
│       └── uiSlice.ts              # UI state (toast, loading, etc.)
├── hooks/                          # Custom hooks
│   ├── use-auth-redux.tsx          # Redux-based auth hook
│   ├── use-suppliers-redux.tsx     # Redux-based supplier hook
│   └── use-toast-redux.tsx         # Redux-based toast hook
├── components/                     # UI components
│   ├── ErrorBoundary.tsx           # Error boundary component
│   └── LoadingSpinner.tsx          # Loading components
└── lib/
    └── api.ts                      # Axios-based API service
```

## 🔧 **Redux Store Setup**

### **Main Store Configuration**
```typescript
// src/store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import supplierReducer from './slices/supplierSlice';
import productReducer from './slices/productSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    suppliers: supplierReducer,
    products: productReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
        ignoredActionPaths: ['meta.arg', 'payload.timestamp'],
        ignoredPaths: ['items.dates'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

### **Typed Hooks**
```typescript
// src/store/hooks.ts
import { useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux';
import type { RootState, AppDispatch } from './index';

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
```

## 🎯 **Redux Slices**

### **1. Auth Slice**
Manages authentication state including login, logout, and token refresh.

```typescript
// Key features:
- User authentication state
- Token management (access & refresh)
- Automatic token refresh
- Loading states
- Error handling
```

### **2. Supplier Slice**
Manages supplier CRUD operations with pagination and search.

```typescript
// Key features:
- Supplier list with pagination
- Create, update, delete operations
- Search functionality
- Loading states for each operation
- New supplier highlighting
```

### **3. Product Slice**
Ready for product management APIs (currently placeholder).

```typescript
// Key features:
- Product CRUD operations
- HSN codes management
- Dropdown data for forms
- Loading states
```

### **4. UI Slice**
Manages global UI state like toasts, loading, and theme.

```typescript
// Key features:
- Toast notifications
- Global loading states
- Theme management
- Sidebar state
```

## 🪝 **Custom Hooks**

### **useAuth Hook**
```typescript
const { 
  user, 
  isAuthenticated, 
  loading, 
  error,
  login, 
  logout, 
  refreshToken 
} = useAuth();
```

### **useSuppliers Hook**
```typescript
const {
  suppliers,
  loading,
  error,
  currentPage,
  totalPages,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  setCurrentPage,
  setSearchQuery
} = useSuppliers();
```

### **useToast Hook**
```typescript
const { show: showToast, hide: hideToast } = useToast();

// Usage:
showToast({
  title: "Success",
  description: "Operation completed successfully",
  variant: "success"
});
```

## 🔄 **Migration Guide**

### **Before (useState approach):**
```typescript
const [suppliers, setSuppliers] = useState([]);
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);

const fetchSuppliers = async () => {
  setLoading(true);
  try {
    const response = await apiService.getSuppliers();
    setSuppliers(response.data);
  } catch (error) {
    setError(error.message);
  } finally {
    setLoading(false);
  }
};
```

### **After (Redux approach):**
```typescript
const { 
  suppliers, 
  loading, 
  error, 
  fetchSuppliers 
} = useSuppliers();

// Auto-fetches on component mount
// State is managed globally
// Loading and error states handled automatically
```

## 🛠 **API Service (Axios)**

### **Key Features:**
- **Automatic token management**
- **Request/response interceptors**
- **Token refresh on 401 errors**
- **Custom error handling**
- **Timeout configuration**
- **Type-safe responses**

```typescript
// Example usage:
const response = await apiService.createSupplier(supplierData);
if (response.success) {
  // Handle success
} else {
  // Handle error
}
```

## 🚨 **Error Handling**

### **Error Boundary**
Catches React errors and displays user-friendly error messages.

### **API Error Handling**
```typescript
export class ApiError extends Error {
  public status: number;
  public data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}
```

### **Toast Notifications**
Automatic error display using Redux-managed toast system.

## 📱 **Loading States**

### **Reusable Components:**
```typescript
<LoadingSpinner size="md" text="Loading suppliers..." />
<PageLoadingSpinner text="Initializing..." />
<CardLoadingSpinner text="Fetching data..." />
```

## 🎨 **Benefits of This Setup**

### ✅ **State Management**
- **Centralized state** - All app state in one place
- **Predictable updates** - Redux ensures consistent state changes
- **Time-travel debugging** - Redux DevTools for debugging
- **Performance optimization** - Automatic memoization

### ✅ **Developer Experience**
- **Type safety** - Full TypeScript support
- **Auto-completion** - IDE support for all actions and state
- **Error boundaries** - Graceful error handling
- **Loading states** - Better UX with loading indicators

### ✅ **Maintainability**
- **Separation of concerns** - Clear boundaries between UI and logic
- **Reusable hooks** - Custom hooks for common patterns
- **Testable code** - Easy to unit test Redux logic
- **Scalable architecture** - Easy to add new features

## 🚀 **Getting Started**

1. **Install dependencies:**
   ```bash
   npm install @reduxjs/toolkit react-redux axios
   ```

2. **Use Redux hooks in components:**
   ```typescript
   import { useAuth } from '../hooks/use-auth-redux';
   import { useSuppliers } from '../hooks/use-suppliers-redux';
   ```

3. **Dispatch actions:**
   ```typescript
   const dispatch = useAppDispatch();
   dispatch(createSupplier(supplierData));
   ```

4. **Access state:**
   ```typescript
   const suppliers = useAppSelector(state => state.suppliers.suppliers);
   ```

## 🔧 **Development Tools**

### **Redux DevTools**
Install the Redux DevTools browser extension for:
- State inspection
- Action history
- Time-travel debugging
- Performance profiling

### **TypeScript Support**
Full type safety with:
- Typed selectors
- Typed actions
- Typed state
- Auto-completion

## 📚 **Best Practices**

1. **Use typed hooks** - Always use `useAppDispatch` and `useAppSelector`
2. **Handle loading states** - Show loading indicators for better UX
3. **Error boundaries** - Wrap components in error boundaries
4. **Toast notifications** - Use Redux-managed toasts for user feedback
5. **Async thunks** - Use createAsyncThunk for API calls
6. **Immutable updates** - Let Redux Toolkit handle immutability

## 🎯 **Next Steps**

1. **Add more slices** for other features
2. **Implement persistence** with redux-persist
3. **Add middleware** for logging, analytics, etc.
4. **Optimize performance** with selectors
5. **Add tests** for Redux logic

This setup provides a solid foundation for scalable, maintainable React applications with excellent developer experience and user experience. 