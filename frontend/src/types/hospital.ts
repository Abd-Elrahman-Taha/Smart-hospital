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
  ancestorDepartments?: string[]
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

export interface HospitalDepartment {
  id: string
  name: string
  parentId: string | null
  parentName: string | null
  inferredAncestors: string[]
}

export interface HospitalRoom {
  id: string
  name: string
  roomClass: 'ICURoom' | 'WardRoom' | 'Room'
  isIcu: boolean
  departmentId: string | null
  department: string
  wing: string
  occupants: PatientProfile[]
  maxBpm: number | null
}

export interface HospitalDoctor {
  id: string
  name: string
  specialty: string
  assertedTypes: string[]
  inferredTypes: string[]
  department: string | null
  patients: Array<{ id: string; name: string }>
  collaborators: Array<{ id: string; name: string; inferred: boolean }>
}

export interface HospitalNurse {
  id: string
  name: string
  department: string | null
  patients: Array<{ id: string; name: string }>
  inferredSuperclasses: string[]
}

export interface ConsistencyCheck {
  classA: string
  classB: string
  countA: number
  countB: number
  violations: string[]
  passed: boolean
}

export interface HospitalDirectoryResponse {
  departments: HospitalDepartment[]
  rooms: HospitalRoom[]
  doctors: HospitalDoctor[]
  nurses: HospitalNurse[]
  consistencyChecks: ConsistencyCheck[]
  allConsistent: boolean
}

export interface SemanticPathStep {
  from: string
  fromLabel: string
  to: string
  toLabel: string
  predicate: string
  direction: 'forward' | 'reverse'
  inferred: boolean
}

export interface SemanticPathResult {
  found: boolean
  hops: number
  inferredHops: number
  steps: SemanticPathStep[]
}

export interface SemanticPathResponse {
  source: { id: string; label: string }
  target: { id: string; label: string }
  asserted: SemanticPathResult
  reasoned: SemanticPathResult
  error?: string
}
