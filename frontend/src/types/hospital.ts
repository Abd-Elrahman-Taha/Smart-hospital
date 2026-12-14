export type GraphMode = 'reasoned' | 'asserted'

export type NavTab = 'observatory' | 'command' | 'suites' | 'analytics' | 'sparql' | 'reasoning'

export interface TreatmentItem {
  name: string
  costEgp: number
}

export interface PatientProfile {
  id: string
  uri: string
  name: string
  assertedTypes: string[]
  inferredTypes: string[]
  isCriticalCare: boolean
  isUntypedSource: boolean
  room: string
  roomId: string | null
  roomIsIcu: boolean
  department: string
  condition: string
  severity: string
  device: string | null
  heartRateBpm: number | null
  highAlert: boolean
  primaryDoctors: string[]
  nurses: string[]
  medications: string[]
  treatments: TreatmentItem[]
  totalCostEgp: number
}

export interface OverviewMetrics {
  assertedTriples: number
  reasonedTriples: number
  inferredTriples: number
  expansionRatio: number
  totalPatients: number
  criticalCareCount: number
  highHeartRateAlerts: number
  maxHeartRateBpm: number
  totalBillingEgp: number
  totalQueries: number
  queryGainBefore: number
  queryGainAfter: number
  queryGainPercent: number
  entityCount: number
}

export interface NadiaStep {
  step: number
  label: string
  axiom: string
  detail: string
}

export interface OverviewResponse {
  metrics: OverviewMetrics
  patients: PatientProfile[]
  nadiaSpotlight: {
    entityId: string
    name: string
    assertedTypes: string[]
    inferredTypes: string[]
    steps: NadiaStep[]
  }
}

export type EntityCategory =
  | 'Patient'
  | 'Doctor'
  | 'Nurse'
  | 'Room'
  | 'Department'
  | 'MedicalDevice'
  | 'MedicalCondition'
  | 'Treatment'
  | 'Medication'
  | 'Entity'

export interface GraphNode3D {
  id: string
  uri: string
  label: string
  category: EntityCategory
  position: [number, number, number]
  assertedTypes: string[]
  inferredTypes: string[]
  isCriticalCare: boolean
  isIcuRoom: boolean
  isUntypedSource: boolean
  heartRateBpm: number | null
  properties: Record<string, string | number>
}

export interface GraphEdge3D {
  id: string
  source: string
  target: string
  predicate: string
  label: string
  inferred: boolean
}

export interface Graph3DResponse {
  nodes: GraphNode3D[]
  edges: GraphEdge3D[]
  stats: {
    nodeCount: number
    assertedEdgeCount: number
    inferredEdgeCount: number
    assertedTriples: number
    reasonedTriples: number
  }
}

export interface QueryDescriptor {
  id: number
  code: string
  title: string
  headers?: string[]
  queryType: 'SELECT' | 'ASK' | 'CONSTRUCT'
  category: string
  rule: string
  summary: string
  sparql?: string
}

export interface QueriesListResponse {
  static: QueryDescriptor[]
  interactive: QueryDescriptor[]
}

export interface QueryExecutionResult {
  id?: number
  code: string
  title: string
  mode: GraphMode
  category?: string
  rule?: string
  summary?: string
  queryType?: 'SELECT' | 'ASK' | 'CONSTRUCT'
  sparql: string
  headers: string[]
  rows: string[][]
  rowCount: number
  askAnswer?: boolean
  turtle?: string
  constructedTriples?: Array<{ subject: string; predicate: string; object: string }>
  valid?: boolean
  error?: string
  parameter?: string | number
  emptyMessage?: string | null
}

export interface CompareRow {
  id: number
  code: string
  query: string
  rule: string
  before: number
  after: number
  gain: number
  gainLabel: string
}

export interface CompareResponse {
  assertedTriples: number
  reasonedTriples: number
  inferredTriples: number
  totalBefore: number
  totalAfter: number
  totalGain: number
  gainPercent: number
  rows: CompareRow[]
}

export interface OntologyResponse {
  classCount: number
  classes: string[]
  hierarchy: Array<{ subclass: string; superclass: string }>
  objectProperties: Array<{
    name: string
    domain: string
    range: string
    axioms: string[]
  }>
  datatypeProperties: Array<{ name: string; datatype: string }>
  axioms: Array<{
    construct: string
    expression: string
    impact: string
  }>
}

export interface AnalyticsResponse {
  doctorCaseload: Array<{ doctor: string; fullName: string; patients: number }>
  treatmentCosts: Array<{ patient: string; fullName: string; costEgp: number }>
  avgBpmBySeverity: Array<{ severity: string; avgBpm: number }>
  patientVitals: Array<{
    patient: string
    fullName: string
    bpm: number
    monitored: boolean
    severity: string
    isCriticalCare: boolean
  }>
  tripleBreakdown: Array<{ name: string; value: number; color: string }>
  entityDistribution: Array<{ category: string; count: number }>
}

export interface SaveTurtleResponse {
  saved: boolean
  mode: GraphMode
  filename: string
  path: string
  bytes: number
  triples: number
  message: string
}
