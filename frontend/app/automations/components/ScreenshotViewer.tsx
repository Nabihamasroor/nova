// app/(automations)/accessibility-audit/components/ScreenshotViewer.tsx
'use client';

import { Camera } from 'lucide-react';

interface ScreenshotViewerProps {
  screenshots: string[];
}

export default function ScreenshotViewer({ screenshots }: ScreenshotViewerProps) {
  // Placeholder for future screenshot functionality
  // Nova Act doesn't capture screenshots by default in this implementation
  
  if (!screenshots || screenshots.length === 0) {
    return null;
  }

  return (
    <div className="my-8">
      <h2 className="text-2xl font-black uppercase tracking-tight mb-6 flex items-center gap-2">
        <Camera className="w-6 h-6" />
        Screenshots ({screenshots.length})
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {screenshots.map((screenshot, index) => (
          <div
            key={index}
            className="aspect-video bg-gray-100 rounded-xl border border-gray-200 overflow-hidden"
          >
            <img
              src={screenshot}
              alt={`Screenshot ${index + 1}`}
              className="w-full h-full object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  );
}