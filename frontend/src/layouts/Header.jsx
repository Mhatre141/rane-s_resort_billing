import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  Menu,
  Calendar,
  Server,
  AlertCircle,
  User,
  Waves,
} from 'lucide-react';
import { healthService } from '../services/api';
import authService from '../services/authService';

const ROUTE_TITLES = {
  '/dashboard': { title: 'Billing Dashboard', category: 'Overview' },
  '/billing/new': { title: 'Room Billing & Orders', category: 'Billing' },
  '/menu': { title: 'Menu Management', category: 'Operations' },
  '/history': { title: 'Billing & Invoice History', category: 'Archive' },
  '/settings': { title: 'Resort & System Settings', category: 'Preferences' },
};

export default function Header({ onMenuClick }) {
  const location = useLocation();
  const [healthStatus, setHealthStatus] = useState({ online: false, checked: false });
  const [currentDate, setCurrentDate] = useState('');
  const [adminName, setAdminName] = useState('Admin');

  // Determine current title and breadcrumb based on URL
  const currentRoute = ROUTE_TITLES[location.pathname] || {
    title: 'Rane\'s Resort Portal',
    category: 'Billing System',
  };

  useEffect(() => {
    // Format live date nicely (e.g., "Thursday, 19 Nov 2026")
    const now = new Date();
    const options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
    setCurrentDate(now.toLocaleDateString('en-IN', options));

    // Verify backend connectivity
    healthService.checkBackendHealth().then((res) => {
      setHealthStatus({ online: res.success, checked: true });
    });

    // Check cached or active admin
    const cached = authService.getCachedAdmin();
    if (cached && cached.username) {
      setAdminName(cached.username);
    }
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-warmgrey-200 shadow-sm">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Left: Mobile hamburger & Page Title */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            <button
              type="button"
              onClick={onMenuClick}
              className="p-2 rounded-xl text-charcoal-700 hover:text-ocean-900 hover:bg-sand-100 lg:hidden transition-colors"
              aria-label="Open sidebar navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center space-x-2 text-xs text-muted-400">
                <span>{currentRoute.category}</span>
                <span>/</span>
                <span className="text-ocean-800 font-medium truncate max-w-[150px] sm:max-w-none">
                  {currentRoute.title}
                </span>
              </div>
              <h1 className="font-resort font-bold text-xl sm:text-2xl text-ocean-900 leading-snug">
                {currentRoute.title}
              </h1>
            </div>
          </div>

          {/* Right: Date, Backend Status, and Profile Area */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Current Date Display */}
            <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-sand-50 border border-warmgrey-200 text-xs text-charcoal-700">
              <Calendar className="w-3.5 h-3.5 text-driftwood-500" />
              <span className="font-medium">{currentDate}</span>
            </div>

            {/* Backend Connectivity Status Pill */}
            <div
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                healthStatus.online
                  ? 'bg-subtlegreen-50 text-subtlegreen-700 border-subtlegreen-100'
                  : 'bg-mutedamber-50 text-mutedamber-700 border-mutedamber-100'
              }`}
              title={healthStatus.online ? 'Backend Connected' : 'Backend Standby (Local/Render)'}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  healthStatus.online ? 'bg-subtlegreen-500 animate-pulse' : 'bg-mutedamber-500'
                }`}
              />
              <Server className="w-3 h-3 mr-1 text-ocean-700" />
              <span className="hidden sm:inline">
                {healthStatus.online ? 'API Online' : 'API Standby'}
              </span>
            </div>

            {/* Admin Profile Area */}
            <Link
              to="/settings"
              className="flex items-center space-x-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-warmgrey-200 hover:bg-sand-100 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-ocean-600 text-white flex items-center justify-center shadow-xs">
                <User className="w-4 h-4" />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-ocean-900 leading-none">{adminName}</p>
                <p className="text-[10px] text-muted-400 mt-0.5">Rane's Resort</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

