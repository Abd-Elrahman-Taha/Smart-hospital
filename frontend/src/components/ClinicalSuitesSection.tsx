import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Building2,
  Compass,
  HeartPulse,
  Pill,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  UserCheck,
  Wallet,
} from 'lucide-react'
import { hospitalApi } from '../services/api'
import type { PatientProfile, QueryExecutionResult } from '../types/hospital'
import { EcgWaveform } from './EcgWaveform'

interface ClinicalSuitesSectionProps {
  patients: PatientProfile[]
  onLocateIn3D: (patientId: string) => void
}

const SEVERITY_STYLE: Record<string, string> = {
  Critical: 'border-rose-500/45 bg-rose-500/18 text-rose-200',
  High: 'border-amber-400/45 bg-amber-500/16 text-amber-200',
  Moderate: 'border-[#D4AF6E]/45 bg-[#D4AF6E]/15 text-[#F3DFB6]',
  Low: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200',
}

export function ClinicalSuitesSection({
  patients,
  onLocateIn3D,
}: ClinicalSuitesSectionProps) {
  const [severityFilter, setSeverityFilter] = useState<string>('ALL')
  const [minBpm, setMinBpm] = useState<number>(30)
  const [liveCheck, setLiveCheck] = useState<QueryExecutionResult | null>(null)
  const [checking, setChecking] = useState(false)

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

  return (
    <div className="space-y-7">
      {/* Header + Live SPARQL Clinical Filter Bar */}
      <div className="luxury-panel rounded-3xl p-6 lg:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#D4AF6E] uppercase">
              Private Telemetry Pavilion · Live Q16 & Q17 SPARQL Filters
            </p>
            <h2 className="mt-1 font-display text-4xl font-medium text-[#F4F1EA]">
              Clinical Patient Suites & IoT Vitals
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#9DAAB6]">
              Real-time cardiac waveforms synchronized to each IoT device reading from{' '}
              <code className="font-mono text-xs text-[#EBD09D]">Final.py</code>, paired with
              OWL-inferred primary doctors (<code className="font-mono text-xs">owl:inverseOf</code>)
              and automated Critical Care status.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#D4AF6E]/20 bg-[#070E15]/90 px-4 py-3">
            <div className="text-right">
              <div className="font-mono text-[10px] tracking-widest text-[#8E9BA8] uppercase">
                Active Suites Shown
              </div>
              <div className="font-num text-2xl font-semibold text-[#F4F1EA]">
                {filteredPatients.length} / {patients.length}
              </div>
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/8 pt-5 lg:grid-cols-2">
          {/* Q16 Severity Pill Filter */}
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

          {/* Q17 Min BPM Slider */}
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

        {/* Live SPARQL Verification Strip */}
        {liveCheck && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF6E]/25 bg-[#D4AF6E]/[0.06] px-4 py-2.5 font-mono text-[11px] text-[#F3DFB6]">
            <span>
              {checking ? 'Executing...' : `✓ Verified via FastAPI ${liveCheck.code}`}: returned{' '}
              <strong>{liveCheck.rowCount}</strong> matching clinical record(s) from reasoned graph
              (1,470 triples).
            </span>
            <span className="text-[#8E9BA8]">Parameter: {String(liveCheck.parameter)}</span>
          </div>
        )}
      </div>

      {/* Patient Suite Luxury Cards Grid */}
      {filteredPatients.length === 0 ? (
        <div className="luxury-panel rounded-3xl p-12 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-[#D4AF6E]" />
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
              transition={{ duration: 0.38, delay: idx * 0.05 }}
              className={`luxury-panel luxury-panel-hover relative overflow-hidden rounded-3xl p-6 ${
                p.isCriticalCare ? 'border-rose-500/30' : 'border-[#D4AF6E]/18'
              }`}
            >
              {/* Subtle top accent stripe for Critical Care ICU */}
              {p.isCriticalCare && (
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-500/75 to-transparent" />
              )}

              {/* Header Row */}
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
                        <ShieldAlert className="h-3 w-3" />
                        OWL CriticalCarePatient
                      </span>
                    )}
                    {p.isUntypedSource && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF6E]/45 bg-[#D4AF6E]/18 px-2.5 py-0.5 font-mono text-[10px] text-[#F7E3B5]">
                        <Sparkles className="h-3 w-3" />
                        Untyped → Inferred
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 font-display text-3xl font-semibold text-[#F4F1EA]">
                    {p.name}
                  </h3>
                  <p className="text-xs text-[#9DAAB6]">
                    {p.condition} · <span className="font-mono text-[11px] text-slate-500">hosp:{p.id}</span>
                  </p>
                </div>

                <button
                  onClick={() => onLocateIn3D(p.id)}
                  className="flex items-center gap-1.5 rounded-xl border border-[#D4AF6E]/30 bg-[#D4AF6E]/10 px-3 py-2 text-[11px] font-medium text-[#F3DFB6] transition hover:border-[#EBD09D] hover:bg-[#D4AF6E]/20"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Locate in 3D</span>
                </button>
              </div>

              {/* Live ECG Monitor Block */}
              <div className="mt-4 rounded-2xl border border-white/8 bg-black/35 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <HeartPulse
                      className={`h-4 w-4 ${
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
                      className={`font-mono text-lg font-semibold ${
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

              {/* Clinical Details Matrix */}
              <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-xl border border-white/6 bg-white/[0.02] p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    <Building2 className="h-3.5 w-3.5 text-[#D4AF6E]" />
                    Suite & Department
                  </div>
                  <div className="mt-1.5 font-medium text-[#F4F1EA]">{p.room}</div>
                  <div className="text-[11px] text-[#8E9BA8]">{p.department}</div>
                </div>

                <div className="rounded-xl border border-white/6 bg-white/[0.02] p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    <Stethoscope className="h-3.5 w-3.5 text-teal-300" />
                    Primary Doctor (owl:inverseOf)
                  </div>
                  <div className="mt-1.5 font-medium text-[#F4F1EA]">
                    {p.primaryDoctors.join(', ') || '—'}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-[#8E9BA8]">
                    <UserCheck className="h-3 w-3 text-emerald-400/70" />
                    {p.nurses.length > 0 ? p.nurses.join(', ') : 'Outpatient Care'}
                  </div>
                </div>
              </div>

              {/* Treatments, Medications & Billing Footer */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3.5 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Pill className="h-3.5 w-3.5 text-violet-300" />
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

                <div className="flex items-center gap-1.5 rounded-xl border border-[#D4AF6E]/25 bg-[#D4AF6E]/[0.08] px-3 py-1.5 font-mono text-xs font-semibold text-[#F3DFB6]">
                  <Wallet className="h-3.5 w-3.5 text-[#D4AF6E]" />
                  <span>{p.totalCostEgp.toLocaleString(undefined, { minimumFractionDigits: 2 })} EGP</span>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  )
}
