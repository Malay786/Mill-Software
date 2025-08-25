import { useAppDispatch, useAppSelector } from '../store/hooks';
import { showToast, hideToast } from '../store/slices/uiSlice';

export const useToast = () => {
  const dispatch = useAppDispatch();
  const toast = useAppSelector((state) => state.ui.toast);

  const handleShowToast = (params: {
    title: string;
    description: string;
    variant?: 'default' | 'destructive' | 'success';
  }) => {
  
    dispatch(showToast(params));
  };

  const handleHideToast = () => {
  
    dispatch(hideToast());
  };

  return {
    toast,
    show: handleShowToast,
    hide: handleHideToast,
  };
}; 