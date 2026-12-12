import type { ProductInquiry } from '../../types';

export type EnquiryFilter = 'all' | ProductInquiry['status'];

const labels = { new: 'Awaiting reply', replied: 'Reply received', closed: 'Closed' };

export function EnquiryStatus({ status, seller = false }: { status: ProductInquiry['status']; seller?: boolean }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
    status === 'replied' ? 'bg-emerald-50 text-emerald-800' : status === 'new' ? 'bg-blue-50 text-blue-800' : 'bg-slate-100 text-slate-700'
  }`}>{seller && status !== 'closed' ? (status === 'new' ? 'Needs a reply' : 'Replied') : labels[status]}</span>;
}

export function EnquiryStatusFilter({ value, onChange, seller = false }: {
  value: EnquiryFilter; onChange: (value: EnquiryFilter) => void; seller?: boolean;
}) {
  return <label className="inline-flex flex-wrap items-center gap-2 text-sm font-medium text-slate-700">
    Enquiry status
    <select value={value} onChange={(event) => onChange(event.target.value as EnquiryFilter)}
      className="min-h-11 rounded-lg border border-slate-300 bg-white px-2">
      <option value="all">All enquiries</option>
      <option value="new">{seller ? 'Needs a reply' : labels.new}</option>
      <option value="replied">{seller ? 'Replied' : labels.replied}</option>
      <option value="closed">{labels.closed}</option>
    </select>
  </label>;
}
