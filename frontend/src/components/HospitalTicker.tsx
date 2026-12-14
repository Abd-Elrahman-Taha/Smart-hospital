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
    <div className="no-print border-b border-[#D4AF6E]/12 bg-[#070E15]/75 backdrop-blur-md">
      <div className="no-scrollbar mx-auto flex max-w-[1480px] items-center justify-between gap-5 overflow-x-auto px-3.5 py-1.5 font-mono text-[10px] whitespace-nowrap sm:px-5 sm:text-[10.5px] lg:px-7">
        <div className="flex shrink-0 items-center gap-4 sm:gap-5">
          <span className="flex items-center gap-1.5 text-[#EBD09D]">
            <FaHospitalAlt className="h-3 w-3 shrink-0" />
            <span>SMART HOSPITAL</span>
          </span>
          <span className="flex items-center gap-1.5 text-rose-300">
            <FaProcedures className="h-3 w-3 shrink-0" />
            <span>
              ICU: {metrics.criticalCareCount}/{metrics.totalPatients}
            </span>
          </span>
          <span className="flex items-center gap-1.5 text-rose-300">
            <FaHeartbeat className="h-3 w-3 shrink-0 animate-pulse" />
            <span>
              ALERTS: {metrics.highHeartRateAlerts} · PEAK {metrics.maxHeartRateBpm} BPM
            </span>
          </span>
          <span className="flex items-center gap-1.5 text-emerald-300">
            <FaCheckCircle className="h-3 w-3 shrink-0" />
            <span>OWL: {allConsistent ? '100% CONSISTENT' : 'CHECK'}</span>
          </span>
          <span className="flex items-center gap-1.5 text-[#9DAAB6]">
            <FaWallet className="h-3 w-3 shrink-0 text-[#D4AF6E]" />
            <span>{metrics.totalBillingEgp.toLocaleString()} EGP</span>
          </span>
        </div>

        <div className="hidden shrink-0 items-center gap-2 text-[#8E9BA8] md:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>TELEMETRY · {timeStr}</span>
        </div>
      </div>
    </div>
  )
}
