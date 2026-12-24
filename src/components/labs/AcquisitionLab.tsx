import { useMemo, useState } from 'react'
import { Tex } from '../edu/Rich'
import { Bars, DataTable, LabShell, Picker, Range, StatGrid, num, pct } from './parts'
import { SENSOR_CSV, parseCsv, normaliseHeader, validateTable, dedupeRows, column, inferColumnType, missingRate, isMissing, fnv1aHex, utf8Length, type CsvTable } from '../../ml/datasci'

type Delim = ',' | ';' | '\t'

export default function AcquisitionLab() {
  const [text, setText] = useState(SENSOR_CSV)
  const [delim, setDelim] = useState<Delim>(',')
  const [normalise, setNormalise] = useState(true)
  const [dedupe, setDedupe] = useState(true)
  const [useNA, setUseNA] = useState(true)
  const [useNull, setUseNull] = useState(true)
  const [useQ, setUseQ] = useState(false)
  const [sampling, setSampling] = useState(1)
  const [bytes, setBytes] = useState(32)
  const [days, setDays] = useState(7)
  const [rate, setRate] = useState(20)

  const tokens = useMemo(() => {
    const t = ['', 'n/a', 'nan']
    if (useNA) t.push('na')
    if (useNull) t.push('null')
    if (useQ) t.push('?')
    return t
  }, [useNA, useNull, useQ])

  const parsed = useMemo(() => {
    try { return { table: parseCsv(text, delim), error: '' } }
    catch (e) { return { table: null as CsvTable | null, error: (e as Error).message } }
  }, [text, delim])

  const view = useMemo(() => {
    const raw = parsed.table
    if (!raw) return null
    const header = normalise ? normaliseHeader(raw.header) : raw.header
    const base: CsvTable = { header, rows: raw.rows }
    const valid = validateTable(base)
    const keyCol = header.find(h => h.trim().toLowerCase() === 'id') ?? header[0] ?? ''
    let d: ReturnType<typeof dedupeRows> | null = null
    if (dedupe && keyCol && raw.rows.length) { try { d = dedupeRows(base, [keyCol]) } catch { d = null } }
    const clean: CsvTable = d ? { header, rows: d.rows } : base
    const cols = header.map(name => {
      const vals = column(clean, name)
      return { name, type: inferColumnType(vals, tokens), miss: missingRate(vals, tokens), example: vals.find(v => !isMissing(v, tokens)) ?? '—' }
    })
    const target = header.find(h => h === 'pm2_5') ?? cols.find(c => c.type === 'number' || c.type === 'integer')?.name ?? ''
    const tj = target ? header.indexOf(target) : -1
    const complete = tj >= 0 ? clean.rows.filter(r => { const v = r[tj] ?? ''; return !isMissing(v, tokens) && v.trim() !== '' && Number.isFinite(Number(v)) }).length : 0
    const funnel = [
      { label: 'raw', value: raw.rows.length },
      { label: 'schema OK', value: raw.rows.length - valid.badRows.length },
      { label: d ? 'de-duplicated' : 'kept as is', value: clean.rows.length },
      { label: target ? 'complete ' + target.slice(0, 7) : 'complete', value: complete },
    ]
    return { header, valid, keyCol, d, cols, clean, target, complete, funnel }
  }, [parsed, normalise, dedupe, tokens])

  const checksum = fnv1aHex(text)
  const byteLength = utf8Length(text)
  const recordsPerDay = 86400 / sampling
  const mbStored = recordsPerDay * bytes * days / 1e6
  const downloadSec = 8 * mbStored / rate

  return <LabShell
    title="Data acquisition laboratory"
    lead="Edit the raw export, change the parser and policy switches, and watch the table, column types, missing shares, ingestion funnel and checksum react. The lower panel evaluates the sampling-volume and transfer-time formulas."
    math={<Tex tex={String.raw`B=\frac{86{,}400}{\Delta t}\cdot b\cdot d,\qquad T=\frac{8S}{R},\qquad h_{i+1}=\big((h_i\oplus b_i)\cdot 16777619\big)\bmod 2^{32}`} display />}
    note="Everything is recomputed from the text in the editor: the CSV parser is a character-level state machine (quotes, doubled quotes, embedded delimiters and newlines), type inference tests integer, number, boolean, ISO date and string in order, and the checksum is FNV-1a over the UTF-8 bytes."
    controls={<>
      <label className="block text-sm mb-2"><span className="block mb-1">Raw CSV text</span>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={9} spellCheck={false} className="w-full rounded border p-2 text-xs font-mono" style={{ borderColor: 'var(--line)', background: 'var(--panel)', color: 'var(--text)' }} aria-label="Raw CSV text" />
      </label>
      <Picker label="Delimiter" value={delim} onChange={setDelim} options={[{ id: ',', name: 'comma' }, { id: ';', name: 'semicolon' }, { id: '\t', name: 'tab' }]} />
      <label className="flex items-center gap-2 text-sm mb-1"><input type="checkbox" checked={normalise} onChange={e => setNormalise(e.target.checked)} /><span>Normalise header names</span></label>
      <label className="flex items-center gap-2 text-sm mb-2"><input type="checkbox" checked={dedupe} onChange={e => setDedupe(e.target.checked)} /><span>De-duplicate on id</span></label>
      <div className="text-sm mb-1">Missing-value tokens (empty cell is always missing)</div>
      <div className="flex flex-wrap gap-3 text-sm mb-3">
        <label className="flex items-center gap-1"><input type="checkbox" checked={useNA} onChange={e => setUseNA(e.target.checked)} /><span>NA</span></label>
        <label className="flex items-center gap-1"><input type="checkbox" checked={useNull} onChange={e => setUseNull(e.target.checked)} /><span>null</span></label>
        <label className="flex items-center gap-1"><input type="checkbox" checked={useQ} onChange={e => setUseQ(e.target.checked)} /><span>?</span></label>
      </div>
      <div className="edu-lab-actions">
        <button type="button" onClick={() => { setText(SENSOR_CSV); setDelim(','); setNormalise(true); setDedupe(true); setUseNA(true); setUseNull(true); setUseQ(false) }}>Reset</button>
        <button type="button" onClick={() => setText(t => t.replace('"haze; ""AQI 142"""', '"haze; ""AQI 142""'))}>Break a quote</button>
        <button type="button" onClick={() => setText(t => t + '11,Karachi,50.0,30.0,2024-03-03\n')}>Add ragged row</button>
      </div>
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>The seeded export contains a byte-order mark, a padded header, a quoted comma, doubled quotes, missing tokens, one exact duplicate row and one conflicting repeated id.</p>
    </>}>
    {parsed.error && <p role="alert" className="rounded border p-3 text-sm" style={{ borderColor: '#e07a8f', color: '#e07a8f' }}>Parse error: {parsed.error}. The editor contents are not a valid CSV under the current delimiter; fix the quoting or press Reset.</p>}
    {view && <>
      <StatGrid items={[
        ['rows in cleaned table', String(view.clean.rows.length)],
        ['columns', String(view.header.length)],
        ['ragged rows', view.valid.badRows.length ? view.valid.badRows.join(', ') : 'none'],
        ['dropped duplicates', view.d ? (view.d.dropped.length ? view.d.dropped.join(', ') : 'none') : 'de-duplication off'],
        ['conflicting repeats', view.d ? (view.d.conflicts.length ? view.d.conflicts.join(', ') : 'none') : '—'],
        ['FNV-1a checksum', '0x' + checksum],
        ['UTF-8 size', byteLength + ' bytes'],
      ]} />
      <div className="edu-lab-grid2 mt-4">
        <div>
          <Bars aria="Ingestion funnel: rows remaining after each acquisition stage" yLabel="rows remaining" height={210} items={view.funnel.map(f => ({ label: f.label, value: f.value }))} />
          <p className="edu-caption" style={{ textAlign: 'left' }}>Rows surviving each stage. Schema validation counts rows whose field count matches the header; de-duplication keeps the first occurrence of each {view.keyCol || 'key'} value; the last bar counts rows with a present numeric {view.target || 'value'}.</p>
        </div>
        <div>
          <DataTable caption="Column profile of the cleaned table" head={['column', 'inferred type', 'missing', 'first value']} rows={view.cols.map(c => [c.name, c.type, pct(c.miss, 2), c.example])} />
        </div>
      </div>
      <DataTable caption={`Cleaned table (${view.clean.rows.length} rows${view.clean.rows.length > 20 ? ', first 20 shown' : ''})`} head={['#', ...view.header]} rows={view.clean.rows.slice(0, 20).map((r, i) => [String(i), ...view.header.map((_, j) => r[j] ?? '')])} />
      <div className="mt-5">
        <h4 className="text-sm font-semibold mb-2">Sampling volume and download time</h4>
        <div className="edu-lab-grid2">
          <div>
            <Range label="Sampling interval Δt (seconds)" v={sampling} set={setSampling} min={1} max={60} step={1} />
            <Range label="Bytes per record b" v={bytes} set={setBytes} min={8} max={128} step={8} />
            <Range label="Days retained d" v={days} set={setDays} min={1} max={30} step={1} />
            <Range label="Link speed R (Mbit/s)" v={rate} set={setRate} min={5} max={200} step={5} />
          </div>
          <div>
            <StatGrid items={[
              ['records per day', num(recordsPerDay, 0)],
              ['MB stored', num(mbStored, 2)],
              ['download time at ' + rate + ' Mbit/s', num(downloadSec, 2) + ' s'],
              ['effective rate', num(1 / sampling, 3) + ' records/s'],
            ]} />
            <p className="edu-caption" style={{ textAlign: 'left' }}>At 1 s, 32 bytes and 7 days the export is 19.35 MB and takes 7.74 s at 20 Mbit/s. Raising the interval to 60 s divides the volume by 60; doubling the record size doubles it.</p>
          </div>
        </div>
      </div>
    </>}
  </LabShell>
}
