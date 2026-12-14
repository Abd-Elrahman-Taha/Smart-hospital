import { useEffect, useState } from 'react'
import {
  FaCheckCircle,
  FaHeartbeat,
  FaHospitalAlt,
  FaProcedures,
  FaWallet,
} from 'react-icons/fa'
import type { OverviewMetrics } from '../types/hospital'

interface HospitalTickerProps {
  metrics: OverviewMetrics | null
  allConsistent?: boolean
}

export function HospitalTicker({
  metrics,
  allConsistent = true,
}: HospitalTickerProps) {
  const [timeStr, setTimeStr] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  )

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeStr(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      )
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  if (!metrics) return null

  return (
    <div className="no-print border-b border-[#D4AF6E]/12 bg-[#070E15]/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-x-5 gap-y-1.5 px-4 py-1.5 font-mono text-[10.5px] lg:px-7">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="flex items-center gap-1.5 text-[#EBD09D]">
            <FaHospitalAlt className="h-3 w-3" />
            <span>SMART HOSPITAL MEDICAL CENTER</span>
          </span>
          <span className="flex items-center gap-1.5 text-rose-300">
            <FaProcedures className="h-3 w-3" />
            <span>ICU CRITICAL: {metrics.criticalCareCount} / {metrics.totalPatients}</span>
          </span>
          <span className="flex items-center gap-1.5 text-rose-300">
            <FaHeartbeat className="h-3 w-3 animate-pulse" />
            <span>
              IOT ALERTS (&gt;100 BPM): {metrics.highHeartRateAlerts} · PEAK {metrics.maxHeartRateBpm} BPM
            </span>
          </span>
          <span className="hidden items-center gap-1.5 text-emerald-300 md:flex">
            <FaCheckCircle className="h-3 w-3" />
            <span>
              OWL CONSISTENCY: {allConsistent ? '100% VERIFIED (0 VIOLATIONS)' : 'CHECK REQUIRED'}
            </span>
          </span>
          <span className="hidden items-center gap-1.5 text-[#9DAAB6] xl:flex">
            <FaWallet className="h-3 w-3 text-[#D4AF6E]" />
            <span>ACTIVE BILLING: {metrics.totalBillingEgp.toLocaleString()} EGP</span>
          </span>
        </div>

        <div className="flex items-center gap-2 text-[#8E9BA8]">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>CLINICAL TELEMETRY · {timeStr}</span>
        </div>
      </div>
    </div>
  )
}
