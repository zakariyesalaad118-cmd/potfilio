import React, { useMemo, useState } from 'react';
import {
  Activity,
  Plus,
  RefreshCw,
  Trash2,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Website } from '../../types/hub';

export const AdminMonitoringPage: React.FC = () => {
  const {
    websites,
    monitoringLogs,
    allProjects,
    saveWebsite,
    removeWebsite,
    checkWebsiteNow,
    checkAllWebsitesNow,
  } = useData();
  const { notify, confirm } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('https://');
  const [projectId, setProjectId] = useState('');
  const [intervalMinutes, setIntervalMinutes] = useState(5);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [checkingAll, setCheckingAll] = useState(false);

  const handleAddWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const id = await saveWebsite({
        name,
        url,
        projectId,
        status: 'UNKNOWN',
        responseTimeMs: 0,
        statusCode: 0,
        lastError: '',
        checkIntervalMinutes: intervalMinutes,
        uptimePercent: 100,
        totalChecks: 0,
        successfulChecks: 0,
        isDemo: false,
      });
      setModalOpen(false);
      setName('');
      setUrl('https://');
      setProjectId('');
      notify('Website registered', 'success', 'Running initial live check...');
      await checkWebsiteNow({
        id,
        name,
        url,
        projectId,
        status: 'UNKNOWN',
        checkIntervalMinutes: intervalMinutes,
        totalChecks: 0,
        successfulChecks: 0,
        isDemo: false,
      });
    } catch (err) {
      notify('Registration failed', 'error', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleSingleCheck = async (site: Website) => {
    setCheckingId(site.id);
    try {
      await checkWebsiteNow(site);
      notify(`Checked ${site.name}`, 'success');
    } catch (err) {
      notify('Check failed', 'error', err instanceof Error ? err.message : 'Error');
    } finally {
      setCheckingId(null);
    }
  };

  const handleCheckAll = async () => {
    setCheckingAll(true);
    try {
      await checkAllWebsitesNow();
      notify('All registered websites checked', 'success');
    } catch (err) {
      notify('Batch check error', 'error', err instanceof Error ? err.message : 'Error');
    } finally {
      setCheckingAll(false);
    }
  };

  const handleDelete = async (site: Website) => {
    const ok = await confirm({
      title: `Remove "${site.name}" from monitoring?`,
      message: 'Automatic checks will stop for this URL.',
      confirmLabel: 'Remove Website',
      destructive: true,
    });
    if (!ok) return;
    await removeWebsite(site.id);
    notify('Website removed', 'success');
  };

  const latencyChartData = useMemo(() => {
    return monitoringLogs
      .slice(0, 14)
      .reverse()
      .map((log) => ({
        label: `${log.websiteName.slice(0, 12)} (${log.checkedAt.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })})`,
        ms: log.responseTimeMs,
        source: log.isDemo ? 'Demo' : 'Live',
      }));
  }, [monitoringLogs]);

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Real backend HTTP availability &amp; latency checks with automatic scheduler intervals.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={checkingAll || websites.length === 0}
            onClick={handleCheckAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#091124] text-slate-800 dark:text-white hover:border-cyan-500 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${checkingAll ? 'animate-spin' : ''}`} />
            <span>{checkingAll ? 'Checking All...' : 'Run All Checks'}</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register URL</span>
          </button>
        </div>
      </div>

      {/* Monitored Websites Grid */}
      {websites.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-12 text-center">
          <Activity className="w-10 h-10 text-cyan-500 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            No websites registered yet
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Add a production URL to begin live uptime and response time checks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {websites.map((site) => {
            const isOnline = site.status === 'ONLINE';
            const isOffline = site.status === 'OFFLINE';
            return (
              <div
                key={site.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {isOnline && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                        {isOffline && <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                        {!isOnline && !isOffline && (
                          <HelpCircle className="w-4 h-4 text-amber-500 shrink-0" />
                        )}
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                          {site.name}
                        </h3>
                      </div>
                      <a
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-cyan-400 hover:underline truncate max-w-full"
                      >
                        <span className="truncate">{site.url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>

                    <span
                      className={`font-mono text-xs font-bold shrink-0 ${
                        isOnline
                          ? 'text-emerald-500'
                          : isOffline
                          ? 'text-rose-500'
                          : 'text-amber-500'
                      }`}
                    >
                      {site.status}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Response</p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                        {site.responseTimeMs ? `${site.responseTimeMs} ms` : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Uptime</p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                        {site.totalChecks > 0 ? `${site.uptimePercent ?? 100}%` : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Interval</p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                        {site.checkIntervalMinutes}m
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    {site.isDemo ? 'Demo Sample (Run check for live data)' : 'Live Backend Monitoring'}
                    {site.lastCheckedAt && ` · ${site.lastCheckedAt.toLocaleString()}`}
                  </p>

                  {site.lastError && (
                    <p className="mt-2 text-xs text-rose-500 dark:text-rose-400 break-words">
                      {site.lastError}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={checkingId === site.id}
                    onClick={() => handleSingleCheck(site)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-blue-600 text-white hover:bg-slate-800 dark:hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${checkingId === site.id ? 'animate-spin' : ''}`}
                    />
                    <span>{checkingId === site.id ? 'Checking...' : 'Check Now'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(site)}
                    className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    aria-label="Remove website"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Response Time History Chart */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
          Response Latency History (ms)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          Measured latency from recorded checks
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={latencyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#1e293b',
                  borderRadius: '12px',
                  color: '#f8fafc',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="ms" name="Response (ms)" fill="#06b6d4" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monitoring History Log Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
          Monitoring Check Logs
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Website</th>
                <th className="py-2.5 pr-4 font-medium">Origin</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 pr-4 font-medium">HTTP</th>
                <th className="py-2.5 pr-4 font-medium">Latency</th>
                <th className="py-2.5 font-medium text-right">Checked At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {monitoringLogs.slice(0, 20).map((log) => (
                <tr key={log.id}>
                  <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                    {log.websiteName}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500 dark:text-slate-400">
                    {log.isDemo ? 'Demo Sample' : 'Live Check'}
                  </td>
                  <td className="py-3 pr-4 text-xs font-semibold">
                    <span
                      className={
                        log.status === 'ONLINE'
                          ? 'text-emerald-500'
                          : log.status === 'OFFLINE'
                          ? 'text-rose-500'
                          : 'text-amber-500'
                      }
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs tabular-nums">
                    {log.statusCode || '—'}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs tabular-nums">
                    {log.responseTimeMs} ms
                  </td>
                  <td className="py-3 text-right text-xs text-slate-500 tabular-nums">
                    {log.checkedAt.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add URL Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Register Website Monitor
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddWebsite} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="SOM TREVEL Production"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Public HTTP/HTTPS URL
                </label>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Linked Project (Optional)
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  <option value="">None</option>
                  {allProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Auto-Check Interval (Minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={intervalMinutes}
                  onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                >
                  Register &amp; Check
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
