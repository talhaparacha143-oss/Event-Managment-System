import "./global.css";

import { Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as HotToaster } from "react-hot-toast";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import WhatsAppFAB from "./components/layout/WhatsAppFab";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import MainLayout from "@/components/layout/MainLayout";
import EventsPage from "@/pages/Events";
import Index from "@/pages/Index";
import NotFound from "@/pages/NotFound";
import DashboardPage from "@/pages/Dashboard";
import AuthPage from "./pages/Auth";
import ServicesPage from "./pages/ServicesPage";
import ChatBot from "./components/layout/ChatBot";
const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-background">
              <div className="glass-panel px-8 py-6 text-center text-sm text-muted-foreground">
                Loading Festovate experience…
              </div>
            </div>
          }
        >
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/services" element={<ServicesPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster />
      <Sonner />
      <HotToaster position="top-center" reverseOrder={false} gutter={12} />
      <WhatsAppFAB />
      <ChatBot />
    </TooltipProvider>
  </QueryClientProvider>
);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(<App />);
