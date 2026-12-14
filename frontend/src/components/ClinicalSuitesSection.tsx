import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  FaBuilding,
  FaCompass,
  FaExclamationTriangle,
  FaFileMedicalAlt,
  FaHandshake,
  FaHeartbeat,
  FaHospitalAlt,
  FaPills,
  FaProcedures,
  FaShieldAlt,
  FaStethoscope,
  FaUserMd,
  FaUserNurse,
  FaWallet,
} from 'react-icons/fa'
import { HiOutlineSparkles } from 'react-icons/hi2'
import { hospitalApi } from '../services/api'
import type {
  HospitalDirectoryResponse,
  PatientProfile,
  QueryExecutionResult,
} from '../types/hospital'
import { EcgWaveform } from './EcgWaveform'
import { PatientReportModal } from './PatientReportModal'
import { SpotlightCard } from './ReactBits'

interface ClinicalSuitesSectionProps {
  patients: PatientProfile[]
  directory: HospitalDirectoryResponse
  onLocateIn3D: (entityId: string) => void
}

type SuiteSubTab = 'patients' | 'floorplan' | 'staff'

const SEVERITY_STYLE: Record<string, string> = {
  Critical: 'border-rose-500/45 bg-rose-500/18 text-rose-200',
  High: 'border-amber-400/45 bg-amber-500/16 text-amber-200',
  Moderate: 'border-[#D4AF6E]/45 bg-[#D4AF6E]/15 text-[#F3DFB6]',
  Low: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200',
}

export function ClinicalSuitesSection({
  patients,
  directory,
  onLocateIn3D,
}: ClinicalSuitesSectionProps) {
  const [subTab, setSubTab] = useState<SuiteSubTab>('patients')
  const [severityFilter, setSeverityFilter] = useState<string>('ALL')
  const [minBpm, setMinBpm] = useState<number>(30)
  const [liveCheck, setLiveCheck] = useState<QueryExecutionResult | null>(null)
  const [checking, setChecking] = useState(false)
  const [reportPatient, setReportPatient] = useState<PatientProfile | null>(null)

  const filteredPatients = patients.filter((p) => {
    const matchSev = severityFilter === 'ALL' || p.severity === severityFilter
    const matchBpm = minBpm <= 30 || (p.heartRateBpm !== null && p.heartRateBpm >= minBpm)
    return matchSev && matchBpm
  })

  const runLiveSeveritySparql = async (sev: string) => {
    setSeverityFilter(sev)
    if (sev === 'ALL') {
      setLiveCheck(null)
      return
    }
    setChecking(true)
    try {
      const res = await hospitalApi.runSeverityQuery(sev, 'reasoned')
      setLiveCheck(res)
    } finally {
      setChecking(false)
    }
  }

  const runLiveBpmSparql = async (val: number) => {
    setMinBpm(val)
    if (val <= 30) {
      setLiveCheck(null)
      return
    }
    setChecking(true)
    try {
      const res = await hospitalApi.runBpmQuery(String(val), 'reasoned')
      setLiveCheck(res)
    } finally {
      setChecking(false)
    }
  }

  // Group rooms by hospital wing for the architectural floorplan view
  const wings = Array.from(new Set(directory.rooms.map((r) => r.wing)))

  return (
    <div className="space-y-7">
      {/* Header + 3-View Hospital Pavilion Switcher */}
      <div className="luxury-panel rounded-2xl p-4 sm:rounded-3xl sm:p-6 lg:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end lg:gap-6">
          <div>
            <p className="font-mono text-[10.5px] tracking-[0.18em] text-[#D4AF6E] uppercase sm:text-[11px]">
              Smart Hospital Medical Center · Clinical Command Pavilion
            </p>
            <h2 className="mt-1 font-display text-3xl font-medium text-[#F4F1EA] sm:text-4xl">
              Suites, Architectural Floorplan &amp; Medical Staff
            </h2>
            <p className="mt-2 max-w-2xl text-xs text-[#9DAAB6] sm:text-sm">
              Explore every patient&apos;s live ECG monitor &amp; printable clinical dossier,
              inspect all 5 rooms across 3 hospital wings, and view the specialist &amp; nursing
              care network powered directly by <code className="font-mono text-xs text-[#EBD09D]">Final.py</code>.
            </p>
          </div>

          {/* Sub-View Segmented Switcher (Horizontal scroll on narrow phones) */}
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl border border-[#D4AF6E]/25 bg-[#060C12] p-1">
            {(
              [
                ['patients', `Suites (${patients.length})`, FaHeartbeat],
                ['floorplan', `Floorplan (${directory.rooms.length})`, FaHospitalAlt],
                [
                  'staff',
                  `Staff (${directory.doctors.length + directory.nurses.length})`,
                  FaUserMd,
                ],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setSubTab(id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition sm:gap-2 sm:px-3.5 ${
                  subTab === id
                    ? 'bg-gradient-to-r from-[#D4AF6E]/25 to-[#EBD09D]/12 text-[#FAF0D7] ring-1 ring-[#D4AF6E]/50'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-[#D4AF6E]" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Live Q16 / Q17 Filter Bar (Shown on Patients Tab) */}
        {subTab === 'patients' && (
          <>
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/8 pt-5 lg:grid-cols-2">
              <div>
                <label className="mb-2 block font-mono text-[10px] tracking-widest text-[#8E9BA8] uppercase">
                  Filter by Severity Level (Live Q16 SPARQL)
                </label>
                <div className="flex flex-wrap gap-2">
                  {['ALL', 'Critical', 'High', 'Moderate', 'Low'].map((sev) => (
                    <button
                      key={sev}
                      onClick={() => runLiveSeveritySparql(sev)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                        severityFilter === sev
                          ? 'border-[#D4AF6E]/60 bg-[#D4AF6E]/18 text-[#FAF0D7]'
                          : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {sev === 'ALL' ? 'All Severities' : sev}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="font-mono text-[10px] tracking-widest text-[#8E9BA8] uppercase">
                    Min Heart Rate Threshold (Live Q17 SPARQL)
                  </label>
                  <span className="font-mono text-xs font-semibold text-[#EBD09D]">
                    {minBpm <= 30 ? 'All BPM' : `≥ ${minBpm} BPM`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={30}
                    max={140}
                    step={2}
                    value={minBpm}
                    onChange={(e) => runLiveBpmSparql(Number(e.target.value))}
                    className="luxury-slider flex-1"
                  />
                  {minBpm > 30 && (
                    <button
                      onClick={() => runLiveBpmSparql(30)}
                      className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-slate-400 hover:text-white"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>

            {liveCheck && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF6E]/25 bg-[#D4AF6E]/[0.06] px-4 py-2.5 font-mono text-[11px] text-[#F3DFB6]">
                <span>
                  {checking ? 'Executing...' : `✓ Verified via FastAPI ${liveCheck.code}`}: returned{' '}
                  <strong>{liveCheck.rowCount}</strong> matching clinical record(s) from reasoned
                  graph (1,470 triples).
                </span>
                <span className="text-[#8E9BA8]">Parameter: {String(liveCheck.parameter)}</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* ====================================================================
          SUB-VIEW 1: PATIENT TELEMETRY SUITES
      ==================================================================== */}
      {subTab === 'patients' &&
        (filteredPatients.length === 0 ? (
          <div className="luxury-panel rounded-3xl p-12 text-center">
            <FaExclamationTriangle className="mx-auto h-8 w-8 text-[#D4AF6E]" />
            <p className="mt-3 font-display text-2xl text-[#F4F1EA]">
              No Patients Match Current Telemetry Threshold
            </p>
            <p className="mt-1 text-xs text-[#8E9BA8]">
              Try lowering the minimum BPM slider or selecting All Severities.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredPatients.map((p, idx) => (
              <motion.article
                key={p.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className={`luxury-panel luxury-panel-hover relative overflow-hidden rounded-3xl p-6 ${
                  p.isCriticalCare ? 'border-rose-500/35' : 'border-[#D4AF6E]/20'
                }`}
              >
                {p.isCriticalCare && (
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-500/75 to-transparent" />
                )}

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                          SEVERITY_STYLE[p.severity] || 'border-white/15 bg-white/5 text-slate-300'
                        }`}
                      >
                        {p.severity}
                      </span>
                      {p.isCriticalCare && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10px] text-rose-200">
                          <FaShieldAlt className="h-2.5 w-2.5" />
                          OWL CriticalCarePatient
                        </span>
                      )}
                      {p.isUntypedSource && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF6E]/45 bg-[#D4AF6E]/18 px-2.5 py-0.5 font-mono text-[10px] text-[#F7E3B5]">
                          <HiOutlineSparkles className="h-3 w-3" />
                          Untyped → Inferred
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-display text-3xl font-semibold text-[#F4F1EA]">
                      {p.name}
                    </h3>
                    <p className="text-xs text-[#9DAAB6]">
                      {p.condition} ·{' '}
                      <span className="font-mono text-[11px] text-slate-500">hosp:{p.id}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setReportPatient(p)}
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[11px] font-medium text-emerald-200 transition hover:border-emerald-400/60 hover:bg-emerald-500/20"
                    >
                      <FaFileMedicalAlt className="h-3 w-3" />
                      <span>Report</span>
                    </button>
                    <button
                      onClick={() => onLocateIn3D(p.id)}
                      className="flex items-center gap-1.5 rounded-xl border border-[#D4AF6E]/30 bg-[#D4AF6E]/10 px-3 py-2 text-[11px] font-medium text-[#F3DFB6] transition hover:border-[#EBD09D] hover:bg-[#D4AF6E]/20"
                    >
                      <FaCompass className="h-3 w-3" />
                      <span>3D</span>
                    </button>
                  </div>
                </div>

                {/* Live ECG Monitor */}
                <div className="mt-4 rounded-2xl border border-white/8 bg-black/35 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-slate-300">
                      <FaHeartbeat
                        className={`h-3.5 w-3.5 ${
                          p.highAlert
                            ? 'animate-pulse text-rose-400'
                            : p.heartRateBpm
                              ? 'text-emerald-400'
                              : 'text-slate-500'
                        }`}
                      />
                      <span>{p.device || 'Unmonitored Suite (Open-World OPTIONAL)'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {p.highAlert && (
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-rose-300 uppercase">
                          Alert &gt;100
                        </span>
                      )}
                      <span
                        className={`font-num text-lg font-semibold ${
                          p.highAlert
                            ? 'text-rose-400'
                            : p.heartRateBpm
                              ? 'text-emerald-300'
                              : 'text-slate-500'
                        }`}
                      >
                        {p.heartRateBpm !== null ? `${p.heartRateBpm} BPM` : '—'}
                      </span>
                    </div>
                  </div>
                  <EcgWaveform bpm={p.heartRateBpm} critical={p.highAlert} height={46} />
                </div>

                {/* Suite & Care Details */}
                <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-xl border border-white/6 bg-white/[0.02] p-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                      <FaBuilding className="h-3 w-3 text-[#D4AF6E]" />
                      Suite &amp; Department
                    </div>
                    <div className="mt-1.5 font-medium text-[#F4F1EA]">{p.room}</div>
                    <div className="text-[11px] text-[#8E9BA8]">{p.department}</div>
                  </div>

                  <div className="rounded-xl border border-white/6 bg-white/[0.02] p-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                      <FaStethoscope className="h-3 w-3 text-teal-300" />
                      Primary Doctor (owl:inverseOf)
                    </div>
                    <div className="mt-1.5 font-medium text-[#F4F1EA]">
                      {p.primaryDoctors.join(', ') || '—'}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-[#8E9BA8]">
                      <FaUserNurse className="h-3 w-3 text-emerald-400/70" />
                      {p.nurses.length > 0 ? p.nurses.join(', ') : 'Outpatient Care'}
                    </div>
                  </div>
                </div>

                {/* Medications & EGP Billing */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <FaPills className="h-3 w-3 text-violet-300" />
                    {p.medications.length > 0 ? (
                      p.medications.map((m) => (
                        <span
                          key={m}
                          className="rounded-md border border-violet-400/25 bg-violet-500/12 px-2 py-0.5 text-[11px] text-violet-200"
                        >
                          {m}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-slate-500">No Medication Prescribed</span>
                    )}
                    <span className="mx-1 text-slate-600">·</span>
                    <span className="text-[11px] text-[#9DAAB6]">
                      {p.treatments.map((t) => t.name).join(' + ')}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-xl border border-[#D4AF6E]/25 bg-[#D4AF6E]/[0.08] px-3 py-1.5 font-num text-xs font-semibold text-[#F3DFB6]">
                    <FaWallet className="h-3 w-3 text-[#D4AF6E]" />
                    <span>
                      {p.totalCostEgp.toLocaleString(undefined, { minimumFractionDigits: 2 })} EGP
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        ))}

      {/* ====================================================================
          SUB-VIEW 2: HOSPITAL ARCHITECTURAL FLOORPLAN & WARDS
      ==================================================================== */}
      {subTab === 'floorplan' && (
        <div className="space-y-6">
          {wings.map((wing) => {
            const wingRooms = directory.rooms.filter((r) => r.wing === wing)
            return (
              <div key={wing} className="luxury-panel rounded-3xl p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
                  <div className="flex items-center gap-2.5">
                    <FaHospitalAlt className="h-4 w-4 text-[#D4AF6E]" />
                    <h3 className="font-display text-2xl font-medium text-[#F4F1EA]">{wing}</h3>
                  </div>
                  <span className="rounded-full border border-[#D4AF6E]/30 bg-[#D4AF6E]/10 px-3 py-0.5 font-mono text-[10px] text-[#EBD09D]">
                    OWL Disjointness Enforced: ICURoom ⊥ WardRoom
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {wingRooms.map((room) => (
                    <SpotlightCard
                      key={room.id}
                      className={`rounded-2xl p-5 ${
                        room.isIcu ? 'border-rose-500/35' : 'border-[#D4AF6E]/20'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                                room.isIcu
                                  ? 'border-rose-500/45 bg-rose-500/18 text-rose-200'
                                  : room.roomClass === 'WardRoom'
                                    ? 'border-sky-400/35 bg-sky-500/12 text-sky-200'
                                    : 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
                              }`}
                            >
                              hosp:{room.roomClass}
                            </span>
                            <span className="font-mono text-[10px] text-[#8E9BA8]">
                              {room.department}
                            </span>
                          </div>
                          <h4 className="mt-2 font-display text-2xl font-semibold text-[#F4F1EA]">
                            {room.name}
                          </h4>
                        </div>

                        <button
                          onClick={() => onLocateIn3D(room.id)}
                          className="flex items-center gap-1.5 rounded-xl border border-[#D4AF6E]/30 bg-[#D4AF6E]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#F3DFB6] hover:bg-[#D4AF6E]/20"
                        >
                          <FaCompass className="h-3 w-3" />
                          3D
                        </button>
                      </div>

                      {/* Room Occupants */}
                      <div className="mt-4 space-y-2.5">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-[#8E9BA8] uppercase">
                          <FaProcedures className="h-3 w-3 text-[#D4AF6E]" />
                          Admitted Patients ({room.occupants.length})
                        </div>
                        {room.occupants.map((occ) => (
                          <div
                            key={occ.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#060C12]/80 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <div className="flex items-center gap-2 font-semibold text-[#F4F1EA]">
                                <span>{occ.name}</span>
                                {occ.isUntypedSource && (
                                  <span className="rounded border border-[#D4AF6E]/45 bg-[#D4AF6E]/15 px-1.5 py-0.5 font-mono text-[9px] text-[#EBD09D]">
                                    OWL Inferred ICU
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#8E9BA8]">
                                {occ.condition} · {occ.primaryDoctors.join(', ')}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {occ.heartRateBpm !== null && (
                                <span
                                  className={`font-num text-xs font-semibold ${
                                    occ.highAlert ? 'text-rose-400' : 'text-emerald-300'
                                  }`}
                                >
                                  {occ.heartRateBpm} BPM
                                </span>
                              )}
                              <button
                                onClick={() => setReportPatient(occ)}
                                className="rounded-lg border border-white/12 bg-white/[0.04] px-2 py-1 text-[10px] text-[#F4F1EA] hover:border-[#D4AF6E]/50"
                              >
                                Dossier
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </SpotlightCard>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ====================================================================
          SUB-VIEW 3: MEDICAL STAFF & SYMMETRIC COLLABORATION DIRECTORY
      ==================================================================== */}
      {subTab === 'staff' && (
        <div className="space-y-6">
          {/* Attending Physicians (5) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <FaUserMd className="h-4 w-4 text-teal-300" />
              <h3 className="font-display text-3xl font-medium text-[#F4F1EA]">
                Attending Physicians ({directory.doctors.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {directory.doctors.map((doc) => (
                <SpotlightCard key={doc.id} className="rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full border border-teal-400/35 bg-teal-500/12 px-2.5 py-0.5 font-mono text-[10px] text-teal-200 uppercase">
                        hosp:{doc.specialty}
                      </span>
                      <h4 className="mt-2 font-display text-2xl font-semibold text-[#F4F1EA]">
                        {doc.name}
                      </h4>
                      <p className="text-xs text-[#8E9BA8]">
                        {doc.department ? (
                          doc.department
                        ) : (
                          <span className="italic text-amber-300">
                            No Department Asserted (Open-World OPTIONAL)
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={() => onLocateIn3D(doc.id)}
                      className="rounded-xl border border-[#D4AF6E]/30 bg-[#D4AF6E]/10 px-2.5 py-1.5 text-[11px] text-[#F3DFB6] hover:bg-[#D4AF6E]/20"
                    >
                      3D
                    </button>
                  </div>

                  {/* Inferred Superclasses */}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {doc.inferredTypes.map((t) => (
                      <span
                        key={t}
                        className="rounded border border-[#D4AF6E]/30 bg-[#D4AF6E]/10 px-2 py-0.5 font-mono text-[9.5px] text-[#EBD09D]"
                      >
                        + hosp:{t}
                      </span>
                    ))}
                  </div>

                  {/* Assigned Patients */}
                  <div className="mt-4 border-t border-white/8 pt-3 text-xs">
                    <div className="font-mono text-[10px] text-[#8E9BA8] uppercase">
                      Treats ({doc.patients.length}) → caresFor
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {doc.patients.map((pt) => (
                        <span
                          key={pt.id}
                          className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#F4F1EA]"
                        >
                          {pt.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Symmetric Collaborations */}
                  {doc.collaborators.length > 0 && (
                    <div className="mt-3 border-t border-white/8 pt-3 text-xs">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#D4AF6E] uppercase">
                        <FaHandshake className="h-3 w-3" />
                        Collaborates With (owl:SymmetricProperty)
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {doc.collaborators.map((col) => (
                          <span
                            key={col.id}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] ${
                              col.inferred
                                ? 'border-[#D4AF6E]/45 bg-[#D4AF6E]/15 text-[#FAF0D7]'
                                : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                            }`}
                          >
                            {col.inferred && <HiOutlineSparkles className="h-3 w-3" />}
                            <span>{col.name}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </SpotlightCard>
              ))}
            </div>
          </div>

          {/* Clinical Nursing Team (3) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <FaUserNurse className="h-4 w-4 text-emerald-300" />
              <h3 className="font-display text-3xl font-medium text-[#F4F1EA]">
                Clinical Nursing Team ({directory.nurses.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {directory.nurses.map((nurse) => (
                <SpotlightCard key={nurse.id} className="rounded-2xl p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="rounded-full border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[10px] text-emerald-200 uppercase">
                        hosp:Nurse
                      </span>
                      <h4 className="mt-2 font-display text-2xl font-semibold text-[#F4F1EA]">
                        {nurse.name}
                      </h4>
                      <p className="text-xs text-[#8E9BA8]">{nurse.department || '—'}</p>
                    </div>
                    <button
                      onClick={() => onLocateIn3D(nurse.id)}
                      className="rounded-xl border border-[#D4AF6E]/30 bg-[#D4AF6E]/10 px-2.5 py-1.5 text-[11px] text-[#F3DFB6]"
                    >
                      3D
                    </button>
                  </div>

                  <div className="mt-3 border-t border-white/8 pt-3 text-xs">
                    <div className="font-mono text-[10px] text-[#8E9BA8] uppercase">
                      Assists Patients ({nurse.patients.length}) → caresFor
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {nurse.patients.map((pt) => (
                        <span
                          key={pt.id}
                          className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#F4F1EA]"
                        >
                          {pt.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </SpotlightCard>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Printable Executive Clinical Dossier Modal */}
      <PatientReportModal
        patient={reportPatient}
        onClose={() => setReportPatient(null)}
      />
    </div>
  )
}
