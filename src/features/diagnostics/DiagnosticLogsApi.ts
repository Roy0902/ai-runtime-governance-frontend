import { apiRequest } from '../../ApplicationApiClient';

export type DiagnosticLevel = 'WARN' | 'ERROR';

export interface DiagnosticLogEntry {
  id: string;
  level: DiagnosticLevel;
  source: string;
  code: string | null;
  message: string;
  detail: string | null;
  traceId: string | null;
  requestPath: string | null;
  createdAt: string;
}

export interface DiagnosticCounts {
  warn: number;
  error: number;
}

export interface DiagnosticLogPage {
  items: DiagnosticLogEntry[];
  nextCursor: string | null;
  counts: DiagnosticCounts | null;
}

export async function fetchDiagnosticLogs(
  level: DiagnosticLevel | null,
  cursor?: string | null,
): Promise<DiagnosticLogPage> {
  const params = new URLSearchParams();
  if (level) {
    params.set('level', level);
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  const query = params.toString();
  return apiRequest<DiagnosticLogPage>(
    `/api/v1/diagnostics${query ? `?${query}` : ''}`,
  );
}
