import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function MainLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-ivory flex flex-col font-sans">
      {/* Sidebar Navigation */}
      <Sidebar
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          isCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* Top Header */}
        <Header onMenuClick={() => setIsMobileOpen(true)} />

        {/* Dynamic Page Container */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </main>

        {/* Coastal Luxury Footer */}
        <footer className="border-t border-warmgrey-200 bg-sand-50/60 py-4 px-4 sm:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-muted-500 gap-2">
            <p>© {new Date().getFullYear()} Rane's Resort • Room-Based Billing & Invoice Management</p>
            <div className="flex items-center space-x-3 text-ocean-800">
              <span>Coastal Luxury Edition</span>
              <span>•</span>
              <span>Single-Admin Portal</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
