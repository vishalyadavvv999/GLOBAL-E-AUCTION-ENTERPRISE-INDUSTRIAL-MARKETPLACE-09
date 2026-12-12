import { useEffect, useState } from 'react';
import { apiClient } from '../../services/apiClient';

interface RfqRecord { id: string; title: string; kind: string; company: string; quantity: string; status: string; date: string }

export function MarketplaceRfq() {
  const [data, setData] = useState<RfqRecord[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    void apiClient.get<{ items: RfqRecord[] }>('/admin/marketplace-rfq', { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setData(data.items); },
        () => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);
  const filtered = data?.filter((item) =>
    [item.title, item.kind, item.company, item.status].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const visible = filtered?.slice((page - 1) * 20, page * 20);
  return <section className="mko-panel">
    <h2>RFQ records</h2>
    <div className="my-3"><label className="grid max-w-xs gap-1 text-sm font-semibold">Search RFQs
      <input type="search" className="rounded-md border border-slate-300 px-2.5 py-2" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
    </label></div>
    {failed ? <p role="alert">Could not load RFQs. <button type="button" className="mko-link" onClick={() => setAttempt((value) => value + 1)}>Retry</button></p> :
      !data ? <p role="status">Loading RFQ records…</p> : !visible?.length ? <p>No matching RFQs.</p> :
      <div className="overflow-x-auto" role="region" aria-label="RFQ results" tabIndex={0}>
        <table className="min-w-[560px]"><thead><tr><th scope="col">Request</th><th scope="col">Type</th><th scope="col">Quantity</th><th scope="col">Status</th></tr></thead>
          <tbody>{visible.map((item) => <tr key={item.id}><th scope="row">{item.title}<br /><span className="mko-muted">{item.company}</span></th>
            <td>{item.kind}</td><td>{item.quantity || '—'}</td><td className="mko-status">{item.status}</td></tr>)}</tbody></table>
      </div>}
    {!!filtered?.length && <div className="mt-3 flex gap-3 text-sm">
      <button type="button" className="mko-link disabled:opacity-50" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {Math.ceil(filtered.length / 20)}</span>
      <button type="button" className="mko-link disabled:opacity-50" disabled={page * 20 >= filtered.length} onClick={() => setPage(page + 1)}>Next</button>
    </div>}
  </section>;
}
