export interface LiveCheckResult {
  url: string;
  status: 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
  statusCode: number;
  responseTimeMs: number;
  errorMessage: string;
  checkedAt: string;
  isDemo: false;
}

export interface ScheduledCheckResult extends LiveCheckResult {
  websiteId: string;
  websiteName: string;
}

export async function runLiveWebsiteCheck(
  url: string,
  token: string
): Promise<LiveCheckResult> {
  const res = await fetch('/api/monitor/check', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ url }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to check website status');
  }
  return data;
}

export async function syncMonitorTargets(
  targets: Array<{
    websiteId: string;
    name: string;
    url: string;
    intervalMinutes: number;
  }>,
  token: string
): Promise<{ scheduledCount: number }> {
  const res = await fetch('/api/monitor/targets', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ targets }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to sync scheduler targets');
  }
  return data;
}

export async function fetchSchedulerResults(
  token: string
): Promise<{ results: ScheduledCheckResult[]; activeTargets: number }> {
  const res = await fetch('/api/monitor/scheduler-results', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to fetch scheduler results');
  }
  return data;
}

export async function uploadAssetFile(
  file: File,
  token: string
): Promise<{ url: string; filename: string; mimetype: string; size: number }> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'File upload failed');
  }
  return data;
}
