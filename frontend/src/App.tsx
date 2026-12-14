import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FaExclamationTriangle, FaShieldAlt, FaSyncAlt } from 'react-icons/fa'
import { AnalyticsSection } from './components/AnalyticsSection'
import { ClinicalSuitesSection } from './components/ClinicalSuitesSection'
import { CommandDeckSection } from './components/CommandDeckSection'
import type { CameraPresetKey } from './components/HospitalGraph3D'
import { HospitalTicker } from './components/HospitalTicker'
import { Navbar } from './components/Navbar'
import { OverviewSection } from './components/OverviewSection'
import { ReasoningLabSection } from './components/ReasoningLabSection'
import { SparqlStudioSection } from './components/SparqlStudioSection'
import { hospitalApi } from './services/api'
import type {
  AnalyticsResponse,
  CompareResponse,
  Graph3DResponse,
  GraphMode,
  HospitalDirectoryResponse,
  NavTab,
  OntologyResponse,
  OverviewResponse,
  QueriesListResponse,
} from './types/hospital'

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('observatory')
  const [graphMode, setGraphMode] = useState<GraphMode>('reasoned')

  const [overview, setOverview] = useState<OverviewResponse | null>(null)
  const [graphData, setGraphData] = useState<Graph3DResponse | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null)
  const [directory, setDirectory] = useState<HospitalDirectoryResponse | null>(null)
  const [queriesList, setQueriesList] = useState<QueriesListResponse | null>(null)
  const [comparison, setComparison] = useState<CompareResponse | null>(null)
  const [ontology, setOntology] = useState<OntologyResponse | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [focusNodeId, setFocusNodeId] = useState<string | null>(null)
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey | null>(null)

  const loadAllData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [ov, gr, an, dir, ql, cmp, ont] = await Promise.all([
        hospitalApi.getOverview(),
        hospitalApi.getGraph3D(),
        hospitalApi.getAnalytics(),
        hospitalApi.getDirectory(),
        hospitalApi.listQueries(),
        hospitalApi.getComparison(),
        hospitalApi.getOntology(),
      ])
      setOverview(ov)
      setGraphData(gr)
      setAnalytics(an)
      setDirectory(dir)
      setQueriesList(ql)
      setComparison(cmp)
      setOntology(ont)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach FastAPI Semantic Engine on port 8000.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAllData()
  }, [])

  const handleLocateEntityIn3D = (entityId: string) => {
    setGraphMode('reasoned')
    setActiveTab('observatory')
    setFocusNodeId(entityId)
    window.scrollTo({ top: 360, behavior: 'smooth' })
  }

  const handleSpotlightNadia = () => {
    setGraphMode('reasoned')
    setActiveTab('observatory')
    setCameraPreset('nadia')
    window.scrollTo({ top: 380, behavior: 'smooth' })
  }

  const ready =
    !loading &&
    !error &&
    overview &&
    graphData &&
    analytics &&
    directory &&
    queriesList &&
    comparison &&
    ontology

  return (
    <div className="clinical-grid-bg relative min-h-screen overflow-x-clip">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        metrics={overview?.metrics ?? null}
      />

      <HospitalTicker
        metrics={overview?.metrics ?? null}
        allConsistent={directory?.allConsistent ?? true}
      />

      <main className="mx-auto max-w-[1480px] px-3.5 py-5 pb-24 sm:px-5 sm:py-7 lg:px-8 lg:py-9 lg:pb-10">
        {loading ? (
          <div className="luxury-panel flex min-h-[70vh] flex-col items-center justify-center rounded-3xl p-10 text-center">
            <div className="relative h-14 w-14">
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#D4AF6E] border-r-[#1FB8A6]" />
              <div className="absolute inset-2 animate-pulse rounded-full bg-[#D4AF6E]/15" />
            </div>
            <h2 className="mt-6 font-display text-3xl font-medium text-[#F4F1EA]">
              Initializing Smart Hospital Semantic Observatory
            </h2>
            <p className="mt-2 font-mono text-xs text-[#8E9BA8]">
              Materializing deductive closure from untouched Final.py (291 → 1,470 triples)...
            </p>
          </div>
        ) : !ready ? (
          <div className="luxury-panel mx-auto max-w-xl rounded-3xl p-10 text-center">
            <FaExclamationTriangle className="mx-auto h-10 w-10 text-[#D4AF6E]" />
            <h2 className="mt-4 font-display text-3xl text-[#F4F1EA]">
              Semantic Engine Connection Required
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#9DAAB6]">
              {error || 'Could not load hospital knowledge graph data.'}
            </p>
            <p className="mt-3 rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-[11px] text-[#EBD09D]">
              python -m uvicorn backend.server:app --port 8000
            </p>
            <button
              onClick={loadAllData}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#D4AF6E]/50 bg-[#D4AF6E]/18 px-5 py-2.5 text-xs font-semibold text-[#FAF0D7] hover:bg-[#D4AF6E]/28"
            >
              <FaSyncAlt className="h-3.5 w-3.5" />
              Retry Connection
            </button>
          </div>
        ) : (
          <>
            <div className={activeTab === 'observatory' ? 'block' : 'hidden'}>
              <OverviewSection
                overview={overview}
                graphData={graphData}
                mode={graphMode}
                onModeChange={setGraphMode}
                onNavigate={setActiveTab}
                externalFocusNodeId={focusNodeId}
                externalPreset={cameraPreset}
                onExternalActionHandled={() => {
                  setFocusNodeId(null)
                  setCameraPreset(null)
                }}
                onSpotlightNadia={handleSpotlightNadia}
              />
            </div>

            <AnimatePresence mode="wait">
              {activeTab !== 'observatory' && (
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  {activeTab === 'command' && (
                    <CommandDeckSection
                      queriesList={queriesList}
                      comparison={comparison}
                    />
                  )}

                  {activeTab === 'suites' && (
                    <ClinicalSuitesSection
                      patients={overview.patients}
                      directory={directory}
                      onLocateIn3D={handleLocateEntityIn3D}
                    />
                  )}

                  {activeTab === 'analytics' && (
                    <AnalyticsSection
                      analytics={analytics}
                      comparison={comparison}
                    />
                  )}

                  {activeTab === 'sparql' && (
                    <SparqlStudioSection queriesList={queriesList} />
                  )}

                  {activeTab === 'reasoning' && (
                    <ReasoningLabSection
                      comparison={comparison}
                      ontology={ontology}
                      directory={directory}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </main>

      {/* Luxury Architectural Footer */}
      <footer className="no-print mt-8 border-t border-[#D4AF6E]/15 bg-[#04070B]/90 pb-20 lg:mt-10 lg:pb-0">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-[#7D8C9A] lg:px-8">
          <div className="flex items-center gap-2.5">
            <FaShieldAlt className="h-4 w-4 text-[#D4AF6E]" />
            <span>
              <strong className="font-display text-sm tracking-wider text-[#F4F1EA]">
                SMART HOSPITAL
              </strong>{' '}
              · Medical Center Knowledge Graph Explorer (IS315 Final Project)
            </span>
          </div>
          <div className="font-mono text-[11px] text-[#8E9BA8]">
            RDFLib + OWL 2 RL (Final.py Untouched) · FastAPI · Three.js · React Flow · Recharts
          </div>
        </div>
      </footer>
    </div>
  )
}
