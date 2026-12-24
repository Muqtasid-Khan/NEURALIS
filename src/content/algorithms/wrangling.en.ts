import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import { melt, cast, join, groupBy, cleanText, STORE_WIDE, ORDERS, CUSTOMERS, type Frame, type JoinHow } from '../../ml/dataprep'
import type { PlanetContent } from '../types'

const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—')

// Fixed synthetic tables used throughout the planet. Every quoted number is computed from them.
const long = melt(STORE_WIDE, ['store'], ['q1', 'q2', 'q3', 'q4'], 'quarter', 'sales')
const back = cast(long, ['store'], 'quarter', 'sales')
const byStore = groupBy(long, ['store'], [{ col: 'sales', op: 'sum' }, { col: 'sales', op: 'mean', as: 'avg' }])
const byQuarter = groupBy(long, ['quarter'], [{ col: 'sales', op: 'sum' }])
const joins: Record<JoinHow, Frame> = {
  inner: join(ORDERS, CUSTOMERS, 'customer', 'inner'),
  left: join(ORDERS, CUSTOMERS, 'customer', 'left'),
  right: join(ORDERS, CUSTOMERS, 'customer', 'right'),
  full: join(ORDERS, CUSTOMERS, 'customer', 'full'),
  anti: join(ORDERS, CUSTOMERS, 'customer', 'anti'),
  semi: join(ORDERS, CUSTOMERS, 'customer', 'semi'),
}
const leftJoin = joins.left
const withRevenue: Frame = {
  columns: [...leftJoin.columns, 'revenue'],
  rows: leftJoin.rows.map(row => [...row, (row[3] as number) * (row[4] as number)]),
}
const byCity = groupBy(withRevenue, ['city'], [
  { col: 'revenue', op: 'sum' },
  { col: 'qty', op: 'sum' },
  { col: 'order_id', op: 'count', as: 'orders' },
])
const byProduct = groupBy(ORDERS, ['product'], [{ col: 'qty', op: 'sum' }, { col: 'unit_price', op: 'mean' }])
const revenueOf = (frame: Frame): number => frame.rows.reduce((s, row) => {
  const qty = row[3], price = row[4]
  return s + (typeof qty === 'number' && typeof price === 'number' ? qty * price : 0)
}, 0)
const totalRevenue = revenueOf(leftJoin)
const revenueByHow = (['inner', 'left', 'right', 'full', 'anti', 'semi'] as JoinHow[]).map(h => revenueOf(joins[h]))
const innerShare = revenueByHow[0] / totalRevenue
const cityShare = (row: (string | number | null)[]) => (row[1] as number) / totalRevenue
const dupLong: Frame = {
  columns: ['store', 'quarter', 'sales'],
  rows: [['North', 'q1', 100], ['North', 'q1', 140], ['North', 'q2', 130], ['South', 'q1', 90]],
}
const dupFirst = cast(dupLong, ['store'], 'quarter', 'sales')
const dupSum = cast(dupLong, ['store'], 'quarter', 'sales', 'sum')
const dupMean = cast(dupLong, ['store'], 'quarter', 'sales', 'mean')
const customersDup: Frame = { ...CUSTOMERS, rows: [...CUSTOMERS.rows, ['c1', 'Ada', 'Islamabad']] }
const fanOut = join(ORDERS, customersDup, 'customer', 'left')
const fanRevenue = fanOut.rows.reduce((s, row) => s + (row[3] as number) * (row[4] as number), 0)
const totalRows = STORE_WIDE.rows.length
const valueCols = STORE_WIDE.columns.length - 1
const longRows = long.rows.slice(0, 6).map(row => row.map(String))
const leftRows = leftJoin.rows.map(row => [String(row[0]), String(row[1]), String(row[5] ?? '—'), String(row[6] ?? '—'), String(row[3]), f(row[4] as number)])
const cityRows = byCity.rows.map(row => [row[0] === null ? '(unmatched)' : String(row[0]), f(row[1] as number), String(row[2]), String(row[3]), `${f(cityShare(row) * 100, 1)}%`])
const productRows = byProduct.rows.map(row => [String(row[0]), String(row[1]), f(row[2] as number)])
const storeRows = byStore.rows.map(row => [String(row[0]), String(row[1]), f(row[2] as number)])
const quarterRows = byQuarter.rows.map(row => [String(row[0]), String(row[1])])

const quarterChart = chart({
  title: 'Total sales by quarter after melting the wide table',
  xLabel: 'quarter', yLabel: 'total sales (currency units)', xCats: byQuarter.rows.map(row => String(row[0])),
  caption: `Sums computed from the 12 long-format rows: ${byQuarter.rows.map(row => `${row[0]} = ${row[1]}`).join(', ')}. Total ${byQuarter.rows.reduce((s, row) => s + (row[1] as number), 0)}, identical to the sum of the original wide table.`,
  series: [{ name: 'total sales', kind: 'bar' as const, pts: byQuarter.rows.map((row, i) => [i, row[1] as number] as [number, number]) }],
})
const cityChart = chart({
  title: 'Revenue by customer city after a left join and group-by',
  xLabel: 'city', yLabel: 'revenue (currency units)', xCats: ['Lahore', 'Karachi', '(unmatched)'],
  caption: `Lahore ${f(byCity.rows[0][1] as number)}, Karachi ${f(byCity.rows[1][1] as number)}, unmatched order ${f(byCity.rows[2][1] as number)}; total ${f(totalRevenue)}. The unmatched order contributes ${f(cityShare(byCity.rows[2]) * 100, 1)}% of revenue and is visible only because the join kept it.`,
  series: [{ name: 'revenue', kind: 'bar' as const, pts: byCity.rows.map((row, i) => [i, row[1] as number] as [number, number]) }],
})
const joinChart = chart({
  title: 'Revenue retained by each join type',
  xLabel: 'join type', yLabel: 'revenue retained (currency units)', xCats: ['inner', 'left', 'right', 'full', 'anti', 'semi'],
  caption: `Revenue of the joined rows for each join type: ${(['inner', 'left', 'right', 'full', 'anti', 'semi'] as JoinHow[]).map((h, i) => `${h} ${f(revenueByHow[i])}`).join(', ')}. Inner, right, semi and anti drop the order whose customer code is unknown; left and full keep it.`,
  series: [{ name: 'revenue retained', kind: 'bar' as const, pts: revenueByHow.map((v, i) => [i, v] as [number, number]) }],
})

const chapters = [
  { id: 'foundations', title: 'From Raw Tables to Tidy Data', kind: 'fundamentals' as const, blocks: [
    p(r`Data wrangling is the work of turning tables as they arrive into tables a model can use: reshaping wide exports into long form, joining facts to dimensions, cleaning keys and aggregating rows into summaries. It is usually the largest part of a real project, and it is where most silent errors enter. A join that drops rows, a pivot that double-counts, or a key with a trailing space can change every downstream statistic while every line of code still runs.`),
    def('Data wrangling', r`The set of operations that transform raw, messy tables into a tidy, analysis-ready table: selecting and renaming columns, reshaping between wide and long layouts, joining related tables, cleaning values and keys, and aggregating rows into groups.`),
    p(r`The target layout is tidy data, in the sense Wickham gave the term. A table is tidy when each variable forms one column, each observation forms one row, and each kind of observational unit forms one table. Tidy data is not a matter of taste: it makes every variable addressable by name, lets plotting and modelling libraries consume the table without special cases, and makes it obvious when a table mixes two kinds of unit that should be joined instead.`),
    table('Common tidy-data violations and their remedies', ['Violation', 'Example', 'Remedy'], [
      ['Column headers are values, not variable names', 'Quarterly sales stored as columns q1, q2, q3, q4', 'Melt the value columns into a quarter column and a sales column'],
      ['One column holds several variables', 'A single location field such as Lahore, Punjab', 'Split into city and province columns'],
      ['Variables are stored in rows', 'One row per store-quarter pair instead of one row per store', 'Cast (pivot wider) to one row per store'],
      ['Several observational units in one table', 'Order lines mixed with customer addresses', 'Separate the order and customer tables, then join on the key'],
      ['Values carry units or symbols', 'Prices written as 12.5 USD or 1,250', 'Parse to a number and record the unit in the column name or metadata'],
      ['Missing values have several codes', 'Empty cell, NA, null, -1 and unknown', 'Normalise every code to a single missing marker'],
    ]),
    p(r`Reshaping and joining are best understood as changes of representation that preserve information. Melting a wide table does not change any value; it changes which column a value lives in. Casting it back should reproduce the original table exactly. A join combines two tables by matching key values; the information in the result depends entirely on which rows find a match. The rest of this planet treats each operation as a small relational-algebra transformation with a defined input, output and row count.`),
    eq('Tidy table and the melt transformation', r`W \subseteq R \times V_1 \times \cdots \times V_k,\qquad \mathrm{melt}(W)=\{(r,\,v,\,r[v]) : r \in W,\; v \in \{V_1,\dots,V_k\}\}`),
    eq('Row count under melt and cast', r`|\mathrm{melt}(W)| = |W| \cdot k,\qquad |\mathrm{cast}(\mathrm{melt}(W))| = |W| \;\text{when the original rows have distinct identifiers}`),
    p(r`Here $W$ is a wide table with identifier columns $R$ and $k$ value columns, and $r[v]$ is the entry of row $r$ in value column $v$. The formula says that melting multiplies the row count by the number of value columns while keeping every value: a 3-row table with four quarterly columns becomes a 12-row table. Casting back groups by the identifier and rebuilds one column per distinct value of the variable column. If several rows share an identifier and a variable, the cast has to aggregate them, and the choice of aggregation is a modelling decision rather than a formatting one.`),
    example('Melting the store table',
      'The wide table STORE_WIDE has three stores and four quarterly sales columns. Melt it to long form, verify the row count, and confirm that casting back reproduces the original table.',
      [`wide table: ${totalRows} rows × ${STORE_WIDE.columns.length} columns (store, q1, q2, q3, q4)`, `value columns k = ${valueCols}`, 'long table columns: store, quarter, sales'],
      r`|\mathrm{melt}(W)| = |W| \cdot k = ${totalRows} \times ${valueCols} = ${totalRows * valueCols}`,
      [r`Melt produces one row per store-quarter pair: $${totalRows} \times ${valueCols} = ${long.rows.length}$ rows and 3 columns.`, r`First rows: North-q1 ${long.rows[0][2]}, North-q2 ${long.rows[1][2]}, North-q3 ${long.rows[2][2]}, North-q4 ${long.rows[3][2]}.`, r`Casting back on store with quarter as the variable column rebuilds five columns and ${back.rows.length} rows that match STORE_WIDE exactly.`, r`Totals by quarter: ${quarterRows.map(row => `${row[0]} ${row[1]}`).join(', ')}; sum ${byQuarter.rows.reduce((s, row) => s + (row[1] as number), 0)}.`],
      r`The long table has ${long.rows.length} rows and the cast returns the original ${back.rows.length}-row wide table; quarterly totals are ${quarterRows.map(row => row[1]).join(', ')}.`,
      r`Reshaping changed only the layout. Because the identifier store is unique in the wide table, the cast is a pure inverse of the melt and no aggregation is needed.`),
    note('info', 'Synthetic data in this planet', r`STORE_WIDE, ORDERS and CUSTOMERS are small synthetic tables defined in the shared numeric core and reproduced identically in the lab. Every row count, total, share and chart value shown is computed from them by the wrangling kernels, so the prose and the interactive lab always agree.`),
  ] },
  { id: 'concepts', title: 'Reshaping: Wide and Long Forms', kind: 'concepts' as const, blocks: [
    p(r`The wide layout puts each measured variable in its own column: one row per store, with columns q1 to q4. It is compact for reading and is what most spreadsheets produce. The long layout puts the variable names in a column and the values in another: one row per store-quarter pair. Long form is what most modelling and plotting tools expect, because every observation is a row and the variable that distinguishes the measurements is itself a column that can be grouped or mapped to an axis.`),
    def('Melt (pivot longer)', r`Turning a wide table into a long one by stacking several value columns into a single value column, with a companion variable column that records which original column each value came from.`),
    def('Cast (pivot wider)', r`Turning a long table into a wide one by creating one output column per distinct value of the variable column, filling it with the corresponding values and combining duplicates with an aggregation.`),
    p(r`In pandas the two operations are melt and pivot_table; in tidyr they are pivot_longer and pivot_wider; in SQL they are the UNPIVOT and PIVOT operators or, more portably, a UNION ALL of one SELECT per value column for melting and conditional aggregation for casting. The names differ but the semantics are the same: identify the columns that stay fixed (the identifier variables), the columns that hold values (the value variables), and the names to give the two new columns.`),
    code('python', `import pandas as pd

wide = pd.DataFrame({
    "store": ["North", "South", "West"],
    "q1": [120, 90, 60], "q2": [135, 95, 80],
    "q3": [150, 105, 75], "q4": [160, 100, 95],
})

# wide -> long: identifiers stay, value columns are stacked
long = wide.melt(id_vars="store", value_vars=["q1", "q2", "q3", "q4"],
                 var_name="quarter", value_name="sales")

# long -> wide: one column per quarter, duplicates combined explicitly
back = long.pivot_table(index="store", columns="quarter", values="sales",
                        aggfunc="sum").reset_index()

print(long.shape, back.shape)
`, 'Melting and casting the store table with pandas. Passing aggfunc explicitly makes duplicate handling a visible decision.'),
    eq('Cast with aggregation', r`W[i, v] = \operatorname*{agg}_{j:\; \mathrm{id}_j = \mathrm{id}_i,\; \mathrm{var}_j = v} L[j],\qquad \operatorname{agg} \in \{\mathrm{first},\; \mathrm{sum},\; \mathrm{mean}\}`),
    p(r`The cast formula makes the role of duplicates explicit. When the pair (identifier, variable) is unique, every aggregation returns the same value and the cast is a true inverse of the melt. When duplicates exist, first keeps the earliest entry, sum adds them and mean averages them; choosing the wrong one either loses rows or double-counts them. In the lab, melting the store table and casting it back with each aggregation returns the same wide table because the identifiers are unique.`),
    table('When to prefer long and when to prefer wide form', ['Situation', 'Preferred form', 'Reason'], [
      ['Plotting one series per group', 'Long', 'One colour or facet column holds the group labels'],
      ['Fitting a model with one response column', 'Long', 'Each row is one observation with named predictors'],
      ['Grouping and aggregating by period', 'Long', 'The period is a single column that group-by can use'],
      ['Reading a compact report table', 'Wide', 'Each row is one unit and each column is comparable at a glance'],
      ['Storing a matrix of features for a model', 'Wide', 'Design matrices are naturally one row per observation'],
      ['Multiple measurements per unit with different units', 'Long', 'A unit column can be kept alongside the value'],
    ]),
    table('First six rows of the melted store table', ['store', 'quarter', 'sales'], longRows),
    p(r`After melting, every aggregate is a group-by away. Grouping by store gives total sales and the average quarterly sales per store: ${storeRows.map(row => `${row[0]} total ${row[1]}, mean ${row[2]}`).join('; ')}. Grouping by quarter gives the totals shown in the chart. In the wide layout the same totals require four separate sums or a transpose first, which is exactly the kind of repetition that leads to transcription errors.`),
    quarterChart,
    p(r`Casting with duplicates is worth a small worked check. Suppose the long table contains two entries for North in q1, 100 and 140, one entry for North in q2 of 130, and one for South in q1 of 90. Casting with first keeps 100, casting with sum returns 240 and casting with mean returns 120; all three agree on North q2 and South q1. The choice matters only where duplicates exist, and in a real pipeline the right answer depends on whether the duplicates are corrections, separate transactions or repeated measurements.`),
    example('Casting a long table that contains duplicates',
      'Cast the four-row long table [North q1 100, North q1 140, North q2 130, South q1 90] with first, sum and mean aggregation, and state when each is appropriate.',
      ['duplicate pair: North, q1 with values 100 and 140', 'other pairs are unique'],
      r`W[\text{North}, q_1] = \operatorname{agg}(100, 140) \in \{100,\; 240,\; 120\}`,
      [r`first: North q1 = 100, North q2 = 130, South q1 = 90.`, r`sum: North q1 = 240, North q2 = 130, South q1 = 90.`, r`mean: North q1 = 120, North q2 = 130, South q1 = 90.`, r`The three results differ only in the duplicated cell, as the cast formula predicts.`],
      r`first gives ${JSON.stringify(dupFirst.rows)}, sum gives ${JSON.stringify(dupSum.rows)}, mean gives ${JSON.stringify(dupMean.rows)}.`,
      r`Use first when duplicates are re-exports of the same record, sum when they are additive transactions and mean when they are repeated measurements of the same quantity. Making the choice explicit prevents silent double-counting.`),
    note('warn', 'Duplicates are a decision, not a detail', r`Most pivot functions silently default to mean or first when duplicates exist. In a data pipeline, silently averaging two rows that should have been summed understates totals; silently taking the first row that should have been summed drops revenue. Always pass the aggregation explicitly and check the row count before and after the cast.`),
  ] },
  { id: 'math', title: 'Joins as Relational Algebra', kind: 'math' as const, blocks: [
    p(r`A join combines two tables by matching rows on one or more key columns. Relational algebra gives each variant a precise definition, which makes row counts predictable and bugs easier to see. Write $A$ for the left table and $B$ for the right table, both over a common key $k$. The Cartesian product $A \times B$ contains every pair of rows; the inner join keeps only the pairs whose keys are equal. Outer joins keep unmatched rows from one or both sides and fill the missing columns with null.`),
    eq('Inner join, left join and full join', r`A \bowtie B = \sigma_{A.k = B.k}(A \times B),\qquad A \ltimes B = (A \bowtie B) \cup \{(a, \mathrm{null}) : a \in A,\; \nexists b \in B,\; a.k = b.k\}`),
    eq('Full join and anti join', r`A \mathbin{\text{full}} B = (A \ltimes B) \cup \{(\mathrm{null}, b) : b \in B,\; \nexists a \in A,\; a.k = b.k\},\qquad A \triangleright B = \{a \in A : \nexists b \in B,\; a.k = b.k\}`),
    p(r`The semi join keeps the left rows that have at least one match, without duplicating them or adding right-hand columns; the anti join keeps the left rows that have no match and is the natural tool for finding orphan records. Null keys never match in SQL semantics, so rows with a null key fall out of inner joins and appear only on the preserved side of outer joins. That single rule explains most surprises when joining exported spreadsheets that use empty cells for missing keys.`),
    eq('Row-count bounds', r`0 \le |A \bowtie B| \le |A| \cdot |B|,\qquad |A \ltimes B| \ge |A|,\qquad |A \ltimes B| = |A| \;\text{whenever the key of } B \text{ is unique}`),
    p(r`The bounds follow directly from the definitions. An inner join can produce at most one row per pair of rows, so its size is bounded by the product of the table sizes; in practice the product is only reached if every row shares the same key. A left join never loses a left row, but it can multiply one: each left row appears once per matching right row. When the right key is unique, each left row matches at most once and the left join preserves the left row count exactly. When the right key is not unique, the left join fans out and any sum over the result double-counts the left-hand measures.`),
    table('Row counts and revenue for the six joins of ORDERS and CUSTOMERS', ['Join', 'Rows', 'Columns', 'Revenue retained', 'What it keeps'], [
      ['inner', String(joins.inner.rows.length), String(joins.inner.columns.length), f(revenueByHow[0]), 'Orders whose customer exists in CUSTOMERS'],
      ['left', String(joins.left.rows.length), String(joins.left.columns.length), f(revenueByHow[1]), 'Every order, with nulls where the customer is unknown'],
      ['right', String(joins.right.rows.length), String(joins.right.columns.length), f(revenueByHow[2]), 'Every customer, with nulls where the customer has no order'],
      ['full', String(joins.full.rows.length), String(joins.full.columns.length), f(revenueByHow[3]), 'Every order and every customer'],
      ['anti', String(joins.anti.rows.length), String(joins.anti.columns.length), f(revenueByHow[4]), 'Only orders with no matching customer'],
      ['semi', String(joins.semi.rows.length), String(joins.semi.columns.length), f(revenueByHow[5]), 'Orders that have a matching customer, left columns only'],
    ]),
    p(r`The two tables are deliberately small and awkward in the ways real tables are. ORDERS has five lines; four belong to customers c1, c2 and c3, and order 5 belongs to c9, who is not in CUSTOMERS. CUSTOMERS has four rows; c4 has never ordered. The inner join therefore returns four rows and loses the 6.00 of revenue attached to order 5, which is ${f(innerShare * 100, 1)}% of the true total of ${f(totalRevenue)}. The left join keeps all five orders, the right join keeps all four customers, and the full join returns six rows: five order rows plus one row for Dina with null order columns. The anti join returns exactly the one orphan order, and the semi join returns the four orders that have a customer.`),
    table('Left join of ORDERS and CUSTOMERS on customer', ['order_id', 'customer', 'name', 'city', 'qty', 'unit_price'], leftRows),
    example('How much revenue an inner join silently drops',
      'The five orders have quantities and unit prices as listed in the table. Join them to CUSTOMERS by customer code with inner and left joins and compare the revenue each join retains.',
      ['orders: (2 × 12.50), (10 × 1.20), (1 × 12.50), (1 × 24.00), (5 × 1.20)', 'order 5 belongs to c9, which is absent from CUSTOMERS'],
      r`\text{revenue} = \sum_{i} \mathrm{qty}_i \cdot \mathrm{price}_i,\qquad \text{share lost} = \frac{\text{revenue}_{\text{left}} - \text{revenue}_{\text{inner}}}{\text{revenue}_{\text{left}}}`,
      [r`Left join revenue: $25.00 + 12.00 + 12.50 + 24.00 + 6.00 = ${f(totalRevenue)}$.`, r`Inner join revenue: the first four terms only, $${f(revenueByHow[0])}$.`, r`Lost revenue: $${f(totalRevenue - revenueByHow[0])}$, which is $${f((totalRevenue - revenueByHow[0]) / totalRevenue * 100, 2)}$% of the total.`, r`The anti join isolates exactly that order: one row, order 5, customer c9, revenue 6.00.`],
      r`Inner join retains ${f(revenueByHow[0])} of ${f(totalRevenue)}; the left join retains all ${f(totalRevenue)} and flags one order with a null customer.`,
      r`An inner join answers the question "orders with known customers", not "all orders". When the analysis is about total revenue, the inner join is wrong by ${f((totalRevenue - revenueByHow[0]) / totalRevenue * 100, 1)}%; the anti join is the quickest way to see which rows would be lost before committing to a join type.`),
    note('proof', 'Why a unique right key preserves the left row count', r`If the right key is unique, each left row $a$ has at most one right row $b$ with $b.k = a.k$. In the left join, $a$ contributes one matched row when such a $b$ exists and one null-extended row otherwise, so it contributes exactly one row in either case. Summing over the $|A|$ left rows gives $|A \ltimes B| = |A|$. If the right key is not unique, a left row with $m(a)$ matches contributes $m(a)$ rows, so $|A \ltimes B| = \sum_{a \in A} \max(1, m(a))$.`),
  ] },
  { id: 'advanced', title: 'Aggregation, Keys and Messy Values', kind: 'advanced' as const, blocks: [
    p(r`Most analysis tables are produced by a split-apply-combine step: split the rows into groups defined by one or more keys, compute a summary for each group, and combine the summaries into a new table. The group keys become the rows of the output and the summaries become its columns. This is the same operation as SQL GROUP BY or pandas groupby followed by agg. Its correctness depends on the keys being what you think they are, which is why key cleaning belongs in the same chapter as aggregation.`),
    eq('Group-by aggregation', r`G[k] = \operatorname{agg}\big\{f(x_i) : i \in \text{group } k\big\},\qquad k \in \prod_{j} \mathrm{dom}(K_j)`),
    p(r`The formula is deliberately general: the grouping keys $K_j$ can be any columns, the function $f$ can transform rows before aggregation (for example revenue as quantity times unit price), and the aggregate can be a sum, mean, count, minimum, maximum or median. The shared kernel implements all six. Counts count non-null values, sums over an empty group return zero and means, minima, maxima and medians over an empty group return null. Null keys form their own group, which is how unmatched rows from a left join show up in a summary.`),
    table('Revenue and units by customer city after a left join', ['city', 'revenue', 'units', 'orders', 'share of revenue'], cityRows),
    p(r`The city table shows the value of keeping unmatched rows visible. Lahore contributes ${f(byCity.rows[0][1] as number)} from three orders, Karachi ${f(byCity.rows[1][1] as number)} from one order, and the unmatched order forms a third group labelled by the null city. The three shares sum to 100%. If the same summary were built from an inner join, the null group would disappear and the shares of Lahore and Karachi would be recomputed against a smaller total, overstating each of them by ${f(innerShare * 100, 1)}%.`),
    cityChart,
    p(r`Aggregation by product answers a different question on the same orders. Grouping ORDERS by product gives ${productRows.map(row => `${row[0]}: total quantity ${row[1]}, mean unit price ${row[2]}`).join('; ')}. Note that the mean unit price of a product is not the same as the average price paid per unit across all orders; the second is a ratio of sums, total revenue divided by total quantity, and the two differ whenever order sizes differ. Deciding which one answers the question is part of the analysis.`),
    h3('Cleaning keys and values before they are joined'),
    p(r`Keys arrive messy: leading and trailing spaces, inconsistent capitalisation, internal runs of whitespace, values with units appended, or several spellings for one category. Joining on such keys silently loses matches, and the loss looks like a smaller dataset rather than an error. The shared helper cleanText trims the string and collapses internal whitespace; a full normalisation usually also lowercases, maps synonyms to a canonical value and validates against a reference list.`),
    eq('Key normalisation', r`\mathrm{norm}(s) = \mathrm{lower}\big(\mathrm{collapse}(\mathrm{trim}(s))\big),\qquad \mathrm{match}(a, b) \iff \mathrm{norm}(a) = \mathrm{norm}(b)`),
    table('Messy values, a normalised form and the issue they represent', ['Raw value', 'After cleaning', 'Issue'], [
      [' Lahore  ', 'lahore', 'Leading and trailing spaces'],
      ['LAHORE', 'lahore', 'Inconsistent case'],
      ['Lahore,  Punjab', 'lahore, punjab', 'Double space inside the value'],
      ['Lhr', 'lahore', 'Abbreviation requires a synonym map, not just formatting'],
      ['Lahore (Punjab)', 'lahore', 'Annotation in parentheses requires parsing'],
      ['12.5 USD', '12.5', 'Unit stored inside a numeric field'],
      ['1,250', '1250', 'Thousands separator inside a numeric field'],
    ]),
    p(r`Formatting fixes are mechanical and safe; semantic fixes such as mapping Lhr to Lahore or deciding whether Lahore (Punjab) is the same city require a reference list and a decision that should be recorded. The danger is not the cleaning itself but its invisibility: a synonym map that merges two genuinely different places creates false matches, and one that misses a spelling loses revenue. Cleaning therefore belongs in code under version control, with the mapping table stored alongside the pipeline and the unmatched keys counted after every join.`),
    p(r`The most damaging key problem is a non-unique key on the right side of a many-to-one join. Suppose CUSTOMERS accidentally contains two rows for c1, for example a second address in Islamabad. Every order of c1 now matches two customer rows, so the left join fans out: the five orders become ${fanOut.rows.length} rows, the two book orders are counted twice, and total revenue jumps from ${f(totalRevenue)} to ${f(fanRevenue)}, an inflation of ${f((fanRevenue - totalRevenue) / totalRevenue * 100, 1)}%. Nothing in the join itself warns about this; the row count before and after, or a uniqueness check on the right key, is the only reliable detection.`),
    eq('Fan-out factor of a many-to-one join', r`|A \ltimes B| = \sum_{a \in A} m(a),\qquad m(a) = \big|\{b \in B : b.k = a.k\}\big|,\qquad \text{inflation} = \frac{|A \ltimes B|}{|A|} - 1`),
    example('Detecting a duplicated dimension key',
      'CUSTOMERS gains a second row for c1 with city Islamabad. Join the five orders to this enlarged table with a left join and compute the row count, the revenue and the inflation relative to the correct total.',
      [`original left join: ${joins.left.rows.length} rows, revenue ${f(totalRevenue)}`, 'c1 appears twice in the enlarged CUSTOMERS', 'orders 1 and 3 belong to c1'],
      r`|A \ltimes B| = \sum_{a} m(a) = 1 + 1 + 2 + 1 + 1 = ${fanOut.rows.length}`,
      [r`Orders 1 and 3 now match two customer rows each, so the result has ${fanOut.rows.length} rows instead of ${joins.left.rows.length}.`, r`Revenue: the two book orders contribute $25.00$ twice and $12.50$ twice, giving $${f(fanRevenue)}$ instead of $${f(totalRevenue)}$.`, r`Inflation: $${f(fanRevenue)} / ${f(totalRevenue)} - 1 = ${f((fanRevenue - totalRevenue) / totalRevenue * 100, 1)}$%.`, r`A uniqueness check on CUSTOMERS.customer, for example comparing the row count with the count of distinct keys, would flag the duplicate before the join runs.`],
      r`${fanOut.rows.length} rows and revenue ${f(fanRevenue)} instead of ${joins.left.rows.length} rows and ${f(totalRevenue)}: a ${f((fanRevenue - totalRevenue) / totalRevenue * 100, 1)}% overstatement caused by one duplicated key.`,
      r`Many-to-one joins are only safe when the one side is actually unique. Check the right key for uniqueness, assert the expected row count after the join and compare totals before and after; these three checks catch fan-out before it reaches a report.`),
    code('sql', `-- Revenue by customer city, keeping orders with unknown customers
SELECT COALESCE(c.city, '(unmatched)') AS city,
       SUM(o.qty * o.unit_price)     AS revenue,
       SUM(o.qty)                    AS units,
       COUNT(o.order_id)             AS orders
FROM orders AS o
LEFT JOIN customers AS c ON c.customer = o.customer
GROUP BY COALESCE(c.city, '(unmatched)')
ORDER BY revenue DESC;

-- Orphan orders: the anti join written as NOT EXISTS
SELECT o.*
FROM orders AS o
WHERE NOT EXISTS (SELECT 1 FROM customers AS c WHERE c.customer = o.customer);
`, 'The same summary in SQL. COALESCE gives the unmatched group a label, and NOT EXISTS is the portable form of the anti join.'),
  ] },
  { id: 'applications', title: 'Wrangling in Practice: Failure Modes and Pipelines', kind: 'applications' as const, blocks: [
    p(r`Wrangling errors share a signature: the code runs, the table looks plausible, and a total is quietly wrong. Because the output of one step is the input of the next, a small error in a join or a cast propagates into every later statistic, model and chart. The practical defence is to make each step assert what it expects: row counts, key uniqueness, null rates and totals. A pipeline that fails loudly is far cheaper than a report that is wrong by seven percent.`),
    table('Common wrangling failure modes, symptoms and checks', ['Failure mode', 'Symptom', 'Check that catches it'], [
      ['Inner join drops unmatched rows', 'Fewer rows than the left table; totals fall', 'Compare row counts and measure totals before and after the join'],
      ['Many-to-many fan-out', 'More rows than expected; sums inflated', 'Assert uniqueness of the right key; compare row count with left row count'],
      ['Null keys never match', 'Rows with blank keys land in the unmatched group', 'Count null keys before joining and decide whether they should match'],
      ['Trailing spaces or case in keys', 'Matches silently lost for a subset of rows', 'Normalise keys and count distinct keys before and after normalisation'],
      ['Wrong cast aggregation', 'Totals double-counted or averaged away', 'State the aggregation explicitly; compare with a direct sum'],
      ['Mixed units in one column', 'Values differ by orders of magnitude between rows', 'Store units in column names or metadata and convert at ingestion'],
      ['Duplicate records', 'Counts and totals exceed the source system', 'Deduplicate on the natural key and log the dropped rows'],
      ['Leakage through group aggregates', 'Model scores look too good', 'Compute group features on training data only or with out-of-fold logic'],
    ]),
    joinChart,
    p(r`The chart makes the cost of each join type visible on the order table. Inner, right, semi and anti joins all retain only part of the revenue: inner, right and semi keep the ${f(revenueByHow[0])} that belongs to known customers, and the anti join keeps the ${f(revenueByHow[4])} that belongs to the unknown one. Left and full joins keep the whole ${f(totalRevenue)}. None of these is wrong in general; the point is that the choice of join changes the answer, so the join type should be chosen to match the question rather than left to a default.`),
    h3('A wrangling checklist'),
    list([
      'Profile every table on arrival: row count, column types, null counts and distinct counts of candidate keys.',
      'Normalise keys before joining and report how many rows changed.',
      'Decide the join type from the question, and state what an unmatched row means for each side.',
      'Check that the right-hand key is unique before a many-to-one join, and assert the resulting row count.',
      'Choose the cast aggregation explicitly and verify the melt-cast round trip on a sample.',
      'Keep measures and units separate; convert units once, at ingestion, and record the conversion.',
      'Deduplicate deliberately: decide the natural key, log what is dropped and never silently keep the first row.',
      'Assert totals before and after every aggregation; a mismatch is a bug, not a rounding difference.',
      'Fit any data-dependent transformation on the training split only, especially group-level aggregates and encodings.',
      'Version the pipeline code and the mapping tables so a result can be reproduced from the raw inputs.',
    ], true),
    note('warn', 'Personal data and joins', r`Joining customer, order and address tables usually creates a table that is more identifying than any of its inputs: a name combined with a city and a purchase can single out a person even when each table alone cannot. Under data-protection rules such as the GDPR, joining tables for a new purpose is itself a processing decision that needs a lawful basis, data minimisation and a retention limit. Aggregate early where possible, drop direct identifiers from analysis extracts and keep the mapping between pseudonyms and identities in a separate, access-controlled table.`),
    details('Common pitfalls in wrangling code', [
      list([
        'Using an inner join by default because it is the shortest to write, then wondering where the rows went.',
        'Joining on a key that looks numeric in one table and textual in another; the join either fails or matches nothing.',
        'Assuming row order is preserved through a join or a group-by; both may reorder rows.',
        'Casting a numeric column to text for display and then joining on it, which loses leading zeros or trailing decimals.',
        'Computing a group mean over the full dataset and using it as a feature, which leaks information about the test rows into training.',
        'Treating a pivot warning about duplicates as noise instead of deciding on the aggregation.',
        'Using a right join when swapping the table order and using a left join would read more clearly.',
        'Forgetting that null is not equal to null, so missing keys never match in a join.',
      ]),
    ]),
    p(r`Limitations. This planet treats tables that fit in memory and joins that are equi-joins on exact keys. Production systems add fuzzy matching for names and addresses, approximate joins on timestamps and large-scale distributed joins whose cost depends on data skew. The semantics of inner, left, right, full, semi and anti joins, and the row-count and fan-out checks, carry over unchanged; what changes is where the work runs and how expensive a wrong join becomes.`),
  ] },
  { id: 'lab', title: 'Wrangling Laboratory', kind: 'lab' as const, blocks: [
    lab(),
    p(r`The laboratory runs the same kernels that produced the numbers in this guide. Use the reshape panel to melt and cast the store table and watch the row count and totals change, and use the join panel to switch between inner, left, right, full, anti and semi joins of the order and customer tables. The group-by panel aggregates the joined rows by city or product with a chosen aggregate, and the bar chart updates with the result.`),
    list([
      'Start in the reshape panel with the store table in wide form, then switch to long form: the table grows from 3 to 12 rows and the bar chart shows totals by store or by quarter.',
      'Cast the long table back with first, sum and mean aggregation and confirm that all three reproduce the wide table because the identifiers are unique.',
      'In the join panel, select inner and read the revenue retained; then select left and see the unmatched order appear with null customer fields.',
      'Select anti to isolate the orphan order and full to see both the orphan order and the customer without orders.',
      'Group the left-joined orders by city: the unmatched order forms its own group with a null city label.',
      'Group by product and compare sum, mean and count aggregates; note how mean unit price differs from revenue per unit.',
    ]),
    note('info', 'What the lab computes', r`The reshape panel calls melt and cast on STORE_WIDE; the join panel calls join with the selected how on ORDERS and CUSTOMERS; the group-by panel derives revenue as quantity times unit price and calls groupBy with the selected key and aggregate. Row counts, totals, shares and chart bars are recomputed on every control change and match the worked examples in this guide.`),
  ] },
  { id: 'practice', title: 'Practice and References', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'A wide table has 40 rows and 12 monthly value columns. How many rows does melting it produce?', options: ['40', '52', '480', '12'], correct: 2, why: 'Melting produces one row per (original row, value column), so 40 × 12 = 480 rows.' },
      { q: 'Which join keeps every row of the left table and fills right-hand columns with null when there is no match?', options: ['Inner join', 'Left join', 'Anti join', 'Semi join'], correct: 1, why: 'A left join preserves all left rows and extends unmatched ones with nulls.' },
      { q: 'The right table of a many-to-one join has a duplicated key. What happens to a left join?', options: ['The duplicate right row is silently dropped', 'The left row is matched once and the duplicate ignored', 'The matching left rows appear once per matching right row, inflating counts and sums', 'The join raises an error by default'], correct: 2, why: 'Every matching pair becomes a row, so a duplicated right key fans out the left rows and double-counts their measures.' },
      { q: 'Why does an inner join of ORDERS and CUSTOMERS lose the revenue of order 5 in the worked example?', options: ['Order 5 has a null quantity', 'Order 5 belongs to customer c9, which is absent from CUSTOMERS', 'Order 5 has a negative price', 'The join key column has a different name in the two tables'], correct: 1, why: 'Inner joins keep only matching keys, and c9 has no row in CUSTOMERS, so order 5 is dropped.' },
      { q: 'What does an anti join return?', options: ['Rows of the left table with at least one match in the right table', 'Rows of the left table with no match in the right table', 'All pairs of rows from both tables', 'Only the key column of the left table'], correct: 1, why: 'The anti join is the complement of the semi join: it keeps left rows for which no right row has an equal key.' },
      { q: 'When casting a long table with duplicates, what does aggregation sum do compared with first?', options: ['It keeps the earliest value', 'It adds the duplicate values for the same identifier and variable', 'It averages the duplicate values', 'It drops the duplicate rows'], correct: 1, why: 'sum adds all values that share an identifier and variable; first keeps only the earliest one.' },
      { q: 'In the city summary after a left join, why does the unmatched order appear as a separate group?', options: ['Because its city is the empty string, which sorts first', 'Because null keys form their own group in group-by', 'Because the order has a different currency', 'Because the left join duplicated it'], correct: 1, why: 'Grouping treats null as a distinct key value, so rows with a null city form a separate group labelled null.' },
      { q: 'A duplicated customer key turns 5 orders with revenue 79.50 into 7 rows with revenue 117.00. What is the inflation?', options: ['About 7.5%', 'About 32.1%', 'About 47.2%', 'About 117%'], correct: 2, why: '117.00 / 79.50 − 1 = 0.4717, an inflation of about 47.2% caused by the two orders of the duplicated customer being counted twice.' },
      { q: 'Which of the following is a tidy-data violation?', options: ['One row per order with columns order_id, customer, product, qty and price', 'Quarterly sales stored as four columns q1 to q4', 'A separate table for customers with one row per customer', 'A numeric column storing revenue in a single currency'], correct: 1, why: 'Quarterly sales stored as columns put values (the quarters) in column headers instead of in a variable column, which is the classic tidy violation that melting fixes.' },
      { q: 'Why is normalising keys before joining important?', options: ['It makes the join run faster in all databases', 'It changes the join type from inner to left', 'It prevents silent loss of matches caused by case, whitespace or spelling differences', 'It removes the need for a uniqueness check on the right key'], correct: 2, why: 'Formatting differences make equal entities look different, so matches are silently lost; normalisation makes the key comparison meaningful.' },
    ]),
    exercises([
      { level: 'basic', q: 'A wide table has 6 rows and value columns jan, feb, mar. How many rows does melt produce, and how many rows does cast back on the original identifier produce if the identifier is unique?', hint: 'Use the row-count equations for melt and cast.', answer: 'melt produces 6 × 3 = 18 rows; cast back on a unique identifier produces 6 rows.' },
      { level: 'basic', q: 'ORDERS has 5 rows, CUSTOMERS has 4 rows, and two customers each match two orders while the other customers match none. How many rows does an inner join return, and how many does a left join return?', hint: 'Sum the number of matches per left row.', answer: 'Inner join returns 2 + 2 = 4 rows; left join returns 4 matched rows plus 1 null-extended row = 5 rows.' },
      { level: 'intermediate', q: 'In the worked example, the left join retains revenue 79.50 and the inner join 73.50. By what percentage does an inner join understate revenue, and what does the anti join return?', hint: 'Use (79.50 − 73.50) / 79.50 and remember the anti join keeps only unmatched left rows.', answer: 'The inner join loses 6.00, which is 6.00 / 79.50 = 7.55% of revenue. The anti join returns the single orphan order (order 5, customer c9, revenue 6.00).' },
      { level: 'intermediate', q: 'A long table has rows [a, x, 4], [a, x, 6], [a, y, 10], [b, y, 3]. Give the wide table produced by cast with sum and with mean.', hint: 'Apply the cast aggregation formula per identifier and variable.', answer: 'sum: a has x = 10 and y = 10; b has x = null and y = 3. mean: a has x = 5 and y = 10; b has x = null and y = 3.' },
      { level: 'challenge', q: 'A left join of 200 orders to a customer table with 150 rows returns 260 rows. What does this tell you, and what check would you run next?', hint: 'Compare the right key count with its distinct count.', answer: 'The left join should return 200 rows if the right key were unique, so 60 extra rows indicate fan-out from duplicated customer keys. Check the number of rows in the customer table against the number of distinct customer keys; the excess of 60 suggests some customers appear more than once and must be deduplicated before the join.' },
      { level: 'challenge', q: 'A sales summary groups left-joined orders by city and sums revenue. The total of the summary is 1.2% lower than the revenue computed directly from the orders table. Give two plausible causes and the check for each.', hint: 'Think about aggregation of duplicates, null keys and rows dropped before grouping.', answer: 'Possible causes: (1) the join was an inner join in the code rather than the left join used for the direct total, dropping unmatched orders — check the join type and the anti-join row count; (2) some orders have null or non-numeric quantity or price, so the group sum skips them — check the count of rows with null or unparseable measures and compare the number of orders in the summary with the orders table. A cast with the wrong aggregation or a filter applied after the join are further candidates; each is tested by comparing row counts and totals at each step.' },
    ]),
    refs([
      'Wickham, H. (2014). Tidy data. Journal of Statistical Software, 59(10), 1–23. https://doi.org/10.18637/jss.v059.i10',
      'Codd, E. F. (1970). A relational model of data for large shared data banks. Communications of the ACM, 13(6), 377–387. https://doi.org/10.1145/362384.362685',
      'Date, C. J. (2004). An Introduction to Database Systems (8th ed.). Addison-Wesley.',
      'Kimball, R., & Ross, M. (2013). The Data Warehouse Toolkit: The Definitive Guide to Dimensional Modeling (3rd ed.). Wiley.',
      'Silberschatz, A., Korth, H. F., & Sudarshan, S. (2019). Database System Concepts (7th ed.). McGraw-Hill.',
      'pandas development team. Reshaping and pivot tables. pandas User Guide. https://pandas.pydata.org/docs/user_guide/reshaping.html',
      'pandas development team. Merge, join, concatenate and compare. pandas User Guide. https://pandas.pydata.org/docs/user_guide/merging.html',
      'dplyr documentation. Two-table verbs. https://dplyr.tidyverse.org/articles/two-table.html',
      'PostgreSQL Global Development Group. Table expressions: joins. PostgreSQL Documentation. https://www.postgresql.org/docs/current/queries-table-expressions.html',
      'Wickham, H., Çetinkaya-Rundel, M., & Grolemund, G. (2023). R for Data Science (2nd ed.). O’Reilly. https://r4ds.hadley.nz/',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'wrangling',
  title: 'Data Wrangling',
  subtitle: 'Reshaping, joining and aggregating messy tables into tidy analysis data',
  intro: r`Raw tables rarely arrive in the shape an analysis needs. This planet treats data wrangling as a set of precise transformations on tables: melting wide layouts into long ones and casting them back, joining facts to dimensions with inner, outer, semi and anti joins, aggregating rows by group, and cleaning the keys that make matching possible. Each operation is defined formally, its effect on row counts is derived, and the failure modes that silently change totals — dropped rows, fan-out from duplicated keys, wrong cast aggregation — are demonstrated on small synthetic tables whose numbers are recomputed in the interactive laboratory.`,
}, chapters)

export default content
