import React, { useMemo } from 'react';
import {
  FolderKanban,
  Globe,
  WifiOff,
  Users,
  Mail,
  Eye,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useData } from '../../context/DataContext';
import { AdminSection } from '../../components/admin/AdminLayout';

interface AdminOverviewPageProps {
  onNavigateSection: (section: AdminSection) => void;
}

export const AdminOverviewPage: React.FC<AdminOverviewPageProps> = ({
  onNavigateSection,
}) => {
  const {
    allProjects,
    websites,
    clients,
    messages,
    visits,
    projectViews,
    monitoringLogs,
  } = useData();

  const totalProjects = allProjects.length;
  const publishedProjects = allProjects.filter((p) => p.published).length;
  const developmentProjects = allProjects.filter((p) => p.status === 'In Development').length;
  const liveWebsites = websites.filter((w) => w.status === 'ONLINE').length;
  const offlineWebsites = websites.filter((w) => w.status === 'OFFLINE').length;
  const unreadMessages = messages.filter((m) => m.status === 'unread').length;

  const stats = [
    { label: 'Total Projects', value: totalProjects, icon: FolderKanban, section: 'projects' as AdminSection },
    { label: 'Published Projects', value: publishedProjects, icon: CheckCircle2, section: 'projects' as AdminSection },
    { label: 'In Development', value: developmentProjects, icon: Clock, section: 'projects' as AdminSection },
    { label: 'Live Websites', value: liveWebsites, icon: Globe, section: 'monitoring' as AdminSection },
    { label: 'Offline Websites', value: offlineWebsites, icon: WifiOff, section: 'monitoring' as AdminSection },
    { label: 'Total Clients', value: clients.length, icon: Users, section: 'clients' as AdminSection },
    { label: 'Contact Messages', value: messages.length, sub: `${unreadMessages} unread`, icon: Mail, section: 'messages' as AdminSection },
    { label: 'Recorded Visits', value: visits.length, sub: `${projectViews.length} project views`, icon: Eye, section: 'analytics' as AdminSection },
  ];

  // Aggregate real recorded visits & project views by day (last 7 days)
  const trafficSeries = useMemo(() => {
    const map = new Map<string, { date: string; visits: number; views: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      map.set(key, { date: key.slice(5), visits: 0, views: 0 });
    }
    visits.forEach((v) => {
      const key = v.visitedAt.toISOString().slice(0, 10);
      const bucket = map.get(key);
      if (bucket) bucket.visits += 1;
    });
    projectViews.forEach((pv) => {
      const key = pv.viewedAt.toISOString().slice(0, 10);
      const bucket = map.get(key);
      if (bucket) bucket.views += 1;
    });
    return Array.from(map.values());
  }, [visits, projectViews]);

  return (
    <div className="space-y-8">
      {/* 8 KPI Overview Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigateSection(item.section)}
              className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-5 hover:border-cyan-500/60 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {item.label}
                </span>
                <Icon className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {item.value}
              </p>
              {item.sub && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.sub}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Charts & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Portfolio Traffic (Last 7 Days)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real recorded page visits and project views
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trafficSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="visits"
                  name="Page Visits"
                  stroke="#06b6d4"
                  fill="#06b6d4"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Project Views"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.15}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Monitoring Checks
            </h2>
            <button
              type="button"
              onClick={() => onNavigateSection('monitoring')}
              className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              Open Monitor
            </button>
          </div>

          {monitoringLogs.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">
              No monitoring checks recorded yet.
            </p>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-60">
              {monitoringLogs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/70 pb-3 last:border-b-0 last:pb-0 text-xs"
                >
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {log.websiteName}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 truncate">
                      {log.isDemo ? 'Demo Sample' : 'Live Check'} &middot; {log.checkedAt.toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-semibold ${
                        log.status === 'ONLINE'
                          ? 'text-emerald-500'
                          : log.status === 'OFFLINE'
                          ? 'text-rose-500'
                          : 'text-amber-500'
                      }`}
                    >
                      {log.status}
                    </span>
                    <p className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {log.responseTimeMs} ms
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Latest Contact Messages */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Recent Contact Inquiries
          </h2>
          <button
            type="button"
            onClick={() => onNavigateSection('messages')}
            className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
          >
            View All Messages
          </button>
        </div>

        {messages.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            No inquiries received yet. Submissions from the public Contact page appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Sender</th>
                  <th className="py-2.5 pr-4 font-medium">Subject</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 font-medium text-right">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {messages.slice(0, 5).map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                      {m.name} <span className="text-xs text-slate-400">({m.email})</span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 truncate max-w-xs">
                      {m.subject}
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <span className={m.status === 'unread' ? 'font-semibold text-cyan-500' : 'text-slate-500'}>
                        {m.status === 'unread' ? 'Unread' : 'Read'}
                      </span>
                    </td>
                    <td className="py-3 text-right text-xs text-slate-500 tabular-nums">
                      {m.createdAt.toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
