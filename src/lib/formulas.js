/**
 * K-9 Dashboard Metric Formulas — v0.2
 * Implements exactly the spec in docs/formulas.md.
 * All math runs in the dashboard. The AI receives results only.
 */

// ---------------------------------------------------------------------------
// Statistical outlier variance constants — first-draft estimates.
// These are educated physiological estimates, not empirically validated.
// Would be tuned with real K-9 sensor data in production.
// HRV: ±15ms normal variance → flag if deviation > 2x (>30ms)
// Resting HR: ±8 bpm normal variance → flag if deviation > 1.5x (>12 bpm)
// Temperature: ±0.4°F normal variance → flag if deviation > 1.5x (>0.6°F)
// ---------------------------------------------------------------------------
const VARIANCE = {
  HRV_NORMAL_MS: 15,
  HR_NORMAL_BPM: 8,
  TEMP_NORMAL_F: 0.4,
}

// ---------------------------------------------------------------------------
// Metric 1: Sleep Quality Score (0-100)
// ---------------------------------------------------------------------------

/**
 * Calculates Sleep Quality Score from sleep aggregates and dog baselines.
 * @param {object} data - Full day JSON object
 * @returns {{ score: number, subScores: { duration: number, efficiency: number, restfulness: number, hrv: number } }}
 */
export function calculateSleepQuality(data) {
  const sleep = data.daily_aggregates.sleep
  const baselines = data.dog_profile.personal_baselines

  // Duration sub-score (50%)
  const durationRatio = sleep.total_sleep_hours / baselines.typical_sleep_hours
  let duration
  if (durationRatio >= 0.95) duration = 100
  else if (durationRatio >= 0.85) duration = 80
  else if (durationRatio >= 0.70) duration = 55
  else if (durationRatio >= 0.50) duration = 30
  else if (durationRatio >= 0.30) duration = 15
  else duration = 5

  // Efficiency sub-score (15%)
  const efficiencyDelta = sleep.sleep_efficiency_pct - baselines.typical_sleep_efficiency_pct
  let efficiency
  if (efficiencyDelta >= 0) efficiency = 100
  else if (efficiencyDelta >= -5) efficiency = 85
  else if (efficiencyDelta >= -10) efficiency = 65
  else if (efficiencyDelta >= -15) efficiency = 40
  else efficiency = 20

  // Restfulness sub-score (10%)
  const wakeEvents = sleep.wake_events
  let restfulness
  if (wakeEvents <= 1) restfulness = 100
  else if (wakeEvents === 2) restfulness = 85
  else if (wakeEvents === 3) restfulness = 65
  else if (wakeEvents === 4) restfulness = 45
  else restfulness = 25

  // HRV-during-sleep sub-score (25%)
  const hrvRatio = sleep.sleep_hrv_avg_ms / baselines.hrv_baseline_ms
  let hrv
  if (hrvRatio >= 1.05) hrv = 100
  else if (hrvRatio >= 0.95) hrv = 85
  else if (hrvRatio >= 0.85) hrv = 65
  else if (hrvRatio >= 0.70) hrv = 40
  else hrv = 20

  const score = Math.round(
    duration * 0.50 +
    efficiency * 0.15 +
    restfulness * 0.10 +
    hrv * 0.25
  )

  return { score, subScores: { duration, efficiency, restfulness, hrv } }
}

// ---------------------------------------------------------------------------
// Metric 2: Stress Index (0-100)
// ---------------------------------------------------------------------------

/**
 * Calculates Stress Index from cardiovascular and temperature aggregates.
 * Higher score = more physiological stress.
 * @param {object} data - Full day JSON object
 * @returns {{ score: number, contributors: { hr: number, hrv: number, temperature: number, hotZone: number } }}
 */
export function calculateStressIndex(data) {
  const cardio = data.daily_aggregates.cardiovascular
  const temp = data.daily_aggregates.temperature
  const baselines = data.dog_profile.personal_baselines

  // HR contributor (35%)
  const highHrScore = Math.min(100, cardio.minutes_above_150_bpm * 2.5)
  const sprintHrScore = Math.min(100, cardio.minutes_above_180_bpm * 8)
  const hr = Math.max(highHrScore, sprintHrScore)

  // HRV suppression contributor (30%)
  const hrvSuppressionPct = Math.max(0, (1 - (cardio.hrv_24h_avg_ms / baselines.hrv_baseline_ms)) * 100)
  const hrv = Math.min(100, hrvSuppressionPct * 2)

  // Temperature contributor (20%)
  const tempDeviation = temp.max_temp_f - baselines.temp_baseline_f
  let tempFromDeviation
  if (tempDeviation < 1.0) tempFromDeviation = 0
  else if (tempDeviation < 2.0) tempFromDeviation = 30
  else if (tempDeviation < 3.0) tempFromDeviation = 60
  else tempFromDeviation = 90

  const tempFromMinutes = temp.minutes_above_103_f * 5
  const temperature = Math.min(100, Math.max(tempFromDeviation, tempFromMinutes))

  // Hot zone contributor (15%)
  const hotZone = Math.min(100, temp.minutes_above_103_f * 10)

  const score = Math.round(
    hr * 0.35 +
    hrv * 0.30 +
    temperature * 0.20 +
    hotZone * 0.15
  )

  return { score, contributors: { hr, hrv, temperature, hotZone } }
}

// ---------------------------------------------------------------------------
// Metric 3: Recovery Status (Green / Yellow / Red)
// ---------------------------------------------------------------------------

/**
 * Calculates Recovery Status traffic-light from HRV, resting HR, and sleep.
 * Tightened logic: any single yellow flag triggers Yellow overall.
 * @param {object} data - Full day JSON object
 * @returns {{ status: string, flags: { hrv: string, hr: string, sleep: string } }}
 */
export function calculateRecoveryStatus(data) {
  const cardio = data.daily_aggregates.cardiovascular
  const sleep = data.daily_aggregates.sleep
  const baselines = data.dog_profile.personal_baselines

  // HRV flag
  const hrvRatio = cardio.hrv_24h_avg_ms / baselines.hrv_baseline_ms
  let hrvFlag
  if (hrvRatio >= 0.95) hrvFlag = 'green'
  else if (hrvRatio >= 0.80) hrvFlag = 'yellow'
  else hrvFlag = 'red'

  // Resting HR flag
  const hrDelta = cardio.resting_hr_avg_bpm - baselines.resting_hr_bpm
  let hrFlag
  if (hrDelta <= 5) hrFlag = 'green'
  else if (hrDelta <= 12) hrFlag = 'yellow'
  else hrFlag = 'red'

  // Sleep flag
  const sleepRatio = sleep.total_sleep_hours / baselines.typical_sleep_hours
  let sleepFlag
  if (sleepRatio >= 0.90) sleepFlag = 'green'
  else if (sleepRatio >= 0.55) sleepFlag = 'yellow'
  else sleepFlag = 'red'

  // Combined status — tightened: Green requires all three green
  const flags = [hrvFlag, hrFlag, sleepFlag]
  const redCount = flags.filter((f) => f === 'red').length
  const yellowCount = flags.filter((f) => f === 'yellow').length

  let status
  if (redCount >= 2) status = 'Red'
  else if (redCount === 1) status = 'Yellow'
  else if (yellowCount >= 1) status = 'Yellow'
  else status = 'Green'

  return { status, flags: { hrv: hrvFlag, hr: hrFlag, sleep: sleepFlag } }
}

// ---------------------------------------------------------------------------
// Metric 4: Hydration and Heat Risk (Green / Yellow / Red)
// ---------------------------------------------------------------------------

/**
 * Calculates Heat Risk from current timeseries readings and day-level temperature aggregates.
 * @param {object} data - Full day JSON object
 * @returns {{ status: string, acuteRisk: string, dayRisk: string, currentTemp: number, currentRR: number }}
 */
export function calculateHeatRisk(data) {
  const lastReading = data.timeseries[data.timeseries.length - 1]
  const currentTemp = lastReading.temp_f
  const currentRR = lastReading.respiratory_rate
  const baselines = data.dog_profile.personal_baselines
  const temp = data.daily_aggregates.temperature

  // Acute risk (current state)
  let acuteRisk
  if (currentTemp >= 104.0) {
    acuteRisk = 'red'
  } else if (currentTemp >= 103.0 && currentRR >= 60) {
    acuteRisk = 'red'
  } else if (currentTemp >= 102.5) {
    acuteRisk = 'yellow'
  } else if (currentRR >= baselines.respiratory_rate_baseline * 2) {
    acuteRisk = 'yellow'
  } else {
    acuteRisk = 'green'
  }

  // Day-level risk
  let dayRisk
  if (temp.minutes_above_104_f > 0) {
    dayRisk = 'red'
  } else if (temp.minutes_above_103_f > 5) {
    dayRisk = 'yellow'
  } else {
    dayRisk = 'green'
  }

  // Combined: take the worse
  const priority = { green: 0, yellow: 1, red: 2 }
  const status = priority[acuteRisk] >= priority[dayRisk] ? acuteRisk : dayRisk

  // Capitalize for consistency with other status values
  const statusCapitalized = status.charAt(0).toUpperCase() + status.slice(1)
  return {
    status: statusCapitalized,
    acuteRisk,
    dayRisk,
    currentTemp,
    currentRR,
  }
}

// ---------------------------------------------------------------------------
// Metric 5: Cumulative Load Score (0-100)
// ---------------------------------------------------------------------------

/**
 * Calculates Cumulative Load Score from 7-day history context.
 * @param {object} data - Full day JSON object
 * @returns {{ score: number, contributors: { event: number, sleepDeficit: number, consecutive: number, gap: number } }}
 */
export function calculateCumulativeLoad(data) {
  const history = data.history_context
  const baselines = data.dog_profile.personal_baselines

  // High-intensity event load (40%)
  const event = Math.min(100, history.last_7_days_high_intensity_events * 18)

  // Sleep deficit load (25%)
  const sleepDeficitHours = Math.max(
    0,
    baselines.typical_sleep_hours - history.last_7_days_total_sleep_avg_hours
  )
  const sleepDeficit = Math.min(100, sleepDeficitHours * 25)

  // Consecutive high-load days (25%)
  const consecutiveDays = history.consecutive_high_load_days
  let consecutive
  if (consecutiveDays === 0) consecutive = 0
  else if (consecutiveDays === 1) consecutive = 25
  else if (consecutiveDays === 2) consecutive = 60
  else if (consecutiveDays === 3) consecutive = 85
  else consecutive = 100

  // Recovery gap (10%) — reads days_since_PREVIOUS, not today's event
  const daysSince = history.days_since_previous_high_stress_deployment
  let gap
  if (daysSince >= 4) gap = 0
  else if (daysSince === 3) gap = 20
  else if (daysSince === 2) gap = 50
  else if (daysSince === 1) gap = 80
  else gap = 100

  const score = Math.round(
    event * 0.40 +
    sleepDeficit * 0.25 +
    consecutive * 0.25 +
    gap * 0.10
  )

  return { score, contributors: { event, sleepDeficit, consecutive, gap } }
}

// ---------------------------------------------------------------------------
// Metric 6: Performance Trend
// ---------------------------------------------------------------------------

/**
 * Calculates Performance Trend by comparing today's Working Readiness to 7-day average.
 * @param {number} todayReadiness - Working Readiness Score for today
 * @param {number} sevenDayAvg - last_7_days_readiness_avg from history_context
 * @returns {{ trend: string, delta: number }}
 */
export function calculatePerformanceTrend(todayReadiness, sevenDayAvg) {
  const delta = todayReadiness - sevenDayAvg

  let trend
  if (delta >= 5) trend = 'Improving'
  else if (delta >= -5) trend = 'Stable'
  else if (delta >= -15) trend = 'Below Average'
  else trend = 'Significant Drop'

  return { trend, delta }
}

// ---------------------------------------------------------------------------
// Metric 7: Anomaly Candidates
// ---------------------------------------------------------------------------

/**
 * Pre-computes anomaly candidates for AI classification.
 * Does NOT classify — returns candidate lists only.
 * @param {object} data - Full day JSON object
 * @returns {{ statisticalOutliers: object[], patternMismatches: object[], slowRecoveries: object[] }}
 */
export function calculateAnomalyCandidates(data) {
  const cardio = data.daily_aggregates.cardiovascular
  const temp = data.daily_aggregates.temperature
  const baselines = data.dog_profile.personal_baselines
  const timeseries = data.timeseries
  const events = data.events

  // --- Statistical outlier check ---
  const statisticalOutliers = []

  const hrvDeviation = Math.abs(cardio.hrv_24h_avg_ms - baselines.hrv_baseline_ms)
  if (hrvDeviation > VARIANCE.HRV_NORMAL_MS * 2) {
    statisticalOutliers.push({
      id: 'stat_hrv',
      metric: 'hrv_24h_avg_ms',
      observed: cardio.hrv_24h_avg_ms,
      baseline: baselines.hrv_baseline_ms,
      deviation: hrvDeviation,
      threshold: VARIANCE.HRV_NORMAL_MS * 2,
    })
  }

  const hrDeviation = Math.abs(cardio.resting_hr_avg_bpm - baselines.resting_hr_bpm)
  if (hrDeviation > VARIANCE.HR_NORMAL_BPM * 1.5) {
    statisticalOutliers.push({
      id: 'stat_resting_hr',
      metric: 'resting_hr_avg_bpm',
      observed: cardio.resting_hr_avg_bpm,
      baseline: baselines.resting_hr_bpm,
      deviation: hrDeviation,
      threshold: VARIANCE.HR_NORMAL_BPM * 1.5,
    })
  }

  const tempDeviation = Math.abs(temp.temp_deviation_avg_f)
  if (tempDeviation > VARIANCE.TEMP_NORMAL_F * 1.5) {
    statisticalOutliers.push({
      id: 'stat_temp',
      metric: 'temp_deviation_avg_f',
      observed: temp.temp_deviation_avg_f,
      baseline: baselines.temp_baseline_f,
      deviation: tempDeviation,
      threshold: VARIANCE.TEMP_NORMAL_F * 1.5,
    })
  }

  // --- Pattern mismatch check ---
  const patternMismatches = []

  // Expected HR patterns per event type
  const EXPECTED_PATTERNS = {
    patrol:       { avgHrMax: 150, label: 'patrol avg HR > 150 bpm' },
    sleep:        { avgHrMax: 100, label: 'sleep avg HR > 100 bpm' },
    foot_pursuit: { peakHrMin: 150, label: 'foot_pursuit peak HR < 150 bpm' },
  }

  for (const event of events) {
    const pattern = EXPECTED_PATTERNS[event.type]
    if (!pattern) continue

    // Get timeseries readings during this event's window
    const eventStart = new Date(event.start).getTime()
    const eventEnd = new Date(event.end).getTime()
    const eventReadings = timeseries.filter((r) => {
      const t = new Date(r.timestamp).getTime()
      return t >= eventStart && t <= eventEnd
    })

    if (eventReadings.length === 0) continue

    if (pattern.avgHrMax !== undefined) {
      const avgHr = eventReadings.reduce((sum, r) => sum + r.hr_bpm, 0) / eventReadings.length
      if (avgHr > pattern.avgHrMax) {
        patternMismatches.push({
          id: `mismatch_${event.event_id}`,
          eventId: event.event_id,
          eventType: event.type,
          issue: pattern.label,
          observedAvgHr: Math.round(avgHr),
          threshold: pattern.avgHrMax,
        })
      }
    }

    if (pattern.peakHrMin !== undefined) {
      const peakHr = Math.max(...eventReadings.map((r) => r.hr_bpm))
      if (peakHr < pattern.peakHrMin) {
        patternMismatches.push({
          id: `mismatch_${event.event_id}`,
          eventId: event.event_id,
          eventType: event.type,
          issue: pattern.label,
          observedPeakHr: peakHr,
          threshold: pattern.peakHrMin,
        })
      }
    }
  }

  // --- Recovery curve check ---
  const slowRecoveries = []
  const HIGH_INTENSITY_TYPES = ['foot_pursuit', 'detection_search']
  const recoveryTargetBpm = baselines.resting_hr_bpm + 10

  for (const event of events) {
    if (!HIGH_INTENSITY_TYPES.includes(event.type)) continue

    const eventEnd = new Date(event.end).getTime()
    const sixtyMinutesLater = eventEnd + 60 * 60 * 1000

    // Get timeseries readings in the 60 min window after event end
    const recoveryReadings = timeseries.filter((r) => {
      const t = new Date(r.timestamp).getTime()
      return t > eventEnd && t <= sixtyMinutesLater
    })

    if (recoveryReadings.length === 0) continue

    // Check if HR came back down to baseline + 10 within the window
    const recovered = recoveryReadings.some((r) => r.hr_bpm <= recoveryTargetBpm)
    if (!recovered) {
      const lowestHr = Math.min(...recoveryReadings.map((r) => r.hr_bpm))
      slowRecoveries.push({
        id: `slow_recovery_${event.event_id}`,
        eventId: event.event_id,
        eventType: event.type,
        recoveryTargetBpm,
        lowestHrInWindow: lowestHr,
        windowMinutes: 60,
      })
    }
  }

  return { statisticalOutliers, patternMismatches, slowRecoveries }
}

// ---------------------------------------------------------------------------
// Metric 8: Working Readiness Score (0-100)
// ---------------------------------------------------------------------------

/**
 * Calculates Working Readiness Score from the five pre-computed base metrics.
 * Applies safety overrides: Heat Red caps at 30, Recovery Red caps at 50.
 * @param {object} data - Full day JSON object (not used in math, held for future use)
 * @param {{ sleepQualityScore: number, stressIndex: number, recoveryStatus: string, heatRiskStatus: string, cumulativeLoadScore: number }} dependencies
 * @returns {{ score: number, category: string, breakdown: object, safetyOverrideTriggered: boolean }}
 */
export function calculateWorkingReadiness(data, dependencies) {
  const { sleepQualityScore, stressIndex, recoveryStatus, heatRiskStatus, cumulativeLoadScore } =
    dependencies

  const recoveryNumeric = { Green: 100, Yellow: 60, Red: 20 }[recoveryStatus]
  const heatRiskNumeric = { Green: 100, Yellow: 50, Red: 0 }[heatRiskStatus]

  const stressInverted = 100 - stressIndex
  const loadInverted = 100 - cumulativeLoadScore

  let score =
    sleepQualityScore * 0.25 +
    stressInverted * 0.20 +
    recoveryNumeric * 0.20 +
    heatRiskNumeric * 0.15 +
    loadInverted * 0.20

  let safetyOverrideTriggered = false

  if (heatRiskStatus === 'Red') {
    score = Math.min(score, 30)
    safetyOverrideTriggered = true
  }
  if (recoveryStatus === 'Red') {
    score = Math.min(score, 50)
    safetyOverrideTriggered = true
  }

  score = Math.round(score)

  let category
  if (score >= 85) category = 'Green'
  else if (score >= 70) category = 'Light Green'
  else if (score >= 50) category = 'Yellow'
  else category = 'Red'

  return {
    score,
    category,
    breakdown: {
      sleepQualityScore,
      stressInverted,
      recoveryNumeric,
      heatRiskNumeric,
      loadInverted,
    },
    safetyOverrideTriggered,
  }
}

// ---------------------------------------------------------------------------
// Master function
// ---------------------------------------------------------------------------

/**
 * Runs all 8 metrics in correct dependency order and returns a complete result object.
 * @param {object} data - Full day JSON object
 * @returns {object} All metric results
 */
export function computeAllMetrics(data) {
  // Base metrics — no dependencies on each other
  const sleepQuality = calculateSleepQuality(data)
  const stressIndex = calculateStressIndex(data)
  const recoveryStatus = calculateRecoveryStatus(data)
  const heatRisk = calculateHeatRisk(data)
  const cumulativeLoad = calculateCumulativeLoad(data)
  const anomalyCandidates = calculateAnomalyCandidates(data)

  // Working Readiness depends on all five base metrics
  const workingReadiness = calculateWorkingReadiness(data, {
    sleepQualityScore: sleepQuality.score,
    stressIndex: stressIndex.score,
    recoveryStatus: recoveryStatus.status,
    heatRiskStatus: heatRisk.status,
    cumulativeLoadScore: cumulativeLoad.score,
  })

  // Performance Trend depends on Working Readiness
  const sevenDayAvg = data.history_context.last_7_days_readiness_avg
  const performanceTrend = calculatePerformanceTrend(workingReadiness.score, sevenDayAvg)

  return {
    sleepQuality,
    stressIndex,
    recoveryStatus,
    heatRisk,
    cumulativeLoad,
    anomalyCandidates,
    workingReadiness,
    performanceTrend,
  }
}
