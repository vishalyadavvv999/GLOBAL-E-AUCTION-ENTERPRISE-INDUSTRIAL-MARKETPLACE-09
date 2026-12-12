import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Gavel, MessageSquare } from 'lucide-react';
import { activeBanners, defaultSiteContent } from '../../cms/siteContent';
import { useSiteContent } from '../../cms/SiteContentProvider';
import { IndustrialHero } from './IndustrialHero';

export function HomeDiscovery() {
  const { content, imageAlt, preview } = useSiteContent();
  const slides = activeBanners(content, Date.now()).filter((banner) => banner.image && banner.title);
  return (
    <div className="gem-discovery">
      <div className="gem-wrap">
        {slides.length ? <IndustrialHero key={JSON.stringify(slides)} slides={slides}
          slideDuration={defaultSiteContent.interval} preview={preview} imageAlt={imageAlt}
          showCategoryLink={content.sections.some((section) => section.id === 'categories' && section.enabled)} /> :
          <section className="gem-hero grid place-content-center p-8 text-white">
            <h1>Global E-Marketplace</h1><Link to="/marketplace">Explore marketplace <ArrowRight size={17} /></Link>
          </section>}

      </div>
    </div>
  );
}

export function HomeTrustBar({ hasSuppliers = true, hasInventory = true }: { hasSuppliers?: boolean; hasInventory?: boolean }) {
  return (
    <section className="gem-wrap gem-trust-strip" aria-label="Trading and verification">
      {hasSuppliers && <a href="#verified-suppliers"><BadgeCheck size={21} /><span><strong>Verified supplier profiles</strong><small>See verification status on participating businesses</small></span></a>}
      {hasInventory && <a href="#industrial-inventory"><MessageSquare size={21} /><span><strong>Direct product enquiries</strong><small>Ask suppliers for specifications and quotes</small></span></a>}
      <Link to="/auctions"><Gavel size={21} /><span><strong>Formal e-auctions</strong><small>Review schedules and participation terms</small></span></Link>
    </section>
  );
}
