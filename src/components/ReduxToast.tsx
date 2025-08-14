import React, { useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { hideToast } from '../store/slices/uiSlice';
import { useToast } from '../hooks/use-toast';

export const ReduxToast: React.FC = () => {
  const dispatch = useAppDispatch();
  const toastState = useAppSelector((state) => state.ui.toast);
  const { toast } = useToast();

  useEffect(() => {
    if (toastState.show) {
      console.log('🔔 ReduxToast: Showing toast:', toastState);
      
      // Map Redux toast variant to Shadcn toast variant
      const variant = toastState.variant === 'destructive' ? 'destructive' : 
                     toastState.variant === 'success' ? 'default' : 'default';

      // Show the toast using Shadcn
      toast({
        title: toastState.title,
        description: toastState.description,
        variant: variant as 'default' | 'destructive',
      });

      // Hide the toast in Redux after showing it
      dispatch(hideToast());

      // Auto-hide after 3 seconds (reduced from 5 seconds)
      const timer = setTimeout(() => {
        dispatch(hideToast());
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [toastState.show, toastState.title, toastState.description, toastState.variant, dispatch, toast]);

  return null; // This component doesn't render anything
}; 