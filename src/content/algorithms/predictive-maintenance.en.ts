import type { PlanetContent } from '../types'

// Illustrative degradation curves: wear(t) = (e^{b t} − 1) / (e^{b T} − 1) for three failure days.
const wearCurve = (T: number, rate: number) => Array.from({ length: 25 }, (_, k) => {
  const t = (k / 24) * T
  return [k, Number((((Math.exp((rate * t) / T) - 1) / (Math.exp(rate) - 1)) * 100).toFixed(1))] as [number, number]
})
// Expected cost per operating day R(k) for a normal RUL estimate (μ = 30 d, σ = 4 d) with C_pm = 45k, C_fail = 380k.
const costCurve = Array.from({ length: 25 }, (_, i) => {
  const k = 10 + i * 2
  const cdf = (x: number) => 0.5 * (1 + Math.tanh(0.7978845608 * (x + 0.044715 * x * x * x)))
  const z = (k - 30) / 4
  const p = cdf(z)
  let surv = 0
  for (let t = 0; t < k; t++) surv += 1 - cdf((t - 30) / 4)
  const cost = (45000 * (1 - p) + 380000 * p) / (surv + 0.5 * (1 - p) + 4 * p)
  return [k, Number((cost / 1000).toFixed(2))] as [number, number]
})
// Precision/recall trade-off as the anomaly threshold rises (illustrative).
const prCurve = [[2.5, 0.58, 0.99], [3.5, 0.84, 0.98], [4.5, 0.93, 0.95], [5.5, 0.97, 0.9], [6.5, 0.98, 0.84]]

const content: PlanetContent = {
  id: 'predictive-maintenance',
  language: 'en',
  title: 'Predictive Maintenance Intelligence',
  subtitle: 'From sensor telemetry to health indices, remaining useful life and cost-optimal maintenance decisions.',
  intro: 'Unplanned failure of a pump, motor or compressor is one of the most expensive events in industry. Predictive maintenance uses sensor telemetry — vibration, temperature, current, pressure — to detect wear while the machine is still running, estimate how many days of useful life remain, and schedule maintenance at the point that minimises expected cost. This planet builds the complete pipeline on four simulated centrifugal pumps: load-compensated health indexing, robust anomaly detection with precision and recall measured against hidden ground truth, remaining-useful-life (RUL) estimation from an exponential wear trend with an uncertainty interval, and an age-replacement decision that chooses the intervention day from an expected-cost-per-operating-day criterion.',
  chapters: [
    { id: 'problem', title: 'Why machines fail and why timing matters', kind: 'fundamentals', blocks: [
      { t: 'p', text: 'Rotating equipment rarely fails without warning. Bearings wear, seals degrade, fouling builds up and vibration rises over weeks or months. Maintenance strategies differ in when they intervene: reactive maintenance waits for failure, preventive maintenance replaces parts on a fixed calendar regardless of condition, and predictive maintenance estimates the actual health of each unit and acts on that estimate.' },
      { t: 'list', items: [
        'Reactive: cheapest while nothing fails, most expensive when something does — unplanned downtime, secondary damage and emergency procurement.',
        'Preventive: predictable, but replaces healthy parts and still misses failures between intervals.',
        'Predictive: uses condition data to detect degradation early, estimates remaining useful life (RUL), and schedules work when the expected cost is lowest.',
      ] },
      { t: 'p', text: 'The engineering question is not only "is this machine healthy?" but "how many days of life remain, how sure are we, and what is the cheapest day to act given the cost of failure and the cost of maintenance?" The laboratory answers all three with a deterministic simulation of four pumps.' },
      { t: 'note', kind: 'info', title: 'About the simulation', text: 'Each pump has a hidden wear trajectory that accelerates exponentially and reaches its failure level on a hidden day. Four daily sensors are generated from that trajectory plus a weekly load cycle and noise. The laboratory never sees the hidden wear or failure day: it must infer condition, RUL and the best maintenance day from the sensor readings alone. The hidden values are kept only to score the estimator honestly.' },
    ] },

    { id: 'condition', title: 'Sensors, load compensation and the health index', kind: 'concepts', blocks: [
      { t: 'p', text: 'Four sensors are monitored: vibration RMS (mm/s), bearing temperature (°C), motor current (A) and discharge pressure (bar). They measure different physical quantities in different units, and each has a healthy baseline $b_k$ and an engineering scale $s_k$ that represents a meaningful deviation. Pressure falls as a pump wears, so its sign is flipped: after transformation, every deviation is "positive means worse".' },
      { t: 'eq', tex: 'd_k(t) = \\text{dir}_k \\cdot \\frac{x_k(t) - \\text{expected}_k(\\text{load}_t)}{s_k}, \\qquad \\text{dir}_{\\text{pressure}} = -1, \\quad \\text{dir}_{k} = +1 \\text{ otherwise}' },
      { t: 'p', text: 'Machines do not run at constant load. A weekly load cycle moves every sensor up and down, and without compensation a busy week looks like degradation. The expected reading is therefore computed for the measured load before the deviation is taken; the laboratory exposes the load-normalisation control from 0 (raw readings) to 1 (full load compensation).' },
      { t: 'p', text: 'The degradation index combines the positive deviations with weights that sum to one, and the health index rescales it so that 100 is as-new and 0 is the failure threshold $D_{\\text{fail}}$:' },
      { t: 'eq', tex: 'D(t) = \\sum_{k} w_k \\max\\big(0, d_k(t)\\big), \\qquad HI(t) = 100 \\cdot \\left(1 - \\frac{D(t)}{D_{\\text{fail}}}\\right)' },
      { t: 'table', caption: 'Sensors, baselines, engineering scales and weights', head: ['Sensor', 'Baseline', 'Scale s_k', 'Direction', 'Weight w_k'], rows: [
        ['Vibration RMS', '2.10 mm/s', '0.55 mm/s', 'higher is worse', '0.40'],
        ['Bearing temperature', '61.5 °C', '3.2 °C', 'higher is worse', '0.30'],
        ['Motor current', '18.4 A', '0.55 A', 'higher is worse', '0.20'],
        ['Discharge pressure', '4.35 bar', '0.09 bar', 'lower is worse', '0.10'],
      ] },
      { t: 'chart', chart: { title: 'Exponential wear trajectories for three failure days', xLabel: 'Time (arbitrary units; each curve ends at its failure day)', yLabel: 'Wear (% of failure wear)', caption: 'Wear accelerates: the same process looks slow for most of the life and then rises steeply, which is why a linear extrapolation of raw degradation overestimates remaining life.', series: [
        { name: 'Failure day 128', pts: wearCurve(128, 3.6), kind: 'line' },
        { name: 'Failure day 158', pts: wearCurve(158, 3.4), kind: 'line' },
        { name: 'Failure day 196', pts: wearCurve(196, 3.2), kind: 'line' },
      ], xMin: 0, xMax: 24, yMin: 0, yMax: 100 } },
      { t: 'p', text: 'Because wear accelerates, the degradation index is not linear in time; it grows roughly exponentially. That single observation motivates the RUL model in the next chapter.' },
    ] },

    { id: 'rul', title: 'Remaining useful life from a log-linear trend', kind: 'math', blocks: [
      { t: 'p', text: 'If degradation grows exponentially, $D(t) \\approx D_0 e^{b t}$, then its logarithm is linear in time. The laboratory fits a straight line to $\\ln D(t)$ over a trailing window of $W$ days by ordinary least squares:' },
      { t: 'eq', tex: '\\ln D(t) = a + b\\,t + e_t, \\qquad \\hat{b} = \\frac{\\sum_{i}(t_i - \\bar{t})(z_i - \\bar{z})}{\\sum_i (t_i - \\bar{t})^2}, \\qquad z_i = \\ln D(t_i)' },
      { t: 'p', text: 'The remaining useful life is the time until the fitted curve reaches the failure threshold $D_{\\text{fail}}$. Solving $a + b\\,t = \\ln D_{\\text{fail}}$ gives the estimate and, from the slope standard error, an approximate standard deviation:' },
      { t: 'eq', tex: '\\widehat{\\text{RUL}} = \\frac{\\ln(D_{\\text{fail}} / D_{\\text{now}})}{\\hat{b}}, \\qquad \\sigma_{\\text{RUL}} \\approx \\frac{\\widehat{\\text{RUL}} \\cdot \\sigma_{\\hat{b}}}{\\hat{b}}, \\qquad \\sigma_{\\hat{b}} = \\sqrt{\\frac{\\sum_i e_i^2 / (n-2)}{\\sum_i (t_i - \\bar{t})^2}}' },
      { t: 'p', text: 'An 80% interval is $\\widehat{\\text{RUL}} \\pm 1.2816\\,\\sigma_{\\text{RUL}}$ (truncated at zero). The goodness of fit $R^2$ guards against over-claiming: a flat or noisy window ($R^2 \\le 0.5$) is reported as "no trend" rather than a countdown. In the simulation, a healthy pump with $R^2 = 0.03$ is correctly left on routine monitoring, while a degrading pump with $R^2 = 0.79$ gets a usable estimate.' },
      { t: 'example', title: 'Estimating RUL from a fitted log-linear trend', problem: 'A pump has current degradation index D = 0.51, failure threshold D_fail = 1.00, and the fitted log-linear slope is b = 0.0231 per day with slope standard error 0.0024.', given: ['D_now = 0.51', 'D_fail = 1.00', 'b = 0.0231 / day, σ_b = 0.0024'], formula: 'RUL = ln(D_fail / D_now) / b,  σ_RUL ≈ RUL · σ_b / b', steps: ['ln(1.00 / 0.51) = ln(1.961) = 0.673.', 'RUL = 0.673 / 0.0231 = 29.1 days.', 'σ_RUL = 29.1 × 0.0024 / 0.0231 = 3.02 days.', '80% interval: 29.1 ± 1.2816 × 3.02 = [25.2, 33.0] days.'], answer: 'RUL ≈ 29.1 days, 80% interval 25–33 days.', interpretation: 'The unit is expected to cross the failure threshold in about four weeks, and even the optimistic end of the interval is only 33 days away — time to order parts and plan a planned stop.' },
      { t: 'note', kind: 'warn', title: 'Log of noisy data', text: 'Very small degradation values make the logarithm unstable, so the laboratory floors D at 0.02 before taking logs. This biases early-life estimates; it is one reason a minimum R² and a minimum window length are required before a trend is trusted.' },
    ] },

    { id: 'decision', title: 'Choosing the maintenance day by expected cost', kind: 'advanced', blocks: [
      { t: 'p', text: 'A RUL estimate is only useful if it changes a decision. The laboratory uses the classic age-replacement policy: choose an intervention day $k$ (operating days from today). If the unit survives to $k$, maintenance costs $C_{\\text{pm}}$ and takes $d_{\\text{pm}}$ downtime days. If it fails first, the cost is $C_{\\text{fail}}$ and the downtime is $d_{\\text{fail}}$ days. The objective is expected cost per operating day, which balances the two errors: intervening too late pays for failures, intervening too early pays for maintenance too often.' },
      { t: 'eq', tex: 'R(k) = \\frac{C_{\\text{pm}}\\,P(\\text{RUL} \\ge k) + C_{\\text{fail}}\\,P(\\text{RUL} < k)}{\\mathbb{E}[\\min(\\text{RUL}, k)] + d_{\\text{pm}}\\,P(\\text{RUL} \\ge k) + d_{\\text{fail}}\\,P(\\text{RUL} < k)}, \\qquad k^* = \\arg\\min_{k} R(k)' },
      { t: 'p', text: 'The failure probability uses the RUL distribution, modelled as normal with mean $\\widehat{\\text{RUL}}$ and standard deviation $\\sigma_{\\text{RUL}}$: $P(\\text{RUL} < k) = \\Phi\\big((k - \\widehat{\\text{RUL}})/\\sigma_{\\text{RUL}}\\big)$. The expected operating time is $\\mathbb{E}[\\min(\\text{RUL}, k)] = \\sum_{t=0}^{k-1} P(\\text{RUL} > t)$.' },
      { t: 'chart', chart: { title: 'Expected cost per operating day against the intervention day', xLabel: 'Intervention day k', yLabel: 'Expected cost per operating day (thousand PKR)', caption: 'Illustrative curve for RUL = 30 days (σ = 4), preventive cost 45k, failure cost 380k. The minimum near day 24–26 is the optimal maintenance day: earlier wastes remaining life, later risks an expensive failure.', series: [
        { name: 'R(k)', pts: costCurve, kind: 'line' },
      ], xMin: 10, xMax: 58, yMin: 0, yMax: 40 } },
      { t: 'p', text: 'Three properties follow directly from the formula and can be verified in the laboratory. First, a higher failure cost pushes $k^*$ earlier, while a higher preventive cost pushes it later. Second, more uncertain RUL (larger $\\sigma_{\\text{RUL}}$ from noisier data) raises the failure probability for every $k$ below the mean and shifts the optimum earlier. Third, the optimal expected cost per day is compared with running to failure, $C_{\\text{fail}} / (\\widehat{\\text{RUL}} + d_{\\text{fail}})$, to report the percentage saving.' },
      { t: 'example', title: 'Comparing two maintenance days', problem: 'RUL is estimated at 29 days with σ = 3 days. Preventive cost is Rs 45,000 with 0.5 day downtime; failure cost is Rs 380,000 with 4 days downtime. Compare maintaining on day 29 with maintaining on day 22.', given: ['μ = 29 d, σ = 3 d', 'C_pm = 45,000, d_pm = 0.5 d', 'C_fail = 380,000, d_fail = 4 d'], formula: 'R(k) = [C_pm(1 − p) + C_fail·p] / [E[min(RUL,k)] + 0.5(1 − p) + 4p],  p = Φ((k − μ)/σ)', steps: ['At k = 29: p = Φ(0) = 0.50; expected cost = 0.5×45,000 + 0.5×380,000 = 212,500. E[min(RUL,29)] ≈ 27.7 days; expected days ≈ 27.7 + 0.25 + 2.0 = 29.95; R(29) ≈ 7,095 per day.', 'At k = 22: p = Φ(−7/3) = Φ(−2.33) = 0.010; expected cost = 45,000×0.99 + 380,000×0.01 = 48,350. E[min(RUL,22)] ≈ 21.98; expected days ≈ 21.98 + 0.495 + 0.04 = 22.52; R(22) ≈ 2,147 per day.', 'Running to failure: 380,000 / (29 + 4) = 11,515 per day.'], answer: 'Day 22 costs about 2,147 per operating day versus 7,095 on day 29 and 11,515 for run-to-failure.', interpretation: 'Waiting until the mean RUL has a 50% chance of paying the failure cost; acting a week earlier removes most of that risk at the price of one week of remaining life.' },
    ] },

    { id: 'anomaly', title: 'Anomaly detection without labels', kind: 'applications', blocks: [
      { t: 'p', text: 'Before a trend can be fitted, the system needs an alarm that something has changed. Labels ("this day was degraded") are rarely available, so the laboratory uses a robust, unsupervised z-score: it compares the current degradation index with the median and median absolute deviation (MAD) of a healthy reference window — the first 21 days of the record.' },
      { t: 'eq', tex: 'z(t) = \\frac{D(t) - \\operatorname{median}(D_{\\text{ref}})}{1.4826 \\cdot \\operatorname{MAD}(D_{\\text{ref}})}, \\qquad \\text{alert if } z(t) > z_{\\text{th}}' },
      { t: 'p', text: 'The factor 1.4826 makes the MAD a consistent estimator of the standard deviation for normal data, and using median and MAD instead of mean and standard deviation keeps the reference robust to a few noisy readings. The threshold $z_{\\text{th}}$ is a dial: lower values alert earlier but produce more false alarms.' },
      { t: 'chart', chart: { title: 'Precision–recall trade-off of the anomaly threshold (illustrative)', xLabel: 'Alert threshold z', yLabel: 'Score', caption: 'Raising the threshold raises precision (fewer false alarms) but lowers recall (more degraded days missed). The laboratory measures both against the hidden wear state and shows the full table.', series: [
        { name: 'Precision', pts: prCurve.map(r => [r[0], r[1]] as [number, number]), kind: 'line' },
        { name: 'Recall', pts: prCurve.map(r => [r[0], r[2]] as [number, number]), kind: 'line' },
      ], xMin: 2.5, xMax: 6.5, yMin: 0.5, yMax: 1 } },
      { t: 'p', text: 'In the simulation the hidden wear state defines the ground truth: a day counts as degraded once wear exceeds 12% of the failure wear. The lab reports precision, recall and F1 for the current threshold, and a small table across thresholds so the learner can see the trade-off directly. On the cooling pump the default threshold flags 58 days, of which 49 are truly degraded (precision 84%) and catches 49 of the 50 degraded days (recall 98%).' },
      { t: 'table', caption: 'Typical anomaly-detection results across the four pumps at z > 3.5', head: ['Pump', 'Flagged days', 'Precision', 'Recall', 'Health index today', 'Estimated RUL'], rows: [
        ['P-101 Feed', '7', '— (no degraded days)', '—', '93', 'No trend'],
        ['P-102 Cooling', '58', '84%', '98%', '49', '≈ 29 days'],
        ['P-103 Process', '59', '95%', '93%', '16', '≈ 6 days'],
        ['P-104 Transfer', '49', '73%', '97%', '73', '≈ 59 days'],
      ] },
      { t: 'note', kind: 'info', title: 'Alerts are not the decision', text: 'Single-day alerts are noisy by nature. The maintenance recommendation comes from the RUL estimate and its uncertainty, which aggregate many days of evidence; an alert is the trigger to look closer, not the trigger to stop the machine.' },
    ] },

    { id: 'practice', title: 'Deploying predictive maintenance responsibly', kind: 'practice', blocks: [
      { t: 'p', text: 'The reference implementation below runs the whole pipeline for one pump: score telemetry into a health index, fit the log-linear trend, estimate RUL and choose the cost-optimal maintenance day. The browser laboratory executes the same steps on every control change.' },
      { t: 'code', lang: 'python', caption: 'Reference implementation of RUL estimation and the age-replacement decision', code: "import math\nfrom scipy.stats import norm\n\ndef estimate_rul(degradation, window, d_fail):\n    ys = [math.log(max(0.02, d)) for d in degradation[-window:]]\n    xs = list(range(len(degradation) - len(ys), len(degradation)))\n    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)\n    sxx = sum((x - mx) ** 2 for x in xs)\n    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))\n    b = sxy / sxx\n    a = my - b * mx\n    sse = sum((y - (a + b * x)) ** 2 for x, y in zip(xs, ys))\n    syy = sum((y - my) ** 2 for y in ys)\n    r2 = 1 - sse / syy if syy > 0 else 0\n    if b <= 1e-4 or r2 <= 0.5:\n        return None  # no reliable trend\n    rul = max(0.0, math.log(d_fail / degradation[-1]) / b)\n    se_b = math.sqrt(sse / (len(xs) - 2) / sxx)\n    sigma = rul * se_b / b\n    return rul, sigma, b, r2\n\ndef optimal_day(rul, sigma, c_pm, c_fail, d_pm, d_fail, horizon=60):\n    best_k, best_rate = horizon, float('inf')\n    surv = 0.0\n    for k in range(horizon + 1):\n        if k > 0:\n            surv += 1 - norm.cdf((k - 1 - rul) / sigma)\n        p = norm.cdf((k - rul) / sigma)\n        rate = (c_pm * (1 - p) + c_fail * p) / (surv + d_pm * (1 - p) + d_fail * p)\n        if rate < best_rate:\n            best_k, best_rate = k, rate\n    return best_k, best_rate\n"},
      { t: 'list', items: [
        'Use real failure records to validate RUL: report error by horizon (e.g. 7, 14 and 30 days ahead) and the bias of the estimator.',
        'Add operating regimes: load, speed and product changes alter sensor levels; regime-aware baselines prevent false alarms.',
        'Combine sensors with domain features such as vibration spectra, oil debris and acoustic emission rather than raw daily averages alone.',
        'Include maintenance history: a recently replaced bearing resets the wear clock.',
        'Keep a human in the loop: the output is a recommendation with an uncertainty interval and an explicit cost model, not an automatic shutdown.',
      ] },
      { t: 'quiz', items: [
        { q: 'Why is the degradation index modelled as an exponential in time?', options: ['Because sensors record exponentially many readings', 'Because wear accelerates as damage grows, so ln D(t) is approximately linear', 'Because the cost of maintenance grows exponentially', 'Because the normal distribution requires it'], correct: 1, why: 'Accelerating wear makes D(t) grow roughly exponentially, which turns into a straight line after the logarithm and allows RUL to be read from the slope.' },
        { q: 'A pump has a flat degradation history with R² = 0.03 over the trend window. What should the system report?', options: ['RUL of zero days', 'No reliable trend — keep monitoring', 'Immediate maintenance', 'A RUL equal to the window length'], correct: 1, why: 'A low R² means the fitted line explains almost none of the variation; reporting a countdown would be misleading.' },
        { q: 'With RUL = 30 days and σ_RUL = 4 days, what is the approximate probability that the unit fails before day 30?', options: ['About 10%', 'About 50%', 'About 84%', 'About 97.5%'], correct: 1, why: 'P(RUL < 30) = Φ((30 − 30)/4) = Φ(0) = 0.5, so waiting until the mean RUL carries a 50% failure risk.' },
        { q: 'What happens to the cost-optimal maintenance day if the failure cost rises while preventive cost stays the same?', options: ['It moves earlier', 'It moves later', 'It does not change', 'It becomes zero always'], correct: 0, why: 'A more expensive failure raises the cost of waiting at every day, so the minimum of R(k) shifts to an earlier intervention.' },
        { q: 'What does load compensation do to sensor deviations?', options: ['It removes the part of the reading explained by the measured operating load', 'It multiplies every reading by the load', 'It replaces the sensors with a model', 'It increases the noise level'], correct: 0, why: 'Expected readings are computed for the measured load so that a busy week is not mistaken for degradation.' },
        { q: 'Which statement about anomaly alerts and maintenance decisions is correct?', options: ['Every alert should trigger immediate shutdown', 'Alerts are noisy single-day signals; the decision uses the RUL distribution and cost model', 'Alerts replace the need for a health index', 'Precision is irrelevant once recall is high'], correct: 1, why: 'Alerts flag unusual days; the maintenance day is chosen by minimising expected cost per operating day using the RUL estimate and its uncertainty.' },
      ] },
      { t: 'exercises', items: [
        { q: 'A unit has D_now = 0.40, D_fail = 1.00 and fitted slope b = 0.021 per day. Estimate its RUL.', level: 'basic', hint: 'RUL = ln(D_fail / D_now) / b.', answer: 'ln(1 / 0.40) = 0.916; RUL = 0.916 / 0.021 = 43.6 days.', value: 43.6, tol: 0.5 },
        { q: 'Using the same unit (RUL = 43.6 d) with σ_RUL = 4.4 d, what is the probability of failure before day 35?', level: 'intermediate', hint: 'z = (35 − 43.6) / 4.4 ≈ −1.95; look up Φ(−1.95).', answer: 'z = −1.955, Φ(−1.955) ≈ 0.025, about 2.5%.', value: 2.5, tol: 0.5 },
        { q: 'A bearing fails with probability p = 0.02 if maintenance is done on day k, with C_pm = 45,000 and C_fail = 380,000. What is the expected cost of acting on day k?', level: 'challenge', hint: 'Expected cost = C_pm(1 − p) + C_fail·p.', answer: '45,000 × 0.98 + 380,000 × 0.02 = 44,100 + 7,600 = Rs 51,700.', value: 51700, tol: 0 },
      ] },
      { t: 'refs', items: [
        'Barlow, R. and Hunter, L. (1960). Optimum preventive maintenance policies. Operations Research, 8(1), 90–100.',
        'Jardine, A. K. S., Lin, D. and Banjevic, D. (2006). A review on machinery diagnostics and prognostics implementing condition-based maintenance. Mechanical Systems and Signal Processing, 20(7), 1483–1510.',
        'Lei, Y., Li, N., Guo, L., Li, N., Yan, T. and Lin, J. (2018). Machinery health prognostics: a systematic review from data acquisition to RUL prediction. Mechanical Systems and Signal Processing, 104, 799–834.',
        'ISO 13373-1:2002. Condition monitoring and diagnostics of machines — Vibration condition monitoring.',
      ] },
    ] },

    { id: 'interactive-lab', title: 'Interactive condition-monitoring laboratory', kind: 'lab', blocks: [
      { t: 'p', text: 'The laboratory below runs the full pipeline on four simulated pumps. Switch between pumps, then adjust the anomaly threshold, trend window, failure threshold, maintenance and failure costs, load normalisation, sensor calibration gain and data-quality multiplier. The health chart, RUL projection, cost curve, fleet table and recommendation all recompute immediately.' },
      { t: 'list', items: [
        'Compare P-102 (cooling pump) with P-101 (feed pump): the cooling pump shows a clear trend and an interior optimal maintenance day; the feed pump has R² near zero and is reported as "no trend".',
        'Raise the failure cost: the optimal day moves earlier and the percentage saving against run-to-failure grows.',
        'Raise the noise multiplier: the RUL interval widens and the optimum moves earlier because failure risk at every day increases.',
        'Lower the sensor calibration gain to 0.7: the same machine appears healthier and its estimated RUL lengthens — a reminder that calibration is part of the model.',
      ] },
      { t: 'lab' },
    ] },
  ],
}

export default content
