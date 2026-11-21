import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import LoginPage from '../pages/Login/LoginPage';
import DashboardPage from '../pages/Dashboard/DashboardPage';
import NewBillingPage from '../pages/NewBilling/NewBillingPage';
import MenuManagementPage from '../pages/MenuManagement/MenuManagementPage';
import BillingHistoryPage from '../pages/BillingHistory/BillingHistoryPage';
import SettingsPage from '../pages/Settings/SettingsPage';
import NotFoundPage from '../pages/NotFoundPage';
import authService from '../services/authService';

function ProtectedLayout() {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <MainLayout />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Login Route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Main Resort Admin Layout & Operations (Protected) */}
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/billing/new" element={<NewBillingPage />} />
        <Route path="/menu" element={<MenuManagementPage />} />
        <Route path="/history" element={<BillingHistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
