import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gavel,
  Layers,
  MapPin,
  PlusCircle,
  Search,
} from 'lucide-react';
import { INDUSTRIAL_HUB_CITIES } from '../../data/categories';
import { Category } from '../../types';

export interface HeroSlide {
  id: string;
  imageUrl: string;
  alt: string;
  themeLabel: string;
}

export const HERO_CAROUSEL_SLIDES: HeroSlide[] = [
  {
    id: 'factories',
    imageUrl: '/src/assets/images/hero_slide_factory_1796888078330.jpg',
    alt: 'Large-scale Indian industrial manufacturing plant floor with overhead steel trusses and assembly bays',
    themeLabel: 'Industrial Factories & Manufacturing Plants',
  },
  {
    id: 'machinery',
    imageUrl: '/src/assets/images/hero_slide_machinery_1796888078320.jpg',
    alt: 'Heavy multi-axis CNC machining centers and precision industrial lathes inside an engineering plant',
    themeLabel: 'Heavy Industrial Machinery & CNC Systems',
  },
  {
    id: 'scrap-metals',
    imageUrl: '/src/assets/images/hero_slide_scrap_1796888077945.jpg',
    alt: 'Organized metal scrap and steel yard featuring copper coils, aluminium ingots, CRCA sheets, and HMS steel',
    themeLabel: 'Metal Scrap, Steel, Copper & Aluminium',
  },
  {
    id: 'construction-equipment',
    imageUrl: '/src/assets/images/hero_slide_construction_1796888079308.jpg',
    alt: 'Heavy construction and industrial plant equipment including excavators, cranes, and diesel generators',
    themeLabel: 'Construction & Industrial Equipment',
  },
  {
    id: 'warehouses-surplus',
    imageUrl: '/src/assets/images/hero_slide_warehouse_1796888079462.jpg',
    alt: 'High-bay industrial warehouse with racked electrical switchgear, motors, and surplus plant inventory',
    themeLabel: 'Warehouses, Inventory & Surplus Materials',
  },
];

const AUTO_SLIDE_INTERVAL_MS = 4500;

interface HeroCarouselProps {
  categories: Category[];
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  selectedCity: string;
  onSelectedCityChange: (value: string) => void;
  selectedCat: string;
  onSelectedCatChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  categories,
  searchQuery,
  onSearchQueryChange,
  selectedCity,
  onSelectedCityChange,
  selectedCat,
  onSelectedCatChange,
  onSearchSubmit,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const slideCount = HERO_CAROUSEL_SLIDES.length;
  const currentSlide = HERO_CAROUSEL_SLIDES[activeSlide] || HERO_CAROUSEL_SLIDES[0];

  const goToNext = useCallback(() => {
    setActiveSlide((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const goToPrev = useCallback(() => {
    setActiveSlide((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  const goToSlide = useCallback(
    (index: number) => {
      if (index >= 0 && index < slideCount) {
        setActiveSlide(index);
      }
    },
    [slideCount]
  );

  useEffect(() => {
    if (isPaused) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setInterval(goToNext, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [activeSlide, isPaused, goToNext]);

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) < 45) return;
    if (deltaX < 0) {
      goToNext();
    } else {
      goToPrev();
    }
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Global E-Marketplace Industrial Sectors"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden bg-[#10243A] text-white"
    >
      {/* 5-Slide Smooth Horizontal Background Track (Compositor transform only) */}
      <div
        className="pointer-events-none absolute inset-0 flex h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
        style={{ transform: `translate3d(-${activeSlide * 100}%, 0, 0)` }}
        aria-hidden="true"
      >
        {HERO_CAROUSEL_SLIDES.map((slide, idx) => {
          const hasFailed = Boolean(failedSlides[slide.id]);
          return (
            <div
              key={slide.id}
              className="relative h-full w-full shrink-0 overflow-hidden bg-gradient-to-br from-[#0B192B] via-[#10243A] to-[#1D3B5E]"
            >
              {!hasFailed && (
                <img
                  src={slide.imageUrl}
                  alt={slide.alt}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  onError={() =>
                    setFailedSlides((prev) => ({
                      ...prev,
                      [slide.id]: true,
                    }))
                  }
                  className="h-full w-full object-cover object-center"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Multi-stop Contrast Overlay for Consistent Readability Across All 5 Photos */}
      <div
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#0B192B]/94 via-[#10243A]/80 to-[#10243A]/35"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#0B192B]/90 via-[#10243A]/20 to-[#0B192B]/45"
        aria-hidden="true"
      />

      {/* Desktop Left / Right Navigation Arrows (Kept outside text column padding on md+) */}
      <button
        type="button"
        onClick={goToPrev}
        aria-label="Previous hero slide"
        className="absolute left-3 top-[42%] z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md border border-white/25 bg-[#0B192B]/70 text-white transition-colors hover:border-[#F29D38] hover:bg-[#10243A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F29D38] md:inline-flex xl:left-5"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={goToNext}
        aria-label="Next hero slide"
        className="absolute right-3 top-[42%] z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md border border-white/25 bg-[#0B192B]/70 text-white transition-colors hover:border-[#F29D38] hover:bg-[#10243A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F29D38] md:inline-flex xl:right-5"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Main Hero Foreground Content */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pb-8 pt-12 sm:px-6 md:px-16 lg:px-20 lg:pb-10 lg:pt-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-[#F29D38] sm:text-sm">
            GLOBAL E-MARKETPLACE · {currentSlide.themeLabel}
          </p>

          <h1 className="mt-3 font-display text-[clamp(2rem,3.9vw,3.45rem)] font-extrabold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
            India&apos;s Industrial Marketplace for Smarter Trade
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#D8E2EC] sm:text-[17px]">
            Direct B2B sourcing and plant asset disposal across {categories.length} industrial
            verticals — combining zero-fee launch classifieds on GLOBAL E-MARKETPLACE with audited
            Forward, Reverse, and SARFAESI e-auctions.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/marketplace"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#2457C5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1D48A8] whitespace-nowrap"
            >
              <span>Browse Marketplace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/post-ad"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/35 bg-[#0B192B]/70 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/15 whitespace-nowrap"
            >
              <PlusCircle className="h-4 w-4 text-[#F29D38]" />
              <span>Post Free Product Ad</span>
            </Link>
            <Link
              to="/auctions"
              className="inline-flex h-11 items-center gap-2 px-3 text-sm font-semibold text-white transition-colors hover:text-[#F29D38] whitespace-nowrap"
            >
              <Gavel className="h-4 w-4 text-[#F29D38]" />
              <span>Official E-Auctions</span>
            </Link>
          </div>
        </div>

        {/* Architectural Procurement Search Dock */}
        <form
          onSubmit={onSearchSubmit}
          className="mt-9 grid grid-cols-1 gap-2 rounded-md border border-[#E5EAF0] bg-white p-2 shadow-xl md:grid-cols-12"
        >
          <div className="flex items-center gap-2 border-b border-[#E5EAF0] px-3 md:col-span-3 md:border-b-0 md:border-r">
            <MapPin className="h-4 w-4 shrink-0 text-[#2457C5]" />
            <select
              value={selectedCity}
              onChange={(e) => onSelectedCityChange(e.target.value)}
              aria-label="Filter by city"
              className="h-11 w-full bg-transparent text-sm font-semibold text-[#172B43] focus:outline-none"
            >
              <option value="all">All India Locations</option>
              {INDUSTRIAL_HUB_CITIES.map((item) => (
                <option key={item.city} value={item.city}>
                  {item.city}, {item.state}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 border-b border-[#E5EAF0] px-3 md:col-span-3 md:border-b-0 md:border-r">
            <Layers className="h-4 w-4 shrink-0 text-[#2457C5]" />
            <select
              value={selectedCat}
              onChange={(e) => onSelectedCatChange(e.target.value)}
              aria-label="Select industrial category"
              className="h-11 w-full bg-transparent text-sm font-semibold text-[#172B43] focus:outline-none"
            >
              <option value="all">All {categories.length} Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 px-3 md:col-span-3 lg:col-span-4">
            <Search className="h-4 w-4 shrink-0 text-[#667085]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search CNC lathes, copper scrap, generators, warehouses..."
              className="h-11 w-full bg-transparent text-sm text-[#172B43] placeholder:text-[#667085] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center gap-2 rounded bg-[#2457C5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D48A8] md:col-span-3 lg:col-span-2 whitespace-nowrap"
          >
            <Search className="h-4 w-4" />
            <span>Search Products</span>
          </button>
        </form>

        {/* Bottom Slider Controls: Mobile Arrows + 5 Clean Bar Indicators */}
        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="hidden font-mono text-xs text-[#C8D3E0] sm:block" aria-live="polite">
            {String(activeSlide + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')} ·{' '}
            {currentSlide.themeLabel}
          </p>

          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous slide"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/25 bg-[#0B192B]/65 text-white transition-colors hover:border-[#F29D38] hover:bg-[#10243A] md:hidden"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Choose hero slide"
            >
              {HERO_CAROUSEL_SLIDES.map((slide, idx) => {
                const isActive = activeSlide === idx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Slide ${idx + 1}: ${slide.themeLabel}`}
                    onClick={() => goToSlide(idx)}
                    className="group inline-flex min-h-[44px] items-center px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F29D38]"
                  >
                    <span
                      className={`block h-1.5 w-7 rounded-sm transition-colors duration-300 ${
                        isActive
                          ? 'bg-[#F29D38]'
                          : 'bg-white/40 group-hover:bg-white/75'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next slide"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/25 bg-[#0B192B]/65 text-white transition-colors hover:border-[#F29D38] hover:bg-[#10243A] md:hidden"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
