import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { UserRole } from '../../types';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
}

interface DashboardLayoutProps {
  portalTitle: string;
  navItems: SidebarNavItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  children: React.ReactNode;
  primaryAction?: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  portalTitle,
  navItems,
  activeTab,
  onTabChange,
  children,
  primaryAction,
}) => {
  const { user, logout, switchDemoRole } = useAuth();
  const { notifications, markAllNotificationsRead } = useMarketplace();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeItem = navItems.find((i) => i.id === activeTab);

  const handleRoleSwitch = async (role: UserRole) => {
    try {
      await switchDemoRole(role);
      navigate(`/dashboard/${role}`);
    } catch {
      // Keep current route if demo sign-in fails
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-[#0F172A] text-slate-300 lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link
            to="/"
            className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap"
          >
            GLOBAL E-AUCTION
          </Link>
        </div>

        <div className="border-b border-slate-800 px-5 py-4">
          <p className="text-xs font-medium text-slate-400">{portalTitle}</p>
          <p className="mt-1 truncate text-sm font-semibold text-white">
            {user?.companyName}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-400">
            {user?.name} · {user?.city}
          </p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-[#1E293B] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== 0 && (
                  <span
                    className={`ml-2 font-mono text-xs tabular-nums ${
                      active ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4 space-y-3">
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-slate-400">
              Demo Role Switcher
            </p>
            <div className="grid grid-cols-3 gap-1 rounded-md bg-[#1E293B] p-1">
              {(['buyer', 'seller', 'admin'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleRoleSwitch(role)}
                  className={`rounded px-2 py-1 text-xs font-medium capitalize transition-colors ${
                    user?.role === role
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Marketplace</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#0F172A] text-slate-300">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <span className="font-display text-sm font-bold text-white">
                {portalTitle}
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onTabChange(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                    item.id === activeTab
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-300 hover:bg-[#1E293B]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge !== 0 && (
                    <span className="font-mono text-xs tabular-nums">{item.badge}</span>
                  )}
                </button>
              ))}
            </nav>
            <div className="border-t border-slate-800 p-4">
              <div className="mb-3 grid grid-cols-3 gap-1 rounded-md bg-[#1E293B] p-1">
                {(['buyer', 'seller', 'admin'] as UserRole[]).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      handleRoleSwitch(role);
                      setSidebarOpen(false);
                    }}
                    className={`rounded px-2 py-1 text-xs font-medium capitalize ${
                      user?.role === role ? 'bg-[#2563EB] text-white' : 'text-slate-300'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-700 py-2 text-xs font-medium text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 lg:hidden"
              aria-label="Open portal navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm text-slate-500 min-w-0">
              <span className="hidden sm:inline whitespace-nowrap">{portalTitle}</span>
              <ChevronRight className="hidden h-4 w-4 shrink-0 sm:inline" />
              <span className="truncate font-semibold text-[#0F172A]">
                {activeItem?.label || 'Overview'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {primaryAction}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50"
                aria-label="Toggle notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#2563EB] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-lg border border-slate-200 bg-white shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-medium text-[#2563EB] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 text-xs ${
                          n.read
                            ? 'bg-white text-slate-600'
                            : n.type === 'outbid'
                            ? 'bg-amber-50/70 text-[#0F172A]'
                            : n.type === 'price_alert'
                            ? 'bg-blue-50/70 text-[#0F172A]'
                            : 'bg-blue-50/40 text-[#0F172A]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold">{n.title}</p>
                          {n.type === 'outbid' && (
                            <span className="shrink-0 rounded-sm border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                              Outbid
                            </span>
                          )}
                          {n.type === 'price_alert' && (
                            <span className="shrink-0 rounded-sm border border-blue-300 bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-900">
                              Price Alert
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-slate-600">{n.message}</p>
                        {n.targetRoute && (
                          <Link
                            to={n.targetRoute}
                            onClick={() => setNotifOpen(false)}
                            className="mt-1.5 inline-block font-semibold text-[#2563EB] hover:underline"
                          >
                            {n.type === 'outbid'
                              ? 'Inspect Lot & Counter-Bid →'
                              : n.type === 'price_alert'
                              ? 'Inspect Matching Lot →'
                              : 'View Lot Details →'}
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};
