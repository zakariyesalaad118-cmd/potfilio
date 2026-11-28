import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useData } from '../../context/DataContext';

const PIE_COLORS = ['#06b6d4', '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'];

export const AdminAnalyticsPage: React.FC = () => {
  const {
    visits,
    projectViews,
    messages,
    allProjects,
    monitoringLogs,
  } = useData();

  // Monthly visitors from real Firestore portfolio_visits
  const monthlyVisitors = useMemo(() => {
    const map = new Map<string, number>();
    visits.forEach((v) => {
      const monthKey = v.visitedAt.toLocaleDateString('en-US', {
        year: '2-digit',
        month: 'short',
      });
      map.set(monthKey, (map.get(monthKey) || 0) + 1);
    });
    return Array.from(map.entries()).map(([month, count]) => ({ month, visitors: count }));
  }, [visits]);

  // Most viewed projects from real project_views
  const topViewedProjects = useMemo(() => {
    const counts = new Map<string, number>();
    projectViews.forEach((pv) => {
      counts.set(pv.projectTitle, (counts.get(pv.projectTitle) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([title, views]) => ({ title, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 8);
  }, [projectViews]);

  // Category distribution from actual projects
  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>();
    allProjects.forEach((p) => {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [allProjects]);

  // Live vs Demo monitoring uptime history
  const realMonitoringHistory = useMemo(() => {
    return monitoringLogs
      .filter((l) => !l.isDemo)
      .slice(0, 20)
      .reverse()
      .map((l) => ({
        time: l.checkedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        latency: l.responseTimeMs,
        up: l.status === 'ONLINE' ? 100 : 0,
      }));
  }, [monitoringLogs]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Verified Database Telemetry
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All analytics charts below are computed exclusively from persisted Firestore records.
          </p>
        </div>
        <div className="flex items-center gap-6 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Total Visits: </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {visits.length}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Project Views: </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {projectViews.length}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Submissions: </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {messages.length}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Visitors */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Monthly Portfolio Visitors
          </h3>
          {monthlyVisitors.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              No visitor events recorded yet.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyVisitors}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} />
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
                  <Bar dataKey="visitors" name="Visitors" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Most Viewed Projects */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Most Viewed Projects
          </h3>
          {topViewedProjects.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              Open any project detail page on the public portfolio to record views.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topViewedProjects} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <YAxis dataKey="title" type="category" width={140} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#1e293b',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="views" name="Views" fill="#06b6d4" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Project Category Distribution */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Project Category Breakdown
          </h3>
          {categoryStats.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">No projects stored yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryStats}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    label={({ name, value }) => `${name} (${value})`}
                  >
                    {categoryStats.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#1e293b',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Live Website Latency History */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Live Website Response Trend (ms)
          </h3>
          {realMonitoringHistory.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              Run a live check in Website Monitoring to populate real uptime latency history.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={realMonitoringHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#94a3b8' }} />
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
                  <Line type="monotone" dataKey="latency" name="Latency (ms)" stroke="#8b5cf6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
