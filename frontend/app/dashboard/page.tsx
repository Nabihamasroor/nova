'use client';

import { useEffect, useState } from 'react';
import { getAudits, getAnalytics } from '@/app/components/services/api';
import Link from 'next/link';
import { FileText, CheckCircle, XCircle, TrendingUp, ArrowRight, Activity } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';

export default function Dashboard() {
  const [audits, setAudits] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [auditsData, analyticsData] = await Promise.all([
        getAudits(),
        getAnalytics()
      ]);
      setAudits(auditsData);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalTests = audits.length;
  const recentTests = audits.slice(0, 5);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todaysAudits = audits.filter(audit =>
    new Date(audit.started_at) >= today
  );
  const compliantToday = todaysAudits.filter(a => a.compliant).length;
  const issuesFoundToday = todaysAudits.filter(a => !a.compliant && a.status === 'completed').length;

  const totalAudits = audits.length;
  const totalCompliant = audits.filter(a => a.compliant).length;
  const complianceRate = totalAudits > 0 ? Math.round((totalCompliant / totalAudits) * 100) : 0;
  const avgScore = analytics?.avg_score || 0;

  // Build daily chart data — use correct keys: compliant / issues
  const daily: Record<string, { date: string; compliant: number; issues: number }> = {};
  audits.forEach(audit => {
    const date = audit.started_at.slice(0, 10);
    if (!daily[date]) daily[date] = { date, compliant: 0, issues: 0 };
    if (audit.compliant) daily[date].compliant++;
    else if (audit.status === 'completed') daily[date].issues++;
  });
  const chartData = Object.values(daily).sort((a, b) => a.date.localeCompare(b.date));

  const stats = [
    { title: 'Total Tests', value: totalTests, icon: FileText, color: 'text-purple-500' },
    { title: 'Passed Today', value: compliantToday, icon: CheckCircle, color: 'text-green-500' },
    { title: 'Failed Today', value: issuesFoundToday, icon: XCircle, color: 'text-red-400' },
    { title: 'Compliance Rate', value: `${complianceRate}%`, icon: TrendingUp, color: 'text-purple-500' },
  ];

  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-gray-400';
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-white p-8">
      {/* Header */}
      <div className="flex flex-col mb-2">
        <h1 className="text-4xl font-black italic tracking-tighter uppercase text-gray-900">DASHBOARD</h1>
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.15em] text-gray-400 uppercase mt-1">
          <span>Nova Hub</span>
          <span className="text-gray-200">/</span>
          <span className="text-purple-500">Overview</span>
        </div>
      </div>

      <hr className="border-t border-gray-100 my-8" />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 hover:border-purple-200 transition-all">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{stat.title}</p>
                <Icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <p className={`text-4xl font-black ${stat.color}`}>{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        {/* Line Chart */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <div className="flex items-center gap-2 mb-6">
            <Activity className="w-4 h-4 text-purple-500" />
            <h2 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Pass/Fail Trend</h2>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
                <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 9 }} />
                <Tooltip />
                <Legend />
                {/* ✅ Fixed: use compliant/issues not passed/failed */}
                <Line type="monotone" dataKey="compliant" stroke="#a855f7" strokeWidth={2} dot={false} name="Compliant" />
                <Line type="monotone" dataKey="issues" stroke="#f87171" strokeWidth={2} dot={false} name="Issues" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center border-2 border-dashed border-gray-100 rounded-xl">
              <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">No data yet</p>
            </div>
          )}
        </div>

        {/* Bar Chart */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <div className="flex items-center gap-2 mb-6">
            <Activity className="w-4 h-4 text-purple-500" />
            <h2 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Daily Volume</h2>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
                <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 9 }} />
                <Tooltip />
                <Legend />
                {/* ✅ Fixed: use compliant/issues not passed/failed */}
                <Bar dataKey="compliant" fill="#a855f7" radius={[4, 4, 0, 0]} name="Compliant" />
                <Bar dataKey="issues" fill="#fca5a5" radius={[4, 4, 0, 0]} name="Issues" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center border-2 border-dashed border-gray-100 rounded-xl">
              <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">No data yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Tests */}
      <div className="bg-gray-50 rounded-2xl border border-gray-100 p-8 shadow-sm">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-black text-gray-900 uppercase italic tracking-tight">Recent Activity</h2>
          <Link href="/history" className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-purple-600 hover:text-gray-900 transition-colors">
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : recentTests.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-200">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-400 text-sm font-medium mb-6">No audits yet</p>
            <Link href="/automations" className="inline-flex items-center bg-purple-500 text-white px-6 py-2 rounded-full text-xs font-bold tracking-widest hover:bg-black transition-all">
              RUN FIRST AUDIT
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {recentTests.map((audit) => (
              <div key={audit.id} className="group bg-white border border-gray-100 p-5 rounded-xl hover:border-purple-500 transition-all shadow-sm">
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    {/* ✅ Fixed: use audit.url not test.name/test.target_url */}
                    <h3 className="font-bold text-gray-900 group-hover:text-purple-600 transition-colors truncate">
                      {audit.url}
                    </h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`text-sm font-bold ${
                        audit.status === 'completed' && audit.compliant ? 'text-green-600' :
                        audit.status === 'completed' ? 'text-orange-600' :
                        audit.status === 'failed' ? 'text-red-600' :
                        'text-blue-600'
                      }`}>
                        {audit.status === 'completed' && audit.compliant ? '✅ Compliant' :
                         audit.status === 'completed' ? `⚠️ ${audit.total_issues} issues` :
                         audit.status === 'failed' ? '❌ Failed' :
                         '⏳ Running'}
                      </span>
                      {audit.score !== null && (
                        <span className={`text-sm font-black ${getScoreColor(audit.score)}`}>
                          Score: {audit.score}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    <span className="text-[10px] font-bold text-gray-300 uppercase tracking-widest whitespace-nowrap">
                      {new Date(audit.started_at).toLocaleDateString()}
                    </span>
                    <Link
                      href={`/automations?audit=${audit.id}`}
                      className="text-xs font-bold text-purple-600 hover:text-purple-800 whitespace-nowrap"
                    >
                      View →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}