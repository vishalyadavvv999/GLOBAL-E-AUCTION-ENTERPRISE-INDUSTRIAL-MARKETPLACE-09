import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';

import { defaultSiteContent, heroPhotoSizes, heroPhotoSrcSet, heroPhotoUrl, mediaId, previewMediaUrl, publicMediaUrl, type CmsBanner } from '../../cms/siteContent';

export function IndustrialHero({ slides = defaultSiteContent.banners, slideDuration = 5000, preview = false,
  imageAlt = {}, showCategoryLink = true }: {
  slides?: CmsBanner[]; slideDuration?: number; preview?: boolean; imageAlt?: Record<string, string>; showCategoryLink?: boolean;
}) {
  const wrap = (index: number) => (index + slides.length) % slides.length;

  const [slide, setSlide] = useState({ index: 0, revision: 0 });
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [focusWithinCopy, setFocusWithinCopy] = useState(false);
  const [visible, setVisible] = useState(() => !document.hidden);
  const [requested, setRequested] = useState(() => new Set([0]));
  const [decoded, setDecoded] = useState(() => new Set<number>());
  const [photo, setPhoto] = useState({ current: 0, previous: -1 });
  const clock = useRef<{ revision: number; remaining: number; deadline?: number }>({ revision: 0, remaining: slideDuration });
  const running = slides.length > 1 && playing && visible && !focusWithinCopy;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onPreferenceChange = () => { if (preference.matches) setPlaying(false); };
    const onVisibilityChange = () => setVisible(!document.hidden);
    preference.addEventListener('change', onPreferenceChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      preference.removeEventListener('change', onPreferenceChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    setRequested((current) => {
      const next = running && decoded.has(slide.index) ? wrap(slide.index + 1) : slide.index;
      return current.has(slide.index) && current.has(next) ? current : new Set([...current, slide.index, next]);
    });
  }, [slide.index, running, decoded, slides.length]);

  useEffect(() => {
    if (decoded.has(slide.index)) {
      setPhoto((current) => current.current === slide.index ? current :
        { current: slide.index, previous: current.current });
    }
  }, [decoded, slide.index]);

  useLayoutEffect(() => {
    if (!running) return;
    const revision = slide.revision;
    const deadline = clock.current.deadline ?? performance.now() + clock.current.remaining;
    clock.current.deadline = deadline;
    const timer = window.setTimeout(() => {
      const nextRevision = revision + 1;
      // Advance from the scheduled deadline so callback lateness does not accumulate.
      clock.current = { revision: nextRevision, remaining: slideDuration, deadline: deadline + slideDuration };
      setSlide({ index: wrap(slide.index + 1), revision: nextRevision });
    }, Math.max(0, Math.ceil(deadline - performance.now())));
    return () => {
      window.clearTimeout(timer);
      if (clock.current.revision === revision) {
        clock.current.remaining = Math.max(0, deadline - performance.now());
        clock.current.deadline = undefined;
      }
    };
  }, [running, slide, slides.length, slideDuration]);

  function select(index: number) {
    const revision = clock.current.revision + 1;
    clock.current = { revision, remaining: slideDuration };
    setSlide({ index: wrap(index), revision });
  }

  async function markDecoded(index: number, image: HTMLImageElement) {
    try { await image.decode(); } catch { if (!image.naturalWidth) return; }
    setDecoded((current) => current.has(index) ? current : new Set([...current, index]));
  }

  const content = slides[slide.index];

  return (
    <section className="gem-hero" aria-label="Industrial marketplace highlights" aria-roledescription="carousel"
      data-slide-index={slide.index} data-playing={running} data-initial-slide={slide.revision === 0}
      style={{ '--gem-slide-duration': `${slideDuration}ms` } as CSSProperties}>
      <div className="gem-hero-images">
        {slides.map(({ id, image, alt }, index) => {
          if (!requested.has(index) && index !== slide.index) return null;
          const fileId = mediaId(image);
          const source = fileId ? (preview ? previewMediaUrl(fileId) : publicMediaUrl(fileId)) : '';
          return <picture key={id} aria-hidden={index !== slide.index || undefined}>
            {!source && <source media="(max-width: 640px)" srcSet={heroPhotoUrl(image, 640)} />}
            <img className={index === photo.current ? 'is-active' : index === photo.previous ? 'is-previous' : ''}
              alt={alt || (fileId && imageAlt[fileId]) || ''} src={source || heroPhotoUrl(image, 1920)}
              srcSet={source ? undefined : heroPhotoSrcSet(image)}
              sizes={heroPhotoSizes}
              fetchPriority={index === 0 ? 'high' : index === slide.index ? 'auto' : 'low'}
              decoding="async" onLoad={(event) => { void markDecoded(index, event.currentTarget); }} />
          </picture>;
        })}
      </div>
      <div className="gem-wrap gem-hero-frame">
        <div className="gem-hero-copy" aria-live={running ? 'off' : 'polite'}
          onFocusCapture={() => setFocusWithinCopy(true)}
          onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocusWithinCopy(false); }}>
          <div className="gem-hero-text" key={content.id}>
            <p className="gem-eyebrow">{content.label}</p>
            <h1>{content.title}</h1>
            <p className="gem-hero-description">{content.description}</p>
          </div>
          <div className="gem-hero-actions">
            {content.to && content.action && (content.to.startsWith('/') ?
              <Link className="gem-button gem-button--blue" to={content.to}>{content.action}<ArrowRight size={17} /></Link> :
              <a className="gem-button gem-button--blue" href={content.to}>{content.action}<ArrowRight size={17} /></a>)}
          </div>
        </div>
        <div className="gem-hero-bottom">
          {showCategoryLink && <a className="gem-hero-discover" href="#industrial-categories"><ArrowDown size={15} /> Browse categories</a>}
          {slides.length > 1 && <div className="gem-carousel-controls" aria-label="Carousel controls">
            <button type="button" onClick={() => select(slide.index - 1)} aria-label="Previous slide"><ArrowLeft size={19} /></button>
            <div className="gem-carousel-indicators">
              {slides.map(({ id, label }, index) => (
                <button key={id} type="button" aria-label={`Slide ${index + 1} of ${slides.length}: ${label}`}
                  aria-current={index === slide.index ? 'true' : undefined} onClick={() => select(index)}>
                  <span className="gem-carousel-track" aria-hidden="true">
                    {index === slide.index && <span key={slide.revision} className="gem-carousel-fill" />}
                  </span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => select(slide.index + 1)} aria-label="Next slide"><ArrowRight size={19} /></button>
            <button type="button" onClick={() => setPlaying((current) => !current)} aria-label={playing ? 'Pause autoplay' : 'Play carousel'}>
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
          </div>}
        </div>
      </div>
    </section>
  );
}
