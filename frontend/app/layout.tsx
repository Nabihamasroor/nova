// app/layout.tsx
'use client';

import Navbar from './components/Navbar';
import './globals.css';
import { usePathname } from 'next/navigation';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLandingPage = pathname === '/';

  return (
    <html lang="en">
      <body className="antialiased bg-gray-50">
        <div className="flex min-h-screen">
          {/* Fixed Sidebar - only show on non-landing pages */}
          {!isLandingPage && (
            <Navbar />
          )}

          {/* Main content - offset by sidebar width when sidebar is present */}
          <main
            className={`
              flex-1 overflow-y-auto
              ${isLandingPage 
                ? 'ml-0 p-0' 
                : 'ml-64 p-6 lg:p-10 bg-white min-h-screen'
              }
              transition-all duration-300
            `}
          >
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}