// app/history/page.tsx
'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { Shield, CheckCircle, XCircle, Clock, Trash2, ExternalLink, Calendar } from 'lucide-react';
import Link from 'next/link';

interface Audit {
  id: string;
  url: string;
  status: string;
  score: number | null;
  compliant: boolean;
  total_issues: number;
  critical_issues: number;
  started_at: string;
  completed_at: string | null;
}

export default function HistoryPage() {
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'compliant' | 'issues'>('all');

  useEffect(() => {
    loadAudits();
  }, []);

  const loadAudits = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/accessibility-audits');
      setAudits(response.data);
    } catch (error) {
      console.error('Failed to load audits:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteAudit = async (id: string) => {
    if (!confirm('Delete this audit?')) return;
    
    try {
      await axios.delete(`http://localhost:8000/api/accessibility-audit/${id}`);
      setAudits(audits.filter(a => a.id !== id));
    } catch (error) {
      alert('Failed to delete audit');
    }
  };

  const filteredAudits = audits.filter(audit => {
    if (filter === 'compliant') return audit.compliant;
    if (filter === 'issues') return !audit.compliant && audit.status === 'completed';
    return true;
  });

  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-gray-400';
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getStatusBadge = (audit: Audit) => {
    if (audit.status === 'running') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold uppercase">
          <Clock className="w-3 h-3 animate-spin" />
          Running
        </span>
      );
    }
    if (audit.status === 'failed') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold uppercase">
          <XCircle className="w-3 h-3" />
          Failed
        </span>
      );
    }
    if (audit.compliant) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold uppercase">
          <CheckCircle className="w-3 h-3" />
          Compliant
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold uppercase">
        <XCircle className="w-3 h-3" />
        {audit.total_issues} Issues
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-white py-12 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-black tracking-tight mb-2">
            Audit <span className="text-purple-600">History</span>
          </h1>
          <p className="text-gray-600">
            View and manage all your accessibility audits
          </p>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="p-4 bg-white rounded-xl border border-gray-200">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Total Audits</p>
            <p className="text-2xl font-black text-gray-900 mt-1">{audits.length}</p>
          </div>
          <div className="p-4 bg-white rounded-xl border border-gray-200">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Compliant</p>
            <p className="text-2xl font-black text-green-600 mt-1">
              {audits.filter(a => a.compliant).length}
            </p>
          </div>
          <div className="p-4 bg-white rounded-xl border border-gray-200">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">With Issues</p>
            <p className="text-2xl font-black text-orange-600 mt-1">
              {audits.filter(a => !a.compliant && a.status === 'completed').length}
            </p>
          </div>
          <div className="p-4 bg-white rounded-xl border border-gray-200">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Running</p>
            <p className="text-2xl font-black text-blue-600 mt-1">
              {audits.filter(a => a.status === 'running').length}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              filter === 'all'
                ? 'bg-purple-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            All ({audits.length})
          </button>
          <button
            onClick={() => setFilter('compliant')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              filter === 'compliant'
                ? 'bg-green-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            Compliant ({audits.filter(a => a.compliant).length})
          </button>
          <button
            onClick={() => setFilter('issues')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              filter === 'issues'
                ? 'bg-orange-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            Issues ({audits.filter(a => !a.compliant && a.status === 'completed').length})
          </button>
        </div>

        {/* Audit List */}
        {loading ? (
          <div className="text-center py-16">
            <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-gray-500 mt-4">Loading audits...</p>
          </div>
        ) : filteredAudits.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-200">
            <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 font-medium mb-2">No audits found</p>
            <Link
              href="/accessibility-audit"
              className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-xl font-bold text-sm hover:bg-purple-700 transition-all"
            >
              Run Your First Audit
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredAudits.map((audit) => (
              <div
                key={audit.id}
                className="group p-6 bg-white rounded-2xl border border-gray-200 hover:border-purple-300 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Main Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      {getStatusBadge(audit)}
                      {audit.score !== null && (
                        <span className={`text-2xl font-black ${getScoreColor(audit.score)}`}>
                          {audit.score}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 mb-2">
                      <a
                        href={audit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-lg font-bold text-gray-900 hover:text-purple-600 transition-colors truncate group-hover:underline"
                      >
                        {audit.url}
                      </a>
                      <ExternalLink className="w-4 h-4 text-gray-400 shrink-0" />
                    </div>

                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(audit.started_at).toLocaleDateString()} at{' '}
                        {new Date(audit.started_at).toLocaleTimeString()}
                      </div>
                      {audit.total_issues > 0 && (
                        <>
                          <span>•</span>
                          <span>{audit.total_issues} total issues</span>
                        </>
                      )}
                      {audit.critical_issues > 0 && (
                        <>
                          <span>•</span>
                          <span className="text-red-600 font-bold">
                            {audit.critical_issues} critical
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/accessibility-audit?audit=${audit.id}`}
                      className="px-4 py-2 bg-purple-50 text-purple-600 rounded-lg text-sm font-bold hover:bg-purple-100 transition-all"
                    >
                      View Details
                    </Link>
                    <button
                      onClick={() => deleteAudit(audit.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      title="Delete audit"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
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