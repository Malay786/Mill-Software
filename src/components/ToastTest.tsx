import React from 'react';
import { Button } from './ui/button';
import { useToast } from '../hooks/use-toast-redux';

export const ToastTest: React.FC = () => {
  const { show: showToast } = useToast();

  const testToasts = () => {
    showToast({
      title: "Test Success",
      description: "This is a success toast test",
      variant: "success"
    });

    setTimeout(() => {
      showToast({
        title: "Test Error",
        description: "This is an error toast test",
        variant: "destructive"
      });
    }, 1000);

    setTimeout(() => {
      showToast({
        title: "Test Default",
        description: "This is a default toast test"
      });
    }, 2000);
  };

  return (
    <div className="p-4">
      <Button onClick={testToasts}>
        Test Toasts
      </Button>
    </div>
  );
}; 