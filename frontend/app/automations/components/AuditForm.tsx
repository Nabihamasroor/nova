// app/(automations)/accessibility-audit/components/AuditForm.tsx
'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';

interface AuditFormProps {
  onSubmit: (url: string) => void;
  isLoading: boolean;
}

export default function AuditForm({ onSubmit, isLoading }: AuditFormProps) {
  const [url, setUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onSubmit(url.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto">
      <div className="flex flex-col gap-4 p-6 bg-white rounded-2xl border border-gray-200 shadow-sm">
        <div>
          <label className="block text-sm font-bold uppercase tracking-wider text-gray-600 mb-2">
            Website URL
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            required
            disabled={isLoading}
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all disabled:opacity-50"
          />
          <p className="text-xs text-gray-500 mt-2">
            Enter any website URL to scan for WCAG accessibility issues
          </p>
        </div>

        <button
          type="submit"
          disabled={isLoading || !url.trim()}
          className="w-full bg-purple-600 text-white py-4 rounded-xl font-bold uppercase tracking-wider text-sm hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-200"
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Scanning...
            </>
          ) : (
            <>
              <Search className="w-5 h-5" />
              Run Accessibility Audit
            </>
          )}
        </button>
      </div>
    </form>
  );
}