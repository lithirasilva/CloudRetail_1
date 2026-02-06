import { useCallback } from "react";
import toast from "react-hot-toast";

export function useToast() {
  const success = useCallback((msg) => toast.success(msg), []);
  const error = useCallback((msg) => toast.error(msg), []);
  const loading = useCallback((msg) => toast.loading(msg), []);
  const dismiss = useCallback((id) => toast.dismiss(id), []);
  return { success, error, loading, dismiss, toast };
}
