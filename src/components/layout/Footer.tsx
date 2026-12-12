import { Link } from 'react-router-dom';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { buildTelHref, buildWhatsAppHref } from '../common/AdminContactCard';
import { useSiteContent } from '../../cms/SiteContentProvider';
import { useWebsiteContact } from '../../cms/WebsitePage';
import { pageNames, type PageKey } from '../../cms/siteContent';
import { BrandLogo } from '../common/BrandLogo';

const marketplaceLinks = [
  ['Buy Material', '/marketplace'], ['Sell Material', '/post-ad'], ['Browse categories', '/categories'],
];
const auctionLinks = [
  ['Official E-Auctions', '/auctions'], ['Live auctions', '/live-auctions'], ['Upcoming auctions', '/upcoming-auctions'],
];
function FooterLinks({ heading, links }: { heading: string; links: string[][] }) {
  return (
    <div>
      <h2>{heading}</h2>
      <ul>{links.map(([label, to]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
    </div>
  );
}

export function Footer() {
  const { contactInfo: originalContact } = useMarketplace();
  const { content: { brand, pages } } = useSiteContent();
  const contactInfo = useWebsiteContact(originalContact);
  const socialLinks = ([['LinkedIn', brand.linkedIn], ['Facebook', brand.facebook], ['YouTube', brand.youtube]] as const)
    .filter(([, url]) => url);
  const companyLinks = [
    ['About Global E-Auction', '/about'],
    ['Contact and support', '/contact'],
    ['Services', '/services'],
    ['Account login', '/login'],
    ['Business registration', '/register'],
    ...(['/buyer-guide', '/seller-guide', '/faq', '/terms', '/privacy'] as PageKey[])
      .filter((key) => pages[key].body || pages[key].document).map((key) => [pageNames[key], key]),
  ];

  return (
    <footer className="gem-footer">
      <div className="gem-wrap gem-footer-grid">
        <div className="gem-footer-brand">
          <Link to="/" aria-label="Global E-Marketplace home"><BrandLogo variant="dark" /></Link>
          <p>{brand.footerText || 'Industrial buying, selling and e-auctions. Operated by Global E-Auction Pvt. Ltd.'}</p>
          <address className="gem-footer-address">
            {contactInfo.address && <p><MapPin size={15} />{contactInfo.address}</p>}
            {(brand.phone || (contactInfo.isApproved && contactInfo.enablePhone)) && contactInfo.phone &&
              <p><a href={buildTelHref(contactInfo.phone)}><Phone size={15} />{contactInfo.phone}</a></p>}
            {contactInfo.isApproved && contactInfo.enableWhatsapp && contactInfo.whatsappNumber &&
              <p><a href={buildWhatsAppHref(contactInfo.whatsappNumber)} target="_blank" rel="noreferrer"><MessageCircle size={15} />WhatsApp</a></p>}
            {(brand.email || (contactInfo.isApproved && contactInfo.enableEmail)) && contactInfo.email &&
              <p><a href={`mailto:${contactInfo.email}`}><Mail size={15} />{contactInfo.email}</a></p>}
            {contactInfo.operatingHours && <p><Clock size={15} />{contactInfo.operatingHours}</p>}
          </address>
        </div>
        <FooterLinks heading="Buy & sell" links={marketplaceLinks} />
        <FooterLinks heading="E-Auctions" links={auctionLinks} />
        <FooterLinks heading="Company" links={companyLinks} />
      </div>
      <div className="gem-wrap gem-footer-base">
        <p>© {new Date().getFullYear()} Global E-Auction Pvt. Ltd. All rights reserved.</p>
        {socialLinks.length > 0 && <div className="flex flex-wrap gap-3">
          {socialLinks.map(([name, url]) => <a key={name} href={url} rel="noreferrer">{name}</a>)}
        </div>}
        <a className="inline-flex items-center gap-2" href="https://www.globaleauctions.in" target="_blank" rel="noreferrer">
          globaleauctions.in <ExternalLink size={13} />
        </a>
      </div>
    </footer>
  );
}
