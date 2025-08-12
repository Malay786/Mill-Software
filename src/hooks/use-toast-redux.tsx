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
    console.log('🔔 useToast: Dispatching toast:', params);
    dispatch(showToast(params));
  };

  const handleHideToast = () => {
    console.log('🔔 useToast: Hiding toast');
    dispatch(hideToast());
  };

  return {
    toast,
    show: handleShowToast,
    hide: handleHideToast,
  };
}; 