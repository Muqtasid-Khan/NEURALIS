import { useMemo, useState } from 'react'
import { Bars, DataTable, LabShell, Picker, StatGrid, num, pct } from './parts'
import { STORE_WIDE, ORDERS, CUSTOMERS, melt, cast, join, groupBy, type Frame, type JoinHow, type AggOp, type Cell } from '../../ml/dataprep'

type Mode = 'reshape' | 'join' | 'group'
type Agg = 'first' | 'sum' | 'mean'
type View = 'wide' | 'long'

const cell = (c: Cell): string => (c === null ? '—' : typeof c === 'number' ? num(c, 2) : c)

/** Sum of the derived revenue column (qty x unit_price) over the rows that carry both values. */
function revenueOf(f: Frame): number {
  const q = f.columns.indexOf('qty'), p = f.columns.indexOf('unit_price')
  if (q < 0 || p < 0) return 0
  return f.rows.reduce((s, r) => {
    const a = r[q], b = r[p]
    return typeof a === 'number' && typeof b === 'number' ? s + a * b : s
  }, 0)
}

function numericCol(f: Frame, idx: number): number[] {
  return f.rows.map(r => r[idx]).filter((v): v is number => typeof v === 'number')
}

export default function WranglingLab() {
  const [mode, setMode] = useState<Mode>('reshape')
  const [agg, setAgg] = useState<Agg>('first')
  const [view, setView] = useState<View>('wide')
  const [how, setHow] = useState<JoinHow>('inner')
  const [src, setSrc] = useState<'stores' | 'orders'>('stores')
  const [key, setKey] = useState<'store' | 'quarter'>('store')
  const [op, setOp] = useState<AggOp>('sum')

  const long = useMemo(() => melt(STORE_WIDE, ['store'], ['q1', 'q2', 'q3', 'q4']), [])
  const wide = useMemo(() => cast(long, ['store'], 'variable', 'value', agg), [long, agg])

  const reshape = useMemo(() => {
    const vals = numericCol(wide, 1).concat(numericCol(wide, 2), numericCol(wide, 3), numericCol(wide, 4))
    const total = vals.reduce((s, v) => s + v, 0)
    const storeBars = wide.rows.map(r => ({ label: String(r[0]), value: numericCol({ columns: wide.columns, rows: [r] }, 1).concat(numericCol({ columns: wide.columns, rows: [r] }, 2), numericCol({ columns: wide.columns, rows: [r] }, 3), numericCol({ columns: wide.columns, rows: [r] }, 4)).reduce((s, v) => s + v, 0) }))
    const quarters = ['q1', 'q2', 'q3', 'q4'].map(q => {
      const idx = long.rows.filter(r => r[1] === q).map(r => r[2]).filter((v): v is number => typeof v === 'number')
      return { label: q, value: idx.reduce((s, v) => s + v, 0) / Math.max(1, idx.length) }
    })
    return { total, storeBars, quarters }
  }, [wide, long])

  const joined = useMemo(() => {
    const res = join(ORDERS, CUSTOMERS, 'customer', how)
    const rev = revenueOf(res)
    const totalRev = revenueOf(ORDERS)
    return { res, rev, totalRev, share: totalRev > 0 ? rev / totalRev : 0 }
  }, [how])

  const ordersRev = useMemo<Frame>(() => {
    const rev = ORDERS.rows.map(r => (typeof r[3] === 'number' && typeof r[4] === 'number' ? (r[3] as number) * (r[4] as number) : null))
    return { columns: [...ORDERS.columns, 'revenue'], rows: ORDERS.rows.map((r, i) => [...r, rev[i]]) }
  }, [])

  const grouped = useMemo(() => {
    if (src === 'orders') return { frame: groupBy(ordersRev, ['product'], [{ col: 'revenue', op }]), keyLabel: 'product', valLabel: 'revenue' }
    return { frame: groupBy(long, [key], [{ col: 'value', op }]), keyLabel: key, valLabel: 'value' }
  }, [src, key, op, long, ordersRev])

  const groupBars = grouped.frame.rows.map(r => ({ label: String(r[0]), value: typeof r[1] === 'number' ? r[1] : 0 }))
  const groupVals = grouped.frame.rows.map(r => r[1]).filter((v): v is number => typeof v === 'number')
  const longTableRows = long.rows.slice(0, 8).map(r => r.map(cell))

  const reshapeStats: [string, string][] = [
    ['view', view === 'wide' ? 'wide (one row per store)' : 'long (one row per store-quarter)'],
    ['rows', view === 'wide' ? String(wide.rows.length) : String(long.rows.length)],
    ['columns', view === 'wide' ? wide.columns.join(', ') : long.columns.join(', ')],
    ['total sales', num(reshape.total, 2)],
    ['cast aggregation', agg],
  ]
  const joinStats: [string, string][] = [
    ['join type', how],
    ['result rows', String(joined.res.rows.length)],
    ['columns', joined.res.columns.join(', ')],
    ['revenue retained', num(joined.rev, 2)],
    ['share of all orders', pct(joined.share)],
  ]
  const groupStats: [string, string][] = [
    ['source', src === 'orders' ? 'orders with derived revenue' : 'store table melted to long form'],
    ['group key', grouped.keyLabel],
    ['aggregation', op + ' of ' + grouped.valLabel],
    ['groups', String(grouped.frame.rows.length)],
    ['largest group', groupVals.length ? num(Math.max(...groupVals), 2) : '—'],
    ['smallest group', groupVals.length ? num(Math.min(...groupVals), 2) : '—'],
  ]

  return <LabShell
    title="Table wrangling workbench"
    lead="Reshape the store table between wide and long layouts, join the orders table to the customer dimension under six join types, and aggregate the long table or a derived revenue column by group. Every table, bar chart and statistic is recomputed from the three small datasets shown in the guide: STORE_WIDE (three stores, four quarters), ORDERS (five orders) and CUSTOMERS (four customers)."
    math={String.raw`\text{wide} \xrightarrow{\;\text{melt}\;} \text{long} \xrightarrow{\;\text{cast}\;} \text{wide}, \qquad A \bowtie_{k} B = \{\,(a,b) : a_k = b_k\,\}`}
    note="melt stacks the four quarter columns into a variable/value pair; cast pivots them back and resolves duplicate (store, quarter) pairs with the chosen aggregation. Joins match on customer, and keys that are null on either side never match. In the group panel the orders source first derives revenue = qty x unit_price and then aggregates it per product, which is exactly the kind of derived column a real pipeline adds before grouping."
    controls={<>
      <div className="edu-lab-actions" style={{ marginBottom: '0.75rem' }}>
        <button type="button" onClick={() => setMode('reshape')} aria-pressed={mode === 'reshape'}>Reshape</button>
        <button type="button" onClick={() => setMode('join')} aria-pressed={mode === 'join'}>Join</button>
        <button type="button" onClick={() => setMode('group')} aria-pressed={mode === 'group'}>Group by</button>
      </div>
      {mode === 'reshape' && <>
        <Picker label="View" value={view} onChange={setView} options={[{ id: 'wide', name: 'Wide: one row per store, q1..q4 columns' }, { id: 'long', name: 'Long: one row per store-quarter' }]} />
        <Picker label="Cast aggregation (duplicate pairs)" value={agg} onChange={setAgg} options={[{ id: 'first', name: 'first — keep the first value' }, { id: 'sum', name: 'sum — add duplicates' }, { id: 'mean', name: 'mean — average duplicates' }]} />
        <div className="edu-lab-actions">
          <button type="button" onClick={() => { setView('wide'); setAgg('first') }}>Reset</button>
        </div>
        <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>The table starts in wide form. Switch to long to see the 12 store-quarter rows produced by melt, then cast back. The aggregation only matters when a (store, quarter) pair appears more than once, which the clean store table never does — the guide shows a duplicated long table where it does.</p>
      </>}
      {mode === 'join' && <>
        <Picker label="Join type" value={how} onChange={setHow} options={[{ id: 'inner', name: 'inner — only matched rows' }, { id: 'left', name: 'left — keep all orders' }, { id: 'right', name: 'right — keep all customers' }, { id: 'full', name: 'full — keep both sides' }, { id: 'anti', name: 'anti — orders with no customer' }, { id: 'semi', name: 'semi — orders whose customer exists' }]} />
        <div className="edu-lab-actions">
          <button type="button" onClick={() => setHow('inner')}>Reset</button>
        </div>
        <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Order 5 belongs to customer c9, who is not in the customer table, so it is unmatched. Watch the retained revenue change between inner, left and full joins, and note that anti and semi return only the left table's columns.</p>
      </>}
      {mode === 'group' && <>
        <Picker label="Source table" value={src} onChange={setSrc} options={[{ id: 'stores', name: 'Store table (long form)' }, { id: 'orders', name: 'Orders with derived revenue column' }]} />
        {src === 'stores' && <Picker label="Group key" value={key} onChange={setKey} options={[{ id: 'store', name: 'store' }, { id: 'quarter', name: 'quarter' }]} />}
        <Picker label="Aggregation" value={op} onChange={setOp} options={[{ id: 'sum', name: 'sum' }, { id: 'mean', name: 'mean' }, { id: 'median', name: 'median' }, { id: 'count', name: 'count (non-null values)' }, { id: 'min', name: 'min' }, { id: 'max', name: 'max' }]} />
        <div className="edu-lab-actions">
          <button type="button" onClick={() => { setSrc('stores'); setKey('store'); setOp('sum') }}>Reset</button>
        </div>
        <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Groups appear in first-seen order. The orders source adds revenue = qty x unit_price before grouping, so summing revenue per product gives 73.50 in total, matching the revenue retained by the left join.</p>
      </>}
    </>}>
    {mode === 'reshape' && <>
      <StatGrid items={reshapeStats} />
      <div className="edu-lab-grid2 mt-4">
        <div>
          {view === 'wide'
            ? <DataTable caption={'cast(melt(STORE_WIDE)) with aggregation ' + agg + ' — one row per store'} head={wide.columns} rows={wide.rows.map(r => r.map(cell))} />
            : <DataTable caption="melt(STORE_WIDE) — first 8 of 12 store-quarter rows" head={long.columns} rows={longTableRows} />}
          <p className="edu-caption" style={{ textAlign: 'left' }}>{view === 'wide' ? 'Pivoting the long table back reproduces the original wide table exactly: melt and cast are inverses when no duplicate (store, quarter) pair exists.' : 'Each wide row became four long rows. The variable column records which quarter the value belongs to, so quarter is now a key you can group or facet on.'}</p>
        </div>
        <div>
          <Bars aria={view === 'wide' ? 'Total sales per store' : 'Mean sales per quarter'} yLabel={view === 'wide' ? 'total sales per store' : 'mean sales per quarter'} height={220} items={view === 'wide' ? reshape.storeBars : reshape.quarters} />
          <p className="edu-caption" style={{ textAlign: 'left' }}>{view === 'wide' ? 'Store totals: sum of the four quarter columns for each store.' : 'Mean sales by quarter across the three stores, computed from the long table.'} The same numbers are visible in the table; reshaping changes the layout, not the values.</p>
        </div>
      </div>
    </>}
    {mode === 'join' && <>
      <StatGrid items={joinStats} />
      <div className="edu-lab-grid2 mt-4">
        <div>
          <DataTable caption={'join(ORDERS, CUSTOMERS, on customer, ' + how + ')'} head={joined.res.columns} rows={joined.res.rows.map(r => r.map(cell))} />
          <p className="edu-caption" style={{ textAlign: 'left' }}>{how === 'inner' ? 'Order 5 is dropped because its customer c9 does not exist on the right. Four orders remain, with revenue 73.50 out of 79.50.' : how === 'left' ? 'All five orders survive; the unmatched order 5 keeps null values in name and city. Its revenue still counts, so the retained revenue equals the full 79.50.' : how === 'right' ? 'All four customers appear. Dina (c4) has no orders, so her order columns are null; order 5 is still dropped because the join is driven by the right table.' : how === 'full' ? 'Both unmatched rows appear: order 5 with null customer attributes, and customer c4 with null order attributes. The result has six rows: four matches plus one unmatched row from each side.' : how === 'anti' ? 'Only the left columns are kept, filtered to orders whose customer key has no match on the right: order 5 with revenue 6.00.' : 'Only the left columns are kept, filtered to orders whose customer key exists on the right: orders 1 to 4, revenue 73.50.'}</p>
        </div>
        <div>
          <Bars aria="Revenue retained by the selected join type" yLabel="revenue retained" height={220} max={joined.totalRev} items={[{ label: 'retained', value: joined.rev, color: '#13B8A6' }, { label: 'total orders', value: joined.totalRev, color: '#E8B45B' }]} />
          <p className="edu-caption" style={{ textAlign: 'left' }}>Revenue retained by the {how} join is {num(joined.rev, 2)} of {num(joined.totalRev, 2)} ({pct(joined.share)}). Fan-out is the other danger: if a customer key were duplicated on the right, matched orders would be repeated and revenue would be over-counted — the guide quantifies that with a duplicated customer dimension.</p>
        </div>
      </div>
    </>}
    {mode === 'group' && <>
      <StatGrid items={groupStats} />
      <div className="edu-lab-grid2 mt-4">
        <div>
          <DataTable caption={'groupBy(' + (src === 'orders' ? 'orders with revenue' : 'long store table') + ', keys = [' + grouped.keyLabel + '], ' + op + ' of ' + grouped.valLabel + ')'} head={grouped.frame.columns} rows={grouped.frame.rows.map(r => r.map(cell))} />
          <p className="edu-caption" style={{ textAlign: 'left' }}>One row per group, in first-seen order. {src === 'orders' ? 'The revenue column is derived as qty x unit_price before grouping, so the sum of the group values equals the total order revenue 73.50 when the aggregation is sum.' : 'The store table has no missing values, so every group has a value; count returns the number of non-null values in each group.'}</p>
        </div>
        <div>
          <Bars aria={'Grouped ' + grouped.valLabel + ' by ' + grouped.keyLabel} yLabel={op + ' of ' + grouped.valLabel} height={220} items={groupBars} />
          <p className="edu-caption" style={{ textAlign: 'left' }}>{op === 'count' ? 'Counts of non-null numeric values per group.' : op === 'sum' ? 'Sums per group; with the store source the four quarters add up to the store total.' : 'The selected aggregation applied within each group; the values differ from a sum because groups are not all the same size or level.'}</p>
        </div>
      </div>
    </>}
  </LabShell>
}
