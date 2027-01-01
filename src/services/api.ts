import type {
  AuthUser,
  BatchScanResponse,
  DashboardStats,
  ModelMetrics,
  PredictionLabel,
  ScanFeedbackRecord,
  ScanRecord,
} from '../../shared/types.ts';

// Session token is held strictly in JS memory (never localStorage or sessionStorage).
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      credentials: 'include',
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the PhishDetect backend server. Please check that the server is running.',
      0
    );
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new ApiError(
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}.`,
      response.status,
      typeof data.code === 'string' ? data.code : undefined
    );
  }

  return data as T;
}

export interface AuthResponse {
  stage: 'pin_required' | 'authenticated';
  token: string;
  user: AuthUser;
}

export const api = {
  register(payload: { fullName: string; email: string; password: string; pin: string }) {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  verifyPin(pin: string) {
    return request<AuthResponse>('/api/auth/verify-pin', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    });
  },

  lockSession() {
    return request<AuthResponse>('/api/auth/lock', {
      method: 'POST',
    });
  },

  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    });
  },

  getMe() {
    return request<{ stage: 'pin_required' | 'authenticated'; user: AuthUser }>('/api/auth/me');
  },

  forgotPassword(email: string) {
    return request<{
      ok: boolean;
      emailSent?: boolean;
      message: string;
      expiresInMinutes: number;
      previewResetCode?: string;
    }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(payload: {
    email: string;
    code: string;
    newPassword: string;
    newPin?: string;
  }) {
    return request<{ ok: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  scanUrl(url: string, includeThreatIntel = true) {
    return request<ScanRecord>('/api/scan', {
      method: 'POST',
      body: JSON.stringify({ url, includeThreatIntel }),
    });
  },

  batchScan(urls: string[], includeThreatIntel = false) {
    return request<BatchScanResponse>('/api/scan/batch', {
      method: 'POST',
      body: JSON.stringify({ urls, includeThreatIntel }),
    });
  },

  getScans(params?: { search?: string; prediction?: string; riskLevel?: string }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.prediction && params.prediction !== 'all') {
      qs.set('prediction', params.prediction);
    }
    if (params?.riskLevel && params.riskLevel !== 'all') {
      qs.set('riskLevel', params.riskLevel);
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ scans: ScanRecord[] }>(`/api/scans${suffix}`);
  },

  getScanById(id: string) {
    return request<ScanRecord>(`/api/scans/${encodeURIComponent(id)}`);
  },

  deleteScan(id: string) {
    return request<{ ok: boolean }>(`/api/scans/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  bulkDeleteScans(ids: string[]) {
    return request<{ ok: boolean; deletedCount: number }>('/api/scans/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  submitScanFeedback(scanId: string, payload: { suggestedLabel: PredictionLabel; note: string }) {
    return request<{ ok: boolean; feedback: ScanFeedbackRecord; message: string }>(
      `/api/scans/${encodeURIComponent(scanId)}/feedback`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  getDashboardStats() {
    return request<DashboardStats>('/api/dashboard/stats');
  },

  getModelMetrics() {
    return request<ModelMetrics>('/api/model/metrics');
  },

  submitContact(payload: { name: string; email: string; subject: string; message: string }) {
    return request<{ ok: boolean; id: string; message: string }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getProfile() {
    return request<{
      user: AuthUser;
      stats: { totalScans: number; phishingCount: number; legitimateCount: number };
    }>('/api/profile');
  },

  updateProfile(payload: {
    fullName: string;
    bio: string;
    organization: string;
    jobRole: string;
  }) {
    return request<{ ok: boolean; user: AuthUser; message: string }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return request<{ ok: boolean; token: string; message: string }>('/api/profile/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  changePin(payload: { currentPin: string; newPin: string }) {
    return request<{ ok: boolean; message: string }>('/api/profile/pin', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteAccount(payload: { password: string; pin: string }) {
    return request<{ ok: boolean; message: string }>('/api/profile', {
      method: 'DELETE',
      body: JSON.stringify(payload),
    });
  },
};
