import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AdminLoginPage } from '../pages/AdminLoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { ProductsPage } from '../pages/ProductsPage';
import { ProductFormPage } from '../pages/ProductFormPage';
import { CategoriesPage } from '../pages/CategoriesPage';
import { OrdersPage } from '../pages/OrdersPage';
import { OrderDetailsPage } from '../pages/OrderDetailsPage';
import { CustomersPage } from '../pages/CustomersPage';
import { CustomerDetailsPage } from '../pages/CustomerDetailsPage';
import { MessagesPage } from '../pages/MessagesPage';
import { MessageDetailsPage } from '../pages/MessageDetailsPage';
import { SettingsPage } from '../pages/SettingsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { AdminProtectedRoute } from '../components/auth/AdminProtectedRoute';

export const AdminRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<AdminLoginPage />} />
      <Route path="/admin/login" element={<Navigate to="/login" replace />} />

      <Route
        path="/"
        element={
          <AdminProtectedRoute>
            <Navigate to="/dashboard" replace />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <AdminProtectedRoute>
            <DashboardPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/products"
        element={
          <AdminProtectedRoute>
            <ProductsPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/products/new"
        element={
          <AdminProtectedRoute>
            <ProductFormPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/products/:productId/edit"
        element={
          <AdminProtectedRoute>
            <ProductFormPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/categories"
        element={
          <AdminProtectedRoute>
            <CategoriesPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/orders"
        element={
          <AdminProtectedRoute>
            <OrdersPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/orders/:orderId"
        element={
          <AdminProtectedRoute>
            <OrderDetailsPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/orders/:customerUid/:orderId"
        element={
          <AdminProtectedRoute>
            <OrderDetailsPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/customers"
        element={
          <AdminProtectedRoute>
            <CustomersPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/customers/:customerUid"
        element={
          <AdminProtectedRoute>
            <CustomerDetailsPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/messages"
        element={
          <AdminProtectedRoute>
            <MessagesPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/messages/:messageId"
        element={
          <AdminProtectedRoute>
            <MessageDetailsPage />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <AdminProtectedRoute>
            <SettingsPage />
          </AdminProtectedRoute>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
