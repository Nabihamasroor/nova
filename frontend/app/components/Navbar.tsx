// components/Navbar.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, History, Shield, Settings } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav
      className="
        fixed inset-y-0 left-0 z-50
        w-64 bg-white border-r border-gray-100
        flex flex-col shadow-sm
      "
    >
      {/* Inner scrollable content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Brand Header */}
        <div className="mb-12 px-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-purple-500 rounded-lg flex items-center justify-center shadow-lg shadow-purple-100">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-black italic tracking-tighter uppercase text-gray-900">
              NOVA <span className="text-purple-500">ACCESS</span>
            </h1>
          </div>
          <p className="text-xs text-gray-400 mt-2 px-1 font-medium">
            AI Accessibility Auditor
          </p>
        </div>

        {/* Main Menu */}
        <div className="space-y-10">
          <div>
            <p className="text-xs font-black text-gray-400 uppercase tracking-[0.15em] mb-5 px-3">
              Main Menu
            </p>
            <div className="space-y-2">
              <Link
                href="/dashboard"
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${
                  pathname === '/dashboard'
                    ? 'bg-purple-50 text-purple-600 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Home className="w-5 h-5" />
                <span className="font-bold text-[15px] tracking-tight">Dashboard</span>
              </Link>

              <Link
                href="/automations"
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${
                  pathname === '/automations'
                    ? 'bg-purple-50 text-purple-600 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Shield className="w-5 h-5" />
                <span className="font-bold text-[15px] tracking-tight">Run Audit</span>
              </Link>

              <Link
                href="/history"
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${
                  pathname === '/history'
                    ? 'bg-purple-50 text-purple-600 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <History className="w-5 h-5" />
                <span className="font-bold text-[15px] tracking-tight">Audit History</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Footer - pinned to bottom */}
      <div className="pt-6 border-t border-gray-100 p-6 mt-auto bg-white">
        <Link
          href="/settings"
          className="flex items-center gap-4 px-4 py-3 rounded-xl text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all mb-6"
        >
          <Settings className="w-5 h-5" />
          <span className="font-bold text-[15px] tracking-tight">Settings</span>
        </Link>

        {/* User Info */}
        <div className="flex items-center gap-4 px-2">
          <div className="w-10 h-10 rounded-full bg-linear-to-brr from-purple-500 to-purple-600 flex items-center justify-center text-xs font-black text-white shadow-lg">
            NM
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-gray-900 leading-tight">USER</span>
            <span className="text-xs text-purple-500 font-bold uppercase tracking-wider">Hackathon</span>
          </div>
        </div>
      </div>
    </nav>
  );
}