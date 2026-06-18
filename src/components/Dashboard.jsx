import { useState, useEffect } from 'react'
import { loadDogDay } from '../lib/dataLoader'
import { computeAllMetrics } from '../lib/formulas'
import DaySidebar from './DaySidebar'

// ---------------------------------------------------------------------------
// Color helpers
// ---------------------------------------------------------------------------

function wrColor(score) {
  if (score >= 85) return 'text-green-400'
  if (score >= 70) return 'text-emerald-400'
  if (score >= 50) return 'text-amber-400'
  return 'text-red-400'
}

function mappedStatusColor(mapped) {
  if (mapped === 100) return 'text-green-400'
  if (mapped === 60) return 'text-amber-400'
  return 'text-red-400'
}

function loadColor(score) {
  if (score <= 30) return 'text-green-400'
  if (score <= 60) return 'text-amber-400'
  if (score <= 85) return 'text-orange-400'
  return 'text-red-400'
}

function sleepColor(score) {
  if (score >= 85) return 'text-green-400'
  if (score >= 70) return 'text-emerald-400'
  if (score >= 55) return 'text-amber-400'
  return 'text-red-400'
}

function stressColor(score) {
  if (score <= 25) return 'text-green-400'
  if (score <= 50) return 'text-emerald-400'
  if (score <= 75) return 'text-amber-400'
  return 'text-red-400'
}

function trendColor(delta) {
  if (delta >= 5) return 'text-green-400'
  if (delta >= -5) return 'text-zinc-400'
  if (delta >= -15) return 'text-amber-400'
  return 'text-red-400'
}

function anomalyColor(count) {
  if (count === 0) return 'text-green-400'
  if (count <= 2) return 'text-amber-400'
  return 'text-red-400'
}

// ---------------------------------------------------------------------------
// Shared card shells
// ---------------------------------------------------------------------------

function CardShell({ children }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-2">
      {children}
    </div>
  )
}

function CardTitle({ children }) {
  return (
    <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase mb-1">
      {children}
    </span>
  )
}

function CardLabel({ children }) {
  return <span className="text-sm text-zinc-500">{children}</span>
}

function CardContext({ children }) {
  return <span className="text-xs text-zinc-600">{children}</span>
}

// ---------------------------------------------------------------------------
// Individual metric cards
// ---------------------------------------------------------------------------

function WorkingReadinessCard({ wr, dayData }) {
  if (!wr) return null

  const READINESS_LABEL = {
    'Green':       'Ready for Full Duty',
    'Light Green': 'Fit for Moderate Work',
    'Yellow':      'Light Duty Only',
    'Red':         'Rest Day Required',
  }

  const baselines = dayData?.dog_profile?.personal_baselines
  const sleepHrs = dayData?.daily_aggregates?.sleep?.total_sleep_hours
  const { sleepQualityScore, stressInverted, recoveryNumeric, heatRiskNumeric, loadInverted } = wr.breakdown
  const factors = { Sleep: sleepQualityScore, Stress: stressInverted, Recovery: recoveryNumeric, Heat: heatRiskNumeric, Load: loadInverted }
  const weakest = Object.entries(factors).reduce((a, b) => (b[1] < a[1] ? b : a))
  const summaryMap = {
    Sleep:    `Sleep was below baseline (${sleepHrs} hrs vs ${baselines?.typical_sleep_hours} typical).`,
    Stress:   "Physiological stress was elevated from today's activity.",
    Recovery: 'Recovery is partial after today\'s deployment.',
    Heat:     'Heat exposure during the day is factored in.',
    Load:     'Cumulative load from the past week is a factor.',
  }

  const dotColor = {
    'Green': 'bg-green-400', 'Light Green': 'bg-emerald-400',
    'Yellow': 'bg-amber-400', 'Red': 'bg-red-400',
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 flex items-start justify-between gap-8">
      <div className="flex flex-col gap-3">
        <CardTitle>Working Readiness Score</CardTitle>
        <span className={`text-8xl font-bold leading-none ${wrColor(wr.score)}`}>{wr.score}</span>
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${dotColor[wr.category]}`} />
          <span className="text-sm font-semibold text-zinc-300">{READINESS_LABEL[wr.category]}</span>
        </div>
        <span className="text-xs text-zinc-500 max-w-xs">{summaryMap[weakest[0]]}</span>
        {wr.safetyOverrideTriggered && (
          <span className="text-xs font-semibold text-red-400 bg-red-950 border border-red-800 rounded px-2 py-1 w-fit">
            Safety override active
          </span>
        )}
      </div>
      <div className="flex flex-col items-end gap-2 pt-1 shrink-0">
        <span className="text-xs text-zinc-600 tracking-wide">Overall readiness</span>
        <div className="w-48 h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${dotColor[wr.category]}`}
            style={{ width: `${wr.score}%` }}
          />
        </div>
        <span className="text-xs text-zinc-600">{wr.score} / 100</span>
      </div>
    </div>
  )
}

function RecoveryStatusCard({ rs }) {
  if (!rs) return null
  const STATUS_MAP = { Green: 100, Yellow: 60, Red: 20 }
  const mapped = STATUS_MAP[rs.status]
  const flagColor = { green: 'text-green-400', yellow: 'text-amber-400', red: 'text-red-400' }
  const flagStr = Object.entries(rs.flags)
    .map(([k, v]) => `${k.toUpperCase()}: ${v}`)
    .join(' | ')
  return (
    <CardShell>
      <CardTitle>Recovery Status</CardTitle>
      <span className={`text-5xl font-bold leading-none ${mappedStatusColor(mapped)}`}>{mapped}</span>
      <CardLabel>Status: {rs.status}</CardLabel>
      <CardContext>
        {Object.entries(rs.flags).map(([k, v], i) => (
          <span key={k}>
            {i > 0 && <span className="text-zinc-700"> | </span>}
            <span className={flagColor[v]}>{k.toUpperCase()}: {v}</span>
          </span>
        ))}
      </CardContext>
    </CardShell>
  )
}

function CumulativeLoadCard({ cl }) {
  if (!cl) return null
  const band =
    cl.score <= 30 ? 'Low load' :
    cl.score <= 60 ? 'Moderate load' :
    cl.score <= 85 ? 'High load' : 'Overloaded'
  const dominantLabels = { event: 'High-intensity events', sleepDeficit: 'Sleep deficit', consecutive: 'Consecutive load days', gap: 'Recovery gap' }
  const dominant = Object.entries(cl.contributors).reduce((a, b) => (b[1] > a[1] ? b : a))
  return (
    <CardShell>
      <CardTitle>Cumulative Load</CardTitle>
      <span className={`text-5xl font-bold leading-none ${loadColor(cl.score)}`}>{cl.score}</span>
      <CardLabel>{band}</CardLabel>
      <CardContext>Primary: {dominantLabels[dominant[0]] ?? dominant[0]} ({Math.round(dominant[1])})</CardContext>
    </CardShell>
  )
}

function SleepQualityCard({ sq, dayData }) {
  if (!sq) return null
  const band =
    sq.score >= 85 ? 'Optimal' :
    sq.score >= 70 ? 'Good' :
    sq.score >= 55 ? 'Mediocre' : 'Poor'
  const hrs = dayData?.daily_aggregates?.sleep?.total_sleep_hours
  const typical = dayData?.dog_profile?.personal_baselines?.typical_sleep_hours
  return (
    <CardShell>
      <CardTitle>Sleep Quality</CardTitle>
      <span className={`text-5xl font-bold leading-none ${sleepColor(sq.score)}`}>{sq.score}</span>
      <CardLabel>{band}</CardLabel>
      <CardContext>{hrs} hrs of {typical} typical</CardContext>
    </CardShell>
  )
}

function StressIndexCard({ si }) {
  if (!si) return null
  const band =
    si.score <= 25 ? 'Low' :
    si.score <= 50 ? 'Moderate' :
    si.score <= 75 ? 'High' : 'Severe'
  const dominantLabels = { hr: 'HR', hrv: 'HRV suppression', temperature: 'Temperature', hotZone: 'Hot zone' }
  const dominant = Object.entries(si.contributors).reduce((a, b) => (b[1] > a[1] ? b : a))
  return (
    <CardShell>
      <CardTitle>Stress Index</CardTitle>
      <span className={`text-5xl font-bold leading-none ${stressColor(si.score)}`}>{si.score}</span>
      <CardLabel>{band}</CardLabel>
      <CardContext>Primary: {dominantLabels[dominant[0]] ?? dominant[0]} ({Math.round(dominant[1])})</CardContext>
    </CardShell>
  )
}

function HeatRiskCard({ hr }) {
  if (!hr) return null
  const STATUS_MAP = { Green: 100, Yellow: 60, Red: 20 }
  const mapped = STATUS_MAP[hr.status]
  return (
    <CardShell>
      <CardTitle>Hydration & Heat Risk</CardTitle>
      <span className={`text-5xl font-bold leading-none ${mappedStatusColor(mapped)}`}>{mapped}</span>
      <CardLabel>Status: {hr.status}</CardLabel>
      <CardContext>Current: {hr.currentTemp}°F, RR {hr.currentRR}/min</CardContext>
    </CardShell>
  )
}

function PerformanceTrendCard({ pt, sevenDayAvg }) {
  if (!pt) return null
  const sign = pt.delta >= 0 ? '+' : ''
  const band =
    pt.trend === 'Improving'       ? 'Improving' :
    pt.trend === 'Stable'          ? 'Stable' :
    pt.trend === 'Below Average'   ? 'Below Average' : 'Significant Drop'
  return (
    <CardShell>
      <CardTitle>Performance Trend</CardTitle>
      <span className={`text-5xl font-bold leading-none ${trendColor(pt.delta)}`}>{sign}{pt.delta}</span>
      <CardLabel>{band}</CardLabel>
      <CardContext>vs 7-day avg of {sevenDayAvg}</CardContext>
    </CardShell>
  )
}

function AnomalyFlagCard({ ac }) {
  if (!ac) return null
  const total = ac.statisticalOutliers.length + ac.patternMismatches.length + ac.slowRecoveries.length
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-2">
      <CardTitle>Anomaly Flag</CardTitle>
      <span className={`text-5xl font-bold leading-none ${anomalyColor(total)}`}>{total}</span>
      <CardLabel>
        {total === 0 ? 'No candidates' : `${total} candidate${total > 1 ? 's' : ''} flagged`}
      </CardLabel>
      <CardContext>
        {ac.statisticalOutliers.length} statistical &nbsp;|&nbsp;
        {ac.patternMismatches.length} pattern mismatch &nbsp;|&nbsp;
        {ac.slowRecoveries.length} slow recovery
      </CardContext>
      <CardContext>AI classification pending</CardContext>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

function Dashboard({ dogProfile }) {
  const [selectedDay, setSelectedDay] = useState('tuesday')
  const [dayData, setDayData] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const data = loadDogDay(selectedDay)
    setDayData(data)
    setMetrics(computeAllMetrics(data))
    setLoading(false)
  }, [selectedDay])

  const displayName = dogProfile?.name || 'Unknown'
  const displayBreed = dogProfile?.breed || '--'
  const displayRole = dogProfile?.role || '--'
  const reportDate = dayData?.report_date
  const sevenDayAvg = dayData?.history_context?.last_7_days_readiness_avg

  return (
    <div className="min-h-screen w-full bg-zinc-950 flex flex-col">

      <header className="border-b border-zinc-800 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <span className="text-sm font-bold tracking-[0.15em] uppercase text-zinc-400">Hound</span>
          <div className="w-px h-4 bg-zinc-700" />
          <div className="flex items-center gap-3">
            <div className={`w-2.5 h-2.5 rounded-full ${dayData ? 'bg-amber-400' : 'bg-zinc-600'}`} />
            <span className="text-zinc-100 font-semibold">{displayName}</span>
            <span className="text-zinc-500 text-sm">{displayBreed}</span>
            <span className="text-zinc-600 text-sm">&bull;</span>
            <span className="text-zinc-500 text-sm">{displayRole}</span>
          </div>
        </div>
        <span className="text-xs text-zinc-500 tracking-wide">
          {dayData ? `Data: ${reportDate}` : 'No data loaded'}
        </span>
      </header>

      <div className="flex flex-1 min-h-0">
        <DaySidebar selectedDay={selectedDay} onSelectDay={setSelectedDay} />

        <main className="flex-1 overflow-y-auto px-8 py-8 flex flex-col gap-6 max-w-7xl w-full">
          {loading ? (
            <div className="flex items-center justify-center flex-1">
              <span className="text-zinc-600 text-sm tracking-wide">Loading...</span>
            </div>
          ) : (
            <>
              <WorkingReadinessCard wr={metrics?.workingReadiness} dayData={dayData} />

              <div className="grid grid-cols-3 gap-4">
                <RecoveryStatusCard rs={metrics?.recoveryStatus} />
                <CumulativeLoadCard cl={metrics?.cumulativeLoad} />
                <SleepQualityCard sq={metrics?.sleepQuality} dayData={dayData} />
                <StressIndexCard si={metrics?.stressIndex} />
                <HeatRiskCard hr={metrics?.heatRisk} />
                <PerformanceTrendCard pt={metrics?.performanceTrend} sevenDayAvg={sevenDayAvg} />
              </div>

              <AnomalyFlagCard ac={metrics?.anomalyCandidates} />

              <div className="border border-dashed border-zinc-800 rounded-xl p-8 flex items-center justify-center">
                <span className="text-sm text-zinc-700 tracking-wide">Timeline view coming in Phase 3</span>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

export default Dashboard
