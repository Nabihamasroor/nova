import { useState } from 'react';
import axios from 'axios';

interface AuditResult {
  id: string;
  url: string;
  status: string;
  score: number | null;
  compliant: boolean;
  total_issues: number;
  critical_issues: number;
  issues: Issue[];
  logs: string[];
  screenshots?: string[];
  started_at: string;
  completed_at: string | null;
  error?: string;
}

interface Issue {
  type: string;
  severity: string;
  wcag: string;
  count: number;
  description: string;
  fix: string;
  code_example: string;
}

export function useAudit() {
  const [result, setResult] = useState<AuditResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (url: string) => {
    setIsRunning(true);
    setError(null);
    setResult(null);

    try {
      // Start audit - MUST use FormData for FastAPI Form(...)
      const formData = new FormData();
      formData.append('url', url);

      const response = await axios.post(
        'http://localhost:8000/api/accessibility-audit',
        formData
        // Don't set Content-Type - let browser set it with boundary
      );

      const auditId = response.data.id;

      // Poll for results
      const pollInterval = setInterval(async () => {
        try {
          const statusResponse = await axios.get(
            `http://localhost:8000/api/accessibility-audit/${auditId}`
          );

          const auditData = statusResponse.data;

          if (auditData.status === 'completed' || auditData.status === 'failed') {
            clearInterval(pollInterval);
            setResult(auditData);
            setIsRunning(false);

            if (auditData.status === 'failed') {
              setError(auditData.error || 'Audit failed');
            }
          }
        } catch (err) {
          clearInterval(pollInterval);
          setIsRunning(false);
          setError('Failed to fetch audit results');
        }
      }, 2000); // Poll every 2 seconds

    } catch (err: any) {
      setIsRunning(false);
      setError(err.response?.data?.detail || 'Failed to start audit');
    }
  };

  return { result, isRunning, error, run };
}