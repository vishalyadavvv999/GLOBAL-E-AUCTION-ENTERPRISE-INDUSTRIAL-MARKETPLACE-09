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
import { getDashboardPath, isStaffRole, ROLE_LABELS } from '../../utils/rbac';
import { BrandLogo } from '../common/BrandLogo';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
  section?: string;
}

interface DashboardLayoutProps {
  portalTitle: string;
  navItems: SidebarNavItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  children: React.ReactNode;
  primaryAction?: React.ReactNode;
  headerSearch?: React.ReactNode;
}

const PORTAL_SWITCH_OPTIONS: { id: UserRole; label: string }[] = [
  { id: 'buyer', label: 'Buyer' },
  { id: 'seller', label: 'Seller' },
  { id: 'both', label: 'Buyer+Seller' },
  { id: 'admin', label: 'Admin' },
  { id: 'catalogue_manager', label: 'Catalogue' },
  { id: 'auction_manager', label: 'Auctions' },
  { id: 'accounts_manager', label: 'Accounts' },
  { id: 'support_staff', label: 'Support' },
];

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  portalTitle,
  navItems,
  activeTab,
  onTabChange,
  children,
  primaryAction,
  headerSearch,
}) => {
  const { user, logout, switchDemoRole, updateProfile } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useMarketplace();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeItem = navItems.find((i) => i.id === activeTab);

  const isDemoAccount = Boolean(
    user &&
      [
        'buyer@globaleauctions.in',
        'seller@globaleauctions.in',
        'both@globaleauctions.in',
        'dual@globaleauctions.in',
        'admin@globaleauctions.in',
        'catalogue@globaleauctions.in',
        'auction@globaleauctions.in',
        'accounts@globaleauctions.in',
        'support@globaleauctions.in',
      ].includes(user.email.toLowerCase())
  );

  const handleRoleSwitch = async (role: UserRole) => {
    try {
      if (
        user &&
        !isDemoAccount &&
        !isStaffRole(user.role) &&
        (role === 'buyer' || role === 'seller' || role === 'both')
      ) {
        await updateProfile({ role });
        navigate(getDashboardPath(role));
        return;
      }
      await switchDemoRole(role);
      navigate(getDashboardPath(role));
    } catch {
      // Keep current route if switch fails
    }
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#F5F7FA] text-[#172B43]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5EAF0] bg-[#10243A] text-[#C8D3E0] lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link to="/" aria-label="GLOBAL E-MARKETPLACE Home" className="min-w-0">
            <BrandLogo variant="dark" compact />
          </Link>
        </div>

        <div className="border-b border-white/10 px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-medium text-[#9FB0C4]">{portalTitle}</p>
            {user && (
              <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#F29D38]">
                {ROLE_LABELS[user.role]}
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-white">
            {user?.companyName}
          </p>
          <p className="mt-0.5 truncate text-xs text-[#9FB0C4]">
            {user?.name} · {user?.city}
          </p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item, idx) => {
            const active = item.id === activeTab;
            const prevSection = idx > 0 ? navItems[idx - 1].section : undefined;
            const showSection = Boolean(item.section && item.section !== prevSection);
            return (
              <React.Fragment key={item.id}>
                {showSection && (
                  <p
                    className={`px-3 text-[10px] font-semibold uppercase tracking-wider text-[#7B91AC] ${
                      idx === 0 ? 'pb-1 pt-0.5' : 'pb-1 pt-4'
                    }`}
                  >
                    {item.section}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#2457C5] text-white'
                      : 'text-[#C8D3E0] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge !== 0 && (
                    <span
                      className={`ml-2 font-mono text-xs tabular-nums ${
                        active ? 'text-blue-100' : 'text-[#9FB0C4]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-white/10 p-4">
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-[#9FB0C4]">
              Portal Role Switcher
            </p>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-white/5 p-1">
              {PORTAL_SWITCH_OPTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleRoleSwitch(r.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    user?.role === r.id
                      ? 'bg-[#2457C5] text-white'
                      : 'text-[#C8D3E0] hover:text-white'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9FB0C4] hover:text-white"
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
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9FB0C4] hover:text-white"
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
            className="fixed inset-0 bg-[#10243A]/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#10243A] text-[#C8D3E0]">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <span className="font-display text-sm font-bold text-white">
                {portalTitle}
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="text-[#9FB0C4] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {navItems.map((item, idx) => {
                const prevSection = idx > 0 ? navItems[idx - 1].section : undefined;
                const showSection = Boolean(item.section && item.section !== prevSection);
                return (
                  <React.Fragment key={item.id}>
                    {showSection && (
                      <p
                        className={`px-3 text-[10px] font-semibold uppercase tracking-wider text-[#7B91AC] ${
                          idx === 0 ? 'pb-1 pt-0.5' : 'pb-1 pt-4'
                        }`}
                      >
                        {item.section}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onTabChange(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                        item.id === activeTab
                          ? 'bg-[#2457C5] text-white'
                          : 'text-[#C8D3E0] hover:bg-white/10'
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
                  </React.Fragment>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-4">
              <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-white/5 p-1">
                {PORTAL_SWITCH_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      handleRoleSwitch(r.id);
                      setSidebarOpen(false);
                    }}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                      user?.role === r.id ? 'bg-[#2457C5] text-white' : 'text-[#C8D3E0]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 py-2 text-xs font-medium text-white"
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
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E5EAF0] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EAF0] text-[#172B43] lg:hidden"
              aria-label="Open portal navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm text-[#667085] min-w-0">
              <span className="hidden sm:inline whitespace-nowrap">{portalTitle}</span>
              <ChevronRight className="hidden h-4 w-4 shrink-0 sm:inline" />
              <span className="truncate font-semibold text-[#10243A]">
                {activeItem?.label || 'Overview'}
              </span>
            </div>
          </div>

          {headerSearch && (
            <div className="hidden xl:block flex-1 max-w-md px-2">{headerSearch}</div>
          )}

          <div className="flex items-center gap-3 shrink-0">
            {primaryAction}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EAF0] bg-white text-[#172B43] transition-colors hover:bg-[#F5F7FA]"
                aria-label="Toggle notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#2457C5] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-[#E5EAF0] bg-white shadow-lg">
                  <div className="flex items-center justify-between border-b border-[#E5EAF0] px-4 py-3">
                    <span className="text-xs font-semibold text-[#10243A]">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-medium text-[#2457C5] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 divide-y divide-[#E5EAF0] overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 text-xs ${
                          n.read
                            ? 'bg-white text-[#667085]'
                            : n.type === 'outbid'
                            ? 'bg-amber-50/70 text-[#10243A]'
                            : n.type === 'price_alert'
                            ? 'bg-blue-50/70 text-[#10243A]'
                            : 'bg-blue-50/40 text-[#10243A]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold">{n.title}</p>
                          {n.type === 'outbid' && (
                            <span className="shrink-0 text-[10px] font-bold uppercase text-amber-800">
                              Outbid
                            </span>
                          )}
                          {n.type === 'price_alert' && (
                            <span className="shrink-0 text-[10px] font-bold uppercase text-[#2457C5]">
                              Price Alert
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[#667085]">{n.message}</p>
                        {n.targetRoute ? (
                          <Link
                            to={n.targetRoute}
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                            }}
                            className="mt-1.5 inline-block font-semibold text-[#2457C5] hover:underline"
                          >
                            {n.type === 'outbid'
                              ? 'Inspect Lot & Counter-Bid →'
                              : n.type === 'price_alert'
                              ? 'Inspect Matching Lot →'
                              : 'View Details →'}
                          </Link>
                        ) : !n.read ? (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className="mt-1.5 inline-block font-semibold text-[#2457C5] hover:underline"
                          >
                            Mark read
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};
