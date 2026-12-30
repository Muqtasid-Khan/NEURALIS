import type { PlanetContent } from '../types'

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
// Illustrative weekly seasonality index for two categories (index = 1.00 on an average day).
const weeklyIndex = (lift: number, friday: number) => [0, 1, 2, 3, 4, 5, 6].map(i => [i, Number((1 + (i === 5 || i === 6 ? lift : i === 4 ? friday : 0)).toFixed(3))] as [number, number])
// Illustrative annual seasonality for juice (summer peak) and noodles (winter peak).
const annual = (summer: number, winter: number) => Array.from({ length: 25 }, (_, k) => {
  const doy = (k / 24) * 365
  return [k, Number((1 + summer * Math.cos((2 * Math.PI * (doy - 200)) / 365.25) + winter * Math.cos((2 * Math.PI * (doy - 20)) / 365.25)).toFixed(3))] as [number, number]
})

const content: PlanetContent = {
  id: 'fmcg-demand',
  language: 'en',
  title: 'FMCG Demand Intelligence & Replenishment System',
  subtitle: 'Forecasting fast-moving consumer goods demand and turning probabilistic forecasts into replenishment decisions.',
  intro: 'Fast-moving consumer goods — food, beverages, dairy and snacks — sell in large daily volumes, spoil quickly and are replenished in cases. This planet builds a working demand intelligence system: a 52-week daily sales history for six food SKUs, three forecasting models compared on a rolling-origin backtest, a probabilistic forecast with uncertainty bands, an inventory model with safety stock, reorder points and lead-time-aware order quantities, explicit stockout and expiry risk estimates, and a mathematically defined Replenishment Score. Every control in the laboratory recomputes the forecast, the inventory plan and the score, so the learner can see how a longer lead time, a promotion or a service-level target changes the recommended order.',
  chapters: [
    { id: 'problem', title: 'The FMCG replenishment problem', kind: 'fundamentals', blocks: [
      { t: 'p', text: 'A distributor of food products must decide every week how many cases of each product to order so that shelves do not run empty, capital is not tied up in stock and perishable goods do not expire. Three questions sit at the centre of the problem: what will demand be, how uncertain is that forecast, and what order quantity makes the best trade-off between stockouts and waste?' },
      { t: 'list', items: [
        'Demand forecasting: estimate daily, weekly and monthly demand from history while accounting for trend, weekly rhythm, annual seasonality, promotions and holidays.',
        'Uncertainty quantification: attach a predictive standard deviation to each forecast day so that buffers can be sized from a service-level target.',
        'Inventory control: compute safety stock, reorder point, order-up-to level and a case-rounded order quantity for a given lead time and review period.',
        'Risk monitoring: estimate the probability of a stockout during the lead time and the probability that stock on hand expires before it sells.',
        'Decision support: combine these quantities into a Replenishment Score and an explicit recommended action.',
      ] },
      { t: 'p', text: 'The system in this planet is a control tower: a product selector, what-if controls for service level, lead time, review period, stock position, promotions, demand shift and volatility, and a portfolio view of all six SKUs under the same policy.' },
      { t: 'note', kind: 'info', title: 'About the data', text: 'The 52-week history is synthetic, deterministic and generated from an explicit structural demand model (level, trend, weekly and annual seasonality, a trade-promotion calendar, holidays and noise). It is realistic enough to exercise every part of the pipeline, and it lets the lab measure forecast error against a known truth. A real deployment would estimate the same models on live sales data.' },
    ] },

    { id: 'demand', title: 'Anatomy of FMCG demand', kind: 'concepts', blocks: [
      { t: 'p', text: 'Daily sales of a food SKU are the product of several effects acting at different time scales. A base level reflects distribution and category size; a slow trend captures growth or decline; a weekly cycle reflects shopping behaviour; annual harmonics capture weather and festive seasons; short promotions create spikes; and random noise blurs everything else.' },
      { t: 'eq', tex: 'y_t = L \\cdot (1 + g\\,t) \\cdot (1 + w_{\\text{dow}(t)}) \\cdot (1 + s(t)) \\cdot (1 + p_t + h_t) \\cdot \\varepsilon_t' },
      { t: 'p', text: 'Here $g$ is the annual growth rate, $w$ the weekday effect, $s(t)$ the seasonal factor built from cosine terms peaking in summer and winter, $p_t$ the promotion uplift on promotion days, $h_t$ the holiday effect and $\\varepsilon_t$ multiplicative noise.' },
      { t: 'table', caption: 'Illustrative portfolio of six food SKUs', head: ['SKU', 'Category', 'Case pack', 'Shelf life', 'Weekly lift', 'Promo uplift'], rows: [
        ['Chilled Yogurt 500 g', 'Dairy · chilled', '12', '14 days', '+18%', '+22%'],
        ['Fruit Juice 1 L', 'Beverages · ambient', '6', '120 days', '+22%', '+28%'],
        ['Sparkling Water 1 L', 'Beverages · ambient', '12', '240 days', '+26%', '+16%'],
        ['Instant Noodles 12-pack', 'Staples · ambient', '6', '300 days', '+11%', '+31%'],
        ['Biscuit Family Pack', 'Snacks · ambient', '24', '180 days', '+15%', '+26%'],
        ['Milk Powder 400 g', 'Dairy · ambient', '12', '365 days', '+8%', '+19%'],
      ] },
      { t: 'chart', chart: { title: 'Weekly demand index for two categories', xLabel: 'Weekday (0 = Monday … 6 = Sunday)', yLabel: 'Demand index (1 = average day)', caption: 'Beverages peak strongly at the weekend; staples and dairy have a flatter weekly profile. Illustrative curves from the structural demand model.', series: [
        { name: 'Sparkling water (weekend +26%)', pts: weeklyIndex(0.26, 0.117), kind: 'line' },
        { name: 'Instant noodles (weekend +11%)', pts: weeklyIndex(0.11, 0.0495), kind: 'line' },
      ], xMin: 0, xMax: 6, yMin: 0.9, yMax: 1.35 } },
      { t: 'chart', chart: { title: 'Annual seasonality: summer beverages versus winter staples', xLabel: 'Month of year (0 = January … 24 = end of December)', yLabel: 'Seasonal factor', caption: 'Juice and sparkling water peak in summer; instant noodles and milk powder peak in winter. The two harmonics in the regression model capture exactly this shape.', series: [
        { name: 'Fruit juice', pts: annual(0.42, -0.18), kind: 'line' },
        { name: 'Instant noodles', pts: annual(-0.08, 0.24), kind: 'line' },
      ], xMin: 0, xMax: 24, yMin: 0.7, yMax: 1.5 } },
      { t: 'p', text: 'Two details matter for forecasting practice. First, promotions are not noise: a trade calendar marks a promotional weekend every fourth week plus two full campaign weeks, and the demand model raises those days by the SKU-specific uplift. A model that ignores the calendar will treat every promotion as a random shock and will copy the spike into the following week. Second, perishability differs by two orders of magnitude across the portfolio: yogurt has 14 days of shelf life, milk powder a year. The same service-level target therefore produces very different waste risks.' },
    ] },

    { id: 'forecasting', title: 'Forecasting models and honest backtesting', kind: 'math', blocks: [
      { t: 'p', text: 'The laboratory compares three forecasting approaches on identical data. All three are fitted only on the training part of the history and are then scored on the final 56 days that they never saw.' },
      { t: 'h3', text: '1. Harmonic regression with ridge regularisation' },
      { t: 'p', text: 'The first model is a linear regression on calendar features: an intercept, a scaled time trend, two weekly Fourier harmonics, two annual Fourier harmonics and indicator variables for promotion and holiday days.' },
      { t: 'eq', tex: '\\hat{y}_t = \\beta_0 + \\beta_1 \\frac{t}{365} + \\sum_{k=1}^{2}\\left(a_k \\sin\\frac{2\\pi k t}{7} + b_k \\cos\\frac{2\\pi k t}{7}\\right) + \\sum_{k=1}^{2}\\left(c_k \\sin\\frac{2\\pi k t}{365.25} + d_k \\cos\\frac{2\\pi k t}{365.25}\\right) + \\beta_p \\,\\text{promo}_t + \\beta_h \\,\\text{holiday}_t' },
      { t: 'p', text: 'The coefficients minimise squared error plus a small ridge penalty $\\lambda \\lVert \\beta \\rVert^2$ (with $\\lambda = 10^{-3} n$), which keeps the normal equations well conditioned. In matrix form the solution is $\\hat{\\beta} = (X^\\top X + \\lambda I)^{-1} X^\\top y$.' },
      { t: 'h3', text: '2. Holt–Winters additive with weekly seasonality' },
      { t: 'p', text: 'The second model is exponential smoothing with level $\\ell_t$, trend $b_t$ and a weekly seasonal component $s_t$ of period $m = 7$:' },
      { t: 'eq', tex: '\\hat{y}_{t+h} = \\ell_t + h\\,b_t + s_{t+h-m(k+1)}, \\qquad \\ell_t = \\ell_{t-1} + b_{t-1} + \\alpha e_t, \\quad b_t = b_{t-1} + \\beta e_t, \\quad s_t = s_{t-m} + \\gamma e_t' },
      { t: 'p', text: 'The smoothing constants are chosen by a grid search over $\\alpha$, $\\beta$ and $\\gamma$ that minimises one-step squared error on the training window. Holt–Winters follows the weekly rhythm and the local level well, but it has no promotion or holiday inputs, so campaign spikes are absorbed into the level and season as noise.' },
      { t: 'h3', text: '3. Seasonal naive' },
      { t: 'p', text: 'The third model is the simplest baseline: the forecast for day $t$ is the observed value from seven days earlier, $\\hat{y}_t = y_{t-7}$. It is a demanding benchmark for seasonal series — and on a promotion-heavy SKU it fails in an instructive way: when a mega-campaign week is followed by a normal week, the naive forecast copies the promotion into the quiet week.' },
      { t: 'h3', text: 'Backtest metrics' },
      { t: 'p', text: 'Models are compared with weighted absolute percentage error and bias over the 56-day hold-out:' },
      { t: 'eq', tex: '\\text{WAPE} = \\frac{\\sum_{t} |y_t - \\hat{y}_t|}{\\sum_t y_t}, \\qquad \\text{bias} = \\frac{\\sum_t (\\hat{y}_t - y_t)}{\\sum_t y_t}, \\qquad \\text{RMSE} = \\sqrt{\\frac{1}{n}\\sum_t (y_t - \\hat{y}_t)^2}' },
      { t: 'example', title: 'Computing WAPE and bias on a short hold-out', problem: 'A model forecasts four days of demand as 110, 95, 120 and 130 units while actual sales are 100, 100, 110 and 140.', given: ['Actual: 100, 100, 110, 140 (total 450)', 'Forecast: 110, 95, 120, 130 (total 455)'], formula: 'WAPE = Σ|y − ŷ| / Σy, bias = Σ(ŷ − y) / Σy', steps: ['Absolute errors: |100−110| = 10, |100−95| = 5, |110−120| = 10, |140−130| = 10; sum = 35.', 'WAPE = 35 / 450 = 0.0778, i.e. 7.8%.', 'Signed errors: +10, −5, +10, −10; sum = +5.', 'Bias = 5 / 450 = 0.011, i.e. +1.1% (a slight over-forecast).'], answer: 'WAPE 7.8%, bias +1.1%.', interpretation: 'WAPE weights errors by volume, so it answers "what share of demand did we mis-forecast?". Bias near zero shows the errors are not systematically one-sided; a large positive bias would mean chronic over-ordering.' },
      { t: 'chart', chart: { title: 'Typical backtest WAPE by model family (illustrative)', xLabel: 'Model', yLabel: 'WAPE (%)', caption: 'On promo-heavy SKUs the harmonic model, which knows the trade calendar, has the lowest error; seasonal naive copies promotion weeks into normal weeks and shows the largest bias.', series: [
        { name: 'Harmonic regression', pts: [[0, 7.7], [1, 12.9], [2, 14.0], [3, 8.3], [4, 6.5], [5, 4.1]], kind: 'bar' },
        { name: 'Holt–Winters', pts: [[0, 10.7], [1, 18.7], [2, 24.2], [3, 17.2], [4, 15.3], [5, 12.1]], kind: 'bar' },
        { name: 'Seasonal naive', pts: [[0, 12.0], [1, 38.1], [2, 55.1], [3, 20.1], [4, 12.2], [5, 14.2]], kind: 'bar' },
      ], xCats: ['Yogurt', 'Juice', 'Water', 'Noodles', 'Biscuits', 'Milk powder'], yMin: 0, yMax: 60 } },
      { t: 'p', text: 'The laboratory selects the model with the lowest backtest WAPE automatically, but the learner can force any of the three and watch the forecast, the order quantity and the score change. Choosing a worse model is a legitimate experiment: it shows how forecast accuracy propagates into inventory and service.' },
    ] },

    { id: 'uncertainty', title: 'Forecast uncertainty and the safety buffer', kind: 'advanced', blocks: [
      { t: 'p', text: 'A point forecast is not enough for replenishment: the buffer that protects service depends on how wrong the forecast might be. For the harmonic regression the predictive variance of a future day combines residual noise with estimation uncertainty in the coefficients:' },
      { t: 'eq', tex: '\\hat{\\sigma}_t^2 = \\hat{\\sigma}^2\\left(1 + x_t^\\top (X^\\top X + \\lambda I)^{-1} x_t\\right), \\qquad \\hat{\\sigma} = \\sqrt{\\frac{\\sum_{i} e_i^2}{n - p}}' },
      { t: 'p', text: 'The 95% prediction interval is $\\hat{y}_t \\pm 1.96\\,\\hat{\\sigma}_t$. The laboratory also exposes a volatility multiplier that scales $\\hat{\\sigma}_t$ — modelling a forward-looking period of higher uncertainty, such as a festival season or a new competitor — without changing the point forecast.' },
      { t: 'p', text: 'Over a horizon of $H$ days the total demand has mean and standard deviation obtained by summing daily forecasts and variances (daily errors are treated as independent):' },
      { t: 'eq', tex: '\\mu_H = \\sum_{d=1}^{H} \\hat{y}_d, \\qquad \\sigma_H = \\sqrt{\\sum_{d=1}^{H} \\hat{\\sigma}_d^2}' },
      { t: 'p', text: 'The safety factor $z_\\alpha$ is the $\\alpha$-quantile of the standard normal distribution, so that demand during the lead time is covered with probability $\\alpha$: $z = 1.282$ for 90%, $1.645$ for 95%, $1.960$ for 97.5% and $2.326$ for 99%.' },
      { t: 'eq', tex: 'SS = z_\\alpha\\,\\sigma_L, \\qquad ROP = \\mu_L + SS = \\mu_L + z_\\alpha\\,\\sigma_L' },
      { t: 'example', title: 'Safety stock and reorder point from a probabilistic forecast', problem: 'A juice SKU has expected demand of 205 units per day over a 4-day lead time, a daily forecast standard deviation of 14 units, and a 95% service-level target.', given: ['μ_L = 4 × 205 = 820 units', 'σ_d = 14 units per day, L = 4 days', 'z = 1.645 at 95%'], formula: 'σ_L = √(Σ σ_d²), SS = z·σ_L, ROP = μ_L + SS', steps: ['σ_L = √(4 × 14²) = √784 = 28 units.', 'SS = 1.645 × 28 = 46.1 ≈ 46 units.', 'ROP = 820 + 46 = 866 units.'], answer: 'Safety stock 46 units; reorder point 866 units.', interpretation: 'If the inventory position falls to 866 units, an order placed today is expected to arrive just as demand has consumed the lead-time requirement, with a 95% chance that lead-time demand does not exceed stock.' },
      { t: 'note', kind: 'warn', title: 'Independence is an assumption', text: 'Adding variances assumes daily forecast errors are independent. Positive autocorrelation (a persistent under-forecast) makes lead-time demand more variable than this formula suggests; practitioners inflate σ_L or estimate it directly from backtest errors aggregated over lead-time windows.' },
    ] },

    { id: 'replenishment', title: 'Replenishment policy, risk and the Replenishment Score', kind: 'applications', blocks: [
      { t: 'p', text: 'The inventory policy is periodic review, order-up-to: at each review the system compares the inventory position (on hand plus on order) with a target that covers the lead time plus the review period, and orders the gap rounded up to whole cases.' },
      { t: 'eq', tex: 'S = \\mu_{L+R} + z_\\alpha\\,\\sigma_{L+R}, \\qquad IP = \\text{on hand} + \\text{on order}, \\qquad Q = \\left\\lceil \\frac{(S - IP)^+}{\\text{pack}} \\right\\rceil \\cdot \\text{pack}' },
      { t: 'p', text: 'Two failure modes are estimated explicitly. The stockout risk is the probability that lead-time demand exceeds the inventory position. The expiry (overstock) risk is the probability that demand over the remaining shelf-life window is smaller than the stock physically on hand — the food-specific failure mode in which capital is tied up and eventually written off.' },
      { t: 'eq', tex: 'P_{\\text{stockout}} = 1 - \\Phi\\!\\left(\\frac{IP - \\mu_L}{\\sigma_L}\\right), \\qquad P_{\\text{expiry}} = \\Phi\\!\\left(\\frac{\\text{on hand} - \\mu_{\\text{shelf}}}{\\sigma_{\\text{shelf}}}\\right)' },
      { t: 'p', text: 'where $\\Phi$ is the standard normal cumulative distribution function. Excess stock above the order-up-to level is measured by the ratio $\\max(0, IP - S) / S$.' },
      { t: 'h3', text: 'The Replenishment Score' },
      { t: 'p', text: 'The score combines four bounded components, each in $[0, 1]$, with weights that sum to one. It is therefore a weighted average on a 0–100 scale: easy to interpret, bounded, and auditable.' },
      { t: 'eq', tex: '\\text{RHS} = 100\\Big[0.40\\,(1 - P_{\\text{stockout}}) + 0.25\\,(1 - \\min(1, \\text{excess}/S)) + 0.20\\,(1 - P_{\\text{expiry}}) + 0.15\\,(1 - \\min(1, \\text{WAPE}))\\Big]' },
      { t: 'table', caption: 'Components, weights and rationale of the Replenishment Score', head: ['Component', 'Definition', 'Weight', 'Why it is included'], rows: [
        ['Service', '1 − P_stockout', '0.40', 'Empty shelves lose sales and trust; service is the first duty of replenishment.'],
        ['Efficiency', '1 − min(1, excess / S)', '0.25', 'Stock above the order-up-to level ties up working capital.'],
        ['Freshness', '1 − P_expiry', '0.20', 'Food waste is expensive and unsustainable, especially for chilled SKUs.'],
        ['Accuracy', '1 − min(1, WAPE)', '0.15', 'A plan built on a weak forecast deserves less confidence.'],
      ] },
      { t: 'p', text: 'Bands: Healthy at 95 or above, Watch at 85–95, At risk at 70–85 and Critical below 70. The score is a diagnostic, not a replacement for judgement: it makes the trade-off between service, capital and waste explicit so that managers can decide which weight to change.' },
      { t: 'example', title: 'Computing the Replenishment Score', problem: 'A SKU has stockout risk 4%, excess stock 0 units, expiry risk 1% and backtest WAPE 8%. What is its Replenishment Score?', given: ['P_stockout = 0.04', 'excess / S = 0', 'P_expiry = 0.01', 'WAPE = 0.08'], formula: 'RHS = 100·[0.40(1 − P_stockout) + 0.25(1 − excess/S) + 0.20(1 − P_expiry) + 0.15(1 − WAPE)]', steps: ['Service: 0.40 × 0.96 = 0.384.', 'Efficiency: 0.25 × 1.00 = 0.250.', 'Freshness: 0.20 × 0.99 = 0.198.', 'Accuracy: 0.15 × 0.92 = 0.138.', 'Sum = 0.970 → score 97.0, band Healthy.'], answer: '97.0 — Healthy.', interpretation: 'A 4% stockout risk and 1% expiry risk with an 8% forecast error leave little room for improvement; a score below 85 would point to a specific component to fix.' },
      { t: 'chart', chart: { title: 'Safety factor and safety stock rise with the service-level target', xLabel: 'Cycle service level (%)', yLabel: 'Safety factor z', caption: 'The safety factor grows non-linearly: moving from 90% to 95% adds 0.36σ of buffer, while moving from 95% to 99% adds 0.68σ for only four more points of service.', series: [
        { name: 'z at service level', pts: [[90, 1.282], [95, 1.645], [97.5, 1.96], [99, 2.326]], kind: 'line' },
      ], xMin: 90, xMax: 99, yMin: 1, yMax: 2.5 } },
    ] },

    { id: 'operations', title: 'Running the system in practice', kind: 'practice', blocks: [
      { t: 'p', text: 'A production demand intelligence system repeats the pipeline on a schedule: refresh sales and stock data, re-estimate the models, backtest, compute the plan for every SKU, review exceptions and release orders. The minimum viable computation for one SKU is short enough to run in a spreadsheet, and the laboratory runs it in the browser on every slider movement.' },
      { t: 'code', lang: 'python', caption: 'Reference implementation of the replenishment plan for one SKU', code: "import math\n\ndef z_for_service(level):\n    # inverse normal CDF, e.g. via scipy.stats.norm.ppf\n    from scipy.stats import norm\n    return norm.ppf(level)\n\ndef plan(forecast, on_hand, on_order, lead, review, level, pack):\n    mu_l = sum(forecast[:lead])\n    sd_l = math.sqrt(sum(s * s for _, s in forecast[:lead]))\n    mu_lr = sum(forecast[:lead + review])\n    sd_lr = math.sqrt(sum(s * s for _, s in forecast[:lead + review]))\n    z = z_for_service(level)\n    safety = z * sd_l\n    rop = mu_l + safety\n    s = mu_lr + z * sd_lr\n    ip = on_hand + on_order\n    qty = math.ceil(max(0.0, s - ip) / pack) * pack\n    p_stockout = 1 - norm.cdf((ip - mu_l) / sd_l) if sd_l > 0 else float(ip < mu_l)\n    return dict(safety=safety, rop=rop, order_up_to=s, order_qty=qty, p_stockout=p_stockout)\n"},
      { t: 'p', text: 'Three practical lessons emerge from the laboratory. First, the model choice is not academic: on promotion-heavy SKUs the harmonic regression halves the forecast error relative to seasonal naive, and the resulting safety stock and order quantities change materially. Second, lead time is the dominant driver of buffer: going from 4 to 10 days raises the reorder point and safety stock in proportion to the added uncertainty. Third, over-ordering is not free: excess stock above the order-up-to level lowers the efficiency term and, for chilled SKUs, the expiry risk rises quickly.' },
      { t: 'list', items: [
        'Lost sales are not observed: when a shelf is empty, recorded sales understate demand. A production system should censor-correct or model availability.',
        'Promotions should be planned in the trade calendar before forecasting; otherwise the model sees a spike with no explanation and extrapolates it.',
        'Supplier reliability (late deliveries, minimum order quantities) adds lead-time variability that belongs in σ_L.',
        'Re-validate WAPE and bias every month, by SKU and by week, and investigate drift before it reaches the shelf.',
      ] },
      { t: 'quiz', items: [
        { q: 'A 95% cycle service level corresponds to which safety factor z?', options: ['1.282', '1.645', '1.960', '2.326'], correct: 1, why: 'The 95th percentile of the standard normal distribution is z = 1.645; 1.282 is 90%, 1.960 is 97.5% and 2.326 is 99%.' },
        { q: 'Why does the harmonic regression usually beat Holt–Winters on promotion-heavy SKUs?', options: ['It uses more historical data', 'It includes promotion and holiday indicators as explicit regressors', 'It has no parameters to estimate', 'It ignores seasonality completely'], correct: 1, why: 'Holt–Winters has no calendar inputs, so promotion spikes look like noise; the regression model attributes them to the promo indicator.' },
        { q: 'With lead time 4 days, daily forecast standard deviation 10 units and z = 1.645, what is the safety stock (assuming independent daily errors)?', options: ['16.5 units', '32.9 units', '65.8 units', '20 units'], correct: 1, why: 'σ_L = √(4 × 10²) = 20, so SS = 1.645 × 20 = 32.9 units.' },
        { q: 'What does the expiry risk term measure?', options: ['The probability that demand over the shelf-life window is smaller than the stock on hand', 'The probability that a supplier delivers late', 'The probability that the forecast is biased upward', 'The share of cases damaged in transit'], correct: 0, why: 'Expiry risk is P(D_shelf < on hand): stock on hand that is unlikely to sell before it expires.' },
        { q: 'In the Replenishment Score, what happens when inventory position rises far above the order-up-to level?', options: ['The efficiency term falls because excess stock is tied up', 'The service term rises without limit', 'The score is unaffected because stock is always good', 'The forecast accuracy term becomes negative'], correct: 0, why: 'The efficiency term is 1 − min(1, excess/S), so excess above the order-up-to level reduces the score even though service improves.' },
        { q: 'If the forecast volatility multiplier is raised from 1 to 2, which quantity does NOT change?', options: ['Safety stock', 'Order-up-to level', 'Stockout risk at a fixed inventory position', 'Point forecast mean'], correct: 3, why: 'Volatility scales the predictive standard deviation σ, not the point forecast mean; buffers and risks grow while the mean stays the same.' },
      ] },
      { t: 'exercises', items: [
        { q: 'Daily demand has mean 180 units and forecast standard deviation 12 units. For a 3-day lead time and a 97.5% service level (z = 1.96), compute the safety stock and reorder point.', level: 'basic', hint: 'σ_L = √(3 × 12²) = 12√3.', answer: 'σ_L = 20.78; SS = 1.96 × 20.78 = 40.7 ≈ 41 units; ROP = 540 + 41 = 581 units.', value: 581, tol: 2 },
        { q: 'A SKU has stockout risk 12%, excess ratio 0, expiry risk 5% and WAPE 10%. Compute its Replenishment Score and name its band.', level: 'intermediate', hint: 'Apply the weights 0.40, 0.25, 0.20, 0.15 to 0.88, 1.00, 0.95 and 0.90.', answer: 'RHS = 100 × (0.40×0.88 + 0.25×1.00 + 0.20×0.95 + 0.15×0.90) = 100 × 0.922 = 92.2 → Watch band (85–95).', value: 92.2, tol: 0.3 },
        { q: 'A SKU sells 40 cases a day on average. The order-up-to level is 620 cases, inventory position is 350 cases and the case pack is 12. What order quantity does the policy recommend?', level: 'challenge', hint: 'Round the gap up to the next multiple of the case pack.', answer: 'Gap = 620 − 350 = 270 cases; ⌈270/12⌉ = 23 cases → Q = 276 units.', value: 276, tol: 0 },
      ] },
      { t: 'refs', items: [
        'Silver, E. A., Pyke, D. F. and Thomas, D. J. (1998). Inventory and Production Management in Supply Chains. CRC Press.',
        'Hyndman, R. J. and Athanasopoulos, G. (2021). Forecasting: Principles and Practice, 3rd edition. OTexts. https://otexts.com/fpp3/',
        'Syntetos, A. A., Babai, M. Z., Lengu, D. and Altay, N. (2011). Distributional assumptions in forecasting and inventory management. International Journal of Production Economics.',
        'Chopra, S. and Meindl, P. (2019). Supply Chain Management: Strategy, Planning and Operation, 7th edition. Pearson.',
      ] },
    ] },

    { id: 'interactive-lab', title: 'Interactive control tower', kind: 'lab', blocks: [
      { t: 'p', text: 'The laboratory below is the full working system. Choose one of the six food SKUs, then change the service level, supplier lead time, review period, on-hand stock, stock in transit, future promotion uplift, demand shift, volatility multiplier or forecast model. Every card, chart, table and recommendation recomputes immediately from the seeded history.' },
      { t: 'list', items: [
        'Watch the demand chart: the 95% band widens when the volatility multiplier rises, and promo days appear as gold ticks on the axis.',
        'Drop on-hand stock to zero: stockout risk jumps, the order quantity rises to the order-up-to level, and the service component of the score falls.',
        'Raise on-hand stock well above the order-up-to level: the order drops to zero, excess stock appears, and the efficiency and freshness terms fall.',
        'Set lead time to 10 days: the reorder point, safety stock and suggested order all grow; compare the cost of the buffer with the service it buys.',
      ] },
      { t: 'lab' },
    ] },
  ],
}

export default content
