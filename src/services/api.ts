import type {
  DatabaseSchemaResponse,
  HealthStatus,
  QueryApiResponse,
  RelationshipsResponse,
  RetrievalEvaluationResponse,
  RetrieveApiResponse,
  RulesResponse,
  SQLEvaluationResponse,
  TestingEvidenceResponse,
} from '../types/api';

const rawBase = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
const API_BASE = rawBase ? (rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`) : '/api';

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    const detail =
      typeof parsed === 'object' && parsed !== null && 'detail' in parsed
        ? (parsed as { detail: unknown }).detail
        : parsed;
    const message =
      typeof detail === 'string'
        ? detail
        : typeof detail === 'object' && detail !== null && 'message' in detail
          ? String((detail as { message: unknown }).message)
          : `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status, detail);
  }

  return parsed as T;
}

export const api = {
  getHealth: () => request<HealthStatus>('/health'),
  getDatabaseSchema: () => request<DatabaseSchemaResponse>('/database/schema'),
  getDatabaseRelationships: () => request<RelationshipsResponse>('/database/relationships'),
  getBusinessRules: () => request<RulesResponse>('/database/rules'),
  retrieve: (question: string, mode: 'default' | 'baseline' = 'default') =>
    request<RetrieveApiResponse>('/retrieve', {
      method: 'POST',
      body: JSON.stringify({ question, mode }),
    }),
  querySql: (question: string) =>
    request<QueryApiResponse>('/query', {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),
  getRetrievalEvaluation: () =>
    request<RetrievalEvaluationResponse>('/evaluation/retrieval'),
  getSqlGenerationEvaluation: () =>
    request<SQLEvaluationResponse>('/evaluation/sql-generation'),
  getTestingEvidence: () =>
    request<TestingEvidenceResponse>('/evaluation/testing'),
};
