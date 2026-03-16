interface Props {
  logs: string[];
}

export default function AuditStatus({ logs }: Props) {
  const lastLog = logs[logs.length - 1] || 'Initializing scan...';

  return (
    <div className="my-10 space-y-6">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary border-t-transparent" />
          <div className="absolute inset-0 flex items-center justify-center text-xs font-medium">
            Scanning
          </div>
        </div>
        <p className="text-lg font-medium text-primary">{lastLog}</p>
      </div>

      {/* Live logs */}
      {logs.length > 0 && (
        <div className="bg-muted/50 rounded-lg p-4 max-h-60 overflow-y-auto text-sm font-mono">
          {logs.map((log, i) => (
            <p key={i} className="py-1 border-b border-border/50 last:border-none">
              {log}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}