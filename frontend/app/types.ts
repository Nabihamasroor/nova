export interface Test {
  id: string;
  name: string;
  description: string;
  scenario: string;
  target_url: string;
  created_at: string;
}

export interface TestRun {
  id: string;
  test_id: string;
  status: 'running' | 'passed' | 'failed';
  started_at: string;
  completed_at: string | null;
  logs: string[];
  screenshots: string[]; // Added this as requested
  error: string | null;
}

export interface TestCreateRequest {
  name: string;
  description?: string;
  scenario: string;
  target_url: string;
}

// --- NEW: Add this for the Scheduling feature ---
export interface ScheduleRequest {
  interval_hours: number;
}

export interface HealthCheckResponse {
  status: string;
  aws_connection: string;
  region: string;
  timestamp: string;
}