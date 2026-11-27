import React from 'react';
import { ToastProvider } from './context/ToastContext';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { AdminRoutes } from './routes/AdminRoutes';

export function App() {
  return (
    <ToastProvider>
      <AdminAuthProvider>
        <AdminRoutes />
      </AdminAuthProvider>
    </ToastProvider>
  );
}

export default App;
