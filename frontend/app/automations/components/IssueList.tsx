import { cn } from "@/lib/utils";

export default function IssueList({ issues }: { issues: any[] }) {
  if (!issues?.length) return null;

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-semibold">Detected Issues ({issues.length})</h3>
      <div className="grid gap-4 md:grid-cols-2">
        {issues.map((issue, idx) => (
          <div key={idx} className="border rounded-lg p-4 bg-card">
            <div className="flex items-center gap-2 mb-2">
              <span className={cn(
                "px-2 py-1 text-xs rounded-full font-medium",
                issue.severity === 'critical' ? 'bg-red-100 text-red-800' :
                issue.severity === 'serious'  ? 'bg-orange-100 text-orange-800' :
                issue.severity === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                'bg-blue-100 text-blue-800'
              )}>
                {issue.severity?.toUpperCase()}
              </span>
              <span className="font-medium">{issue.type}</span>
            </div>

            <p className="text-sm text-muted-foreground mb-2">{issue.description}</p>

            {/* ✅ Details list - shows which images, links, etc */}
            {issue.details?.length > 0 && (
              <div className="mt-2 border-t pt-2">
                <p className="text-xs font-medium text-muted-foreground mb-1">Affected elements:</p>
                <ul className="space-y-1">
                  {issue.details.map((detail: string, i: number) => (
                    <li key={i} className="text-xs bg-muted rounded px-2 py-1 font-mono break-all">
                      {detail}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Fix suggestion */}
            {issue.fix && (
              <div className="mt-2 border-t pt-2">
                <p className="text-xs font-medium text-muted-foreground">Fix:</p>
                <p className="text-xs mt-1">{issue.fix}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}