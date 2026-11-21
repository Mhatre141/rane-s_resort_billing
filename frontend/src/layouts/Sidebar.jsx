import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ReceiptText,
  UtensilsCrossed,
  History,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  ShieldCheck,
} from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import authService from '../services/authService';

const NAV_ITEMS = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'New Billing', path: '/billing/new', icon: ReceiptText, badge: 'Rooms' },
  { name: 'Menu Management', path: '/menu', icon: UtensilsCrossed },
  { name: 'Billing History', path: '/history', icon: History },
  { name: 'Settings', path: '/settings', icon: Settings },
];

export default function Sidebar({
  isMobileOpen,
  setIsMobileOpen,
  isCollapsed,
  setIsCollapsed,
}) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-charcoal-900/50 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-white border-r border-warmgrey-200 transition-all duration-300 ease-in-out ${
          isCollapsed ? 'w-20' : 'w-64'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Branding Section */}
        <div className="h-20 flex items-center justify-between px-4 border-b border-warmgrey-200 bg-sand-50/50">
          <NavLink
            to="/dashboard"
            onClick={() => setIsMobileOpen(false)}
            className="flex items-center overflow-hidden"
          >
            {isCollapsed ? (
              <BrandLogo size="sm" showSubtitle={false} />
            ) : (
              <BrandLogo size="md" showSubtitle={true} />
            )}
          </NavLink>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="p-1.5 rounded-lg text-muted-400 hover:text-charcoal-800 hover:bg-sand-100 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 py-6 px-3 space-y-1.5 overflow-y-auto">
          {!isCollapsed && (
            <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-400">
              Resort Operations
            </div>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={() => setIsMobileOpen(false)}
                title={isCollapsed ? item.name : undefined}
                className={({ isActive }) =>
                  `flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative ${
                    isActive
                      ? 'bg-ocean-600 text-white shadow-sm'
                      : 'text-charcoal-700 hover:bg-sand-100 hover:text-ocean-900'
                  } ${isCollapsed ? 'justify-center' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-5 h-5 flex-shrink-0 transition-colors ${
                        isActive
                          ? 'text-seafoam-200'
                          : 'text-driftwood-400 group-hover:text-ocean-700'
                      } ${!isCollapsed ? 'mr-3' : ''}`}
                    />

                    {!isCollapsed && (
                      <span className="truncate flex-1">{item.name}</span>
                    )}

                    {!isCollapsed && item.badge && !isActive && (
                      <span className="ml-auto text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-sand-200 text-ocean-800">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Bottom Section: Admin Info & Logout */}
        <div className="p-3 border-t border-warmgrey-200 bg-sand-50/40 space-y-2">
          {/* Collapse Toggle for Desktop */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex w-full items-center justify-center p-2 rounded-lg text-muted-400 hover:text-charcoal-800 hover:bg-sand-100 transition-colors text-xs font-medium"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <div className="flex items-center space-x-2 w-full justify-between px-2">
                <span className="text-muted-500">Collapse menu</span>
                <ChevronLeft className="w-4 h-4" />
              </div>
            )}
          </button>

          {/* Admin badge */}
          {!isCollapsed ? (
            <div className="flex items-center space-x-3 px-3 py-2 rounded-xl bg-white border border-warmgrey-200 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-ocean-100 flex items-center justify-center text-ocean-700 flex-shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-semibold text-ocean-900 truncate">Resort Owner</p>
                <p className="text-[10px] text-muted-400 truncate">Administrator</p>
              </div>
            </div>
          ) : null}

          {/* Logout Action */}
          <button
            type="button"
            onClick={handleLogout}
            title={isCollapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center px-3 py-2 rounded-xl text-xs font-semibold text-restrainedred-600 hover:bg-restrainedred-50 transition-colors ${
              isCollapsed ? 'justify-center' : 'space-x-2'
            }`}
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

