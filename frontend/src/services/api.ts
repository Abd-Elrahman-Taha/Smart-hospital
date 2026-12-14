import type {
  AnalyticsResponse,
  CompareResponse,
  Graph3DResponse,
  GraphMode,
  HospitalDirectoryResponse,
  OntologyResponse,
  OverviewResponse,
  QueriesListResponse,
  QueryExecutionResult,
  SaveTurtleResponse,
  SemanticPathResponse,
} from '../types/hospital'

const API_BASE = ''

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, init)
  const data = await res.json()
  if (!res.ok && !data?.error) {
    throw new Error(`API error ${res.status}`)
  }
  return data as T
}

export const hospitalApi = {
  getOverview: () => requestJson<OverviewResponse>('/api/overview'),
  getGraph3D: () => requestJson<Graph3DResponse>('/api/graph'),
  getAnalytics: () => requestJson<AnalyticsResponse>('/api/analytics'),
  getDirectory: () => requestJson<HospitalDirectoryResponse>('/api/hospital/directory'),
  findSemanticPath: (source: string, target: string) =>
    requestJson<SemanticPathResponse>(
      `/api/path?source=${encodeURIComponent(source)}&target=${encodeURIComponent(target)}`
    ),
  listQueries: () => requestJson<QueriesListResponse>('/api/queries'),
  runStaticQuery: (qid: number, mode: GraphMode = 'reasoned') =>
    requestJson<QueryExecutionResult>(`/api/queries/${qid}?mode=${mode}`),
  runAllStaticQueries: (mode: GraphMode = 'reasoned') =>
    requestJson<{ mode: GraphMode; count: number; results: QueryExecutionResult[] }>(
      `/api/queries/batch/all?mode=${mode}`
    ),
  runSeverityQuery: (level: string, mode: GraphMode = 'reasoned') =>
    requestJson<QueryExecutionResult>(
      `/api/interactive/severity?level=${encodeURIComponent(level)}&mode=${mode}`
    ),
  runBpmQuery: (minBpm: string, mode: GraphMode = 'reasoned') =>
    requestJson<QueryExecutionResult>(
      `/api/interactive/bpm?min_bpm=${encodeURIComponent(minBpm)}&mode=${mode}`
    ),
  runCustomSparql: (query: string, mode: GraphMode = 'reasoned') =>
    requestJson<QueryExecutionResult>('/api/sparql/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, mode }),
    }),
  saveTurtleToDisk: (mode: GraphMode = 'asserted') =>
    requestJson<SaveTurtleResponse>('/api/save-turtle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    }),
  getComparison: () => requestJson<CompareResponse>('/api/compare'),
  getOntology: () => requestJson<OntologyResponse>('/api/ontology'),
  getTurtleText: async (mode: GraphMode = 'asserted') => {
    const res = await fetch(`${API_BASE}/api/export/turtle?mode=${mode}`)
    if (!res.ok) throw new Error('Failed to export Turtle')
    return res.text()
  },
  getTurtleDownloadUrl: (mode: GraphMode = 'asserted') =>
    `${API_BASE}/api/export/turtle?mode=${mode}`,
}
