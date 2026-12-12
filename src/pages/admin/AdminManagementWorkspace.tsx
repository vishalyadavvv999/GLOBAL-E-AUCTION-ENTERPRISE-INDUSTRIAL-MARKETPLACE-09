import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpDown, Download, Search, SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { apiClient } from '../../services/apiClient';
import type { ActivityLog } from '../../types';
import { loadManagementRecords, MANAGEMENT_TITLES, type ManagementModule, type ManagementRecord } from './managementRecords';
import './management.css';

const PAGE_SIZE = 20;
const display = (value?: string | number) => value === undefined || value === '' ? '—' : String(value).replace(/_/g, ' ');
const dateLabel = (value?: string) => value && Number.isFinite(Date.parse(value))
  ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value)) : '—';
const errorText = (error: unknown) => (error as { message?: string })?.message || 'The request could not be completed.';

type AccountContext = {
  listings: { id: string; title: string; listingCode: string; status: string }[];
  enquiries: { id: string; listingTitle: string; status: string; createdAt: string }[] | null;
};

function RecordDetails({ record, onSave, onBack, onAction }: {
  record: ManagementRecord; onSave: () => Promise<void>; onBack: () => void; onAction: (label: string) => void;
}) {
  const [logs, setLogs] = useState<ActivityLog[]>();
  const [account, setAccount] = useState<AccountContext>();
  const [historyError, setHistoryError] = useState('');
  const [accountError, setAccountError] = useState('');
  const [edits, setEdits] = useState<Record<string, string>>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void apiClient.get<{ logs: ActivityLog[] }>(`/admin/management/${record.scope}/${encodeURIComponent(record.auditId)}/activity`, { signal })
      .then(({ data }) => setLogs(data.logs), (err) => { if (!signal.aborted) setHistoryError(errorText(err)); });
    if (record.scope === 'accounts') {
      void apiClient.get<AccountContext>(`/admin/management/accounts/${encodeURIComponent(record.id)}`, { signal })
        .then(({ data }) => setAccount(data), (err) => { if (!signal.aborted) setAccountError(errorText(err)); });
    }
    return () => controller.abort();
  }, [record.scope, record.auditId, record.id, revision]);

  return <div className="mgt-record">
    <button className="mgt-button" onClick={onBack}><ArrowLeft size={16} /> Back to records</button>
    <div className="mgt-title"><div><h2>{record.title}</h2><p>{record.reference} · {dateLabel(record.date)}</p></div>
      {record.status && <span className="mgt-status" data-status={record.status}>{display(record.status)}</span>}</div>
    {!!record.images?.length && <div className="mgt-images">{record.images.map((src, index) => <img key={`${src}-${index}`} src={src} alt={`${record.title}, image ${index + 1}`} loading="lazy" />)}</div>}
    {!!record.documents?.length && <section className="mgt-block"><h3>{record.scope === 'kyc' ? 'Confidential documents' : 'Catalogue document'}</h3>
      <ul>{record.documents.map((item) => <li key={item.url}><a href={item.url}>{item.label}</a></li>)}</ul>
    </section>}
    <dl className="mgt-details">{record.details.map(([label, value], index) =>
      <div key={`${label}-${index}`}><dt>{label}</dt><dd>{value === undefined || value === '' ? '—' : value}</dd></div>
    )}</dl>
    <div className="mgt-actions">
      {record.save && !edits && <button className="mgt-button mgt-primary" onClick={() => setEdits({})}>Edit record</button>}
      {record.actions.map(({ label }) => <button className="mgt-button" key={label} onClick={() => onAction(label)}>{label}</button>)}
    </div>
    {edits && <form className="mgt-block" onSubmit={async (event) => {
      event.preventDefault();
      setSaving(true);
      setError('');
      try {
        if (Object.keys(edits).length) await record.save?.(edits);
        await onSave();
        setRevision((value) => value + 1);
        setEdits(undefined);
      } catch (err) {
        setError(errorText(err));
      } finally {
        setSaving(false);
      }
    }}>
      <h3>Edit record</h3>
      <div className="mgt-form">
        {record.fields?.map((field) => {
          const input = {
            value: edits[field.key] ?? record.values?.[field.key] ?? '', readOnly: field.readOnly, required: field.required,
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
              setEdits((current) => ({ ...current, [field.key]: event.target.value })),
          };
          return <label key={field.key}>{field.label}
            {field.type && field.type !== 'number' ? <textarea {...input} rows={3} /> :
              <input {...input} type={field.type === 'number' ? 'number' : 'text'} min={field.key === 'quantity' ? 1 : 0} step={field.type === 'number' ? 'any' : undefined} />}
          </label>;
        })}
      </div>
      {error && <p role="alert" className="mgt-error">{error}</p>}
      <div className="mgt-actions"><button className="mgt-button mgt-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        <button className="mgt-button" type="button" disabled={saving} onClick={() => { setEdits(undefined); setError(''); }}>Cancel</button></div>
    </form>}
    {record.scope === 'accounts' && <section className="mgt-block"><h3>Account marketplace history</h3>
      {accountError ? <p role="alert">{accountError}</p> : !account ? <p role="status">Loading account history…</p> : <>
        <h4>Product listings</h4>
        {account.listings.length ? <ul>{account.listings.map((item) => <li key={item.id}>{item.title} · {item.listingCode} · {display(item.status)}</li>)}</ul> : <p>No product listings.</p>}
        <h4>Product enquiries</h4>
        {account.enquiries === null ? <p>Enquiry access requires departmental permission.</p> :
          account.enquiries.length ? <ul>{account.enquiries.map((item) => <li key={item.id}>{item.listingTitle} · {display(item.status)} · {dateLabel(item.createdAt)}</li>)}</ul> : <p>No enquiries recorded.</p>}
      </>}
    </section>}
    <section className="mgt-block"><h3>Activity history</h3>
      {historyError ? <p role="alert">{historyError}</p> : !logs ? <p role="status">Loading activity…</p> :
        !logs.length ? <p>No activity recorded.</p> : <ol className="mgt-history">{logs.map((log) => <li key={log.id}>
          <strong>{display(log.action.toLowerCase())}</strong><span>{dateLabel(log.createdAt)} · {log.actorName}</span><p>{log.details}</p>
        </li>)}</ol>}
    </section>
  </div>;
}

interface PendingAction { label: string; records: ManagementRecord[] }
const sortFields = ['title', 'reference', 'status', 'group', 'date'] as const;
const columnLabels = ['Name', 'Reference', 'Status', 'Group', 'Date (UTC)'];

export function AdminManagementWorkspace({ module, onSpecialist, specialistLabel }: {
  module: ManagementModule; onSpecialist?: (recordId?: string) => void; specialistLabel?: string;
}) {
  const [params, setParams] = useSearchParams();
  const [records, setRecords] = useState<ManagementRecord[]>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(() => params.get('status') === 'pending' ? 'pending' : '');
  const [secondary, setSecondary] = useState('');
  const [group, setGroup] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ field: typeof sortFields[number]; ascending: boolean }>({ field: 'date', ascending: false });
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState('');
  const [pending, setPending] = useState<PendingAction>();
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState(false);
  const [detailVersion, setDetailVersion] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (pending && dialog.current && !dialog.current.open) dialog.current.showModal();
    if (!pending && dialog.current?.open) dialog.current.close();
  }, [pending]);

  const reload = async () => {
    const data = await loadManagementRecords(module);
    setRecords(data);
    setError('');
  };
  useEffect(() => {
    let current = true;
    loadManagementRecords(module).then(
      (data) => { if (current) setRecords(data); },
      (err) => { if (current) setError(errorText(err)); },
    );
    return () => { current = false; };
  }, [module]);

  const statuses = [...new Set(records?.map((record) => record.status).filter(Boolean))].sort();
  const secondaryStatuses = [...new Set(records?.map((record) => record.secondaryStatus).filter(Boolean))].sort();
  const groups = [...new Set(records?.map((record) => record.group).filter(Boolean))].sort();
  const filtered = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return (records || []).filter((record) => {
      const haystack = [record.title, record.reference, record.group, ...record.details.map(([, value]) => value)].join(' ').toLowerCase();
      const date = record.date && Number.isFinite(Date.parse(record.date)) ? new Date(record.date).toISOString().slice(0, 10) : '';
      return words.every((word) => haystack.includes(word)) && (!status || record.status === status) &&
        (!secondary || record.secondaryStatus === secondary) && (!group || record.group === group) && (!from || (date && date >= from)) && (!to || (date && date <= to));
    }).sort((a, b) => {
      const result = String(a[sort.field] || '').localeCompare(String(b[sort.field] || ''), undefined, { numeric: true, sensitivity: 'base' });
      return (sort.ascending ? result : -result) || a.title.localeCompare(b.title);
    });
  }, [records, query, status, secondary, group, from, to, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const activePage = Math.min(page, pageCount);
  const visible = filtered.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);
  const chosen = filtered.filter((record) => selected.includes(record.id));
  const actions = [...new Set(chosen.flatMap((record) => record.actions.map(({ label }) => label)))].filter((label) =>
    chosen.every((record) => record.actions.some((action) => action.label === label))
  );
  const openId = params.get('record');
  const detail = records?.find((record) => record.id === openId);
  const pendingDefinition = pending?.records[0]?.actions.find((action) => action.label === pending.label);

  function setOpen(id?: string) {
    const next = new URLSearchParams(params);
    if (id) next.set('record', id); else next.delete('record');
    setParams(next);
  }

  function changeFilter(set: (value: string) => void, value: string) {
    set(value);
    setPage(1);
    setSelected([]);
    setBulk('');
  }

  function prepare(label: string, targets: ManagementRecord[]) {
    setNotice('');
    setReason('');
    setPending({ label, records: targets });
  }

  async function exportExcel() {
    try {
      const { utils, writeFile } = await import('xlsx');
      const safe = (value: string) => /^[\s]*[=+@-]/.test(value) ? `'${value}` : value;
      const rows = (chosen.length ? chosen : filtered).map((record) => ({
        Name: safe(record.title), Reference: safe(record.reference), Group: safe(record.group),
        Status: safe(record.status), Date: record.date || '',
      }));
      const workbook = utils.book_new();
      const sheet = utils.json_to_sheet(rows);
      sheet['!cols'] = [{ wch: 40 }, { wch: 32 }, { wch: 26 }, { wch: 20 }, { wch: 25 }];
      utils.book_append_sheet(workbook, sheet, 'Records');
      writeFile(workbook, `${module.replaceAll('_', '-')}.xlsx`);
    } catch (err) {
      setNotice(errorText(err));
    }
  }

  return <section className="mgt-workspace" aria-label={MANAGEMENT_TITLES[module]}>
    <header className="mgt-title"><p className="mgt-record-count">{records ? `${records.length.toLocaleString()} records` : 'Loading records'}</p>
      {onSpecialist && <button className="mgt-button" onClick={() => onSpecialist(openId || undefined)}>{specialistLabel}</button>}
    </header>
    {notice && <p className="mgt-notice" role="status">{notice}</p>}
    {error && <div className="mgt-error" role="alert">{error} <button className="mgt-button" onClick={() => void reload().catch((err) => setError(errorText(err)))}>Retry</button></div>}
    {!records && !error && <div className="mgt-skeleton" role="status">Loading records…</div>}
    {openId && records && (detail ?
      <RecordDetails key={`${openId}-${detailVersion}`} record={detail} onSave={reload} onBack={() => setOpen()}
        onAction={(label) => prepare(label, [detail])} /> :
      <div className="mgt-empty"><p>Record unavailable.</p><button className="mgt-button" onClick={() => setOpen()}>Back to records</button></div>)}
    {!openId && records && <>
      <div className="mgt-filters">
        <label className="mgt-search">Search records<span><Search size={16} /><input value={query} onChange={(e) => changeFilter(setQuery, e.target.value)} placeholder="Name, reference or details" /></span></label>
        {module !== 'category_desk' && <label>Status<select value={status} onChange={(e) => changeFilter(setStatus, e.target.value)}>
          <option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{display(item)}</option>)}</select></label>}
        {secondaryStatuses.length > 0 && <label>{module === 'product_desk' ? 'Availability' : 'Verification'}
          <select value={secondary} onChange={(e) => changeFilter(setSecondary, e.target.value)}>
            <option value="">All</option>{secondaryStatuses.map((item) => <option key={item} value={item}>{display(item)}</option>)}
          </select></label>}
        <label>Group<select value={group} onChange={(e) => changeFilter(setGroup, e.target.value)}>
          <option value="">All groups</option>{groups.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>From date<input type="date" value={from} max={to || undefined} onChange={(e) => changeFilter(setFrom, e.target.value)} /></label>
          <label>To date<input type="date" value={to} min={from || undefined} onChange={(e) => changeFilter(setTo, e.target.value)} /></label>
      </div>
      <div className="mgt-toolbar"><div className="mgt-actions">
        <button className="mgt-button" onClick={() => { setQuery(''); setStatus(''); setSecondary(''); setGroup(''); setFrom(''); setTo(''); setPage(1); setSelected([]); setBulk(''); }}><SlidersHorizontal size={15} /> Reset filters</button>
        <button className="mgt-button" disabled={!filtered.length} onClick={() => void exportExcel()}><Download size={15} /> Export {chosen.length ? 'selected' : 'results'} to Excel</button>
      </div>{chosen.length > 0 && <div className="mgt-actions"><span>{chosen.length} selected</span>
        <select aria-label="Bulk action" value={actions.includes(bulk) ? bulk : ''} onChange={(e) => setBulk(e.target.value)}>
          <option value="">{actions.length ? 'Choose bulk action' : 'No shared actions'}</option>
          {actions.map((action) => <option key={action}>{action}</option>)}
        </select><button className="mgt-button mgt-primary" disabled={!actions.includes(bulk)} onClick={() => prepare(bulk, chosen)}>Review action</button></div>}</div>
      {visible.length ? <div className="mgt-table-wrap" tabIndex={0} role="region" aria-label="Management records">
        <table className="mgt-table"><thead><tr><th><input type="checkbox" aria-label="Select all records on this page"
          checked={visible.every(({ id }) => selected.includes(id))}
          onChange={(e) => setSelected((previous) => e.target.checked ? [...new Set([...previous, ...visible.map(({ id }) => id)])] :
            previous.filter((id) => !visible.some((record) => record.id === id)))} /></th>
          {sortFields.map((field, index) => <th key={field} scope="col" aria-sort={sort.field === field ? sort.ascending ? 'ascending' : 'descending' : 'none'}>
            <button onClick={() => setSort({ field, ascending: sort.field === field ? !sort.ascending : true })}>{columnLabels[index]} <ArrowUpDown size={12} /></button>
          </th>)}</tr></thead>
          <tbody>{visible.map((record) => <tr key={record.id}><td><input type="checkbox" aria-label={`Select ${record.title}`}
            checked={selected.includes(record.id)} onChange={(e) => setSelected((previous) =>
              e.target.checked ? [...previous, record.id] : previous.filter((id) => id !== record.id))} /></td>
            <th scope="row"><button className="mgt-record-link" onClick={() => setOpen(record.id)}>{record.title}</button></th>
            <td>{record.reference}</td><td>{record.status ? <span className="mgt-status" data-status={record.status}>{display(record.status)}</span> : '—'}</td>
            <td>{display(record.group)}</td><td>{dateLabel(record.date)}</td></tr>)}</tbody>
        </table>
      </div> : <div className="mgt-empty"><strong>{records.length ? 'No matching records' : 'No records yet'}</strong><p>{records.length ? 'Adjust the search or filters to see more results.' : 'New records will appear here when available.'}</p></div>}
      <footer className="mgt-pagination"><span>{filtered.length ? `${(activePage - 1) * PAGE_SIZE + 1}–${Math.min(activePage * PAGE_SIZE, filtered.length)} of ${filtered.length}` : '0 records'}</span>
        <div className="mgt-actions"><button className="mgt-button" disabled={activePage === 1} onClick={() => setPage(activePage - 1)}>Previous</button>
          <span>Page {activePage} of {pageCount}</span><button className="mgt-button" disabled={activePage === pageCount} onClick={() => setPage(activePage + 1)}>Next</button></div></footer>
    </>}
    <dialog className="mgt-dialog" ref={dialog} aria-labelledby="mgt-confirm-title" onCancel={(event) => {
      event.preventDefault();
      if (!working) setPending(undefined);
    }}>
    {pending && <form className="mgt-block mgt-confirm" onSubmit={async (event) => {
      event.preventDefault();
      if (working || ((pendingDefinition?.reason || pendingDefinition?.input) && !reason.trim())) return;
      setWorking(true);
      const failures: string[] = [];
      for (const target of pending.records) {
        try {
          await target.actions.find(({ label }) => label === pending.label)!.run(reason.trim());
        } catch (err) {
          failures.push(`${target.title}: ${errorText(err)}`);
        }
      }
      setNotice(`${pending.records.length - failures.length} updated.${failures.length ? ` ${failures.length} failed. ${failures.join(' ')}` : ''}`);
      setSelected([]);
      setBulk('');
      setPending(undefined);
      try {
        await reload();
        setDetailVersion((value) => value + 1);
      } catch (err) {
        setError(errorText(err));
      } finally {
        setWorking(false);
      }
    }}>
      <h3 id="mgt-confirm-title">{pending.label}</h3><p>{pending.records.length} selected {pending.records.length === 1 ? 'record' : 'records'}. Confirm to apply the action.</p>
      {(pendingDefinition?.reason || pendingDefinition?.input) && <label>{pendingDefinition.input || 'Decision reason'}
        <textarea autoFocus required maxLength={pendingDefinition.input ? 100 : 300} value={reason} disabled={working} onChange={(e) => setReason(e.target.value)} /></label>}
      <div className="mgt-actions"><button className="mgt-button mgt-primary" disabled={working}>{working ? 'Applying…' : 'Confirm action'}</button>
        <button className="mgt-button" type="button" disabled={working} onClick={() => setPending(undefined)}>Cancel</button></div>
    </form>}
    </dialog>
  </section>;
}
