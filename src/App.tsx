import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Provider } from 'react-redux';
import { store } from './store';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ReduxToast } from './components/ReduxToast';
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import TruckIn from "./pages/TruckIn";
import TruckOut from "./pages/TruckOut";
import QAPanel from "./pages/QAPanel";
import POComparison from "./pages/POComparison";
import AllOrders from "./pages/AllOrders";
import UserManagement from "./pages/UserManagement";
import BrokerManagement from "./pages/BrokerManagement";
import SupplierManagement from './pages/SupplierManagement';
import ProductManagement from './pages/ProductManagement';
import AddWeightBridgeEntry from './pages/AddWeightBridgeEntry';
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ReduxToast />
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/" element={<Layout />}>
                <Route index element={
                  <ProtectedRoute restrictedRoles={['BROKER']}>
                    <TruckIn />
                  </ProtectedRoute>
                } />
                <Route path="truck-in" element={
                  <ProtectedRoute restrictedRoles={['BROKER']}>
                    <TruckIn />
                  </ProtectedRoute>
                } />
                <Route path="truck-out" element={
                  <ProtectedRoute restrictedRoles={['BROKER']}>
                    <TruckOut />
                  </ProtectedRoute>
                } />
                <Route path="qa-panel" element={
                  <ProtectedRoute restrictedRoles={['BROKER']}>
                    <QAPanel />
                  </ProtectedRoute>
                } />
                <Route path="qa-panel/:truckId" element={
                  <ProtectedRoute restrictedRoles={['BROKER']}>
                    <QAPanel />
                  </ProtectedRoute>
                } />
                <Route path="po-comparison" element={
                  <ProtectedRoute restrictedRoles={['BROKER']}>
                    <POComparison />
                  </ProtectedRoute>
                } />
                <Route path="all-orders" element={
                  <ProtectedRoute>
                    <AllOrders />
                  </ProtectedRoute>
                } />
                <Route path="user-management" element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <UserManagement />
                  </ProtectedRoute>
                } />
                <Route path="broker-management" element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <BrokerManagement />
                  </ProtectedRoute>
                } />
                <Route path="supplier-management" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'SUPERVISOR']}>
                    <SupplierManagement />
                  </ProtectedRoute>
                } />
                <Route path="product-management" element={
                  <ProtectedRoute restrictedRoles={['BROKER']}>
                    <ProductManagement />
                  </ProtectedRoute>
                } />
                <Route path="weight-bridge/add" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'WEIGHT_OPERATOR', 'DATA_ENTRY']}>
                    <AddWeightBridgeEntry />
                  </ProtectedRoute>
                } />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </Provider>
  </ErrorBoundary>
);

export default App;
