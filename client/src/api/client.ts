import type {
  CaseDetail,
  CaseSummary,
  EmailAnalysisResponse,
  HealthResponse,
  ReportResponse,
} from '../types/tracex';

const API_BASE = '/api';

async function parseError(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === 'string') return data.detail;
    if (typeof data?.message === 'string') return data.message;
  } catch {
    // ignore JSON parsing error
  }
  return `Request failed (${response.status})`;
}

export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export async function uploadEmail(file: File): Promise<EmailAnalysisResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/email/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return response.json();
}

export async function listCases(limit = 50): Promise<CaseSummary[]> {
  const response = await fetch(`${API_BASE}/cases?limit=${limit}`);
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export async function getCaseDetail(caseId: string): Promise<CaseDetail> {
  const response = await fetch(`${API_BASE}/cases/${encodeURIComponent(caseId)}`);
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export async function createManualCase(title: string): Promise<CaseSummary> {
  const response = await fetch(`${API_BASE}/cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export async function generateReport(caseId: string): Promise<ReportResponse> {
  const response = await fetch(`${API_BASE}/reports/${encodeURIComponent(caseId)}`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export function getReportDownloadUrl(caseId: string): string {
  return `${API_BASE}/reports/${encodeURIComponent(caseId)}/download`;
}
