import { AnimatePresence, motion } from 'framer-motion'
import {
  FaBuilding,
  FaHeartbeat,
  FaHospitalAlt,
  FaPills,
  FaPrint,
  FaShieldAlt,
  FaStethoscope,
  FaTimes,
  FaUserNurse,
} from 'react-icons/fa'
import { HiOutlineSparkles } from 'react-icons/hi2'
import type { PatientProfile } from '../types/hospital'
import { EcgWaveform } from './EcgWaveform'

interface PatientReportModalProps {
  patient: PatientProfile | null
  onClose: () => void
}

export function PatientReportModal({ patient, onClose }: PatientReportModalProps) {
  return (
    <AnimatePresence>
      {patient && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-2 backdrop-blur-md sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="luxury-panel max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-[#D4AF6E]/40 p-4 sm:p-6 lg:p-8"
          >
            {/* Official Hospital Header */}
            <div className="flex flex-col justify-between gap-3 border-b border-[#D4AF6E]/20 pb-4 sm:flex-row sm:items-start sm:pb-5">
              <div className="flex items-center gap-3.5">
                <div className="hospital-crest-emblem flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4AF6E]/45 bg-gradient-to-br from-[#14222D] to-[#081018]">
                  <FaHospitalAlt className="h-5 w-5 text-[#EBD09D]" />
                </div>
                <div>
                  <div className="font-mono text-[10px] tracking-[0.2em] text-[#D4AF6E] uppercase">
                    Smart Hospital Medical Center · Executive Clinical Dossier
                  </div>
                  <h3 className="mt-0.5 font-display text-3xl font-semibold text-[#F4F1EA]">
                    {patient.name}
                  </h3>
                  <div className="font-mono text-[11px] text-[#8E9BA8]">
                    RDF Resource: {patient.uri}
                  </div>
                </div>
              </div>

              <div className="no-print flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 rounded-xl border border-[#D4AF6E]/45 bg-[#D4AF6E]/15 px-3.5 py-2 text-xs font-semibold text-[#FAF0D7] transition hover:bg-[#D4AF6E]/25"
                >
                  <FaPrint className="h-3.5 w-3.5" />
                  <span>Print Report</span>
                </button>
                <button
                  onClick={onClose}
                  className="rounded-xl border border-white/15 p-2 text-slate-400 transition hover:border-[#D4AF6E]/50 hover:text-white"
                  aria-label="Close Report"
                >
                  <FaTimes className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Semantic Classification Proof */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                <div className="font-mono text-[10px] tracking-widest text-[#8E9BA8] uppercase">
                  Asserted Source Class
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {patient.assertedTypes.length > 0 ? (
                    patient.assertedTypes.map((t) => (
                      <span
                        key={t}
                        className="rounded-md border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-0.5 font-mono text-xs text-emerald-300"
                      >
                        hosp:{t}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-md border border-amber-400/35 bg-amber-500/12 px-2.5 py-0.5 font-mono text-xs text-amber-200 italic">
                      Untyped Source Record (0 rdf:type)
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#D4AF6E]/25 bg-[#D4AF6E]/[0.06] p-4">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-[#EBD09D] uppercase">
                  <HiOutlineSparkles className="h-3.5 w-3.5" />
                  OWL 2 RL Inferred Classes
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {patient.inferredTypes.map((t) => (
                    <span
                      key={t}
                      className={`rounded-md border px-2.5 py-0.5 font-mono text-xs ${
                        t === 'CriticalCarePatient'
                          ? 'border-rose-500/45 bg-rose-500/18 text-rose-200'
                          : 'border-[#D4AF6E]/40 bg-[#D4AF6E]/15 text-[#F5DFAF]'
                      }`}
                    >
                      + hosp:{t}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Clinical Condition & Live ECG */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-[#060C12]/80 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FaHeartbeat
                    className={`h-4 w-4 ${
                      patient.highAlert ? 'text-rose-400' : 'text-emerald-300'
                    }`}
                  />
                  <span className="text-sm font-semibold text-[#F4F1EA]">
                    {patient.condition}
                  </span>
                  <span className="rounded-full border border-[#D4AF6E]/35 bg-[#D4AF6E]/12 px-2.5 py-0.5 font-mono text-[10px] text-[#EBD09D] uppercase">
                    Severity: {patient.severity}
                  </span>
                </div>
                <span className="font-num text-lg font-semibold text-[#F4F1EA]">
                  {patient.heartRateBpm !== null ? `${patient.heartRateBpm} BPM` : 'Unmonitored'}
                </span>
              </div>
              <EcgWaveform bpm={patient.heartRateBpm} critical={patient.highAlert} height={46} />
              <div className="mt-2 font-mono text-[10px] text-[#8E9BA8]">
                IoT Telemetry Device: {patient.device || 'None attached (Open-World OPTIONAL)'}
              </div>
            </div>

            {/* Hospital Location & Transitive Department Lineage */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-[#D4AF6E] uppercase">
                <FaBuilding className="h-3.5 w-3.5" />
                Suite Assignment &amp; Transitive Department Hierarchy
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-lg border border-sky-400/35 bg-sky-500/12 px-2.5 py-1 font-semibold text-sky-200">
                  {patient.room}
                </span>
                <span className="text-slate-500">→</span>
                <span className="rounded-lg border border-[#D4AF6E]/35 bg-[#D4AF6E]/12 px-2.5 py-1 font-medium text-[#F4F1EA]">
                  {patient.department}
                </span>
                {(patient.ancestorDepartments || []).map((anc) => (
                  <span key={anc} className="flex items-center gap-2">
                    <span className="text-[#D4AF6E]">→</span>
                    <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[#9DAAB6]">
                      {anc}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Care Team & Medications */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-teal-300 uppercase">
                  <FaStethoscope className="h-3 w-3" /> Primary Doctor
                </div>
                <div className="mt-1.5 text-xs font-medium text-[#F4F1EA]">
                  {patient.primaryDoctors.join(', ') || '—'}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-300 uppercase">
                  <FaUserNurse className="h-3 w-3" /> Nursing Care
                </div>
                <div className="mt-1.5 text-xs font-medium text-[#F4F1EA]">
                  {patient.nurses.join(', ') || 'Outpatient Clinic'}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-violet-300 uppercase">
                  <FaPills className="h-3 w-3" /> Medications
                </div>
                <div className="mt-1.5 text-xs font-medium text-[#F4F1EA]">
                  {patient.medications.join(', ') || 'None Prescribed'}
                </div>
              </div>
            </div>

            {/* Itemized Clinical Billing Statement (EGP) */}
            <div className="mt-4 overflow-hidden rounded-2xl border border-[#D4AF6E]/25 bg-[#060C12]/80">
              <div className="flex items-center justify-between border-b border-[#D4AF6E]/15 bg-[#D4AF6E]/[0.07] px-4 py-2.5 font-mono text-[10px] tracking-widest text-[#EBD09D] uppercase">
                <span>Itemized Clinical Treatments (Q12 Verified)</span>
                <span>Amount (EGP)</span>
              </div>
              <div className="divide-y divide-white/5 px-4">
                {patient.treatments.map((tr) => (
                  <div
                    key={tr.name}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <span className="text-[#F4F1EA]">{tr.name}</span>
                    <span className="font-num font-medium text-[#9DAAB6]">
                      {tr.costEgp.toLocaleString(undefined, { minimumFractionDigits: 2 })} EGP
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between py-3 text-sm font-semibold">
                  <span className="flex items-center gap-2 text-[#EBD09D]">
                    <FaShieldAlt className="h-3.5 w-3.5" /> Total Clinical Billing
                  </span>
                  <span className="font-num text-lg text-[#EBD09D]">
                    {patient.totalCostEgp.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{' '}
                    EGP
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
