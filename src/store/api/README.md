# API Layer Refactoring

This directory contains a refactored, modular API layer built with RTK Query. The original monolithic `apiSlice.ts` has been split into focused, maintainable modules.

## 📁 File Structure

```
src/store/api/
├── index.ts              # Main exports and re-exports
├── apiSlice.ts           # Main API slice that combines all modules
├── types.ts              # All TypeScript interfaces and types
├── baseQuery.ts          # Base query configuration and token refresh logic
├── authApi.ts            # Authentication endpoints
├── userApi.ts            # User management endpoints
├── supplierApi.ts        # Supplier management endpoints
├── productApi.ts         # Product management endpoints
├── orderApi.ts           # Order items and purchase order endpoints
└── README.md             # This documentation
```

## 🏗️ Architecture

### **Modular Design**
Each domain has its own module with focused responsibilities:
- **Authentication**: Login, token refresh
- **Users**: User CRUD operations
- **Suppliers**: Supplier management
- **Products**: Product management
- **Orders**: Order items and purchase orders

### **Builder Pattern**
Each module exports a builder function that takes the RTK Query builder and returns endpoint definitions:

```typescript
// Example: authApi.ts
export const buildAuthEndpoints = (builder: any) => ({
  login: builder.mutation<LoginResponse, LoginRequest>({
    // endpoint definition
  }),
  refreshToken: builder.mutation<RefreshTokenResponse, { refresh: string }>({
    // endpoint definition
  }),
});
```

### **Centralized Configuration**
The main `apiSlice.ts` combines all modules using the spread operator:

```typescript
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Supplier', 'Product', 'OrderItem', 'PurchaseOrder'],
  endpoints: (builder) => ({
    ...buildAuthEndpoints(builder),
    ...buildUserEndpoints(builder),
    ...buildSupplierEndpoints(builder),
    ...buildProductEndpoints(builder),
    ...buildOrderItemEndpoints(builder),
    ...buildPurchaseOrderEndpoints(builder),
  }),
});
```

## 🚀 Benefits

### **1. Maintainability**
- **Single Responsibility**: Each file handles one domain
- **Easy Navigation**: Find specific endpoints quickly
- **Reduced Complexity**: Smaller, focused files

### **2. Scalability**
- **Easy to Add**: New domains can be added as separate modules
- **Independent Development**: Teams can work on different modules
- **Clear Boundaries**: Domain separation prevents conflicts

### **3. Reusability**
- **Modular Endpoints**: Can be used independently
- **Shared Types**: Centralized type definitions
- **Consistent Patterns**: Standardized structure across modules

### **4. Testing**
- **Isolated Testing**: Test each module independently
- **Mocking**: Easy to mock specific domains
- **Clear Dependencies**: Explicit imports and exports

## 📖 Usage

### **Basic Usage**
```typescript
// Import hooks from the main index
import { useGetUsersQuery, useCreateUserMutation } from '@/store/api';

// Use in components
const { data: users, isLoading } = useGetUsersQuery({ page: 1 });
const [createUser] = useCreateUserMutation();
```

### **Advanced Usage**
```typescript
// Import specific modules for custom configurations
import { buildUserEndpoints } from '@/store/api';

// Use in custom API slices
const customApiSlice = createApi({
  endpoints: (builder) => ({
    ...buildUserEndpoints(builder),
    // Add custom endpoints
  }),
});
```

### **Type Safety**
```typescript
// Import types for type-safe development
import { User, CreateUserRequest } from '@/store/api';

const handleCreateUser = (userData: CreateUserRequest) => {
  // TypeScript ensures correct data structure
};
```

## 🔧 Configuration

### **Base Query**
The `baseQuery.ts` file contains:
- **Authentication**: Automatic token handling
- **Token Refresh**: Automatic refresh on 401 errors
- **Error Handling**: Consistent error management
- **Logging**: Debug logging for development

### **Tag Types**
Cache invalidation tags are defined centrally:
- `'User'`: User-related data
- `'Supplier'`: Supplier-related data
- `'Product'`: Product-related data
- `'OrderItem'`: Order item data
- `'PurchaseOrder'`: Purchase order data

## 🛠️ Development

### **Adding New Endpoints**
1. **Add to existing module** (if domain exists):
   ```typescript
   // In userApi.ts
   export const buildUserEndpoints = (builder: any) => ({
     // existing endpoints...
     newEndpoint: builder.query<ResponseType, RequestType>({
       query: (params) => `/users/new-endpoint`,
       providesTags: ['User'],
     }),
   });
   ```

2. **Create new module** (for new domain):
   ```typescript
   // Create newDomainApi.ts
   export const buildNewDomainEndpoints = (builder: any) => ({
     // endpoint definitions
   });
   
   // Add to apiSlice.ts
   ...buildNewDomainEndpoints(builder),
   ```

### **Modifying Existing Endpoints**
1. **Find the module** containing the endpoint
2. **Update the endpoint** definition
3. **Update types** in `types.ts` if needed
4. **Test the changes**

### **Adding New Types**
1. **Add to `types.ts`**:
   ```typescript
   export interface NewType {
     id: string;
     name: string;
     // ... other properties
   }
   ```

2. **Use in modules**:
   ```typescript
   import { NewType } from './types';
   ```

## 🔍 Debugging

### **Logging**
Each module includes debug logging:
- **Request logging**: URL, method, body
- **Response logging**: Data, errors, status codes
- **Error logging**: Detailed error information

### **Cache Management**
- **Tag-based invalidation**: Automatic cache updates
- **Manual invalidation**: Force cache refresh when needed
- **Cache inspection**: Use Redux DevTools to inspect cache state

## 📋 Migration Guide

### **From Monolithic to Modular**
1. **Update imports**:
   ```typescript
   // Old
   import { useGetUsersQuery } from '@/store/api/apiSlice';
   
   // New
   import { useGetUsersQuery } from '@/store/api';
   ```

2. **No functional changes**: All hooks work the same way
3. **Better organization**: Easier to find and maintain code

## 🎯 Best Practices

### **1. Keep Modules Focused**
- Each module should handle one domain
- Avoid mixing concerns across modules

### **2. Use Consistent Naming**
- `build[Domain]Endpoints` for builder functions
- `use[Action][Entity]Query/Mutation` for hooks

### **3. Maintain Type Safety**
- Define types in `types.ts`
- Use TypeScript generics for flexibility
- Export types for external use

### **4. Follow RTK Query Patterns**
- Use `providesTags` for queries
- Use `invalidatesTags` for mutations
- Implement proper error handling

### **5. Document Changes**
- Update this README when adding new modules
- Document breaking changes
- Keep examples up to date

## 🔮 Future Enhancements

### **Potential Improvements**
- **Code Splitting**: Lazy load modules for better performance
- **Custom Hooks**: Create domain-specific custom hooks
- **Validation**: Add request/response validation
- **Caching Strategies**: Implement advanced caching patterns
- **Error Boundaries**: Add error boundary components

### **Scalability Considerations**
- **Micro-frontends**: Each module can be used independently
- **API Versioning**: Easy to handle multiple API versions
- **Feature Flags**: Conditional endpoint loading
- **Performance Monitoring**: Add performance tracking

---

This refactored structure provides a solid foundation for scalable, maintainable API management in your React application. 