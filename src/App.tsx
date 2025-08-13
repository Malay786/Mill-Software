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
import TruckIn from "./pages/TruckIn";
import TruckOut from "./pages/TruckOut";
import QAPanel from "./pages/QAPanel";
import POComparison from "./pages/POComparison";
import AllOrders from "./pages/AllOrders";
import UserManagement from "./pages/UserManagement";
import SupplierManagement from './pages/SupplierManagement';
import ProductManagement from './pages/ProductManagement';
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
                <Route index element={<TruckIn />} />
                <Route path="truck-in" element={<TruckIn />} />
                <Route path="truck-out" element={<TruckOut />} />
                <Route path="qa-panel" element={<QAPanel />} />
                <Route path="qa-panel/:truckId" element={<QAPanel />} />
                <Route path="po-comparison" element={<POComparison />} />
                <Route path="all-orders" element={<AllOrders />} />
                <Route path="user-management" element={<UserManagement />} />
                <Route path="supplier-management" element={<SupplierManagement />} />
                <Route path="product-management" element={<ProductManagement />} />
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
