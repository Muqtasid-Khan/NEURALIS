import { useMemo, useState } from 'react'
import { Tex } from '../edu/Rich'
import { DataTable, LabShell, Picker, Range, StatGrid, num, pct } from './parts'
import { oneHot, dummyEncode, ordinalEncode, designMatrix, standardizeColumns, toCSR, csrDensity, csrBytes, denseBytes, strides, flatIndex, numel, tensorBytes, broadcastShape, DTYPE_BYTES, type DType } from '../../ml/datasci'

type EncId = 'onehot' | 'dummy' | 'ordinal'
const PLANS = ['basic', 'pro', 'basic', 'enterprise', 'pro']
const AGES = [22, 35, 29, 41, 30]
const ORDER = ['basic', 'enterprise', 'pro']
const BROADCASTS: { id: string; name: string; a: number[]; b: number[] }[] = [
  { id: 'a', name: '(8, 1, 6) with (7, 6)', a: [8, 1, 6], b: [7, 6] },
  { id: 'b', name: '(3, 1) with (1, 4)', a: [3, 1], b: [1, 4] },
  { id: 'c', name: '(4, 3) with (2, 3) — incompatible', a: [4, 3], b: [2, 3] },
  { id: 'd', name: '(2, 3) with (3,)', a: [2, 3], b: [3] },
]

export default function RepresentationLab() {
  const [encoding, setEncoding] = useState<EncId>('onehot')
  const [intercept, setIntercept] = useState(false)
  const [standardise, setStandardise] = useState(false)
  const [d0, setD0] = useState(2)
  const [d1, setD1] = useState(3)
  const [d2, setD2] = useState(4)
  const [dtype, setDtype] = useState<DType>('float32')
  const [i0, setI0] = useState(1)
  const [i1, setI1] = useState(2)
  const [i2, setI2] = useState(3)
  const [pair, setPair] = useState('a')

  const matrix = useMemo(() => {
    let enc: number[][]
    let names: string[]
    if (encoding === 'onehot') { const e = oneHot(PLANS); enc = e.matrix; names = e.categories.map(c => 'plan_' + c) }
    else if (encoding === 'dummy') { const e = dummyEncode(PLANS); enc = e.matrix; names = e.categories.map(c => 'plan_' + c) }
    else { enc = ordinalEncode(PLANS, ORDER).map(v => [v]); names = ['plan_ordinal'] }
    const X = AGES.map((a, i) => [a, ...enc[i]])
    const st = standardise ? standardizeColumns(X) : null
    const Xs = st ? st.Z : X
    const M = intercept ? designMatrix(Xs) : Xs
    const colNames = [...(intercept ? ['intercept'] : []), 'age', ...names]
    const csr = toCSR(M, 1e-9)
    const rows = M.length, cols = M[0].length
    const dense = denseBytes([rows, cols], 8)
    const sparse = csrBytes(csr)
    return { M, colNames, rows, cols, st, csr, density: csrDensity(csr), dense, sparse }
  }, [encoding, intercept, standardise])

  const shape = [d0, d1, d2]
  const st = strides(shape)
  const idx = [Math.min(i0, d0 - 1), Math.min(i1, d1 - 1), Math.min(i2, d2 - 1)]
  const flat = flatIndex(shape, idx)
  const total = numel(shape)
  const bytes = tensorBytes(shape, dtype)
  const preset = BROADCASTS.find(b => b.id === pair)!
  const broadcastResult = useMemo(() => { try { return 'result shape (' + broadcastShape(preset.a, preset.b).join(', ') + ')' } catch (e) { return 'error: ' + (e as Error).message } }, [preset])

  return <LabShell
    title="Representation laboratory"
    lead="Build the feature matrix for a five-customer table under different encodings, then inspect shapes, strides and memory in the tensor calculator. The matrix table, density and byte counts update with every control."
    math={<Tex tex={String.raw`\mathrm{flat}(i_0,\ldots,i_{K-1})=\sum_{k=0}^{K-1}i_k s_k,\qquad M=N\cdot b(\mathrm{dtype}),\qquad \mathrm{density}=\frac{\mathrm{nnz}}{mn}`} display />}
    note="The encoder sorts categories alphabetically (basic, enterprise, pro); dummy encoding drops the first category as reference. Standardisation rescales the feature columns with the sample standard deviation (n − 1); an intercept column is added afterwards and left as ones. CSR uses float64 values and int32 indices for the byte comparison."
    controls={<>
      <Picker label="Plan encoding" value={encoding} onChange={setEncoding} options={[{ id: 'onehot', name: 'one-hot (k columns)' }, { id: 'dummy', name: 'dummy (k − 1, reference basic)' }, { id: 'ordinal', name: 'ordinal (basic=0, enterprise=1, pro=2)' }]} />
      <label className="flex items-center gap-2 text-sm mb-1"><input type="checkbox" checked={intercept} onChange={e => setIntercept(e.target.checked)} /><span>Add intercept column</span></label>
      <label className="flex items-center gap-2 text-sm mb-3"><input type="checkbox" checked={standardise} onChange={e => setStandardise(e.target.checked)} /><span>Standardise feature columns</span></label>
      <div className="edu-lab-actions mb-3">
        <button type="button" onClick={() => { setEncoding('onehot'); setIntercept(false); setStandardise(false) }}>Reset matrix</button>
        <button type="button" onClick={() => { setEncoding('onehot'); setIntercept(true) }}>Show dummy trap</button>
      </div>
      <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>With one-hot encoding and an intercept, the three indicator columns sum to the intercept column: the design matrix is rank deficient.</p>
      <h4 className="text-sm font-semibold mb-2">Tensor calculator</h4>
      <Range label="Axis 0 length" v={d0} set={v => { setD0(v); setI0(Math.min(i0, v - 1)) }} min={2} max={8} step={1} />
      <Range label="Axis 1 length" v={d1} set={v => { setD1(v); setI1(Math.min(i1, v - 1)) }} min={2} max={8} step={1} />
      <Range label="Axis 2 length" v={d2} set={v => { setD2(v); setI2(Math.min(i2, v - 1)) }} min={2} max={8} step={1} />
      <Picker label="dtype" value={dtype} onChange={setDtype} options={(Object.keys(DTYPE_BYTES) as DType[]).map(d => ({ id: d, name: `${d} (${DTYPE_BYTES[d]} byte${DTYPE_BYTES[d] > 1 ? 's' : ''})` }))} />
      <Range label="Index i₀" v={idx[0]} set={setI0} min={0} max={d0 - 1} step={1} />
      <Range label="Index i₁" v={idx[1]} set={setI1} min={0} max={d1 - 1} step={1} />
      <Range label="Index i₂" v={idx[2]} set={setI2} min={0} max={d2 - 1} step={1} />
      <Picker label="Broadcast test" value={pair} onChange={setPair} options={BROADCASTS.map(b => ({ id: b.id, name: b.name }))} />
    </>}>
    <StatGrid items={[
      ['feature matrix shape', `${matrix.rows} × ${matrix.cols}`],
      ['non-zeros (nnz)', String(matrix.csr.nnz)],
      ['density', pct(matrix.density, 1)],
      ['dense float64 bytes', String(matrix.dense)],
      ['CSR bytes (float64 + int32)', String(matrix.sparse)],
      ['CSR verdict', matrix.sparse < matrix.dense ? 'smaller by ' + (matrix.dense - matrix.sparse) + ' B' : 'larger by ' + (matrix.sparse - matrix.dense) + ' B — overhead dominates for tiny matrices'],
    ]} />
    <DataTable caption={`Feature matrix under the current settings (${matrix.rows} rows × ${matrix.cols} columns)`} head={['row (plan, age)', ...matrix.colNames]} rows={matrix.M.map((r, i) => [`${i + 1} (${PLANS[i]}, ${AGES[i]})`, ...r.map(v => num(v, 3))])} />
    {matrix.st && <p className="edu-caption" style={{ textAlign: 'left' }}>Standardisation parameters fitted on these rows: age mean {num(matrix.st.mean[0], 3)}, sample sd {num(matrix.st.sd[0], 4)}; indicator means {matrix.st.mean.slice(1).map(v => num(v, 2)).join(', ')} and sample sds {matrix.st.sd.slice(1).map(v => num(v, 3)).join(', ')}. The intercept column is added after standardisation and remains ones.</p>}
    <p className="edu-caption" style={{ textAlign: 'left' }}>The 5 × {matrix.cols} matrix is tiny, so the four-byte row pointer array and the per-non-zero index make CSR comparable to or larger than a dense array. Sparse storage wins only for large matrices below the break-even density of about two thirds (float64) or one half (float32).</p>
    <div className="edu-lab-grid2 mt-5">
      <div>
        <h4 className="text-sm font-semibold mb-2">Tensor shape ({shape.join(', ')})</h4>
        <StatGrid items={[
          ['shape', '(' + shape.join(', ') + ')'],
          ['elements N', String(total)],
          ['row-major strides', '(' + st.join(', ') + ')'],
          [`flat index of [${idx.join(', ')}]`, String(flat)],
          ['dtype', `${dtype} (${DTYPE_BYTES[dtype]} B)`],
          ['memory', bytes + ' bytes (' + num(bytes / 1e6, 6) + ' MB)'],
        ]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Row-major order: the last axis advances fastest. Element [{idx.join(', ')}] sits at flat position {idx.map((v, k) => `${v}×${st[k]}`).join(' + ')} = {flat}, the {flat + 1}th of {total} stored values.</p>
      </div>
      <div>
        <h4 className="text-sm font-semibold mb-2">Broadcasting: {preset.name}</h4>
        <p className="text-sm mb-2" style={{ fontFamily: 'monospace' }}>{broadcastResult}</p>
        <p className="edu-caption" style={{ textAlign: 'left' }}>Shapes are right-aligned and each axis must be equal or 1. A result of (8, 7, 6) for (8, 1, 6) with (7, 6) means the length-1 axis is stretched across the 7 values without copying data.</p>
        <p className="text-xs" style={{ color: 'var(--muted)' }}>Total elements of this tensor: {total}; at {DTYPE_BYTES[dtype]} bytes per element it occupies {bytes} bytes. Changing the dtype rescales memory without changing shape, strides or flat indices.</p>
      </div>
    </div>
  </LabShell>
}
