import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import TruckIn from "./pages/TruckIn";
import TruckOut from "./pages/TruckOut";
import QAPanel from "./pages/QAPanel";
import POComparison from "./pages/POComparison";
import DailyOrders from "./pages/DailyOrders";
import AllOrders from "./pages/AllOrders";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<TruckIn />} />
            <Route path="truck-in" element={<TruckIn />} />
            <Route path="truck-out" element={<TruckOut />} />
            <Route path="qa-panel" element={<QAPanel />} />
            <Route path="qa-panel/:truckId" element={<QAPanel />} />
            <Route path="po-comparison" element={<POComparison />} />
            <Route path="daily-orders" element={<DailyOrders />} />
            <Route path="all-orders" element={<AllOrders />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
