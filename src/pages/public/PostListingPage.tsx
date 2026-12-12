import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { uploadService } from '../../services/uploadService';
import { useMarketLanguage } from '../../usability/language';
import { getDashboardPath } from '../../utils/rbac';
import { formatINR } from '../../utils/formatters';
import type { ListingCondition, MarketplaceListing } from '../../types';

export function PostListingPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { categories, createListing } = useMarketplace();
  const { t } = useMarketLanguage();
  const [form, setForm] = useState({
    title: '', category: '', price: '', quantity: '', unit: 'Unit', city: user?.city || '', state: user?.state || '',
    description: '', condition: '' as ListingCondition | '', subcategory: '', materialType: '', priceUnit: 'Total Lot',
    location: '', hsnCode: '', gstNumber: user?.gstin || '', specifications: '', negotiable: true, gstApplicable: true,
    showPhonePublicly: user?.showPhonePublicly !== false, showEmailPublicly: user?.showEmailPublicly !== false,
    allowWhatsappContact: user?.allowWhatsappContact !== false,
  });
  const [step, setStep] = useState(0);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const steps = [t('Product and photos', 'सामग्री और फ़ोटो'), t('Listing details', 'लिस्टिंग का विवरण'), t('Review and submit', 'जाँचें और भेजें')];
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<MarketplaceListing>();
  const set = <K extends keyof typeof form>(key: K, value: typeof form[K]) => setForm((current) => ({ ...current, [key]: value }));
  const input = 'grid grid-cols-1 gap-3 sm:grid-cols-2';
  const frame = 'mx-auto my-5 w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:my-8 sm:p-7';

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current, city: current.city || user.city, state: current.state || user.state,
      gstNumber: current.gstNumber || user.gstin, showPhonePublicly: user.showPhonePublicly !== false,
      showEmailPublicly: user.showEmailPublicly !== false, allowWhatsappContact: user.allowWhatsappContact !== false,
    }));
  }, [user?.id]);

  const category = categories.find((item) => item.slug === form.category);
  const condition = form.condition || (category?.listingType === 'scrap' ? 'Industrial Scrap / Arising' : 'Used Operational');
  const city = form.city.trim();
  const state = form.state.trim();
  const price = Number(form.price);
  const quantity = Number(form.quantity);

  function goToStep(next: number) {
    setError('');
    setStep(next);
    requestAnimationFrame(() => {
      stepHeading.current?.focus({ preventScroll: true });
      stepHeading.current?.scrollIntoView({ block: 'nearest' });
    });
  }

  if (isLoading) return <p role="status" className={frame}>{t('Loading your account…', 'खाता खुल रहा है…')}</p>;
  if (!isAuthenticated) return <section className={`gem-wrap ${frame}`}>
    <h1 className="mb-2 text-2xl font-bold">{t('Sell Material', 'सामग्री बेचें')}</h1>
    <p className="mb-4">{t('Log in or create a free account to add photos and list your material.', 'फ़ोटो डालकर सामग्री बेचने के लिए लॉग इन करें या मुफ़्त खाता बनाएँ।')}</p>
    <div className="flex flex-wrap gap-2">
      <Link className="easy-btn easy-btn-primary" to="/login" state={{ from: '/post-ad' }}>{t('Log in', 'लॉग इन')}</Link>
      <Link className="easy-btn" to="/register?role=seller" state={{ from: '/post-ad' }}>{t('Create a free account', 'मुफ़्त खाता बनाएँ')}</Link>
    </div>
  </section>;

  if (result) return <section className={`gem-wrap ${frame}`}>
    <CheckCircle2 size={30} className="mb-2 text-emerald-700" aria-hidden="true" />
    <h1 className="text-2xl font-bold">{result.moderationStatus === 'pending' ?
      t('Listing sent for review', 'लिस्टिंग जाँच के लिए भेजी गई') : t('Listing published', 'लिस्टिंग प्रकाशित हो गई')}</h1>
    <p className="my-3">{result.title}</p>
    {result.moderationStatus === 'pending' && <p className="mb-4">{t('Buyers can see your material after it is approved.', 'मंज़ूरी मिलने के बाद खरीदार आपकी सामग्री देख सकेंगे।')}</p>}
    <div className="flex flex-wrap gap-2"><Link className="easy-btn easy-btn-primary" to={`/listing/${result.id}`}>{t('View your listing', 'अपनी लिस्टिंग देखें')}</Link>
      {(user?.role === 'seller' || user?.role === 'both') &&
        <Link className="easy-btn" to={`${getDashboardPath(user.role)}?${user.role === 'both' ? 'mode=seller&' : ''}tab=my_listings`}>
          {t('Manage my listings', 'मेरी लिस्टिंग देखें')}
        </Link>}
    </div>
  </section>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || uploading) return;
    setError('');
    if (!category || form.title.trim().length < 6) {
      if (step !== 0) goToStep(0);
      setError(t('Enter a material name of at least 6 characters and choose a category.', 'कम से कम 6 अक्षरों का नाम और श्रेणी चुनें।'));
      return;
    }
    if (step === 0) { goToStep(1); return; }

    if (!city || !state || form.description.trim().length < 15 || !Number.isFinite(price) || price < 1 ||
        !Number.isFinite(quantity) || quantity < 1) {
      if (step !== 1) goToStep(1);
      setError(t('Enter a price and quantity of at least 1, a city and state, and a description of at least 15 characters.',
        'कीमत और मात्रा कम से कम 1 रखें। शहर, राज्य और कम से कम 15 अक्षरों का विवरण दें।'));
      return;
    }
    if (step === 1) { goToStep(2); return; }

    const specifications = form.specifications.split('\n').map((line) => {
      const [label, ...value] = line.split(':');
      return { label: label.trim(), value: value.join(':').trim() };
    }).filter(({ label, value }) => label && value);
    submitting.current = true;
    setSaving(true);
    try {
      setResult(await createListing({
        title: form.title.trim(), categorySlug: category.slug, listingType: category.listingType,
        condition,
        price, priceUnit: form.priceUnit, quantity, unit: form.unit,
        city, state, location: form.location.trim() || `${city}, ${state}`,
        description: form.description.trim(), images: photos, specifications,
        subcategory: form.subcategory.trim() || undefined, materialType: form.materialType.trim() || undefined,
        hsnCode: form.hsnCode.trim(), gstNumber: form.gstNumber.trim() || undefined,
        negotiable: form.negotiable, gstApplicable: form.gstApplicable, showPhonePublicly: form.showPhonePublicly,
        showEmailPublicly: form.showEmailPublicly, allowWhatsappContact: form.allowWhatsappContact,
      }));
      window.scrollTo(0, 0);
    } catch (failure) {
      setError((failure as { message?: string }).message || t('Could not save your listing. Try again.', 'लिस्टिंग सेव नहीं हुई। फिर कोशिश करें।'));
    } finally { submitting.current = false; setSaving(false); }
  }
  return <div className="gem-wrap"><section className={frame}>
    <h1 className="mb-1 text-2xl font-bold text-[#10243a]">{t('Sell Material', 'सामग्री बेचें')}</h1>
    <p className="mb-5 text-slate-700">{t('Add photos and a few details. Listing is free.', 'फ़ोटो और कुछ ज़रूरी जानकारी जोड़ें। लिस्टिंग मुफ़्त है।')}</p>
    <form className="easy-form" onSubmit={submit}>
      <ol className="grid grid-cols-3 gap-2" aria-label={t('Listing progress', 'लिस्टिंग की प्रगति')}>
        {steps.map((label, index) => <li key={label} aria-current={index === step ? 'step' : undefined}
          className={`rounded-lg border p-2 text-xs font-semibold transition-colors motion-reduce:transition-none sm:p-3 sm:text-sm ${index === step ? 'border-[#153d60] bg-[#153d60] text-white' : 'border-slate-200 bg-slate-50 text-slate-700'}`}>
          <span className="block text-xs">{index + 1} / 3{index < step && <CheckCircle2 className="ml-1 inline" size={13} aria-hidden="true" />}</span>{label}
        </li>)}
      </ol>
      <h2 ref={stepHeading} tabIndex={-1} className="scroll-mt-44 text-lg font-semibold text-[#10243a]">{steps[step]}</h2>
      {step === 0 && <>
        <div className={input}>
          <label>{t('Material name', 'सामग्री का नाम')}<input required minLength={6} maxLength={140} value={form.title} onChange={(e) => set('title', e.target.value)} /></label>
          <label>{t('Category', 'श्रेणी')}<select required value={form.category} onChange={(e) => set('category', e.target.value)}>
            <option value="">{t('Choose a category', 'श्रेणी चुनें')}</option>{categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
          </select></label>
        </div>
        <div>
          <label>{t('Material photos (optional)', 'सामग्री की फ़ोटो (वैकल्पिक)')}
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={uploading || photos.length >= 6}
              onChange={async (event) => {
                const files = Array.from(event.target.files || []).slice(0, 6 - photos.length);
                event.target.value = '';
                if (!files.length) return;
                setUploading(true); setError('');
                try {
                  for (const file of files) {
                    const url = await uploadService.uploadImage(file);
                    setPhotos((current) => [...current, url]);
                  }
                } catch (failure) { setError((failure as { message?: string }).message || t('Could not upload the photo.', 'फ़ोटो अपलोड नहीं हुई।')); }
                finally { setUploading(false); }
              }} />
          </label>
          <p role="status" className="mt-1 text-sm text-slate-600">{uploading ? t('Uploading photos…', 'फ़ोटो अपलोड हो रही हैं…') :
            t('Up to 6 photos. JPEG, PNG or WebP, 5 MB each.', '6 फ़ोटो तक। JPEG, PNG या WebP, हर फ़ोटो 5 MB तक।')}</p>
          <div className="mt-2 flex flex-wrap gap-2">{photos.map((url, index) => <div key={`${url}-${index}`} className="flex items-center gap-2">
            <img src={url} width="64" height="64" className="h-16 w-16 rounded-md object-cover" alt={`${t('Material photo', 'सामग्री की फ़ोटो')} ${index + 1}`} />
            <button className="easy-btn" type="button" aria-label={`${t('Remove photo', 'फ़ोटो हटाएँ')} ${index + 1}`}
              onClick={() => setPhotos((current) => current.filter((_, position) => position !== index))}><Trash2 size={17} /></button>
          </div>)}</div>
        </div>
      </>}
      {step === 1 && <>
        <div className={input}>
          <label>{t('Asking price (₹)', 'माँगी गई कीमत (₹)')}<input required type="number" min={1} value={form.price} onChange={(e) => set('price', e.target.value)} /></label>
          <label>{t('Price for', 'कीमत किसके लिए है')}<select value={form.priceUnit} onChange={(e) => set('priceUnit', e.target.value)}><option value="Total Lot">{t('All material together', 'सारी सामग्री')}</option><option value="Per Unit">{t('Each unit', 'प्रति इकाई')}</option><option value="Per Kg">{t('Each kilogram', 'प्रति किलो')}</option><option value="Per MT">{t('Each tonne', 'प्रति टन')}</option></select></label>
          <label>{t('Quantity', 'मात्रा')}<input required type="number" min={1} step="any" value={form.quantity} onChange={(e) => set('quantity', e.target.value)} /></label>
          <label>{t('Unit', 'इकाई')}<select value={form.unit} onChange={(e) => set('unit', e.target.value)}>
            <option value="Unit">{t('Piece', 'पीस')}</option><option value="Kg">{t('Kilogram (kg)', 'किलो (kg)')}</option><option value="MT">{t('Tonne (MT)', 'टन (MT)')}</option><option value="Set">{t('Set', 'सेट')}</option><option value="Lot">{t('Lot', 'लॉट')}</option>
          </select></label>
            <label>{t('Condition', 'हालत')}<select value={form.condition} onChange={(e) => set('condition', e.target.value as ListingCondition | '')}>
              <option value="">{t('Use category default', 'श्रेणी के अनुसार')}</option>{(['New / Unused', 'Used Operational', 'Refurbished', 'Industrial Scrap / Arising'] as const).map((value) => <option key={value}>{value}</option>)}
            </select></label>
          <label>{t('City', 'शहर')}<input required value={form.city} onChange={(e) => set('city', e.target.value)} /></label>
          <label>{t('State', 'राज्य')}<input required value={form.state} onChange={(e) => set('state', e.target.value)} /></label>
        </div>
        <label>{t('Describe the material', 'सामग्री का विवरण')}<textarea rows={3} required minLength={15} value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
        <details><summary>{t('More details and contact settings', 'अधिक जानकारी और संपर्क सेटिंग')}</summary>
          <div className={`mt-3 ${input}`}>
            <label>Subcategory<input value={form.subcategory} onChange={(e) => set('subcategory', e.target.value)} /></label>
            <label>Material grade<input value={form.materialType} onChange={(e) => set('materialType', e.target.value)} /></label>
            <label>Pickup address<input value={form.location} onChange={(e) => set('location', e.target.value)} /></label>
            <label>HSN code<input value={form.hsnCode} onChange={(e) => set('hsnCode', e.target.value)} /></label>
            <label>GST number<input value={form.gstNumber} onChange={(e) => set('gstNumber', e.target.value)} /></label>
            <label className="sm:col-span-2">Specifications (one per line, for example Capacity: 250 tonnes)<textarea value={form.specifications} onChange={(e) => set('specifications', e.target.value)} /></label>
            {([['negotiable', 'Price is negotiable'], ['gstApplicable', 'GST applies'], ['showPhonePublicly', 'Show my phone number'],
              ['showEmailPublicly', 'Show my email address'], ['allowWhatsappContact', 'Allow WhatsApp contact']] as const).map(([key, label]) =>
              <label key={key} className="easy-check"><input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />{label}</label>)}
          </div>
        </details>
      </>}
      {step === 2 && <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm font-medium text-slate-600">{category?.name}</p>
        <h3 className="break-words text-xl font-bold text-[#10243a]">{form.title.trim()}</h3>
        {photos.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{photos.map((url, index) =>
          <img key={url} src={url} width="96" height="72" className="h-[72px] w-24 rounded-md object-cover"
            alt={`${t('Material photo', 'सामग्री की फ़ोटो')} ${index + 1}`} />)}</div>}
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {[
            [t('Price', 'कीमत'), `${formatINR(price)} · ${form.priceUnit}`],
            [t('Quantity', 'मात्रा'), `${quantity} ${form.unit}`],
            [t('Condition', 'हालत'), condition],
            [t('Location', 'जगह'), form.location.trim() || `${city}, ${state}`],
          ].map(([label, value]) => <div className="min-w-0 break-words" key={label}><dt className="text-slate-600">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
        </dl>
        <p className="mt-4 whitespace-pre-wrap break-words text-sm">{form.description.trim()}</p>
        {form.specifications.trim() && <details className="mt-4"><summary>{t('Specifications', 'विशेष विवरण')}</summary>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm">{form.specifications.trim()}</p></details>}
        <p className="mt-4 text-sm text-slate-700">{t('New seller listings go to an administrator for approval before buyers can see them.',
          'नई लिस्टिंग खरीदारों को दिखने से पहले मंज़ूरी के लिए भेजी जाती है।')}</p>
      </div>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
      <div className="flex flex-wrap justify-between gap-2">
        {step > 0 && <button type="button" className="easy-btn" disabled={saving || uploading} onClick={() => goToStep(step - 1)}>
          <ArrowLeft size={17} aria-hidden="true" />{t('Back', 'पीछे')}
        </button>}
        <button type="submit" className="easy-btn easy-btn-primary ml-auto" disabled={saving || uploading}>
          {step < 2 ? <>{step === 0 ? t('Continue to details', 'विवरण भरें') : t('Preview listing', 'लिस्टिंग देखें')} <ArrowRight size={17} aria-hidden="true" /></>
            : saving ? t('Saving…', 'सेव हो रहा है…') : t('Submit for approval', 'मंज़ूरी के लिए भेजें')}
        </button>
      </div>
    </form>
  </section></div>;
}
