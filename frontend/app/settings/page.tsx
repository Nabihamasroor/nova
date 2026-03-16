'use client';

import { useState, useEffect } from 'react';
import { Key, Database, Shield, Sliders, Check, Eye, EyeOff, Save, Loader2, Wifi } from 'lucide-react';
import axios from 'axios';

const API = 'http://localhost:8000';

interface ConnectionStatus {
  nova_act: { status: string; key_set: boolean; key_preview: string | null };
  supabase: { status: string; url_set: boolean; url_preview: string | null; key_preview: string | null };
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    connected:    { label: '● Connected',   cls: 'text-green-600 bg-green-50' },
    disconnected: { label: '○ Not set',     cls: 'text-gray-400 bg-gray-50' },
    error:        { label: '● Error',       cls: 'text-red-500 bg-red-50' },
    invalid_key:  { label: '● Invalid key', cls: 'text-red-500 bg-red-50' },
  };
  const s = map[status] || map.disconnected;
  return (
    <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg ${s.cls}`}>
      {s.label}
    </span>
  );
}

export default function SettingsPage() {
  const [novaApiKey, setNovaApiKey]     = useState('');
  const [supabaseUrl, setSupabaseUrl]   = useState('');
  const [supabaseKey, setSupabaseKey]   = useState('');
  const [showNovaKey, setShowNovaKey]   = useState(false);
  const [showSbKey, setShowSbKey]       = useState(false);
  const [headless, setHeadless]         = useState(true);
  const [checkTimeout, setCheckTimeout] = useState(15);
  const [maxWorkers, setMaxWorkers]     = useState(2);
  const [saving, setSaving]             = useState(false);
  const [savedSection, setSavedSection] = useState<string | null>(null);
  const [status, setStatus]             = useState<ConnectionStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  useEffect(() => {
    loadStatus();
    const prefs = localStorage.getItem('audit_prefs');
    if (prefs) {
      const p = JSON.parse(prefs);
      setHeadless(p.headless ?? true);
      setCheckTimeout(p.check_timeout ?? 15);
      setMaxWorkers(p.max_workers ?? 2);
    }
  }, []);

  const loadStatus = async () => {
    setStatusLoading(true);
    try {
      const res = await axios.get(`${API}/api/settings/status`);
      setStatus(res.data);
    } catch (e) {
      console.error('Failed to load status:', e);
    } finally {
      setStatusLoading(false);
    }
  };

  const handleSaveKeys = async () => {
    setSaving(true);
    try {
      const res = await axios.post(`${API}/api/settings`, {
        nova_act_api_key: novaApiKey || undefined,
        supabase_url:     supabaseUrl || undefined,
        supabase_key:     supabaseKey || undefined,
      });
      // Reload status to get fresh previews
      await loadStatus();
      setSavedSection('keys');
      window.setTimeout(() => setSavedSection(null), 2500);
      setNovaApiKey('');
      setSupabaseKey('');
    } catch (e) {
      alert('Failed to save. Is your backend running at localhost:8000?');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrefs = () => {
    localStorage.setItem('audit_prefs', JSON.stringify({
      headless, check_timeout: checkTimeout, max_workers: maxWorkers
    }));
    setSavedSection('prefs');
    window.setTimeout(() => setSavedSection(null), 2500);
  };

  const card     = "bg-white rounded-2xl border border-purple-100 shadow-sm p-6";
  const iconWrap = "w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center";
  const input    = "w-full px-4 py-3 rounded-xl border border-purple-100 text-sm font-mono focus:outline-none focus:border-purple-300 focus:ring-2 focus:ring-purple-50 transition-all";
  const saveBtn  = "flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-purple-200 transition-all disabled:opacity-50";
  const stepper  = "w-7 h-7 rounded-lg border border-purple-100 text-purple-400 hover:bg-purple-50 text-sm font-bold flex items-center justify-center transition-all";
  const lbl      = "text-xs font-bold text-purple-300 uppercase tracking-wider mb-1 block";
  const divider  = "border-b border-purple-50";

  return (
    <div className="min-h-screen bg-white p-8">
      <div className="flex flex-col mb-2">
        <h1 className="text-4xl font-black italic tracking-tighter uppercase text-gray-900">SETTINGS</h1>
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.15em] text-gray-400 uppercase mt-1">
          <span>Nova Hub</span>
          <span className="text-gray-200">/</span>
          <span className="text-purple-500">Configuration</span>
        </div>
      </div>

      <hr className="border-t border-purple-50 my-8" />

      <div className="max-w-3xl space-y-6">

        {/* ── Connection Status ── */}
        <div className={card}>
          <div className="flex items-center gap-3 mb-5">
            <div className={iconWrap}><Wifi className="w-4 h-4 text-purple-400" /></div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-gray-900">Connection Status</h2>
              <p className="text-xs text-purple-300 mt-0.5">Live status of your integrations</p>
            </div>
          </div>

          {statusLoading ? (
            <div className="flex items-center gap-2 text-purple-300 text-xs">
              <Loader2 className="w-3 h-3 animate-spin" /> Checking connections...
            </div>
          ) : (
            <div>
              {/* Nova Act Row */}
              <div className={`flex items-center justify-between py-3 ${divider}`}>
                <div className="flex items-center gap-3">
                  <Key className="w-4 h-4 text-purple-300" />
                  <div>
                    <p className="text-sm font-bold text-gray-900">Nova Act</p>
                    {status?.nova_act.key_preview ? (
                      <p className="text-xs font-mono text-purple-400 mt-0.5">
                        key: {status.nova_act.key_preview}
                      </p>
                    ) : (
                      <p className="text-xs text-purple-200 mt-0.5">No key set</p>
                    )}
                  </div>
                </div>
                <StatusBadge status={status?.nova_act.status ?? 'disconnected'} />
              </div>

              {/* Supabase Row */}
              <div className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <Database className="w-4 h-4 text-purple-300" />
                  <div>
                    <p className="text-sm font-bold text-gray-900">Supabase</p>
                    {status?.supabase.url_preview ? (
                      <p className="text-xs font-mono text-purple-400 mt-0.5 truncate max-w-xs">
                        {status.supabase.url_preview}
                      </p>
                    ) : (
                      <p className="text-xs text-purple-200 mt-0.5">No URL set</p>
                    )}
                    {status?.supabase.key_preview && (
                      <p className="text-xs font-mono text-purple-300 mt-0.5">
                        key: {status.supabase.key_preview}
                      </p>
                    )}
                  </div>
                </div>
                <StatusBadge status={status?.supabase.status ?? 'disconnected'} />
              </div>
            </div>
          )}

          <button
            onClick={loadStatus}
            className="mt-3 text-xs text-purple-400 hover:text-purple-600 font-bold uppercase tracking-widest"
          >
            ↻ Refresh Status
          </button>
        </div>

        {/* ── API Keys ── */}
        <div className={card}>
          <div className="flex items-center gap-3 mb-6">
            <div className={iconWrap}><Key className="w-4 h-4 text-purple-400" /></div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-gray-900">API Keys</h2>
              <p className="text-xs text-purple-300 mt-0.5">Saved to your backend .env and applied immediately</p>
            </div>
          </div>

          <div className="space-y-4">

            {/* Nova Act Key */}
            <div>
              <label className={lbl}>Nova Act API Key</label>
              <div className="relative">
                <input
                  type={showNovaKey ? 'text' : 'password'}
                  value={novaApiKey}
                  onChange={e => setNovaApiKey(e.target.value)}
                  placeholder={status?.nova_act.key_set
                    ? `Currently: ${status.nova_act.key_preview}`
                    : 'Enter Nova Act API key...'}
                  className={input}
                />
                <button
                  onClick={() => setShowNovaKey(!showNovaKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 hover:text-purple-500"
                >
                  {showNovaKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-purple-300 mt-1">
                Get from{' '}
                <a href="https://nova.amazon.com" target="_blank" rel="noopener noreferrer" className="text-purple-500 hover:underline">
                  nova.amazon.com
                </a>
              </p>
            </div>

            {/* Supabase URL */}
            <div>
              <label className={lbl}>Supabase Project URL</label>
              <input
                type="text"
                value={supabaseUrl}
                onChange={e => setSupabaseUrl(e.target.value)}
                placeholder={status?.supabase.url_preview ?? 'https://xxxx.supabase.co'}
                className={input}
              />
            </div>

            {/* Supabase Key */}
            <div>
              <label className={lbl}>Supabase Anon Key</label>
              <div className="relative">
                <input
                  type={showSbKey ? 'text' : 'password'}
                  value={supabaseKey}
                  onChange={e => setSupabaseKey(e.target.value)}
                  placeholder={status?.supabase.key_preview
                    ? `Currently: ${status.supabase.key_preview}`
                    : 'eyJhbGci...'}
                  className={input + ' pr-12'}
                />
                <button
                  onClick={() => setShowSbKey(!showSbKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 hover:text-purple-500"
                >
                  {showSbKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button onClick={handleSaveKeys} disabled={saving} className={saveBtn}>
              {saving ? (
                <><Loader2 className="w-3 h-3 animate-spin" /> Connecting...</>
              ) : savedSection === 'keys' ? (
                <><Check className="w-3 h-3" /> Saved & Connected!</>
              ) : (
                <><Save className="w-3 h-3" /> Save & Connect</>
              )}
            </button>
          </div>
        </div>

        {/* ── Audit Preferences ── */}
        <div className={card}>
          <div className="flex items-center gap-3 mb-6">
            <div className={iconWrap}><Sliders className="w-4 h-4 text-purple-400" /></div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-gray-900">Audit Preferences</h2>
              <p className="text-xs text-purple-300 mt-0.5">Saved to browser — applied on next audit</p>
            </div>
          </div>

          <div className="space-y-0">
            <div className={`flex items-center justify-between py-3 ${divider}`}>
              <div>
                <p className="text-sm font-bold text-gray-900">Headless Browser</p>
                <p className="text-xs text-purple-300 mt-0.5">Run browser in background (faster)</p>
              </div>
              <button
                onClick={() => setHeadless(!headless)}
                className={`relative w-12 h-6 rounded-full transition-all ${headless ? 'bg-purple-400' : 'bg-purple-100'}`}
              >
                <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${headless ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className={`flex items-center justify-between py-3 ${divider}`}>
              <div>
                <p className="text-sm font-bold text-gray-900">Check Timeout</p>
                <p className="text-xs text-purple-300 mt-0.5">Max seconds per audit check</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setCheckTimeout(Math.max(5, checkTimeout - 5))} className={stepper}>−</button>
                <span className="text-sm font-black text-purple-600 w-12 text-center">{checkTimeout}s</span>
                <button onClick={() => setCheckTimeout(Math.min(60, checkTimeout + 5))} className={stepper}>+</button>
              </div>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-bold text-gray-900">Concurrent Audits</p>
                <p className="text-xs text-purple-300 mt-0.5">Max parallel audits running</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setMaxWorkers(Math.max(1, maxWorkers - 1))} className={stepper}>−</button>
                <span className="text-sm font-black text-purple-600 w-12 text-center">{maxWorkers}</span>
                <button onClick={() => setMaxWorkers(Math.min(5, maxWorkers + 1))} className={stepper}>+</button>
              </div>
            </div>
          </div>

          <button onClick={handleSavePrefs} className={saveBtn + ' mt-4'}>
            {savedSection === 'prefs'
              ? <><Check className="w-3 h-3" /> Saved!</>
              : <><Save className="w-3 h-3" /> Save Preferences</>
            }
          </button>
        </div>

        {/* ── About ── */}
        <div className={card}>
          <div className="flex items-center gap-3 mb-4">
            <div className={iconWrap}><Shield className="w-4 h-4 text-purple-400" /></div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-gray-900">About</h2>
              <p className="text-xs text-purple-300 mt-0.5">NovaAccess Auditor</p>
            </div>
          </div>
          <div className="text-xs">
            {[
              { label: 'Version',    value: '1.0.0' },
              { label: 'Powered By', value: 'Amazon Nova Act' },
              { label: 'WCAG',       value: '2.1 AA' },
              { label: 'Built By',   value: 'USER' },
            ].map((row, i, arr) => (
              <div key={row.label} className={`flex justify-between py-2.5 ${i < arr.length - 1 ? divider : ''}`}>
                <span className="font-bold text-purple-300 uppercase tracking-wider">{row.label}</span>
                <span className="font-mono text-gray-700">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}