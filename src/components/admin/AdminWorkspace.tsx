import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Bell, ChevronDown, ChevronRight, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { ROLE_LABELS } from '../../utils/rbac';
import type { SidebarNavItem } from '../layout/DashboardLayout';
import { BrandLogo } from '../common/BrandLogo';
import './admin-workspace.css';

interface AdminWorkspaceProps {
  navItems: SidebarNavItem[];
  activeTab: string;
  activeLabel?: string;
  onTabChange: (id: string) => void;
  headerSearch: ReactNode;
  primaryAction: ReactNode;
  children: ReactNode;
}

export function AdminWorkspace({ navItems, activeTab, activeLabel, onTabChange, headerSearch, primaryAction, children }: AdminWorkspaceProps) {
  const { user, logout } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useMarketplace();
  const navigate = useNavigate();
  const [compact, setCompact] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [popover, setPopover] = useState<'notifications' | 'profile' | null>(null);
  const mobileToggle = useRef<HTMLButtonElement>(null);
  const mobileClose = useRef<HTMLButtonElement>(null);
  const toolbarMenus = useRef<HTMLDivElement>(null);
  const notificationButton = useRef<HTMLButtonElement>(null);
  const profileButton = useRef<HTMLButtonElement>(null);
  const selected = navItems.find((item) => item.id === activeTab);
  const unread = notifications.filter((notification) => !notification.read).length;
  const initials = user?.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'A';

  function closeNavigation() {
    setMobileOpen(false);
    requestAnimationFrame(() => mobileToggle.current?.focus());
  }

  useEffect(() => {
    if (!mobileOpen) return;
    mobileClose.current?.focus();
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onResize = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener('change', onResize);
    onResize();
    return () => desktop.removeEventListener('change', onResize);
  }, [mobileOpen]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented) return;
      if (mobileOpen && event.key === 'Tab') {
        const links = Array.from(document.querySelectorAll<HTMLElement>('#admin-navigation :is(button, a)'))
          .filter((element) => element.getClientRects().length);
        const first = links[0];
        const last = links.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
      if (event.key !== 'Escape') return;
      if (mobileOpen) closeNavigation();
      else if (popover) {
        setPopover(null);
        (popover === 'notifications' ? notificationButton : profileButton).current?.focus();
      }
    }
    function onPointer(event: PointerEvent) {
      if (!toolbarMenus.current?.contains(event.target as Node)) setPopover(null);
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [mobileOpen, popover]);

  const groups = new Map<string, SidebarNavItem[]>();
  for (const item of navItems) {
    const group = item.section ?? 'Workspace';
    const items = groups.get(group) || [];
    items.push(item);
    groups.set(group, items);
  }

  return (
    <div className={`adm-shell ${compact ? 'adm-compact' : ''}`}>
      <a href="#admin-main" className="adm-skip">Skip to workspace</a>
      {mobileOpen && <button className="adm-scrim" type="button" tabIndex={-1} aria-label="Close navigation overlay" onClick={closeNavigation} />}
      <aside id="admin-navigation" className={`adm-sidebar ${mobileOpen ? 'adm-sidebar-open' : ''}`} aria-label="Operations navigation">
        <div className="adm-brand">
          <Link to="/" aria-label="Global E-Marketplace home"><BrandLogo variant="dark" compact /></Link>
          <button className="adm-icon adm-collapse" type="button" aria-expanded={!compact}
            aria-label={compact ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCompact(!compact)}>
            {compact ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          <button ref={mobileClose} className="adm-icon adm-mobile-close" type="button" aria-label="Close navigation" onClick={closeNavigation}><X size={18} /></button>
        </div>
        <nav className="adm-modules" aria-label="Administration modules">
          {[...groups].map(([section, items]) => (
            <div className="adm-nav-group" key={section}>
              <div className="adm-nav-label">{section}</div>
              {items.map((item) => <button type="button" key={item.id} aria-current={item.id === activeTab ? 'page' : undefined}
                title={item.label} onClick={() => { onTabChange(item.id); if (mobileOpen) closeNavigation(); }}>
                <span className="adm-nav-icon">{item.icon}</span><span className="adm-nav-text">{item.label}</span>
                {item.badge !== undefined && item.badge !== 0 && <span className="adm-nav-count">{item.badge}</span>}
              </button>)}
            </div>
          ))}
        </nav>
        <button type="button" className="adm-public-link adm-logout" title="Logout" aria-label="Logout"
          onClick={async () => { await logout(); navigate('/login'); }}><LogOut size={17} /><span>Logout</span></button>
      </aside>
      <div className="adm-workspace" inert={mobileOpen}>
        <header className="adm-toolbar">
          <div className="adm-toolbar-leading">
            <button ref={mobileToggle} className="adm-icon adm-mobile-toggle" type="button" aria-label="Open portal navigation"
              aria-expanded={mobileOpen} aria-controls="admin-navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
            <nav className="adm-crumbs" aria-label="Breadcrumb">
              <button type="button" onClick={() => onTabChange('overview')}>Administration</button>
              <ChevronRight size={13} aria-hidden="true" />
              <span aria-current="page">{activeLabel || selected?.label || 'Marketplace Overview'}</span>
            </nav>
          </div>
          <div className="adm-search">{headerSearch}</div>
          <div className="adm-toolbar-menus" ref={toolbarMenus}>
            <button ref={notificationButton} className="adm-icon adm-bell" type="button" aria-label={unread > 0 ? `Notifications · ${unread > 99 ? '99+' : unread} unread` : 'Notifications'}
              aria-expanded={popover === 'notifications'} onClick={() => setPopover(popover === 'notifications' ? null : 'notifications')}>
              <Bell size={18} />{unread > 0 && <span>{unread > 99 ? '99+' : unread}</span>}
            </button>
            <button ref={profileButton} className="adm-profile" type="button" aria-label={`${initials} account menu`}
              aria-expanded={popover === 'profile'} onClick={() => setPopover(popover === 'profile' ? null : 'profile')}>
              <span className="adm-avatar" aria-hidden="true">{initials}</span><ChevronDown size={14} />
            </button>
            {popover === 'notifications' && <section className="adm-dropdown adm-notifications" aria-label="Notification centre">
              <div className="adm-dropdown-heading"><h2>Notifications</h2>
                {unread > 0 && <button type="button" className="adm-link" onClick={markAllNotificationsRead}>Mark all read</button>}
              </div>
              {notifications.length ? <ul>{notifications.slice(0, 8).map((n) => (
                <li key={n.id} data-unread={!n.read}>
                  <strong>{n.title}</strong><p>{n.message}</p>
                  {n.targetRoute ? <Link className="adm-link" to={n.entityType === 'report' ? '/dashboard/admin?tab=reported_listings' : n.targetRoute} onClick={() => { markNotificationRead(n.id); setPopover(null); }}>View details</Link>
                    : !n.read && <button type="button" className="adm-link" onClick={() => markNotificationRead(n.id)}>Mark read</button>}
                </li>
              ))}</ul> : <p className="adm-empty">No notifications yet.</p>}
              <button type="button" className="adm-dropdown-footer adm-link" onClick={() => { onTabChange('notifications'); setPopover(null); }}>View all notifications</button>
            </section>}
            {popover === 'profile' && <div className="adm-dropdown adm-account-menu">
              <div className="adm-account-identity"><strong>{user?.name}</strong><span>{user && ROLE_LABELS[user.role]}</span></div>
              <Link to="/marketplace"><ArrowUpRight size={16} /> Marketplace</Link>

            </div>}
          </div>
        </header>
        <main id="admin-main" className="adm-main" tabIndex={-1}>
          <div className="adm-module-heading">
            <h1>{activeLabel || selected?.label || 'Marketplace Overview'}</h1>
            <div className="adm-module-actions">{primaryAction}</div>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
