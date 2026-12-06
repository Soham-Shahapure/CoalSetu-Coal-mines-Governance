import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Eye,
  FileCheck,
  FileText,
  Layers3,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { OvermanReportData, OvermanSectionCode, STATUTORY_SECTIONS } from '../types/inspection';
import { ManagerMineProfile, ManagerOvermanReportSummary } from '../types/manager';
import { api } from '../services/api';

interface ManagerStatutoryReportsProps {
  mines: ManagerMineProfile[];
}

const formatDate = (value?: string | null, withTime = false) => {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-IN', withTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'medium' });
};

const formatLabel = (value: string) => value
  .replace(/_/g, ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatValue = (value: unknown): string => {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) return value.map((item) => formatValue(item)).join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const sectionStatusLabel = (status?: string) => {
  if (!status) return 'Not specified';
  return formatLabel(status);
};

export const ManagerStatutoryReports: React.FC<ManagerStatutoryReportsProps> = ({ mines }) => {
  const [mineFilter, setMineFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [reports, setReports] = useState<ManagerOvermanReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<OvermanReportData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.getManagerOvermanReports(mineFilter === 'ALL' ? undefined : mineFilter);
        if (active) setReports(data);
      } catch (err: any) {
        if (active) setError(err?.message || 'Unable to load submitted statutory reports.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [mineFilter, refreshVersion]);

  const visibleReports = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return reports;
    return reports.filter((report) => [
      report.report_number,
      report.overman_name,
      report.overman_employee_id,
      report.mine_name,
      report.district_name,
      report.seam_name,
      report.shift_name,
      report.report_date,
    ].some((value) => String(value || '').toLowerCase().includes(query)));
  }, [reports, search]);

  const openReport = useCallback(async (reportId: string) => {
    setSelectedReportId(reportId);
    setSelectedReport(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const report = await api.getManagerOvermanReportById(reportId);
      setSelectedReport(report);
    } catch (err: any) {
      setDetailError(err?.message || 'Unable to open this statutory report.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeReport = () => {
    setSelectedReportId(null);
    setSelectedReport(null);
    setDetailError('');
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setRefreshVersion((version) => version + 1);
    // The list request is triggered by refreshVersion; release the button after
    // the next request completes via the loading state below.
  };

  useEffect(() => {
    if (!loading) setRefreshing(false);
  }, [loading]);

  const selectedMineName = mineFilter === 'ALL'
    ? 'All authorised mines'
    : mines.find((mine) => mine.mine_id === mineFilter)?.mine_name || 'Selected mine';

  return (
    <>
      <section id="manager-statutory-reports" className="scroll-mt-6 bg-white border-2 border-slate-200 rounded-3xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-sky-100 p-3 text-sky-800"><FileCheck className="w-6 h-6" /></div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-extrabold text-lg sm:text-xl">Submitted Statutory Reports</h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-800">
                  <ShieldCheck className="w-3 h-3" /> Read-only
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                Review sealed Overman daily inspection reports for mines within your authorised management area. Submitted statutory records cannot be edited here.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-800 hover:border-sky-300 hover:bg-sky-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading || refreshing ? 'animate-spin' : ''}`} />
            Refresh reports
          </button>
        </div>

        <div className="p-4 sm:p-5 bg-slate-50/70 border-b border-slate-200 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(220px,0.7fr)] gap-3">
          <label className="block">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Search reports</span>
            <span className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 focus-within:ring-2 focus-within:ring-sky-500">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Report number, Overman, district or date"
                className="w-full min-w-0 outline-none text-sm text-slate-900 placeholder:text-slate-400"
              />
            </span>
          </label>
          <label className="block">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Mine</span>
            <span className="relative block">
              <select
                value={mineFilter}
                onChange={(event) => setMineFilter(event.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 pr-9 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="ALL">All authorised mines</option>
                {mines.map((mine) => <option key={mine.mine_id} value={mine.mine_id}>{mine.mine_name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-3 w-4 h-4 text-slate-500" />
            </span>
          </label>
        </div>

        <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100">
          <div className="text-xs text-slate-600"><strong className="text-slate-900">{visibleReports.length}</strong> submitted report{visibleReports.length === 1 ? '' : 's'} · {selectedMineName}</div>
          <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Newest submissions first</div>
        </div>

        {error && (
          <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm font-semibold text-slate-600">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-sky-700" />
            Loading submitted statutory reports…
          </div>
        ) : visibleReports.length === 0 ? (
          <div className="p-10 text-center">
            <FileText className="w-9 h-9 mx-auto text-slate-300 mb-3" />
            <h3 className="font-extrabold text-slate-900">No submitted reports found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {reports.length === 0
                ? 'Submitted Overman reports for your authorised mines will appear here. Drafts and reports awaiting submission are not visible to Managers.'
                : 'No reports match your search. Try a different report number, Overman name or date.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleReports.map((report) => (
              <article key={report.id} className="p-4 sm:p-5 hover:bg-slate-50/70 transition">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm sm:text-base font-black text-slate-950">{report.report_number}</span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800">
                        <ShieldCheck className="w-3 h-3" /> Submitted & sealed
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5"><UserRound className="w-3.5 h-3.5 text-slate-400" />{report.overman_name || 'Overman'}{report.overman_employee_id ? ` (${report.overman_employee_id})` : ''}</span>
                      <span className="inline-flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" />{report.mine_name || 'Mine'}{report.district_name ? ` · ${report.district_name}` : ''}{report.seam_name ? ` · ${report.seam_name}` : ''}</span>
                      <span className="inline-flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5 text-slate-400" />Report date: {formatDate(report.report_date)}</span>
                      <span className="inline-flex items-center gap-1.5"><Clock3 className="w-3.5 h-3.5 text-slate-400" />Submitted: {formatDate(report.submitted_at, true)}</span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px] text-slate-600">
                      {report.shift_name && <span className="rounded-lg bg-slate-100 px-2.5 py-1">Shift: {report.shift_name}{report.shift_hours ? ` (${report.shift_hours})` : ''}</span>}
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1">{report.section_count} statutory sections</span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1">{report.entry_count} entries</span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1">{report.source_inspection_count} source inspection{report.source_inspection_count === 1 ? '' : 's'}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openReport(report.id)}
                    className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-800 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-sky-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2"
                  >
                    <Eye className="w-4 h-4" /> View report
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedReportId && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 p-2 sm:p-5 flex items-center justify-center" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeReport(); }}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="manager-statutory-report-title"
            className="w-full max-w-6xl max-h-[96vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-slate-50 shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-4 sm:px-6 backdrop-blur">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700"><ShieldCheck className="w-4 h-4" /> Read-only statutory record</div>
                <h2 id="manager-statutory-report-title" className="mt-1 break-words text-lg sm:text-2xl font-black text-slate-950">
                  {selectedReport?.report_number || 'Statutory report'}
                </h2>
                <p className="text-xs text-slate-500 mt-1">Submitted Overman Daily Inspection Report · CMR 47(7)(d)</p>
              </div>
              <button type="button" onClick={closeReport} aria-label="Close report" className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="p-12 text-center text-sm font-semibold text-slate-600"><RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-sky-700" />Loading statutory report…</div>
            ) : detailError ? (
              <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800" role="alert">{detailError}</div>
            ) : selectedReport ? (
              <div className="p-4 sm:p-6 space-y-5">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-900"><CheckCircle2 className="w-5 h-5" /> Submitted and sealed</div>
                  <div className="text-xs font-semibold text-emerald-800">Submitted: {formatDate(selectedReport.submitted_at, true)}</div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    ['Mine', selectedReport.mine_name],
                    ['Overman', `${selectedReport.overman_name || '—'}${selectedReport.overman_employee_id ? ` (${selectedReport.overman_employee_id})` : ''}`],
                    ['District / Seam', [selectedReport.district_name, selectedReport.seam_name].filter(Boolean).join(' / ') || '—'],
                    ['Report date', formatDate(selectedReport.report_date)],
                    ['Shift', [selectedReport.shift_name, selectedReport.shift_hours].filter(Boolean).join(' · ') || '—'],
                    ['Created', formatDate(selectedReport.created_at, true)],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-white p-3">
                      <div className="text-[10px] uppercase tracking-wider font-extrabold text-slate-500">{label}</div>
                      <div className="mt-1 text-sm font-bold text-slate-900 break-words">{value || '—'}</div>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <h3 className="font-extrabold text-slate-950 flex items-center gap-2"><MapPin className="w-4 h-4 text-sky-700" /> Parts of mine inspected</h3>
                  <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap">{selectedReport.parts_of_mine_inspected || 'Not specified'}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-600">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1">{selectedReport.assembled_from_inspection_ids?.length || 0} assembled source record(s)</span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1">{selectedReport.selected_source_inspection_ids?.length || 0} selected source record(s)</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-black text-slate-950 flex items-center gap-2"><Layers3 className="w-5 h-5 text-sky-700" /> Statutory sections A–N</h3>
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Read-only</span>
                  </div>
                  {STATUTORY_SECTIONS.map((definition, index) => {
                    const section = selectedReport.sections?.[definition.code as OvermanSectionCode];
                    const entries = section?.entries || [];
                    const structuredItems = Object.entries(section?.structured_data || {}).filter(([, value]) => value !== undefined && value !== null && value !== '');
                    const hasContent = entries.length > 0 || structuredItems.length > 0 || Boolean(section?.overman_notes?.trim());
                    return (
                      <details key={definition.code} open={index === 0} className="group rounded-2xl border border-slate-200 bg-white overflow-hidden">
                        <summary className="list-none cursor-pointer p-4 flex items-center justify-between gap-3 hover:bg-slate-50">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-xs font-black text-sky-900">{definition.code}</span>
                              <span className="font-extrabold text-sm text-slate-950">{definition.title}</span>
                              <span className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${hasContent ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>{hasContent ? sectionStatusLabel(section?.population_status || 'RECORDED') : 'No details recorded'}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1 pl-9">{definition.statutory_clause}</p>
                          </div>
                          <ChevronDown className="w-4 h-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
                        </summary>
                        <div className="border-t border-slate-100 p-4 space-y-4">
                          {structuredItems.length > 0 && (
                            <div>
                              <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">Recorded section details</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {structuredItems.map(([key, value]) => (
                                  <div key={key} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                                    <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{formatLabel(key)}</div>
                                    <div className="mt-1 text-sm font-semibold text-slate-900 whitespace-pre-wrap break-words">{formatValue(value)}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {entries.length > 0 && (
                            <div>
                              <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">Inspection and report entries</h4>
                              <div className="space-y-2">
                                {entries.map((entry) => (
                                  <article key={entry.id} className="rounded-xl border border-slate-200 p-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${entry.entry_type === 'AUTO' ? 'bg-sky-50 text-sky-800' : 'bg-violet-50 text-violet-800'}`}>
                                        {entry.entry_type === 'AUTO' ? 'From Sirdar inspection' : 'Overman entry'}
                                      </span>
                                      {entry.title && <span className="text-sm font-extrabold text-slate-900">{entry.title}</span>}
                                    </div>
                                    <p className="mt-2 text-sm text-slate-800 whitespace-pre-wrap">{entry.details || 'No description recorded.'}</p>
                                    {(entry.location || entry.action_taken) && (
                                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                        {entry.location && <div><span className="font-bold text-slate-500">Location: </span><span className="text-slate-800">{entry.location}</span></div>}
                                        {entry.action_taken && <div><span className="font-bold text-slate-500">Action taken: </span><span className="text-slate-800">{entry.action_taken}</span></div>}
                                      </div>
                                    )}
                                    {(entry.source_inspection_number || entry.sirdar_name || entry.source_date || entry.source_time) && (
                                      <div className="mt-2 border-t border-slate-100 pt-2 text-[10px] text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                                        {entry.source_inspection_number && <span>Source: {entry.source_inspection_number}</span>}
                                        {entry.sirdar_name && <span>Sirdar: {entry.sirdar_name}{entry.sirdar_employee_id ? ` (${entry.sirdar_employee_id})` : ''}</span>}
                                        {entry.source_date && <span>Date: {entry.source_date}</span>}
                                        {entry.source_time && <span>Time: {entry.source_time}</span>}
                                      </div>
                                    )}
                                  </article>
                                ))}
                              </div>
                            </div>
                          )}
                          {section?.overman_notes?.trim() && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                              <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">Overman remarks</h4>
                              <p className="mt-1 text-sm text-amber-950 whitespace-pre-wrap">{section.overman_notes}</p>
                            </div>
                          )}
                          {!hasContent && <p className="text-xs text-slate-500">No entries, structured values or remarks were recorded in this section.</p>}
                        </div>
                      </details>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-950 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>This is a read-only view of the submitted statutory report. The original Overman submission remains sealed; this Manager interface does not provide edit, resubmit or delete actions.</p>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      )}
    </>
  );
};
