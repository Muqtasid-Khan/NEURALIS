import { useMemo, useState } from 'react'
import { Bars, DataTable, LabShell, Picker, Range, StatGrid, num, pct } from './parts'
import { ENCODING_TABLE, EDUCATION_ORDER, fitOneHot, applyOneHot, ordinalEncode, countEncode, binaryEncode, hashEncode, matrixRank, matrixStats, encodeNewValue, type UnknownPolicy } from '../../ml/prep'
import { targetEncode } from '../../ml/dataprep'

type ColId = 'city' | 'plan' | 'channel' | 'education'
type SchemeId = 'onehot' | 'dummy' | 'ordinal' | 'count' | 'binary' | 'hash' | 'target'

const SCHEME_NAMES: Record<SchemeId, string> = {
  onehot: 'one-hot: one indicator column per category',
  dummy: 'dummy: one indicator per category, first dropped',
  ordinal: 'ordinal: integer code from a stated order',
  count: 'count (frequency): number of rows in the category',
  binary: 'binary: category index in base 2',
  hash: 'hashing: FNV-1a modulo the number of buckets',
  target: 'target: smoothed mean of spend per category',
}

const SCHEME_OPTIONS: { id: SchemeId; name: string }[] = [
  { id: 'onehot', name: 'one-hot' },
  { id: 'dummy', name: 'dummy (drop first)' },
  { id: 'ordinal', name: 'ordinal' },
  { id: 'count', name: 'count / frequency' },
  { id: 'binary', name: 'binary' },
  { id: 'hash', name: 'hashing' },
  { id: 'target', name: 'target (smoothed)' },
]

const COL_OPTIONS: { id: ColId; name: string }[] = [
  { id: 'city', name: 'city (5 categories, nominal)' },
  { id: 'plan', name: 'plan (3 categories, nominal)' },
  { id: 'channel', name: 'channel (3 categories, nominal)' },
  { id: 'education', name: 'education (4 levels, ordinal)' },
]

const ORDERS: Record<ColId, string[] | null> = {
  city: null, plan: null, channel: null,
  education: ['high_school', 'bachelor', 'master', 'phd'],
}

export default function EncodingLab() {
  const { columns, rows } = ENCODING_TABLE
  const [colId, setColId] = useState<ColId>('city')
  const [scheme, setScheme] = useState<SchemeId>('onehot')
  const [smoothing, setSmoothing] = useState(10)
  const [buckets, setBuckets] = useState(4)
  const [withIntercept, setWithIntercept] = useState(true)
  const [newValue, setNewValue] = useState('Peshawar')
  const [policy, setPolicy] = useState<UnknownPolicy>('represent')

  const raw = useMemo(() => rows.map(r => r[columns.indexOf(colId)]) as string[], [rows, columns, colId])
  const spend = useMemo(() => rows.map(r => r[columns.indexOf('spend')]) as number[], [rows, columns])
  const order = ORDERS[colId]

  // Apply the chosen scheme to the raw column.
  const enc = useMemo(() => {
    if (scheme === 'onehot' || scheme === 'dummy') {
      const spec = fitOneHot(raw, { prefix: colId, dropFirst: scheme === 'dummy' })
      const res = applyOneHot(raw, spec)
      return { kind: 'matrix' as const, head: spec.columns, matrix: res.matrix, categories: spec.categories, unknown: res.unknown }
    }
    if (scheme === 'ordinal') {
      if (!order) return null
      const codes = ordinalEncode(raw, order)
      return { kind: 'vector' as const, head: [colId + '_code'], matrix: codes.map(c => [c]), note: 'codes 0 to ' + (order.length - 1) + ' in the order ' + order.join(' < ') }
    }
    if (scheme === 'count') {
      const ce = countEncode(raw)
      return { kind: 'vector' as const, head: [colId + '_count'], matrix: ce.encoded.map(c => [c]), note: 'counts per category: ' + Object.entries(ce.mapping).map(([k, v]) => k + ' ' + v).join(', ') }
    }
    if (scheme === 'binary') {
      const b = binaryEncode(raw)
      return { kind: 'matrix' as const, head: b.columns, matrix: b.matrix, categories: b.categories, unknown: 0, note: 'category index in base 2, least significant bit first; ' + b.columns.length + ' columns for ' + b.categories.length + ' categories' }
    }
    if (scheme === 'hash') {
      const h = hashEncode(raw, buckets)
      return { kind: 'matrix' as const, head: h.columns, matrix: h.matrix, categories: h.columns, unknown: 0, collisions: h.collisions, distinct: h.distinct }
    }
    const te = targetEncode(raw, spend, smoothing, false)
    return { kind: 'vector' as const, head: [colId + '_target'], matrix: te.encoded.map(v => [v]), mapping: te.mapping, prior: te.prior }
  }, [raw, scheme, colId, order, buckets, smoothing, spend])

  const categories = useMemo(() => Array.from(new Set(raw)), [raw])
  const spec = useMemo(() => (scheme === 'onehot' || scheme === 'dummy' ? fitOneHot(raw, { prefix: colId, dropFirst: scheme === 'dummy' }) : null), [raw, scheme, colId])
  const stats = enc ? matrixStats(enc.matrix) : null
  const aug = enc ? enc.matrix.map(r => (withIntercept ? [1, ...r] : [...r])) : []
  const rank = enc ? matrixRank(aug) : 0
  const nCols = enc ? enc.matrix[0].length : 0

  const catCount = useMemo(() => {
    const m = new Map<string, number>()
    for (const v of raw) m.set(v, (m.get(v) ?? 0) + 1)
    return m
  }, [raw])
  const catMean = useMemo(() => {
    const s = new Map<string, number>(), c = new Map<string, number>()
    raw.forEach((v, i) => { s.set(v, (s.get(v) ?? 0) + spend[i]); c.set(v, (c.get(v) ?? 0) + 1) })
    return categories.map(k => (s.get(k) ?? 0) / (c.get(k) ?? 1))
  }, [raw, spend, categories])
  const teMap = scheme === 'target' && enc && 'mapping' in enc ? enc.mapping : null
  const priorAll: number = spend.reduce((s, v) => s + v, 0) / spend.length
  const tePrior: number = scheme === 'target' && enc && 'prior' in enc ? (enc.prior ?? priorAll) : priorAll
  const bars = categories.map((k, i) => ({ label: k, value: teMap ? teMap[k] : catMean[i], color: teMap ? '#E8B45B' : '#91A4B5' }))

  const statItems: [string, string][] = [
    ['column', colId],
    ['scheme', SCHEME_NAMES[scheme]],
    ['output columns', enc ? String(nCols) : 'not applicable'],
    ['cells (rows × columns)', enc ? String(enc.matrix.length) + ' × ' + nCols : '—'],
    ['non-zero entries', stats ? String(stats.nnz) : '—'],
    ['density', stats ? pct(stats.density, 1) : '—'],
    ['dense float64 bytes', stats ? stats.bytes.toLocaleString('en-US') : '—'],
    ['rank of [' + (withIntercept ? '1 | ' : '') + 'encoded]', enc ? String(rank) : '—'],
    ['columns including intercept', enc ? String(nCols + (withIntercept ? 1 : 0)) : '—'],
    ['full column rank?', enc ? (rank === nCols + (withIntercept ? 1 : 0) ? 'yes' : 'no — collinear') : '—'],
  ]

  // A test row whose value may be absent from the training table. The encoder is fitted on the training rows only.
  const unseen = (() => {
    if (!newValue.trim() || (scheme === 'ordinal' && !order)) return null
    try { return { ok: encodeNewValue(newValue.trim(), raw, scheme, { policy, order, y: spend, smoothing, buckets }), error: '' } }
    catch (e) { return { ok: null, error: (e as Error).message } }
  })()
  const UNSEEN_NOTE: Record<SchemeId, string> = {
    onehot: 'All zeros: no training row looks like this, so the model falls back to its baseline.',
    dummy: 'All zeros would look exactly like the reference category, so an is_unknown column marks the difference.',
    ordinal: 'The reserved code -1 marks an unknown level. A linear model will treat it as below the lowest level, so raising an error is often safer.',
    count: 'A count of 0: it was never seen in training.',
    binary: 'All-zero bits belong to the first category, so an is_unknown column marks the difference.',
    hash: 'Hashing needs no vocabulary. The new value shares whichever bucket its hash selects, possibly with a known category.',
    target: 'The training prior (mean spend), because there are no training rows for this value.',
  }

  const reset = () => { setNewValue('Peshawar'); setPolicy('represent'); setColId('city'); setScheme('onehot'); setSmoothing(10); setBuckets(4); setWithIntercept(true) }

  return <LabShell
    title="Encoding laboratory"
    lead="A reproducible subscriber table (16 rows; plan, education, channel and city, with a numeric spend target). Choose a categorical column and an encoding scheme to see the encoded feature values, the shape and sparsity of the resulting matrix, and whether the encoded columns are collinear with the intercept. The target-encoding controls change the smoothing constant and the hashing controls change the number of buckets."
    math={String.raw`\mathrm{TE}(c)=\frac{\sum_{i:\,x_i=c} y_i + m\,\bar y}{n_c + m},\qquad h(c)=\mathrm{FNV1a}(c)\bmod B`}
    note="Categories are recorded in first-seen order of the table; the dummy scheme drops the first category, so its rows are all zeros and are interpreted relative to that reference. The rank is computed by Gaussian elimination on the encoded matrix with (or without) a leading intercept column: one-hot plus an intercept has one more column than rank, which is the dummy trap. Ordinal coding is offered only for education because its levels have a natural order; coding a nominal column as 0, 1, 2 would impose a false ordering. Target encoding here is computed on all 16 rows (in-sample); the Data Preprocessing planet shows how computing it on all rows before cross-validation leaks the target."
    controls={<>
      <Picker label="Categorical column" value={colId} onChange={setColId} options={COL_OPTIONS} />
      <Picker label="Encoding scheme" value={scheme} onChange={setScheme} options={SCHEME_OPTIONS} />
      <Range label="Target-encoding smoothing m" v={smoothing} set={setSmoothing} min={0} max={50} step={1} />
      <Range label="Hash buckets B" v={buckets} set={setBuckets} min={2} max={8} step={1} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => setWithIntercept(v => !v)} aria-pressed={withIntercept}>{withIntercept ? 'Intercept column: on' : 'Intercept column: off'}</button>
        <button type="button" onClick={reset}>Reset</button>
      </div>
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Compare one-hot and dummy on city: one-hot creates five columns with one 1 per row; dummy creates four with an all-zero row for the reference city Lahore. With the intercept on, [1 | one-hot] has six columns but rank five — collinear. Choose hashing on city with B = 4: five cities cannot fit in four buckets, so at least one collision is guaranteed; the collision count is shown below. Choose target encoding and move the smoothing slider: every encoded value moves toward the overall mean spend.</p>
    </>}>
    <StatGrid items={statItems} />
    <div className="mt-4">
      <label className="block text-sm mb-2">Category in a new test row
        <input type="text" value={newValue} onChange={e => setNewValue(e.target.value)} maxLength={40} className="w-full rounded border px-2 py-1 text-sm" style={{ borderColor: 'var(--line)', background: 'var(--panel)', color: 'var(--text)' }} />
      </label>
      <Picker label="Unknown-category policy" value={policy} onChange={setPolicy} options={[{ id: 'represent', name: 'encode with an explicit unknown representation' }, { id: 'error', name: 'raise an error' }]} />
      {unseen?.error && <p role="alert" className="edu-caption" style={{ textAlign: 'left' }}>Error: {unseen.error}. The pipeline stops; fix the data or choose a policy before predicting.</p>}
      {unseen?.ok && <>
        <DataTable caption={'Test value "' + newValue.trim() + '" ' + (unseen.ok.seen ? 'was seen in training' : 'is UNSEEN in training')} head={unseen.ok.head} rows={[unseen.ok.values.map(v => (scheme === 'target' ? num(v, 3) : String(v)))]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>{unseen.ok.seen ? 'Encoded with the values learned in training.' : UNSEEN_NOTE[scheme]} The encoder is not refitted on test data.</p>
      </>}
    </div>
    {enc && <>
      <div className="edu-lab-grid2 mt-4">
        <div>
          <DataTable caption={'Encoded feature values for ' + colId + ' under ' + SCHEME_NAMES[scheme] + (spec ? ' (categories: ' + spec.categories.join(', ') + ')' : '')} head={['row', 'raw ' + colId, ...enc.head, 'spend']} rows={raw.map((v, i) => [String(i + 1), v, ...enc.matrix[i].map(c => (enc.kind === 'vector' && scheme === 'target' ? num(c, 3) : String(c))), String(spend[i])])} />
          <p className="edu-caption" style={{ textAlign: 'left' }}>{'kind' in enc && enc.kind === 'matrix' && spec
            ? 'Each category owns one column; a 1 marks the category of the row. The dummy scheme leaves the reference category ' + spec.categories[0] + ' as an all-zero row.'
            : 'note' in enc && enc.note ? enc.note : 'One numeric value per row.'}{scheme === 'hash' && 'collisions' in enc ? ' Distinct categories: ' + enc.distinct + '; collisions (categories forced into a shared bucket): ' + enc.collisions + '.' : ''}{scheme === 'target' && teMap ? ' Prior mean spend: ' + num(tePrior, 2) + '.' : ''}</p>
        </div>
        <div>
          <Bars aria={'Mean spend by ' + colId + (scheme === 'target' ? ' with smoothed target encoding' : '')} yLabel={scheme === 'target' ? 'encoded value' : 'mean spend'} height={240} items={bars} />
          <p className="edu-caption" style={{ textAlign: 'left' }}>{scheme === 'target'
            ? 'Gold bars are the smoothed target encoding at m = ' + smoothing + ': each category mean shrinks toward the overall mean spend ' + num(tePrior, 2) + ' in proportion to how few rows the category has. Grey bars (shown under other schemes) are the plain mean spend per category.'
            : 'Grey bars show the mean spend of each ' + colId + ' category (n = ' + categories.map(k => catCount.get(k)).join(', ') + '). A good encoding of the column should let a model recover this pattern; target encoding does so directly, one-hot lets a linear model learn one coefficient per category, and hashing or binary codes blur it when buckets collide.'}</p>
        </div>
      </div>
      {scheme === 'target' && teMap && <div className="mt-4">
        <DataTable caption={'Smoothed target encoding of ' + colId + ' by smoothing constant m (target = spend, prior = ' + num(tePrior, 2) + ')'} head={['category', 'n', 'mean spend', 'm = 0', 'm = 5', 'm = 10', 'm = 25', 'm = 50']} rows={categories.map(k => {
          const ms = [0, 5, 10, 25, 50].map(m => targetEncode(raw, spend, m, false).mapping[k])
          const mean = catMean[categories.indexOf(k)]
          return [k, String(catCount.get(k)), num(mean, 2), ...ms.map(v => num(v, 3))]
        })} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Small categories (Quetta has 2 rows) are pulled strongly toward the prior as m grows, large categories (Lahore and Karachi have 4 rows) barely move. At m = 0 the encoding is the raw category mean, which for a two-row category is very noisy.</p>
      </div>}
    </>}
    {scheme === 'ordinal' && !order && <p className="edu-caption" style={{ textAlign: 'left' }}>Ordinal coding is not offered for {colId} because it is nominal: its categories have no natural order, and assigning integers 0, 1, 2 would tell a linear model that one category is between the others. Choose education to see ordinal coding with a stated order, or use one-hot for nominal columns.</p>}
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Category counts in the 16-row subscriber table for ' + colId} head={['category', 'rows', 'share', 'mean spend']} rows={categories.map((k, i) => [k, String(catCount.get(k)), pct((catCount.get(k) ?? 0) / raw.length, 1), num(catMean[i], 3)])} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Cardinality is the number of distinct categories: {categories.length} here. One-hot and dummy add one column per category (minus the reference for dummy); binary needs about log2(categories) columns; hashing uses exactly B columns whatever the cardinality; count and target encoding use one column. {colId === 'education' ? 'The education order used by ordinal coding is ' + EDUCATION_ORDER.join(' < ') + '.' : 'No natural order exists for ' + colId + ', so ordinal coding is disabled.'}</p>
      </div>
      <div>
        <DataTable caption="Matrix summary for the current scheme" head={['quantity', 'value']} rows={[
          ['encoded columns', enc ? String(nCols) : '—'],
          ['rows', String(raw.length)],
          ['non-zero entries', stats ? String(stats.nnz) : '—'],
          ['density', stats ? pct(stats.density, 2) : '—'],
          ['rank without intercept', enc ? String(matrixRank(enc.matrix)) : '—'],
          ['rank with intercept', enc ? String(matrixRank(enc.matrix.map(r => [1, ...r]))) : '—'],
          ['columns with intercept', enc ? String(nCols + 1) : '—'],
        ]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>One-hot of city has 16 ones in 80 cells (density 20%); dummy has 12 ones in 64 cells; binary of city uses three bit columns. With an intercept, one-hot has rank 5 for 6 columns (the dummy trap), dummy has rank 5 for 5 columns (full rank), and a single ordinal, count or target column is full rank.</p>
      </div>
    </div>
  </LabShell>
}
