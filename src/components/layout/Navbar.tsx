import { demoLabel } from '../../demo/readOnly';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Gavel, Headphones, Menu, PackagePlus, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketLanguage } from '../../usability/language';
import { getDashboardPath, isStaffRole } from '../../utils/rbac';
import { Search } from '../common/Search';
import { BrandLogo } from '../common/BrandLogo';
import './marketplace-design.css';
import '../../usability/market-usability.css';

export function useMarketplaceActions() {
  const { t } = useMarketLanguage();
  return [
    { label: t('Buy Material', 'सामग्री खरीदें'), href: '/marketplace', Icon: ShoppingBag },
    { label: t('Sell Material', 'सामग्री बेचें'), href: '/post-ad', Icon: PackagePlus },
    { label: t('Official E-Auctions', 'आधिकारिक ई-नीलामी'), href: '/auctions', Icon: Gavel },
    { label: t('Contact & Support', 'संपर्क और सहायता'), href: '/contact', Icon: Headphones },
  ];
}

export function Navbar() {
  const { user, isAuthenticated } = useAuth();
  const { t, language, switchLanguage } = useMarketLanguage();
  const actions = useMarketplaceActions();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { pathname, search } = useLocation();
  const browseMenu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    if (browseMenu.current) browseMenu.current.open = false;
  }, [pathname, search]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus(); }
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [menuOpen]);

  const portalLabel = isStaffRole(user?.role) ? t('Admin Panel', 'प्रशासन') : t('My Account', 'मेरा खाता');
  const account = isAuthenticated
    ? <><Link to={getDashboardPath(user?.role)}>{portalLabel}</Link><Link to="/account/security">{t('Password', 'पासवर्ड')}</Link></>
    : <><Link to="/login">{demoLabel(t('Log in', 'लॉग इन'), '/login')}</Link><Link to="/register">{demoLabel(t('Register', 'खाता बनाएँ'), '/register')}</Link></>;
  return <header className="gem-header easy-header">
    <a className="gem-skip" href="#main-content">{t('Skip to content', 'मुख्य भाग पर जाएँ')}</a>
    <div className="gem-wrap easy-head-row">
      <Link to="/" aria-label="Global E-Marketplace home"><BrandLogo /></Link>
      {pathname !== '/marketplace' && <div className="easy-header-search">
        <Search variant="mobile" showSubmit onNavigate={() => setMenuOpen(false)} />
      </div>}
      <div className="easy-head-controls">
        <button type="button" onClick={switchLanguage} aria-label={t('Switch to Hindi', 'Switch to English')}
          lang={language === 'en' ? 'hi' : 'en'}>{language === 'en' ? 'हिन्दी' : 'English'}</button>
        <div className="easy-desktop-account">{account}</div>
        <button ref={menuButton} type="button" className="easy-menu-toggle" aria-expanded={menuOpen}
          aria-controls="gem-primary-nav" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          <span className="sr-only">{menuOpen ? t('Close menu', 'मेनू बंद करें') : t('Open menu', 'मेनू खोलें')}</span>
        </button>
      </div>
    </div>
    <div id="gem-primary-nav" className={`easy-nav-shell${menuOpen ? ' is-open' : ''}`}>
      <nav className="gem-wrap easy-nav" aria-label={t('Main menu', 'मुख्य मेनू')}>
        {actions.map(({ label, href, Icon }) => <Link key={href} to={href} onClick={() => setMenuOpen(false)}
          aria-current={pathname === href || (href === '/marketplace' && pathname.startsWith('/listing/')) ? 'page' : undefined}>
          <Icon size={17} aria-hidden="true" />{demoLabel(label, href)}
        </Link>)}
        <details ref={browseMenu} className="easy-browse" onKeyDown={(event) => {
          if (event.key === 'Escape' && event.currentTarget.open) {
            event.stopPropagation();
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary')?.focus();
          }
        }}>
          <summary>{t('Explore', 'और देखें')} <ChevronDown size={17} aria-hidden="true" /></summary>
          <div>
            <Link to="/categories">{t('All categories', 'सभी श्रेणियाँ')}</Link>
            <Link to="/suppliers">{t('Verified suppliers', 'सत्यापित आपूर्तिकर्ता')}</Link>
            {user?.role === 'buyer' && <Link to="/dashboard/buyer?tab=requirements">{t('Buying requirements', 'खरीद आवश्यकताएँ')}</Link>}
            {user?.role === 'both' && <Link to="/dashboard/both?mode=buyer&tab=requirements">{t('Buying requirements', 'खरीद आवश्यकताएँ')}</Link>}
          </div>
        </details>
        <div className="easy-mobile-account">{account}</div>
      </nav>
    </div>
  </header>;
}
