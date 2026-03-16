'use client';

import React, { useState, useEffect } from 'react';
import AuditForm from './components/AuditForm';
import AuditSummary from './components/AuditSummary';
import IssueList from './components/IssueList';
import ScreenshotViewer from './components/ScreenshotViewer';
import { useAudit } from '@/lib/hooks/audit';
import { Terminal, Activity, Zap, Search } from 'lucide-react';

export default function AccessibilityAuditPage() {
  const { result, isRunning, error, run } = useAudit();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let interval: any;
    if (isRunning) {
      setProgress(0);
      interval = setInterval(() => setProgress(p => (p < 92 ? p + Math.random() * 8 : p)), 1000);
    } else if (result) {
      setProgress(100);
    }
    return () => clearInterval(interval);
  }, [isRunning, result]);

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden bg-white">
      {/* LEFT: Configuration & Status (40%) */}
      <div className="w-112.5 border-r border-gray-100 flex flex-col p-8 overflow-y-auto bg-gray-50/30">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-50 text-purple-700 rounded-full text-[10px] font-bold uppercase tracking-wider mb-4">
            <Zap size={12} className="fill-purple-700" />
            Powered by Nova Act
          </div>
          <h1 className="text-3xl font-black text-gray-900 leading-tight">
            NovaAccess <span className="text-purple-600">Auditor</span>
          </h1>
          <p className="text-gray-500 mt-2 text-sm leading-relaxed">
            Configure your scan parameters and monitor real-time AI analysis.
          </p>
        </div>

        <div className="space-y-6">
          <AuditForm onSubmit={run} isLoading={isRunning} />

          {/* Real-time Progress Card */}
          {(isRunning || progress > 0) && (
            <div className="p-6 bg-white rounded-2xl border border-purple-100 shadow-sm animate-in fade-in slide-in-from-left-4">
              <div className="flex justify-between items-end mb-4">
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Current Status</p>
                  <p className="text-lg font-bold text-gray-900">
                    {progress === 100 ? 'Analysis Complete' : 'Scanning DOM...'}
                  </p>
                </div>
                <span className="text-3xl font-black text-purple-600">{Math.round(progress)}%</span>
              </div>
              
              <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
                <div 
                  className="bg-purple-600 h-full transition-all duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-4 space-y-2">
                 <div className="flex items-center gap-2 text-xs text-gray-600">
                    <Activity size={14} className="text-purple-500" />
                    <span>Checking WCAG 2.1 Contrast Ratios</span>
                 </div>
                 <div className="flex items-center gap-2 text-xs text-gray-600">
                    <Terminal size={14} className="text-purple-500" />
                    <span>Identifying broken aria-labels</span>
                 </div>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border border-red-100 text-red-700 rounded-xl text-xs font-medium">
              <strong>Error:</strong> {error}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Results Display (60%) */}
      <main className="flex-1 overflow-y-auto p-10 bg-white">
        {!result && !isRunning ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
            <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mb-6">
              <Search className="text-gray-300" size={40} />
            </div>
            <h3 className="text-xl font-bold text-gray-900">No Active Audit</h3>
            <p className="text-gray-500 mt-2">Enter a website URL on the left to start generating accessibility insights.</p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-10 pb-20">
            {result && (
              <>
                <div className="animate-in fade-in duration-500">
                  <h2 className="text-xs font-bold text-gray-400 uppercase tracking-[0.2em] mb-4">Executive Summary</h2>
                  <AuditSummary result={result} />
                </div>
                
                <div className="grid grid-cols-1 gap-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                  <section>
                    <h2 className="text-xs font-bold text-gray-400 uppercase tracking-[0.2em] mb-4">Detailed Issues</h2>
                    <IssueList issues={result.issues || []} />
                  </section>
                  
                  <section>
                    <h2 className="text-xs font-bold text-gray-400 uppercase tracking-[0.2em] mb-4">Visual Evidence</h2>
                    <ScreenshotViewer screenshots={result.screenshots || []} />
                  </section>
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}