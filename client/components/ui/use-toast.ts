import toast from "react-hot-toast";

export const useToast = () => {
  // Minimal stub for compatibility with existing Toaster component
  // This intentionally returns an empty list — the Sonner/HotToaster handles rendering.
  return { toasts: [] as any[] };
};

export { toast };
