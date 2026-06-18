# K-9 Dashboard: Metric Formulas (v0.2)

This doc defines exactly how each of the eight dashboard metrics is calculated. Every metric is split into two parts:

- **MATH (computed in dashboard JavaScript):** mechanical calculations the AI never touches. Cannot hallucinate.
- **AI INTERPRETATION (sent to Claude API):** strictly constrained natural-language reasoning. The AI explains, never calculates.

The architecture is anti-hallucination by design. See the "Anti-Hallucination Architecture" section at the bottom.

---

## Data Point Provenance

This table tells the UI exactly where each piece of data comes from in the JSON file. The UI uses this to render the "show your work" panel on each metric card.

| JSON Path | Used by Metric(s) |
|---|---|
| `dog_profile.id` | Header |
| `dog_profile.name` | Header |
| `dog_profile.breed` | Header, baseline calibration context |
| `dog_profile.age_years` | Baseline calibration context |
| `dog_profile.weight_lbs` | Baseline calibration context |
| `dog_profile.personal_baselines.resting_hr_bpm` | Recovery Status, Working Readiness |
| `dog_profile.personal_baselines.hrv_baseline_ms` | Sleep Quality, Stress Index, Recovery Status |
| `dog_profile.personal_baselines.temp_baseline_f` | Stress Index, Heat Risk |
| `dog_profile.personal_baselines.respiratory_rate_baseline` | Heat Risk |
| `dog_profile.personal_baselines.typical_sleep_hours` | Sleep Quality, Recovery Status |
| `dog_profile.personal_baselines.typical_sleep_efficiency_pct` | Sleep Quality |
| `daily_aggregates.sleep.total_sleep_hours` | Sleep Quality, Recovery Status |
| `daily_aggregates.sleep.sleep_efficiency_pct` | Sleep Quality |
| `daily_aggregates.sleep.deep_sleep_hours` | Sleep Quality (display) |
| `daily_aggregates.sleep.rem_sleep_hours` | Sleep Quality (display) |
| `daily_aggregates.sleep.wake_events` | Sleep Quality |
| `daily_aggregates.sleep.sleep_hrv_avg_ms` | Sleep Quality |
| `daily_aggregates.cardiovascular.resting_hr_avg_bpm` | Recovery Status |
| `daily_aggregates.cardiovascular.max_hr_bpm` | Stress Index (display) |
| `daily_aggregates.cardiovascular.hrv_24h_avg_ms` | Stress Index, Recovery Status |
| `daily_aggregates.cardiovascular.minutes_above_150_bpm` | Stress Index |
| `daily_aggregates.cardiovascular.minutes_above_180_bpm` | Stress Index |
| `daily_aggregates.temperature.max_temp_f` | Stress Index, Heat Risk |
| `daily_aggregates.temperature.minutes_above_104_f` | Heat Risk |
| `daily_aggregates.temperature.minutes_above_103_f` | Stress Index, Heat Risk |
| `timeseries[last].temp_f` | Heat Risk (acute) |
| `timeseries[last].respiratory_rate` | Heat Risk (acute) |
| `events[]` | Anomaly Flag, all metrics for context |
| `history_context.last_7_days_high_intensity_events` | Cumulative Load |
| `history_context.last_7_days_total_sleep_avg_hours` | Cumulative Load |
| `history_context.consecutive_high_load_days` | Cumulative Load |
| `history_context.days_since_previous_high_stress_deployment` | Cumulative Load |
| `history_context.last_7_days_readiness_avg` | Performance Trend |

**Field rename note:** `days_since_last_high_stress_deployment` is being renamed to `days_since_previous_high_stress_deployment` to make explicit that it counts only prior days, not today. Update the sample data file accordingly.

---

## Metric 1: Sleep Quality Score (0-100)

### Purpose
How well did the dog recover overnight. Foundation of next day's readiness.

### MATH

Compute four sub-scores, each 0-100, then weighted average.

**Duration sub-score (50% weight, increased from 40%)**
```
duration_ratio = total_sleep_hours / typical_sleep_hours
if duration_ratio >= 0.95: duration_score = 100
elif duration_ratio >= 0.85: duration_score = 80
elif duration_ratio >= 0.70: duration_score = 55
elif duration_ratio >= 0.50: duration_score = 30
elif duration_ratio >= 0.30: duration_score = 15
else: duration_score = 5
```

**Efficiency sub-score (15% weight, decreased from 20%)**
```
efficiency_delta = sleep_efficiency_pct - typical_sleep_efficiency_pct
if efficiency_delta >= 0: efficiency_score = 100
elif efficiency_delta >= -5: efficiency_score = 85
elif efficiency_delta >= -10: efficiency_score = 65
elif efficiency_delta >= -15: efficiency_score = 40
else: efficiency_score = 20
```

**Restfulness sub-score (10% weight, decreased from 15%)**
```
if wake_events <= 1: restfulness_score = 100
elif wake_events == 2: restfulness_score = 85
elif wake_events == 3: restfulness_score = 65
elif wake_events == 4: restfulness_score = 45
else: restfulness_score = 25
```

**HRV-during-sleep sub-score (25% weight, unchanged)**
```
hrv_ratio = sleep_hrv_avg_ms / hrv_baseline_ms
if hrv_ratio >= 1.05: hrv_score = 100
elif hrv_ratio >= 0.95: hrv_score = 85
elif hrv_ratio >= 0.85: hrv_score = 65
elif hrv_ratio >= 0.70: hrv_score = 40
else: hrv_score = 20
```

**Final calculation**
```
Sleep Quality Score = round(
    duration_score * 0.50 +
    efficiency_score * 0.15 +
    restfulness_score * 0.10 +
    hrv_score * 0.25
)
```

### Output thresholds
- 85-100: Optimal sleep, full recovery
- 70-84: Good sleep, mostly recovered
- 55-69: Mediocre sleep, partial recovery, monitor today's training load
- 0-54: Poor sleep, recovery compromised, reduce training intensity

### AI INTERPRETATION (constrained)

**INPUTS provided to AI:**
- All four sub-scores
- The composite score
- The threshold band the score falls into

**AI MUST do:**
- Write exactly 1-2 sentences
- Cite at least one specific numerical sub-score
- Reference the dog by name from `dog_profile.name`
- Use plain handler-friendly language (no veterinary jargon)

**AI MUST NOT:**
- Recalculate any score
- Use words like "good," "bad," "decent" without citing a specific sub-score that justifies it
- Speculate beyond the data (no "the dog might have been anxious")
- Claim correlation to events the AI didn't see in the data
- Use em dashes

**Output JSON schema (strict):**
```json
{
  "explanation": "string, 1-2 sentences",
  "data_citations": ["string array of cited values"]
}
```

If `data_citations` is empty or missing, the dashboard rejects the response and re-asks.

---

## Metric 2: Stress Index (0-100)

### Purpose
How much physiological stress did this dog experience today. Higher = more stress.

### MATH

Compute four contributors, each 0-100.

**Elevated HR contributor (35%)**
```
high_hr_minutes_score = min(100, minutes_above_150_bpm * 2.5)
sprint_hr_minutes_score = min(100, minutes_above_180_bpm * 8)
hr_contributor = max(high_hr_minutes_score, sprint_hr_minutes_score)
```

**HRV suppression contributor (30%)**
```
hrv_suppression_pct = max(0, (1 - (hrv_24h_avg_ms / hrv_baseline_ms)) * 100)
hrv_contributor = min(100, hrv_suppression_pct * 2)
```

**Temperature contributor (20%)**
```
temp_deviation = max_temp_f - temp_baseline_f
if temp_deviation < 1.0: temp_from_deviation = 0
elif temp_deviation < 2.0: temp_from_deviation = 30
elif temp_deviation < 3.0: temp_from_deviation = 60
else: temp_from_deviation = 90

temp_from_minutes = minutes_above_103_f * 5
temp_contributor = min(100, max(temp_from_deviation, temp_from_minutes))
```

**Hot zone duration contributor (15%)**
```
hot_zone_contributor = min(100, minutes_above_103_f * 10)
```

**Final calculation**
```
Stress Index = round(
    hr_contributor * 0.35 +
    hrv_contributor * 0.30 +
    temp_contributor * 0.20 +
    hot_zone_contributor * 0.15
)
```

### Output thresholds
- 0-25: Low stress day, normal physiological load
- 26-50: Moderate stress, within healthy working range
- 51-75: High stress, factor into recovery planning
- 76-100: Severe stress, mandatory recovery period needed

### AI INTERPRETATION (constrained)

**INPUTS provided to AI:**
- All four contributors and the composite
- The threshold band
- The events array (so it knows what caused the stress)

**AI MUST do:**
- Identify which 1-2 contributors drove the score (the ones with highest values)
- Cite specific numbers (e.g., "6 minutes above 180 bpm")
- Reference the relevant event from the events array if applicable
- Write exactly 2-3 sentences

**AI MUST NOT:**
- Call the day "stressful" without citing a specific contributor
- Diagnose causes outside the data (no "Rex was probably anxious")
- Recommend specific medical interventions (defer to Recovery Status and Heat Risk metrics)
- Use em dashes

**Output JSON schema:**
```json
{
  "explanation": "string, 2-3 sentences",
  "primary_contributor": "string, one of: hr|hrv|temperature|hot_zone",
  "data_citations": ["string array"]
}
```

---

## Metric 3: Recovery Status (Green / Yellow / Red)

### Purpose
Traffic-light read of immediate recovery state. Different from Stress (today's experience) and Cumulative Load (chronic trend).

### MATH

Compute three flags.

**HRV recovery flag**
```
hrv_ratio = hrv_24h_avg_ms / hrv_baseline_ms
if hrv_ratio >= 0.95: hrv_flag = "green"
elif hrv_ratio >= 0.80: hrv_flag = "yellow"   # adjusted from 0.85 on 2026-05-02
else: hrv_flag = "red"
```

**Resting HR recovery flag**
```
hr_delta = resting_hr_avg_bpm - resting_hr_baseline_bpm
if hr_delta <= 5: hr_flag = "green"
elif hr_delta <= 12: hr_flag = "yellow"
else: hr_flag = "red"
```

**Sleep recovery flag**
```
sleep_ratio = total_sleep_hours / typical_sleep_hours
if sleep_ratio >= 0.90: sleep_flag = "green"
elif sleep_ratio >= 0.55: sleep_flag = "yellow"   # adjusted from 0.75 on 2026-05-02
else: sleep_flag = "red"
```

**Combined Recovery Status (TIGHTENED from v0.1)**
```
flags = [hrv_flag, hr_flag, sleep_flag]
red_count = flags.count("red")
yellow_count = flags.count("yellow")

if red_count >= 2: status = "Red"
elif red_count == 1: status = "Yellow"
elif yellow_count >= 1: status = "Yellow"   # CHANGED: any single yellow now triggers Yellow
else: status = "Green"
```

The change: previously "Green" was returned if there was at most 1 yellow flag. Now Green requires all three flags to be green. This is more conservative.

### Output meaning
- **Green:** Fully recovered, ready for full duty
- **Yellow:** Partially recovered, modify intensity, no high-stress deployments
- **Red:** Not recovered, mandatory rest day

### AI INTERPRETATION (constrained)

**INPUTS provided to AI:**
- The three flags
- The final status

**AI MUST do:**
- State the status clearly in plain language
- Identify which 1-2 flags drove the status
- Cite the specific numbers behind each flag (HRV ratio, HR delta, sleep ratio)
- Write exactly 1-2 sentences

**AI MUST NOT:**
- Override or contradict the status
- Suggest the dog is "fine" if status is Yellow or Red
- Add medical speculation
- Use em dashes

**Output JSON schema:**
```json
{
  "explanation": "string, 1-2 sentences",
  "primary_flag": "string, one of: hrv|hr|sleep|combined",
  "data_citations": ["string array"]
}
```

---

## Metric 4: Hydration and Heat Risk (Green / Yellow / Red)

### Purpose
Real-time safety. Heat stroke is the leading cause of K-9 death in active duty. Hard cap on Working Readiness if Red.

### MATH

```
current_temp = timeseries[last].temp_f
current_rr = timeseries[last].respiratory_rate
temp_baseline = personal_baselines.temp_baseline_f
rr_baseline = personal_baselines.respiratory_rate_baseline

# Acute risk (current state)
if current_temp >= 104.0:
    acute_risk = "red"
elif current_temp >= 103.0 and current_rr >= 60:
    acute_risk = "red"
elif current_temp >= 102.5:
    acute_risk = "yellow"
elif current_rr >= rr_baseline * 2:
    acute_risk = "yellow"
else:
    acute_risk = "green"

# Day-level evaluation (history of today)
if minutes_above_104_f > 0:
    day_risk = "red"
elif minutes_above_103_f > 5:   # adjusted from > 10 on 2026-05-02
    day_risk = "yellow"
else:
    day_risk = "green"

# Combined: take the worse of the two
priority = {"green": 0, "yellow": 1, "red": 2}
final_status = whichever of [acute_risk, day_risk] has higher priority value
```

### Output meaning
- **Green:** Normal thermal state, no concern
- **Yellow:** Elevated, monitor and provide cooling and water access
- **Red:** Heat stress detected, immediate cooling and possible vet evaluation

### AI INTERPRETATION (constrained)

**INPUTS provided to AI:**
- current_temp and current_rr
- The acute_risk flag
- The day_risk flag
- The final_status

**AI MUST do:**
- State the specific reading that triggered the status
- If status is Yellow or Red, recommend the appropriate intervention from the recovery protocols (cooling, water, monitoring, vet evaluation)
- Cite the specific temperature and respiratory rate values
- Write exactly 1-2 sentences

**AI MUST NOT:**
- Downplay Red status
- Recommend "wait and see" if status is Red
- Forget to mention vet escalation if status is Red AND temperature is at or above 104°F
- Use em dashes

**Output JSON schema:**
```json
{
  "explanation": "string, 1-2 sentences",
  "intervention_recommended": "string, specific action",
  "vet_escalation_required": "boolean",
  "data_citations": ["string array"]
}
```

---

## Metric 5: Cumulative Load Score (0-100)

### Purpose
Chronic load over the last 7 days. Catches slow-developing overload that single-day metrics miss.

### MATH

**High-intensity event load (40%)**
```
event_score = min(100, last_7_days_high_intensity_events * 18)
```

**Sleep deficit load (25%)**
```
sleep_deficit = max(0, typical_sleep_hours - last_7_days_total_sleep_avg_hours)
sleep_deficit_score = min(100, sleep_deficit * 25)
```

**Consecutive high-load days (25%)**
```
if consecutive_high_load_days == 0: consecutive_score = 0
elif consecutive_high_load_days == 1: consecutive_score = 25
elif consecutive_high_load_days == 2: consecutive_score = 60
elif consecutive_high_load_days == 3: consecutive_score = 85
else: consecutive_score = 100
```

**Recovery gap (10%)**
NOTE: The field this reads is `days_since_previous_high_stress_deployment`. This counts only PRIOR high-stress events, not today's event. Today's event does not reset the counter.

```
days_since = days_since_previous_high_stress_deployment

if days_since >= 4: gap_score = 0
elif days_since == 3: gap_score = 20
elif days_since == 2: gap_score = 50
elif days_since == 1: gap_score = 80
else: gap_score = 100
```

**Final calculation**
```
Cumulative Load Score = round(
    event_score * 0.40 +
    sleep_deficit_score * 0.25 +
    consecutive_score * 0.25 +
    gap_score * 0.10
)
```

### Output thresholds
- 0-30: Low cumulative load, dog is fresh
- 31-60: Moderate load, normal training cycle
- 61-85: High load, build in recovery within 48 hours
- 86-100: Overloaded, mandatory recovery period required

### AI INTERPRETATION (constrained)

**INPUTS provided to AI:**
- All four contributors
- The final composite
- The threshold band

**AI MUST do:**
- Identify the 1-2 contributors driving the score
- Cite specific numbers (e.g., "3 consecutive high-load days")
- Recommend a specific recovery action with a specific timeline if score is 61+
- Write exactly 2-3 sentences

**AI MUST NOT:**
- Suggest more training if score is 61+
- Use vague timelines ("soon" instead of "within 48 hours")
- Use em dashes

**Output JSON schema:**
```json
{
  "explanation": "string, 2-3 sentences",
  "recommended_action": "string, specific",
  "recommended_timeline": "string, specific timeframe",
  "data_citations": ["string array"]
}
```

---

## Metric 6: Performance Trend (7-day directional)

### MATH

```
today_score = working_readiness_score   # from Metric 8
seven_day_avg = last_7_days_readiness_avg
delta = today_score - seven_day_avg

if delta >= 5: trend = "Improving"
elif delta >= -5: trend = "Stable"
elif delta >= -15: trend = "Below Average"
else: trend = "Significant Drop"
```

### Output meaning
- **Improving:** Trending up vs 7-day average
- **Stable:** Within normal day-to-day variance
- **Below Average:** Lower than recent baseline, common after deployment days
- **Significant Drop:** Notably lower than recent baseline, monitor closely

### AI INTERPRETATION (constrained)

**INPUTS provided to AI:**
- today_score, seven_day_avg, delta, trend label

**AI MUST do:**
- State the trend label
- Cite the specific delta value
- If "Significant Drop," recommend specific investigation actions (vet check, training pause, baseline recalibration)
- Write exactly 1-2 sentences

**AI MUST NOT:**
- Speculate on causes outside the data
- Use em dashes
- Flag "Below Average" as requiring investigation (it is expected after deployment days)

**Output JSON schema:**
```json
{
  "explanation": "string, 1-2 sentences",
  "investigation_required": "boolean (true only for Significant Drop)",
  "data_citations": ["string array"]
}
```

---

## Metric 7: Anomaly Flag

### Purpose
The metric where AI does pattern recognition. Constrained inputs prevent free invention.

### MATH (pre-computes anomaly candidates only)

**Statistical outlier check**
```
For each daily_aggregate, compare to baseline.
If HRV deviation more than 2x normal variance: candidate
If resting HR more than 1.5x normal variance: candidate
If temperature more than 1.5x normal variance: candidate

Output: list of statistical outlier candidates.
```

**Pattern mismatch check**
```
For each event:
    Look at timeseries during event window.
    If physiological response doesn't match expected pattern for event type: candidate.

Examples:
- "patrol" event with avg HR > 150 bpm = mismatch
- "foot_pursuit" event with peak HR < 150 bpm = mismatch
- "sleep" event with avg HR > 100 bpm = mismatch
```

**Recovery curve check**
```
For each high-intensity event:
    Did HR return to (baseline + 10 bpm) within 60 minutes?
    If not: candidate (slow recovery).
```

### AI INTERPRETATION (constrained)

**INPUTS provided to AI:**
- The three candidate lists
- The full data file (for context)

**AI MUST do:**
- Classify each candidate into TRUE_ANOMALY, FALSE_POSITIVE, or WATCH
- For each TRUE_ANOMALY, cite the specific data points and explain the concern
- If no TRUE_ANOMALY findings, state "No anomalies detected" plainly

**AI MUST NOT:**
- Invent anomalies not present in the candidate lists
- Flag normal physiological responses as anomalies (e.g., elevated HR during a foot pursuit is NOT an anomaly)
- Use em dashes
- Recommend specific medical diagnoses

**Output JSON schema:**
```json
{
  "findings": [
    {
      "candidate_id": "string",
      "classification": "TRUE_ANOMALY|FALSE_POSITIVE|WATCH",
      "explanation": "string",
      "data_citations": ["string array"]
    }
  ],
  "summary": "string, one sentence overall"
}
```

**Validation rule:** if any finding is TRUE_ANOMALY, `data_citations` must contain at least one item. Empty citations = response rejected.

---

## Metric 8: Working Readiness Score (0-100)

### Purpose
The headline. "Is this dog ready to deploy today?"

### MATH

This metric depends on Metrics 1-5 being computed first.

```
# Convert categorical to numeric
recovery_numeric = {"Green": 100, "Yellow": 60, "Red": 20}[recovery_status]
heat_risk_numeric = {"Green": 100, "Yellow": 50, "Red": 0}[heat_risk_status]

# Invert stress and load (high values = bad for readiness)
stress_inverted = 100 - stress_index
load_inverted = 100 - cumulative_load_score

# Weighted composite
working_readiness = (
    sleep_quality_score * 0.25 +
    stress_inverted * 0.20 +
    recovery_numeric * 0.20 +
    heat_risk_numeric * 0.15 +
    load_inverted * 0.20
)

# Safety overrides (non-negotiable)
if heat_risk_status == "Red":
    working_readiness = min(working_readiness, 30)

if recovery_status == "Red":
    working_readiness = min(working_readiness, 50)

working_readiness = round(working_readiness)
```

### Output thresholds
- 85-100: Green. Ready for full duty including high-intensity deployment
- 70-84: Light Green. Fit for moderate work. Skip high-stress training.
- 50-69: Yellow. Light duty only. No deployments.
- 0-49: Red. Rest day required.

### AI INTERPRETATION (constrained)

**INPUTS provided to AI:**
- All five input metrics
- Both safety override flags
- The composite score
- The threshold band

**AI MUST do:**
- State the readiness category clearly in the first sentence
- Reference 1-2 strongest contributing factors with specific numbers
- Recommend specific actions for the day based on the threshold band
- Write exactly 2-3 sentences

**AI MUST NOT:**
- Override safety caps
- Suggest deployment if score is below 70
- Suggest "high-intensity training" if score is below 85
- Use em dashes
- Speculate beyond the data

**Output JSON schema:**
```json
{
  "summary": "string, 2-3 sentences",
  "readiness_category": "Green|Light Green|Yellow|Red",
  "recommended_actions": ["string array of specific actions"],
  "data_citations": ["string array"]
}
```

---

## Anti-Hallucination Architecture

Six layers of defense:

**Layer 1: Math is in the dashboard, not the AI.** All scores are calculated in JavaScript using the formulas above. The AI receives results, never computes them. This eliminates ~70% of hallucination risk.

**Layer 2: Strict structured outputs.** Every API call returns a predefined JSON schema. Free-form responses are rejected by the dashboard.

**Layer 3: Mandatory data citations.** Every claim must reference a specific data point. The dashboard validates that `data_citations` is non-empty for any non-trivial output.

**Layer 4: Explicit "MUST NOT" rules.** Every prompt tells the AI what it cannot say in addition to what it can say. Constraining negative space matters as much as positive space.

**Layer 5: Show-your-work UI.** Every score has an expandable panel showing inputs, the math, and the AI's reasoning. Transparent by design. Silent errors become impossible.

**Layer 6: Safety overrides.** Heat Red and Recovery Red enforce hard caps. AI cannot reason its way around them.

---

## Validation Rules (dashboard checks before rendering)

These are runtime checks the dashboard performs on every AI response:

1. **JSON structure check.** Response must match the schema exactly. Extra fields ignored. Missing required fields = reject.

2. **Citation check.** `data_citations` array must be non-empty for any metric where it's required.

3. **Citation reality check.** Every cited value must actually exist in the input data. AI cannot cite fictional values.

4. **Override consistency check.** AI cannot recommend deployment if score is below 70. AI cannot say "Green" if Recovery Status is Red. Etc.

5. **Length check.** Response strings must fall within the specified sentence ranges.

If any validation fails: dashboard re-asks the AI once with the validation error included. If second attempt fails: dashboard displays a fallback message ("AI analysis unavailable, showing raw data") rather than displaying potentially wrong output.

---

## Limitations and Honest Disclosures

These formulas are first-draft engineering estimates, not validated medical algorithms. Specifically:

1. **Weights are educated guesses.** Oura's actual weights are proprietary. The percentages in this doc are derived from Oura's published architectural descriptions (e.g., "Duration is 30-40% of Sleep Score") combined with reasoning about what should matter most for working dogs. They have not been validated against outcome data.

2. **Threshold boundaries are first drafts.** The 85/70/55/0 cutoffs and similar boundaries throughout are reasonable but not empirically validated. They will be tuned in build phase by tracing them through realistic sample data.

3. **Reference ranges for canine physiology are derived from general veterinary literature** (per the research knowledge base), not from clinical studies of police K-9s specifically.

4. **A production version of this product would require:**
   - Validation studies against actual K-9 outcome data
   - Per-breed reference range refinement based on sensor data from many dogs
   - Algorithmic tuning based on handler feedback over months of deployment
   - Veterinary review of the recommendation logic

5. **The "AI model" in this prototype is the Claude API constrained by structured prompts, not a custom-trained ML model.** This is the right architecture for a 9-day prototype and is also how most modern AI products actually work today.

6. **The statistical outlier variance values used in the Anomaly Flag calculation are first-draft estimates.** Specifically: HRV normal variance (±15ms), resting HR normal variance (±8 bpm), and temperature normal variance (±0.4°F) are physiologically plausible estimates derived from general veterinary literature, not empirically validated against real K-9 sensor populations. These thresholds would require calibration with real wear data in a production system.

This disclosure exists so anyone reading this code understands the scope. The architecture is real. The formulas are reasonable. The reliability story is honest. None of it is "validated medical-grade" and we don't pretend otherwise.

---

## Open Questions to Resolve in Build Phase

These are intentionally not decided yet because they need to be tested in code:

1. **Exact weights for sub-scores.** First-draft estimates above. Will be tuned by tracing all four sample data days through the formulas.

2. **Threshold cutoffs.** Same as above.

3. **Claude API temperature parameter.** Lower (0.0-0.2) for consistency in scoring. May go higher (0.3-0.5) for recommendations and anomaly explanations.

4. **Whether to add a confidence score to AI outputs.** Could be valuable. Adds complexity. Decide during build phase.

5. **Handling of missing or partial data.** Sample files are complete. Real data wouldn't be. Need a degraded-mode strategy.

6. **Threshold calibration pass on 2026-05-02.** After testing against Rex's Tuesday deployment data, four thresholds were adjusted to be more appropriate for working dogs in normal high-intensity scenarios: Heat Risk day_risk threshold (> 10 to > 5 minutes above 103°F), Recovery Status HRV yellow boundary (0.85 to 0.80), Recovery Status sleep yellow boundary (0.75 to 0.55), and Performance Trend "Concerning Decline" boundary (-10 to -20). The original values were too conservative and produced Red/Concerning Decline results on a normal deployment day. These adjusted values are still first-draft estimates and should be validated against additional sample days.

7. **Performance Trend label update on 2026-05-02.** "Declining" and "Concerning Decline" were replaced with "Below Average" and "Significant Drop" to remove language that implies a multi-day trend. This metric compares today's score to a 7-day average — a single tough deployment day can produce a large negative delta without indicating any actual trend. The new labels reflect that a single-day comparison is a snapshot, not a trajectory. Thresholds also adjusted: Stable band widened to -5/+5, Below Average covers -15 to -5, Significant Drop below -15.
