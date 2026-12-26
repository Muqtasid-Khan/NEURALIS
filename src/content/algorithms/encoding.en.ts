import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import {
  ENCODING_TABLE, EDUCATION_ORDER, fitOneHot, applyOneHot, ordinalEncode, countEncode, binaryEncode, hashEncode, matrixRank, matrixStats,
} from '../../ml/prep'
import { targetEncode, olsMulti } from '../../ml/dataprep'
import { pearson } from '../../ml/foundations'
import type { PlanetContent } from '../types'

const f = (x: number, d = 4) => (Number.isFinite(x) ? (Math.abs(x) < 1e-12 ? '0' : x.toFixed(d)) : String(x))
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length

const { columns, rows } = ENCODING_TABLE
const col = (name: string) => rows.map(r => r[columns.indexOf(name)])
const city = col('city') as string[]
const plan = col('plan') as string[]
const channel = col('channel') as string[]
const edu = col('education') as string[]
const spend = col('spend') as number[]
const prior = mean(spend)
const unique = (v: string[]) => Array.from(new Set(v))
const countOf = (v: string[], c: string) => v.filter(x => x === c).length
const meanOf = (v: string[], c: string) => mean(spend.filter((_, i) => v[i] === c))

// One-hot and dummy for city.
const OH = fitOneHot(city, { prefix: 'city' }), OHM = applyOneHot(city, OH).matrix
const DM = fitOneHot(city, { prefix: 'city', dropFirst: true }), DMM = applyOneHot(city, DM).matrix
const ohStats = matrixStats(OHM), dmStats = matrixStats(DMM)
const rankOH = matrixRank(OHM), rankOH1 = matrixRank(OHM.map(r => [1, ...r]))
const rankDM = matrixRank(DMM), rankDM1 = matrixRank(DMM.map(r => [1, ...r]))
const olsDummy = olsMulti(DMM, spend), olsOneNoInt = olsMulti(OHM, spend, false), olsOneInt = olsMulti(OHM, spend)
const olsPlan = olsMulti(applyOneHot(plan, fitOneHot(plan, { prefix: 'plan', dropFirst: true })).matrix, spend)
const planOH = fitOneHot(plan, { prefix: 'plan' }), planOHM = applyOneHot(plan, planOH).matrix
const planDM = fitOneHot(plan, { prefix: 'plan', dropFirst: true }), planDMM = applyOneHot(plan, planDM).matrix
const planOHStats = matrixStats(planOHM), planDMStats = matrixStats(planDMM)

// Education: ordinal versus dummy.
const ordEdu = ordinalEncode(edu, EDUCATION_ORDER)
const olsOrd = olsMulti(ordEdu.map(v => [v]), spend)
const eduDM = fitOneHot(edu, { prefix: 'edu', dropFirst: true }), eduDMM = applyOneHot(edu, eduDM).matrix
const olsEdu = olsMulti(eduDMM, spend)
const corrOrd = pearson(ordEdu, spend)

// Count and binary for city.
const cnt = countEncode(city), corrCount = pearson(cnt.encoded, spend)
const bin = binaryEncode(city), binStats = matrixStats(bin.matrix)
const binRank = matrixRank(bin.matrix), binRank1 = matrixRank(bin.matrix.map(r => [1, ...r]))

// Hashing for city.
const hashAt = (B: number) => hashEncode(city, B)
const H4 = hashAt(4), H4Stats = matrixStats(H4.matrix)
const hashRows = [2, 3, 4, 5, 6, 8].map(B => { const h = hashAt(B); return [String(B), String(h.columns.length), String(h.collisions), h.matrix.map(r => r.findIndex(v => v === 1)).join(' '), h.collisions === 0 ? 'no collision' : h.collisions + ' collision' + (h.collisions > 1 ? 's' : '')] })
const hashCols = H4.matrix[0].map((_, b) => H4.matrix.reduce((s, r) => s + r[b], 0))

// Target encoding.
const teAt = (m: number, loo = false) => targetEncode(city, spend, m, loo)
const teMs = [0, 2, 5, 10, 25, 50]
const teRows = unique(city).map(c => [c, String(countOf(city, c)), f(meanOf(city, c), 3), ...teMs.map(m => f(teAt(m).mapping[c], 3))])
const tePlanRows = unique(plan).map(c => [c, String(countOf(plan, c)), f(meanOf(plan, c), 3), ...([0, 5, 10, 50]).map(m => f(targetEncode(plan, spend, m, false).mapping[c], 3))])
const teIn = teAt(10), teLoo = teAt(10, true), teLoo0 = teAt(0, true)
const looRows = rows.slice(0, 6).map((r, i) => [String(i + 1), String(r[3]), String(r[4]), f(teIn.encoded[i], 3), f(teLoo.encoded[i], 3), f(teLoo0.encoded[i], 3)])
const olsTeIn = olsMulti(teIn.encoded.map(v => [v]), spend), olsTeLoo = olsMulti(teLoo.encoded.map(v => [v]), spend), olsTeLoo0 = olsMulti(teLoo0.encoded.map(v => [v]), spend)
const unseenOH = applyOneHot(['Peshawar'], OH), unseenDM = applyOneHot(['Peshawar'], DM)

// Chart: mean spend by city with the target encoding at m = 10 overlaid as a line.
const cityMeans = unique(city).map(c => meanOf(city, c))
const teChart = chart({
  title: 'Mean spend by city and the smoothed target encoding at m = 10',
  xLabel: 'city (in order of first appearance)', yLabel: 'spend (currency units)', xCats: unique(city),
  caption: `Grey bars are the raw category means: Lahore ${f(meanOf(city, 'Lahore'), 2)}, Karachi ${f(meanOf(city, 'Karachi'), 2)}, Multan ${f(meanOf(city, 'Multan'), 2)}, Islamabad ${f(meanOf(city, 'Islamabad'), 2)}, Quetta ${f(meanOf(city, 'Quetta'), 2)}. Gold markers are the smoothed target encoding with m = 10 and prior ${f(prior, 2)}: every value is pulled toward the overall mean, the two-row category Quetta most strongly (from ${f(meanOf(city, 'Quetta'), 2)} to ${f(teIn.mapping.Quetta, 2)}).`,
  series: [
    { name: 'mean spend per city', kind: 'bar' as const, pts: cityMeans.map((v, i) => [i, v] as [number, number]) },
    { name: 'target encoding, m = 10', kind: 'line' as const, pts: unique(city).map((c, i) => [i, teIn.mapping[c]] as [number, number]) },
  ],
})

// Charts for the practice of reading the encoded matrix: non-zeros per column of the one-hot matrix.
const ohColCounts = OHM[0].map((_, j) => OHM.reduce((s, r) => s + r[j], 0))
const oneHotChart = chart({
  title: 'One-hot encoding of city: number of rows carrying each indicator',
  xLabel: 'indicator column', yLabel: 'rows with a 1', xCats: OH.columns,
  caption: `Each of the 16 rows sets exactly one of the five city indicators to 1, so the columns contain ${ohColCounts.join(', ')} ones. The matrix has ${ohStats.nnz} non-zero entries in ${ohStats.rows} × ${ohStats.cols} = ${ohStats.rows * ohStats.cols} cells (density ${f(ohStats.density, 3)}) and occupies ${ohStats.bytes} bytes as dense 64-bit floats. With an intercept the six columns have rank ${rankOH1}: one column is redundant.`,
  series: [{ name: 'rows with a 1', kind: 'bar' as const, pts: ohColCounts.map((v, i) => [i, v] as [number, number]) }],
})
const hashChart = chart({
  title: 'Hashing the five city names into four buckets: rows per bucket',
  xLabel: 'bucket column', yLabel: 'rows hashed to the bucket', xCats: H4.columns,
  caption: `With B = 4 buckets the five city names are hashed by FNV-1a modulo 4: Lahore and Karachi land in bucket 2, Multan in bucket 0, Islamabad in bucket 3 and Quetta in bucket 1. Bucket 2 receives ${hashCols[2]} rows because two cities collide there; the collision count is ${H4.collisions}.`,
  series: [{ name: 'rows per bucket', kind: 'bar' as const, pts: hashCols.map((v, i) => [i, v] as [number, number]) }],
})

const chapters = [
  { id: 'foundations', title: 'Why Categorical Data Needs Encoding', kind: 'fundamentals' as const, blocks: [
    p(r`Most tables contain text columns: a city, a subscription plan, an education level, a sales channel. A model, a distance, a gradient step and a matrix product all work on numbers, so every categorical column must be replaced by one or more numeric columns before it can be used. Encoding is that replacement. It is not a cosmetic step: the choice of encoding decides how many columns the model receives, whether those columns are collinear, whether a distance between two rows is meaningful, and whether an unseen category at prediction time produces a sensible row or an error.`),
    def('Categorical encoding', r`A map from the categories of a column to one or more numeric features. A fitted encoding records the categories it saw in training and a rule for each category; applying it to new rows must use the stored rule, and the rule must say what happens to a category that was not seen in training.`),
    p(r`Categorical columns come in two kinds. A nominal column has categories with no order: city, channel, plan. An ordinal column has a natural order: education from high school to PhD, a severity grade from mild to severe. Nominal categories can be freely permuted without changing the meaning of the data; ordinal categories cannot. The kind of the column decides which encodings are admissible: an integer code that respects a stated order is fine for education and arbitrary for city.`),
    p(r`The table used throughout this planet is a reproducible synthetic subscriber table with sixteen rows and five columns: a subscription plan with three levels, an education level with four ordered levels, an acquisition channel with three levels, a city with five levels and a numeric monthly spend in currency units. Spend has mean ${f(prior, 2)}. The means differ strongly across categories — for example basic plan subscribers spend ${f(meanOf(plan, 'basic'), 2)} on average and pro subscribers ${f(meanOf(plan, 'pro'), 2)}, and PhD holders spend ${f(meanOf(edu, 'phd'), 2)} against ${f(meanOf(edu, 'high_school'), 2)} for high-school graduates — so a good encoding should let a model recover those differences.`),
    table('The sixteen-row subscriber table (synthetic)', ['Row', 'plan', 'education', 'channel', 'city', 'spend'], rows.map((r, i) => [String(i + 1), ...r.map(String)])),
    p(r`Chapter two develops one-hot, dummy, ordinal, count, binary and hashing encodings. Chapter three treats target encoding, smoothing and the leave-one-out variant. Chapter four analyses collinearity, cardinality and memory. Chapter five lists the practical rules and pitfalls. Every table in the guide is produced by the same functions the laboratory calls.`),
    example('Reading the category counts',
      'For the city column count the rows per category, compute the mean spend per city and the overall mean spend, and state which city differs most from the average.',
      [`city column: ${city.join(', ')}`, `spend column: ${spend.join(', ')}`],
      r`\bar y = \frac{1}{n}\sum_{i=1}^{n} y_i,\qquad \bar y_c = \frac{1}{n_c}\sum_{i:\,x_i=c} y_i`,
      [r`Counts: ${unique(city).map(c => c + ' ' + countOf(city, c)).join(', ')}; total ${city.length}.`, r`Mean spend: ${unique(city).map(c => c + ' ' + f(meanOf(city, c), 2)).join(', ')}.`, r`Overall mean: ${f(prior, 2)}. Islamabad is ${f(meanOf(city, 'Islamabad') - prior, 2)} above the average and Quetta ${f(meanOf(city, 'Quetta') - prior, 2)} below.`],
      r`Islamabad is the most expensive city on average (${f(meanOf(city, 'Islamabad'), 2)}) and Quetta the least expensive (${f(meanOf(city, 'Quetta'), 2)}), a gap of ${f(meanOf(city, 'Islamabad') - meanOf(city, 'Quetta'), 2)} currency units.`,
      r`The differences are large relative to the within-city variation, so an encoding that preserves city identity can carry real information; whether the model should use it is a separate question about sample size, since each city has only two to four rows.`),
    note('info', 'Synthetic data in this planet', r`The subscriber table is fixed in the shared numeric core (sixteen rows) so that every encoded matrix, rank and coefficient in the guide can be reproduced by hand. It is synthetic: the rows were chosen to have a few categories with unequal counts and a clear spend pattern, not sampled from real subscribers. Every encoding in the guide is fitted on these sixteen rows; in a model the encoding is fitted on training rows only and applied unchanged to new rows.`),
  ] },
  { id: 'concepts', title: 'One-Hot, Dummy, Ordinal, Count, Binary and Hashing Encodings', kind: 'concepts' as const, blocks: [
    p(r`One-hot encoding gives each category its own indicator column. A row sets the column of its category to 1 and every other indicator to 0. For a column with $K$ categories the encoded matrix has $K$ columns, exactly one non-zero entry per row, and is therefore sparse when $K$ is large. The name refers to exactly one of the $K$ positions being "hot". One-hot is the default encoding for linear models, because each category then gets its own coefficient and no artificial order is imposed.`),
    eq('One-hot encoding', r`\mathrm{onehot}(c)_k = \mathbf 1[c = \kappa_k],\qquad k = 1, \dots, K,\qquad \sum_{k=1}^{K} \mathrm{onehot}(c)_k = 1`),
    p(r`Dummy encoding is one-hot with one category removed. The dropped category is the reference: a row in that category has all zeros, and each remaining coefficient is interpreted as the difference between that category and the reference. With an intercept in the model, one-hot and dummy carry exactly the same information, but one-hot has a redundant column. The redundancy is the dummy trap: the sum of the indicator columns is the all-ones column that is already the intercept, so the design matrix has rank $K$ rather than $K + 1$ and the least-squares solution is not unique.`),
    eq('Dummy encoding and the dummy trap', r`\sum_{k=1}^{K} \mathrm{onehot}(c)_k = 1 \quad \Longrightarrow \quad \mathrm{rank}\big([\mathbf 1 \mid \mathrm{onehot}(X)]\big) = K < K + 1`),
    p(r`Ordinal encoding replaces each level by its position in a stated order. It uses one column and assumes that the levels are equally spaced and that the effect on the target is monotone in the code. Education with the order high school, bachelor, master, PhD becomes 0, 1, 2, 3. The encoding is compact and interpretable, but it forces equal steps between adjacent levels and a straight-line effect. On the subscriber table the group means are ${f(meanOf(edu, 'high_school'), 2)}, ${f(meanOf(edu, 'bachelor'), 2)}, ${f(meanOf(edu, 'master'), 2)} and ${f(meanOf(edu, 'phd'), 2)}, so the three steps between levels are ${f(meanOf(edu, 'bachelor') - meanOf(edu, 'high_school'), 2)}, ${f(meanOf(edu, 'master') - meanOf(edu, 'bachelor'), 2)} and ${f(meanOf(edu, 'phd') - meanOf(edu, 'master'), 2)}: unequal, and the last step is the smallest. A single ordinal slope has to compromise between them.`),
    eq('Ordinal encoding against an explicit order', r`\mathrm{ordinal}(c) = \mathrm{index}\big(c \text{ in } [\ell_1 < \ell_2 < \dots < \ell_K]\big) \in \{0, \dots, K-1\}`),
    p(r`Count (frequency) encoding replaces each category by the number of rows that carry it. It uses one column, is trivial to compute for new rows (a category not in the table gets count zero) and tells a model how common the category is, which can be useful when rare categories behave differently. It does not encode which category is which: two categories of the same size receive the same value whatever their mean spend. On the subscriber table city counts are ${unique(city).map(c => c + ' ' + countOf(city, c)).join(', ')}; the correlation between count and spend is only ${f(corrCount, 4)}.`),
    p(r`Binary encoding writes the category's index in base 2. Five categories need three bits, so five categories become three columns instead of five. The columns are not interpretable one by one — bit 0 of a city name means nothing — but they use about $\log_2 K$ columns and each row has roughly half its bits set. Binary encoding is a compression of one-hot for high cardinality; a linear model can in principle represent any function of the category as a linear combination of the bits, but it treats neighbouring indices (000 and 001) as close, which is arbitrary for nominal categories.`),
    eq('Binary encoding', r`\mathrm{binary}(c)_b = \Big\lfloor \frac{\mathrm{index}(c)}{2^b} \Big\rfloor \bmod 2,\qquad b = 0, \dots, \lceil \log_2 K \rceil - 1`),
    p(r`Hashing encoding sends each category through a hash function and uses the remainder modulo $B$ as its bucket. With $B$ columns the encoding uses exactly $B$ columns whatever the cardinality, so it can handle millions of categories without storing a vocabulary. The price is collisions: two categories that hash to the same bucket receive identical features and cannot be told apart by the model. On the subscriber table hashing the five cities into four buckets produces ${H4.collisions} collision (Lahore and Karachi both land in bucket 2); with five buckets there are none.`),
    eq('Hashing trick', r`h(c) = \mathrm{FNV1a}(c) \bmod B,\qquad \mathrm{hash}(c)_k = \mathbf 1[k = h(c)],\qquad k = 0, \dots, B-1`),
    table('Encoded matrices for the city column under the main schemes', ['Scheme', 'Columns', 'Cells (rows × cols)', 'Non-zeros', 'Density', 'Dense bytes', 'rank (no intercept)', 'rank with intercept'], [
      ['one-hot', String(OH.columns.length), OH.columns.length ? ohStats.rows + ' × ' + ohStats.cols : '', String(ohStats.nnz), f(ohStats.density, 4), String(ohStats.bytes), String(rankOH), String(rankOH1)],
      ['dummy (drop first)', String(DM.columns.length), dmStats.rows + ' × ' + dmStats.cols, String(dmStats.nnz), f(dmStats.density, 4), String(dmStats.bytes), String(rankDM), String(rankDM1)],
      ['ordinal', 'not admissible for a nominal column', '—', '—', '—', '—', '—', '—'],
      ['count', '1', '16 × 1', '16', '1.0000', '128', '1', '2'],
      ['binary', String(bin.columns.length), binStats.rows + ' × ' + binStats.cols, String(binStats.nnz), f(binStats.density, 4), String(binStats.bytes), String(binRank), String(binRank1)],
      ['hashing, B = 4', String(H4.columns.length), H4Stats.rows + ' × ' + H4Stats.cols, String(H4Stats.nnz), f(H4Stats.density, 4), String(H4Stats.bytes), String(matrixRank(H4.matrix)), String(matrixRank(H4.matrix.map(r => [1, ...r])))],
    ]),
    oneHotChart,
    p(r`The rank column is the diagnostic. The one-hot matrix alone has rank ${rankOH}, equal to its five columns; adding an intercept gives six columns of rank ${rankOH1}, one short, because the five indicators sum to the intercept. The dummy matrix has four columns of rank ${rankDM} and with the intercept five columns of rank ${rankDM1}: full rank. The binary matrix has three columns of rank ${binRank} and is full rank with an intercept; the hashing matrix has four columns and rank ${matrixRank(H4.matrix)} here because every bucket happens to be hit, but two of its rows are identical.`),
    table('The city indicator matrix: one-hot (five columns) and dummy (four columns, Lahore dropped)', ['Row', 'city', ...OH.columns, 'dummy row'], rows.map((r, i) => [String(i + 1), String(r[3]), ...OHM[i].map(String), DMM[i].join(' ')])),
    example('Encoding a new row',
      'A new subscriber lives in Multan. Give its one-hot and dummy vectors for city, and explain what happens to a subscriber from Peshawar, which does not appear in the training table.',
      [`categories in first-seen order: ${OH.categories.join(', ')}`, `kept by the dummy encoding: ${DM.kept.join(', ')}`],
      r`\mathrm{onehot}(\text{Multan}) = (0, 0, 1, 0, 0),\qquad \mathrm{dummy}(\text{Multan}) = (0, 1, 0, 0)`,
      [r`One-hot: a 1 in the Multan column, 0 in the others: (${OHM[3].join(', ')}).`, r`Dummy: Multan is kept, so (${DMM[3].join(', ')}); Lahore, the dropped reference, would be (${DMM[0].join(', ')}).`, r`Peshawar was not seen in training: the stored specification has no column for it, so the one-hot vector is all zeros (${unseenOH.matrix[0].join(', ')}) and the dummy vector is also all zeros (${unseenDM.matrix[0].join(', ')}); the encoder counts it as ${unseenOH.unknown} unknown value.`],
      r`Multan one-hot (${OHM[3].join(', ')}), dummy (${DMM[3].join(', ')}); an unseen city produces an all-zero row.`,
      r`An all-zero one-hot row is indistinguishable from a missing or dropped category and tells a linear model that Peshawar behaves like the average of the coefficients rather than like any observed city. In practice the encoder must either raise an error, map unseen categories to a reserved "other" bucket, or fall back to the prior in target encoding.`),
    details('Which encoding for which column?', [
      list([
        'Nominal, low cardinality (up to a few dozen categories): one-hot with a linear model that has no intercept, or dummy with an intercept. For tree models any numeric code works; one-hot is still common because it lets a split isolate one category.',
        'Ordinal with a trusted order and roughly equal spacing: ordinal code, or one-hot if the spacing is doubtful. When in doubt, one-hot lets the model learn a separate effect per level.',
        'High cardinality, linear or distance model: target encoding with smoothing (next chapter) or hashing with a sufficiently large number of buckets; one-hot would add thousands of sparse columns.',
        'High cardinality, tree model: count encoding or target encoding; native categorical splits in modern gradient-boosted trees can also be used directly.',
        'Streaming or unknown vocabulary: hashing, because it never needs to store the categories and can absorb unseen ones without error.',
        'Nominal column never use a plain integer code 0, 1, 2: it imposes an order and a spacing that do not exist.',
      ]),
    ]),
  ] },
  { id: 'math', title: 'Target Encoding, Smoothing and the Dummy Trap', kind: 'math' as const, blocks: [
    p(r`Target encoding replaces each category by the mean of the target over the rows of that category. It uses one column, carries the category's relationship with the target directly, and works for any cardinality. The danger is that the category mean is computed from the same rows the model is trained on: a category with one or two rows gets a value that is close to its own target, so the model can partly read the answer from the feature. Smoothing and out-of-fold computation are the two standard defences.`),
    eq('Smoothed target encoding', r`\mathrm{TE}(c) = \frac{\sum_{i:\,x_i=c} y_i + m\,\bar y}{n_c + m} = \frac{n_c}{n_c + m}\,\bar y_c + \frac{m}{n_c + m}\,\bar y`),
    p(r`The formula is a weighted average of the category mean $\bar y_c$ and the overall mean $\bar y$ (the prior). The smoothing constant $m$ is measured in rows: a category with $n_c$ rows gets weight $n_c/(n_c + m)$ on its own mean. At $m = 0$ the encoding is the raw category mean; as $m$ grows every category moves toward the prior, small categories fastest. With $m = 10$ the two-row category Quetta keeps only $2/12$ of its own mean and moves from ${f(meanOf(city, 'Quetta'), 2)} to ${f(teIn.mapping.Quetta, 2)}, while four-row Lahore keeps $4/14$ and moves only from ${f(meanOf(city, 'Lahore'), 2)} to ${f(teIn.mapping.Lahore, 2)}.`),
    table('Target encoding of city by smoothing constant m (target spend, prior ' + f(prior, 2) + ')', ['city', 'rows n', 'mean spend', ...teMs.map(m => 'm = ' + m)], teRows),
    teChart,
    p(r`The same formula applies to the other categorical columns. For plan the raw means are ${unique(plan).map(c => c + ' ' + f(meanOf(plan, c), 2)).join(', ')} and at $m = 10$ they become ${unique(plan).map(c => c + ' ' + f(targetEncode(plan, spend, 10, false).mapping[c], 2)).join(', ')}. For education, which is ordinal, target encoding destroys the order: the encoded values are ${unique(edu).map(c => c + ' ' + f(targetEncode(edu, spend, 10, false).mapping[c], 2)).join(', ')}. That is acceptable when the order is not meaningful for the target, but it discards information a model could use if the effect were monotone.`),
    table('Target encoding of plan by smoothing constant m', ['plan', 'rows n', 'mean spend', 'm = 0', 'm = 5', 'm = 10', 'm = 50'], tePlanRows),
    eq('Leave-one-out target encoding', r`\mathrm{TE}_{\text{LOO}}(i) = \frac{\sum_{j:\,x_j = x_i,\, j \neq i} y_j + m\,\bar y_{-i}}{n_{x_i} - 1 + m}`),
    p(r`Leave-one-out encoding computes the value for row $i$ from the other rows of its category only, so a row's own target never enters its feature. The table compares the in-sample encoding and the leave-one-out encoding at $m = 10$ for the first six rows. Row 1 is a Lahore subscriber with spend 42: the in-sample value is the Lahore mean ${f(teIn.mapping.Lahore, 2)}, while the leave-one-out value is ${f(teLoo.encoded[0], 2)}, computed from the other three Lahore rows with spends ${spend.filter((_, i) => city[i] === 'Lahore' && i !== 0).join(', ')}. The gap is large precisely because the category is small.`),
    table('In-sample versus leave-one-out target encoding at m = 10 (first six rows)', ['Row', 'city', 'spend', 'in-sample m = 10', 'leave-one-out m = 10', 'leave-one-out m = 0'], looRows),
    p(r`Leave-one-out reduces the in-sample optimism but does not remove it: the leave-one-out value for row $i$ is computed from the targets of the other rows, and those rows are in the training set, so the feature is still a function of training targets that the model will fit. The correct procedure for a new row is the ordinary smoothed encoding fitted on the training rows only. In cross-validation the encoding must be refitted inside each training fold; the Data Preprocessing planet quantifies how much the score inflates when it is not.`),
    example('Computing a smoothed target encoding by hand',
      'Compute the smoothed target encoding at m = 10 for Multan and for Quetta using the city table.',
      [`Multan: rows ${city.map((c, i) => (c === 'Multan' ? i + 1 : -1)).filter(i => i > 0).join(', ')}, spends ${spend.filter((_, i) => city[i] === 'Multan').join(', ')}, n = ${countOf(city, 'Multan')}, mean ${f(meanOf(city, 'Multan'), 4)}`, `Quetta: rows ${city.map((c, i) => (c === 'Quetta' ? i + 1 : -1)).filter(i => i > 0).join(', ')}, spends ${spend.filter((_, i) => city[i] === 'Quetta').join(', ')}, n = ${countOf(city, 'Quetta')}, mean ${f(meanOf(city, 'Quetta'), 4)}`, `prior: ${f(prior, 2)}`],
      r`\mathrm{TE}(c) = \frac{n_c\,\bar y_c + m\,\bar y}{n_c + m}`,
      [r`Multan: $(3 \times ${f(meanOf(city, 'Multan'), 4)} + 10 \times ${f(prior, 2)}) / 13 = ${f(teIn.mapping.Multan, 4)}$.`, r`Quetta: $(2 \times ${f(meanOf(city, 'Quetta'), 4)} + 10 \times ${f(prior, 2)}) / 12 = ${f(teIn.mapping.Quetta, 4)}$.`, r`Check against the raw mean: Multan moved from ${f(meanOf(city, 'Multan'), 2)} to ${f(teIn.mapping.Multan, 2)} (a shift of ${f(teIn.mapping.Multan - meanOf(city, 'Multan'), 2)}), Quetta from ${f(meanOf(city, 'Quetta'), 2)} to ${f(teIn.mapping.Quetta, 2)} (a shift of ${f(teIn.mapping.Quetta - meanOf(city, 'Quetta'), 2)}). The smaller category moves more.`],
      r`TE(Multan) = ${f(teIn.mapping.Multan, 3)}, TE(Quetta) = ${f(teIn.mapping.Quetta, 3)} at m = 10.`,
      r`Smoothing shrinks each category toward the prior in proportion to $m/(n_c + m)$, which is the shrinkage that makes target encoding usable on small categories.`),
    h3('The dummy trap in numbers'),
    p(r`Regressing spend on the city indicators shows the trap directly. With dummy encoding and an intercept the least-squares fit is spend = ${f(olsDummy.beta[0], 3)} + ${f(olsDummy.beta[1], 3)} × Karachi + ${f(olsDummy.beta[2], 3)} × Multan + ${f(olsDummy.beta[3], 3)} × Islamabad + ${f(olsDummy.beta[4], 3)} × Quetta: the intercept is the Lahore mean ${f(meanOf(city, 'Lahore'), 3)} and each coefficient is a difference from Lahore. The same fit on the five one-hot columns without an intercept gives coefficients ${olsOneNoInt.beta.map(v => f(v, 3)).join(', ')} — the five city means directly. Both have $R^2 = ${f(olsDummy.r2, 4)}$ and the same fitted values.`),
    eq('Coefficients of the two parameterisations', r`\beta^{\text{dummy}}_k = \bar y_k - \bar y_{\text{ref}},\qquad \beta^{\text{one-hot}}_k = \bar y_k,\qquad \hat y \text{ identical}`),
    p(r`If the intercept is kept together with all five indicators, the six columns have rank ${rankOH1} and the normal equations are singular: a numerical solver returns some arbitrary split of the Lahore level between the intercept and the Lahore coefficient (here an intercept of ${f(olsOneInt.beta[0], 3)} and a Lahore coefficient of ${f(olsOneInt.beta[1], 3)} whose sum is ${f(olsOneInt.beta[0] + olsOneInt.beta[1], 3)}, the Lahore mean), with large standard errors. The fit is the same but the coefficients no longer have a clean interpretation.`),
    table('Least-squares coefficients for spend on city: dummy with intercept versus one-hot without intercept', ['Category', 'Dummy model (difference from Lahore)', 'One-hot model (level)', 'Mean spend'], [['Lahore (reference)', f(olsDummy.beta[0], 3), f(olsOneNoInt.beta[0], 3), f(meanOf(city, 'Lahore'), 3)], ...unique(city).slice(1).map((c, i) => [c, f(olsDummy.beta[i + 1], 3), f(olsOneNoInt.beta[i + 1], 3), f(meanOf(city, c), 3)]), ['R²', f(olsDummy.r2, 4), f(olsOneNoInt.r2, 4), '—']]),
    example('Ordinal or one-hot for education?',
      'Compare a one-column ordinal encoding of education with a three-column dummy encoding on the subscriber table: report the fitted R² of each and explain the difference.',
      [`ordinal codes (high school, bachelor, master, PhD = 0, 1, 2, 3): ${ordEdu.join(', ')}`, `mean spend by level: ${EDUCATION_ORDER.map(l => l + ' ' + f(meanOf(edu, l), 2)).join(', ')}`],
      r`\hat y = \beta_0 + \beta_1\,\mathrm{ordinal}(c) \quad\text{versus}\quad \hat y = \beta_0 + \sum_{k=1}^{3}\beta_k\,\mathbf 1[c = \ell_k]`,
      [r`Ordinal: spend = ${f(olsOrd.beta[0], 3)} + ${f(olsOrd.beta[1], 3)} × code, with $R^2 = ${f(olsOrd.r2, 4)}$ and correlation between code and spend ${f(corrOrd, 4)}.`, r`Dummy: intercept ${f(olsEdu.beta[0], 3)} (high school) plus ${olsEdu.beta.slice(1).map(v => f(v, 3)).join(', ')} for bachelor, master and PhD, with $R^2 = ${f(olsEdu.r2, 4)}$.`, r`The dummy model fits better because the step from bachelor to master (${f(meanOf(edu, 'master') - meanOf(edu, 'bachelor'), 2)}) is larger than the step from high school to bachelor (${f(meanOf(edu, 'bachelor') - meanOf(edu, 'high_school'), 2)}), which a single slope cannot represent.`],
      r`Ordinal R² ${f(olsOrd.r2, 4)} against dummy R² ${f(olsEdu.r2, 4)}: the ordinal code is a good but not exact summary of an ordered effect.`,
      r`An ordinal encoding is a one-parameter model of the category effect. It is efficient when the effect is roughly linear in the level and biased when it is not. With four levels and sixteen rows the dummy encoding costs three parameters; with forty levels it would cost thirty-nine and the trade-off would favour the ordinal code or a monotone spline.`),
  ] },
  { id: 'advanced', title: 'Cardinality, Collisions, Memory and Generalisation', kind: 'advanced' as const, blocks: [
    p(r`Encoding choices are a trade-off between information, dimensionality and memory. One-hot encoding of a column with $K$ categories adds $K$ columns of which exactly one is non-zero per row. Stored as dense 64-bit floats, a column of $K$ categories over $n$ rows costs $8nK$ bytes, almost all of it zeros; stored as a sparse matrix with one index per non-zero it costs about $8n$ bytes plus the vocabulary. The table below shows how the cost grows for the subscriber table as the encoding varies.`),
    eq('Dense cost and density of one-hot encoding', r`\mathrm{density} = \frac{n}{nK} = \frac{1}{K},\qquad \mathrm{bytes}_{\text{dense}} = 8\,n\,K,\qquad \mathrm{bytes}_{\text{sparse}} \approx 8\,n + 8\,K`),
    table('Cost of the city encoding under each scheme on the 16-row table (dense 64-bit floats)', ['Scheme', 'Columns', 'Non-zeros', 'Density', 'Dense bytes', 'Bytes per row'], [
      ['one-hot', String(ohStats.cols), String(ohStats.nnz), f(ohStats.density, 4), String(ohStats.bytes), f(ohStats.bytes / 16, 1)],
      ['dummy', String(dmStats.cols), String(dmStats.nnz), f(dmStats.density, 4), String(dmStats.bytes), f(dmStats.bytes / 16, 1)],
      ['binary', String(binStats.cols), String(binStats.nnz), f(binStats.density, 4), String(binStats.bytes), f(binStats.bytes / 16, 1)],
      ['hashing, B = 4', String(H4Stats.cols), String(H4Stats.nnz), f(H4Stats.density, 4), String(H4Stats.bytes), f(H4Stats.bytes / 16, 1)],
      ['count or target', '1', '16', '1.0000', '128', '8.0'],
    ]),
    p(r`For a column with a million categories and a million rows, one-hot stored densely would need $8 \times 10^{12}$ bytes, a terabyte, while the sparse representation needs about 8 megabytes of indices plus the vocabulary. The sparse form is why libraries provide a sparse matrix type and why linear models with one-hot columns are practical at all. Hashing removes the vocabulary entirely: the cost is $8nB$ dense bytes or about $8n$ sparse bytes, and a new category is absorbed without any change to the model.`),
    h3('Collisions in the hashing trick'),
    table('Hashing the five city names into B buckets (FNV-1a modulo B)', ['Buckets B', 'Columns', 'Collisions', 'Bucket of rows 1 to 16', 'Outcome'], hashRows),
    hashChart,
    p(r`The number of collisions is not monotone in $B$. With two or three buckets several cities share a bucket; with four buckets only Lahore and Karachi collide; with five buckets the five names happen to map to five distinct buckets; with six and eight buckets new collisions appear again because a different modulus reshuffles the remainders. In general the expected number of collisions among $K$ distinct categories in $B$ buckets is about $K - B(1 - (1 - 1/B)^K)$, which is close to $K^2/(2B)$ when $K \ll B$: collisions become rare only when the number of buckets is much larger than the number of categories. Hashing is a deliberate approximation, chosen when the vocabulary is too large to store or changes continuously; a collision means two categories share a weight, which is acceptable for rare categories and harmful for common ones.`),
    eq('Expected collisions among K categories in B buckets', r`\mathbb E[\text{collisions}] = K - B\Big(1 - \big(1 - \tfrac{1}{B}\big)^K\Big) \approx \frac{K^2}{2B}\quad (K \ll B)`),
    p(r`Binary encoding sits between one-hot and hashing. It keeps the vocabulary (so no collisions) and uses $\lceil \log_2 K \rceil$ columns. For city, five categories give three bit columns: ${bin.columns.join(', ')}. The encoded rows are ${rows.map((_, i) => bin.matrix[i].join('')).join(', ')}. The bits are arbitrary functions of the category order — bit 0 correlates with spend at ${f(pearson(bin.matrix.map(r => r[0]), spend), 3)} simply because the first-seen categories happen to be ordered by spend — so a model using the bits learns an arbitrary linear combination that can represent the category means but has no interpretable coefficients.`),
    table('Binary encoding of city: three bit columns for five categories', ['Row', 'city', ...bin.columns], rows.map((r, i) => [String(i + 1), String(r[3]), ...bin.matrix[i].map(String)])),
    h3('Target encoding and generalisation'),
    p(r`The in-sample correlation between the target-encoded city and spend is ${f(pearson(teIn.encoded, spend), 4)} at $m = 10$, and a one-feature regression on it reaches $R^2 = ${f(olsTeIn.r2, 4)}$. That number is optimistic: the encoded value for each row contains that row's own target. With leave-one-out encoding at the same smoothing the correlation falls to ${f(pearson(teLoo.encoded, spend), 4)} and the in-sample $R^2$ to ${f(olsTeLoo.r2, 4)}; without smoothing, leave-one-out gives correlation ${f(pearson(teLoo0.encoded, spend), 4)} and $R^2 = ${f(olsTeLoo0.r2, 4)}$. The gap between ${f(olsTeIn.r2, 4)} and ${f(olsTeLoo.r2, 4)} is the optimism that in-sample target encoding buys on sixteen rows, and it is why the encoding must be computed from the training fold only.`),
    eq('Optimism of in-sample target encoding', r`\mathrm{Corr}\big(\mathrm{TE}_{\text{in}}(x_i), y_i\big) > \mathrm{Corr}\big(\mathrm{TE}_{\text{LOO}}(x_i), y_i\big) \quad \text{whenever } n_{x_i} \text{ is small}`),
    p(r`Smoothing alone does not fix the optimism: at $m = 10$ the in-sample $R^2$ is still ${f(olsTeIn.r2, 4)}. It limits how extreme a small category's value can be, which helps generalisation to new rows of the same category, but the training rows still see their own targets. The proper procedure has two parts: fit the mapping on the training rows only (or inside each cross-validation fold), and for the training rows themselves consider an inner leave-one-out or an inner cross-validation encoding so that the model does not overfit the mapping. The Data Preprocessing planet quantifies the cross-validation inflation that comes from fitting the mapping once on all rows.`),
    note('warn', 'Target encoding is a supervised transformation', r`Every other encoding in this planet is a function of the category alone. Target encoding is a function of the category and the target, so it carries the same leakage risk as feature selection: computing it on all rows before a train/test split or before cross-validation lets the held-out targets into the features. The Data Preprocessing planet reproduces the inflation on a synthetic high-cardinality table.`),
  ] },
  { id: 'applications', title: 'Choosing an Encoding in Practice', kind: 'applications' as const, blocks: [
    p(r`The table below is a starting point for choosing an encoding from the column type, the cardinality and the model family. It is a default, not a rule: the right test is whether the encoded features let the chosen model generalise to new rows, measured by cross-validation with the encoding fitted inside each fold.`),
    table('Encoding choices by column type, cardinality and model family', ['Situation', 'First choice', 'Alternative', 'Avoid', 'Reason'], [
      ['Nominal, K ≤ 20, linear model with intercept', 'Dummy (drop first)', 'One-hot without intercept', 'One-hot with intercept', 'The dummy trap makes one-hot plus intercept singular'],
      ['Nominal, K ≤ 20, tree or boosting model', 'One-hot or native categorical split', 'Any integer code', 'Ordinal code if order is false', 'Trees are invariant to monotone codes but cannot isolate a category from an arbitrary integer code as cleanly'],
      ['Ordinal with trusted equal spacing', 'Ordinal code', 'One-hot', 'Target encoding', 'The code uses one parameter and keeps the order'],
      ['Ordinal with unequal spacing', 'One-hot or dummy', 'Monotone spline of the ordinal code', 'Plain ordinal code', 'A single slope forces equal steps'],
      ['Nominal, K between 20 and a few hundred', 'Target encoding with smoothing, fitted inside folds', 'Hashing with B ≈ 4K', 'One-hot in a distance model', 'One-hot explodes dimensionality and dilutes distances'],
      ['Nominal, K in the thousands or open vocabulary', 'Hashing', 'Count encoding', 'One-hot', 'Hashing uses fixed memory and absorbs unseen categories'],
      ['Any column with categories seen only once or twice', 'Count encoding or target encoding with large m', 'Group rare categories into "other"', 'Raw target encoding with m = 0', 'Single-row categories give the model their own target'],
    ]),
    eq('Leakage-free target encoding inside a fold', r`\phi^{(\text{train})} = \text{fit on training rows only},\qquad \tilde X_{\text{val}} = \phi^{(\text{train})}(X_{\text{val}}),\qquad \text{unseen category} \mapsto \bar y_{\text{train}}`),
    code('python', `import pandas as pd
from sklearn.model_selection import KFold
from sklearn.linear_model import Ridge
from sklearn.preprocessing import OneHotEncoder, TargetEncoder, OrdinalEncoder

# 1. One-hot or dummy with an intercept: drop the first category (drop='first'), or keep all and set fit_intercept=False.
ohe = OneHotEncoder(handle_unknown="ignore", drop="first", sparse_output=True)
X_city = ohe.fit_transform(train[["city"]])        # fitted on training rows only
X_new = ohe.transform(new_rows[["city"]])           # unseen city -> all zeros (reference)

# 2. Ordinal with an explicit, trusted order.
oe = OrdinalEncoder(categories=[["high_school", "bachelor", "master", "phd"]])
X_edu = oe.fit_transform(train[["education"]])

# 3. Target encoding inside cross-validation: the encoder is refitted in every training fold.
#    TargetEncoder uses an internal cross-fitting on the training rows to avoid the in-sample optimism.
kf = KFold(n_splits=5, shuffle=True, random_state=0)
scores = []
for tr, va in kf.split(train):
    te = TargetEncoder(smooth=10.0, target_type="continuous")
    Xtr = te.fit_transform(train.iloc[tr][["city"]], train.iloc[tr]["spend"])
    Xva = te.transform(train.iloc[va][["city"]])
    model = Ridge(alpha=1.0).fit(Xtr, train.iloc[tr]["spend"])
    scores.append(model.score(Xva, train.iloc[va]["spend"]))
`, 'A scikit-learn sketch: one-hot with drop="first" for a linear model with an intercept, ordinal only with an explicit order, and target encoding refitted inside every cross-validation fold.'),
    h3('Common pitfalls'),
    list([
      'One-hot plus an intercept: the dummy trap. Drop one indicator or remove the intercept.',
      'Assigning integer codes to a nominal column: the model is told that Multan is between Karachi and Islamabad.',
      'Fitting the encoder on all rows before splitting: for one-hot the vocabulary leaks unseen test categories into the training columns; for target encoding the test targets leak into the features.',
      'Forgetting unseen categories at prediction time: decide in advance whether an unseen category gives an all-zero row, a reserved "other" category, or the training prior.',
      'Hashing into too few buckets: collisions merge distinct categories; choose the number of buckets from the expected cardinality, not from the sample at hand.',
      'Using the count encoding from the full dataset at prediction time: a count computed including test rows differs from the training count, so store the training mapping.',
      'Target encoding a column with single-row categories and no smoothing: the feature equals the target for those rows.',
      'Dropping the first category by name rather than by a fixed training reference: the reference must be stored so that new rows are encoded against the same baseline.',
    ], true),
    h3('Limitations and scope'),
    p(r`This planet covers single-column encodings of categorical features. Interactions between categorical columns (city × plan) multiply cardinalities and are handled by feature crosses or by tree models that learn them implicitly. Ordered text, free text and dates have their own representations (tokenisation, embeddings, cyclical sin/cos features) that are outside this planet. And the encodings shown here assume categories are known and stable; concept drift, where categories change meaning over time, requires re-fitting the encoding and monitoring the distribution of codes.`),
  ] },
  { id: 'lab', title: 'Encoding Laboratory', kind: 'lab' as const, blocks: [
    lab(),
    p(r`The laboratory uses the same sixteen-row subscriber table as the guide. Choose a categorical column — city, plan, channel or education — and an encoding scheme, and the table shows every encoded feature value next to the raw category and the spend target. The statistics grid reports the number of output columns, the number of non-zero entries, the density, the dense memory footprint and the rank of the encoded matrix with and without an intercept, which is the dummy trap in one number. The target-encoding controls change the smoothing constant m, the hashing controls change the number of buckets B, and the intercept toggle shows how the rank of the encoded matrix changes.`),
    list([
      'With city and one-hot, confirm 5 output columns, 16 non-zero entries, density 20% and rank 5 for 6 columns with an intercept (collinear).',
      'Switch to dummy: 4 columns, 12 non-zeros, rank 5 for 5 columns with the intercept (full rank). Lahore is the all-zero reference row.',
      'Switch to education and ordinal: the codes are 0, 1, 2, 3 in the stated order. Switch to city and ordinal: the scheme is refused because the column is nominal.',
      'With city and count, check the mapping: Lahore and Karachi have count 4, Quetta 2. The mean spend by category bar chart is unchanged, showing that count does not know which category is which.',
      'With city and binary, confirm three bit columns for five categories; read the encoded values of rows 1 to 6 as 000, 100, 000, 010, 100, 110.',
      'With city and hashing at B = 4, read the collision count (1, Lahore and Karachi share bucket 2); try B = 2, 3, 5, 6 and 8 and watch the collision count rise and fall.',
      'With city and target, move the smoothing slider from 0 to 50: every encoded value moves toward the prior 80.25, Quetta fastest. Compare the gold bars with the grey category means.',
    ]),
    note('info', 'What the lab computes', r`The lab calls fitOneHot and applyOneHot for one-hot and dummy, ordinalEncode with the stated education order, countEncode, binaryEncode and hashEncode for count, binary and hashing, and targetEncode from the shared data-preparation core for smoothed target encoding with the smoothing constant you set. matrixStats reports rows, columns, non-zeros, density and dense bytes; matrixRank reports the rank by Gaussian elimination with partial pivoting. Target encoding in the lab is computed in-sample on all sixteen rows, the optimistic version; the Data Preprocessing planet shows how fitting it inside folds changes the score.`),
  ] },
  { id: 'practice', title: 'Practice and References', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'A nominal column has 6 categories and the model includes an intercept. How many indicator columns should a dummy encoding produce, and how many would one-hot produce?', options: ['6 and 6', '5 and 6', '6 and 5', '5 and 5'], correct: 1, why: 'Dummy drops one reference category, leaving K − 1 = 5 columns; one-hot keeps all K = 6. With an intercept, one-hot is singular.' },
      { q: 'What is the dummy trap?', options: ['Dropping too many categories', 'The indicator columns sum to the intercept column, so the design matrix with an intercept is rank deficient', 'Encoding a dummy category as zero', 'Using dummy variables in a tree model'], correct: 1, why: 'For every row the sum of the one-hot indicators is 1, which is the intercept column. With an intercept the K indicators plus the intercept span only K dimensions.' },
      { q: 'For city, the one-hot matrix has rank 5 with 5 columns and the [1 | one-hot] matrix has rank 5 with 6 columns. What does this show?', options: ['The data are corrupt', 'One of the six columns is a linear combination of the others (the dummy trap)', 'The matrix has full rank', 'Rank cannot be computed with an intercept'], correct: 1, why: 'Six columns of rank five means one column is redundant; here the sum of the five indicators equals the intercept.' },
      { q: 'Education has four ordered levels with mean spend 40, 70, 102 and 123. Which encoding imposes the strongest assumption on the effect?', options: ['One-hot', 'Dummy', 'Ordinal code 0 to 3', 'Target encoding'], correct: 2, why: 'The ordinal code forces a single slope, so equal steps between adjacent levels and a linear effect. The observed steps (30, 32, 21) are not equal.' },
      { q: 'Which encoding never needs to store a vocabulary and can absorb unseen categories without error?', options: ['One-hot', 'Ordinal', 'Hashing', 'Dummy'], correct: 2, why: 'Hashing computes the bucket directly from the category string, so there is no vocabulary to store and any string maps to a bucket. The price is possible collisions.' },
      { q: 'Five categories are hashed into four buckets. What is the minimum number of collisions and why?', options: ['0, because hashing is injective', 'At least 1, by the pigeonhole principle', 'Exactly 5', 'It depends on the hash function'], correct: 1, why: 'Five categories cannot occupy four buckets without at least two sharing one; the observed count is 1 here (Lahore and Karachi both land in bucket 2).' },
      { q: 'In smoothed target encoding with m = 10, which category moves furthest toward the prior?', options: ['The largest category', 'The smallest category', 'All categories move equally', 'The category with the largest mean'], correct: 1, why: 'The weight on the category mean is n/(n + m), so a category with few rows keeps little of its own mean. Quetta with two rows keeps 2/12.' },
      { q: 'In-sample target encoding gives R² 0.559 for city on the subscriber table, leave-one-out gives 0.151. Why the gap?', options: ['Leave-one-out is buggy', 'In-sample encoding uses each row’s own target in its feature, so the model partly reads the answer', 'Smoothing was applied only to leave-one-out', 'The city means are wrong'], correct: 1, why: 'With two to four rows per city, the in-sample category mean contains the row’s own target. Leave-one-out removes that row, so the feature no longer encodes it directly.' },
      { q: 'A new subscriber lives in a city that was not in the training table. What does applyOneHot return for a stored one-hot specification?', options: ['An error', 'A row of ones', 'An all-zero row, counted as unknown', 'A random indicator'], correct: 2, why: 'The specification has no column for the unseen category, so every kept column is 0 and the encoder counts the value as unknown. An all-zero row is indistinguishable from the reference category in a dummy encoding.' },
      { q: 'Why is a plain integer code 0, 1, 2 inappropriate for a nominal column such as city?', options: ['It uses too much memory', 'It tells the model the categories are ordered and equally spaced', 'It cannot be used with trees', 'It always causes collisions'], correct: 1, why: 'A linear model on the code treats a move from category 0 to 2 as twice a move from 0 to 1 and treats the order as meaningful. Nominal categories have no such structure.' },
      { q: 'Which encoding produces the fewest columns for a column with 1,000 categories?', options: ['One-hot', 'Dummy', 'Binary', 'Ordinal'], correct: 2, why: 'Binary encoding uses about log2(1000) ≈ 10 columns; one-hot uses 1,000 and dummy 999. Ordinal is not admissible for a nominal column.' },
    ]),
    exercises([
      { level: 'basic', q: 'A column has categories A, B, C, A, D. Give the one-hot vectors for A and D, and the dummy vectors when A is the reference.', hint: 'One-hot has one column per category in first-seen order.', answer: 'Categories in first-seen order: A, B, C, D. One-hot: A = (1,0,0,0), D = (0,0,0,1). Dummy with A dropped: A = (0,0,0), D = (0,0,1).' },
      { level: 'basic', q: 'A category has 5 rows with mean target 20 and the overall mean is 50. Compute its smoothed target encoding for m = 0, 5 and 20.', hint: 'TE = (n × mean + m × prior) / (n + m).', answer: 'm = 0: 20. m = 5: (100 + 250)/10 = 35. m = 20: (100 + 1000)/25 = 44. The larger m pulls the value closer to the prior 50.' },
      { level: 'intermediate', q: 'On the subscriber table, compute the leave-one-out target encoding at m = 0 for row 3 (Lahore, spend 120).', hint: 'Use the other Lahore rows only: rows 1, 8 and 12 with spends 42, 70 and 98.', answer: '(42 + 70 + 98) / 3 = 70.0. The in-sample value at m = 0 is the Lahore mean (42 + 70 + 98 + 120)/4 = 82.5, which contains row 3’s own spend of 120.' },
      { level: 'intermediate', q: 'A column has 50 categories and 2,000 rows. How many columns does one-hot add, what is the density, and how many bytes does the dense float64 matrix use?', hint: 'Each row has one non-zero; dense bytes = 8 × rows × columns.', answer: '50 columns; density = 1/50 = 2%; dense bytes = 8 × 2000 × 50 = 800,000 bytes (0.8 MB). A sparse representation stores one index per row plus a vocabulary of 50.' },
      { level: 'intermediate', q: 'Using the expected-collision approximation K²/(2B), how many buckets B should you choose for 500 categories if you want an expected 5 collisions?', hint: 'Set 500² / (2B) = 5.', answer: 'B = 250,000 / 10 = 25,000 buckets. That is about 50 buckets per category: collisions become rare only when B is much larger than K.' },
      { level: 'challenge', q: 'A colleague fits ridge regression with an intercept on one-hot encoded city and reports that the solver warns about a singular matrix and the city coefficients changed when they re-ran with a different solver. Explain what happened and fix it.', hint: 'Think about the rank of [1 | one-hot] and what ridge does to a singular system.', answer: 'One-hot city has 5 columns plus an intercept; the indicators sum to the intercept so the six columns have rank 5. Ridge adds λI to the normal equations, which makes the system solvable but distributes the common level arbitrarily between the intercept and the five indicators, so the coefficients depend on λ and on numerical details. Fix: drop one indicator (dummy encoding with the dropped category as the reference), or remove the intercept and keep all indicators so the coefficients are the city means.' },
      { level: 'challenge', q: 'A model has a high-cardinality column (a postcode with 3,000 categories) and 10,000 training rows. Compare one-hot, hashing with B = 3,000, and smoothed target encoding for a logistic regression, on memory, unseen postcodes and leakage.', hint: 'One-hot gives about 3.3 rows per column; target encoding is supervised.', answer: 'One-hot: 3,000 sparse columns, about 3.3 rows per column, so most coefficients are fitted on tiny samples and unseen postcodes give all-zero rows. Hashing with B = 3,000: fixed memory, unseen postcodes hash to a bucket without error, expected collisions about 3,000²/(2 × 3,000) = 1,500 category pairs sharing a bucket. Target encoding: one column, strong signal but supervised, so it must be fitted inside each training fold and smoothed heavily because the average category has 3.3 rows; unseen postcodes fall back to the training prior. Target encoding with an inner cross-fitting or hashing are the usual choices; one-hot is not.' },
    ]),
    refs([
      'Géron, A. (2022). Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow (3rd ed.). O’Reilly Media.',
      'Hastie, T., Tibshirani, R., & Friedman, J. (2009). The Elements of Statistical Learning (2nd ed.). Springer. https://doi.org/10.1007/978-0-387-84858-7',
      'Molnar, C. (2025). Interpretable Machine Learning (3rd ed.). https://christophm.github.io/interpretable-ml-book/',
      'Micci-Barreca, D. (2001). A preprocessing scheme for high-cardinality categorical attributes in classification and prediction problems. ACM SIGKDD Explorations Newsletter, 3(1), 27–32. https://doi.org/10.1145/507533.507538',
      'Weinberger, K., Dasgupta, A., Langford, J., Smola, A., & Attenberg, J. (2009). Feature hashing for large scale multitask learning. Proceedings of the 26th International Conference on Machine Learning, 1113–1120. https://doi.org/10.1145/1553374.1553516',
      'Cohen, J. D. (1997). Recursive hashing functions for n-grams. ACM Transactions on Information Systems, 15(3), 291–320. https://doi.org/10.1145/256163.256168',
      'sklearn developers. Preprocessing data: encoding categorical features. scikit-learn User Guide. https://scikit-learn.org/stable/modules/preprocessing.html#encoding-categorical-features',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'encoding',
  title: 'Encoding',
  subtitle: 'One-hot, dummy, ordinal, count, binary, hashing and smoothed target encoding of categorical features',
  intro: r`Models need numbers; tables contain cities, plans, channels and education levels. This planet derives the standard encodings — one-hot, dummy, ordinal, count, binary and hashing — and the supervised target encoding with smoothing and leave-one-out, and shows on a reproducible sixteen-row subscriber table exactly what each encoding writes into the feature matrix. It quantifies the dummy trap through matrix rank, the collision behaviour of the hashing trick, the memory cost of dense one-hot, and the optimism that in-sample target encoding creates. The interactive laboratory lets you switch column and scheme and read the encoded values, density, rank and target-encoding curve.`,
}, chapters)

export default content
