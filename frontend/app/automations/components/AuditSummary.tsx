import { ShieldCheck, AlertCircle, Info, Zap } from 'lucide-react';

export default function AuditSummary({ result }: { result: any }) {
const stats = [
  { 
    label: 'Health Score', 
    value: result.score || 0, 
    icon: Zap, 
    color: 'text-purple-600', 
    bg: 'bg-purple-50' 
  },
  { 
    label: 'Critical Issues', 
    value: result.critical_issues || 0,  
    icon: AlertCircle, 
    color: 'text-red-600', 
    bg: 'bg-red-50' 
  },
  { 
    label: 'Total Issues', 
    value: result.total_issues || 0, 
    icon: ShieldCheck, 
    color: result.compliant ? 'text-green-600' : 'text-orange-600',
    bg: result.compliant ? 'bg-green-50' : 'bg-orange-50' 
  },
  { 
    label: 'Compliant', 
    value: result.compliant ? '✓' : '✗',
    icon: Info, 
    color: result.compliant ? 'text-green-600' : 'text-red-600', 
    bg: result.compliant ? 'bg-green-50' : 'bg-red-50' 
  },
];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div key={stat.label} className="p-4 rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className={`${stat.bg} ${stat.color} w-10 h-10 rounded-lg flex items-center justify-center mb-3`}>
            <stat.icon size={20} />
          </div>
          <p className="text-sm font-medium text-gray-500">{stat.label}</p>
          <p className="text-2xl font-black text-gray-900">{stat.value}</p>
        </div>
      ))}
    </div>
  );
}