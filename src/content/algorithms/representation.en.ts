import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, mx, planet } from './helpers'
import type { PlanetContent } from '../types'
import { oneHot, dummyEncode, ordinalEncode, designMatrix, standardizeColumns, toCSR, fromCSR, csrDensity, csrBytes, denseBytes, strides, flatIndex, numel, tensorBytes, broadcastShape, DTYPE_BYTES } from '../../ml/datasci'

const f = (x: number, d = 4) => (Number.isFinite(x) ? x.toFixed(d) : '—')
const mxr = (rows: (number | string)[][], d = 4): string => mx(rows.map(r => r.map(v => (typeof v === 'number' ? f(v, d) : v))))

// Seeded customer table used across the planet: age plus a nominal plan and an ordinal satisfaction score.
const PLANS = ['basic', 'pro', 'basic', 'enterprise', 'pro']
const AGES = [22, 35, 29, 41, 30]
const SATISFACTION = ['low', 'medium', 'high', 'medium', 'low']
const SAT_ORDER = ['low', 'medium', 'high']
const oh = oneHot(PLANS)
const dm = dummyEncode(PLANS)
const ord = ordinalEncode(SATISFACTION, SAT_ORDER)
const X = AGES.map((a, i) => [a, ...oh.matrix[i]])
const std = standardizeColumns(X)
const design = designMatrix(AGES.map((a, i) => [a, ...oh.matrix[i]]))
const satOrd = SATISFACTION.map(s => SAT_ORDER.indexOf(s))

// Sparse example matrix (4 x 5) used for the CSR walkthrough.
const S = [[1, 0, 0, 2, 0], [0, 0, 3, 0, 0], [0, 0, 0, 0, 0], [4, 0, 5, 0, 6]]
const csr = toCSR(S)
const denseB = denseBytes([4, 5])
const sparseB = csrBytes(csr)
const shape = [2, 3, 4]
const st = strides(shape)
const flat = flatIndex(shape, [1, 2, 3])
const batchShape = [16, 3, 224, 224]
const batchEl = numel(batchShape)
const batchBytes = tensorBytes(batchShape, 'float32')
const dense1000 = denseBytes([1000, 1000])
const csrAt = (density: number, valueBytes = 8, indexBytes = 4) => ((valueBytes + indexBytes) * density * 1e6 + indexBytes * 1001) / 1e6
const crossover64 = (dense1000 / 1e6 - 4 * 1001 / 1e6) / 12
const crossover32 = (denseBytes([1000, 1000], 4) / 1e6 - 4 * 1001 / 1e6) / 8
const bShape = broadcastShape([8, 1, 6], [7, 6])
const oneHotCols = oh.categories.length, dummyCols = dm.categories.length, binaryCols = Math.ceil(Math.log2(oneHotCols))

const chapters = [
  { id: 'foundations', title: 'From Records to Matrices', kind: 'fundamentals' as const, blocks: [
    p(r`Learning algorithms do not read tables, records or documents. They read arrays of numbers with a fixed shape. Data representation is the bridge: the decisions that turn a table of typed columns into a feature matrix, a label vector and, when the data are richer, a tensor. Every later step — scaling, encoding, splitting, model fitting — operates on the array produced here, so its shape and meaning must be explicit.`),
    def('Tidy data', r`A tabular layout in which each variable is one column, each observation is one row and each cell contains a single value. Tidy data is the canonical starting point for building a feature matrix.`),
    p(r`In tidy form a dataset with $n$ observations and $d$ features is a matrix $X$ with one row per observation and one column per feature. Row $i$, written $x_i\in\mathbb R^d$, is the feature vector of observation $i$. In supervised learning a label $y_i$ is attached to each row, giving a vector $y$ of length $n$; in unsupervised learning only $X$ is available. The number of rows is the sample size, the number of columns is the dimension, and the two are not interchangeable: transposing the matrix changes which axis the algorithm reduces, clusters or regresses over.`),
    eq('Feature matrix and label vector', r`X=\begin{pmatrix}x_{11}&\cdots&x_{1d}\\ \vdots&\ddots&\vdots\\ x_{n1}&\cdots&x_{nd}\end{pmatrix}\in\mathbb R^{n\times d},\qquad y\in\mathcal Y^{\,n}`),
    def('Design matrix', r`The feature matrix augmented with a leading column of ones, $\tilde X=[\mathbf 1\;X]\in\mathbb R^{n\times(d+1)}$, so that a linear model $X\beta+b$ can be written as a single matrix product $\tilde X\tilde\beta$.`),
    eq('Design matrix with intercept', r`\tilde X=\begin{pmatrix}1&x_1^{\top}\\ \vdots&\vdots\\ 1&x_n^{\top}\end{pmatrix}\in\mathbb R^{n\times(d+1)},\qquad \tilde\beta=(\beta_0,\beta_1,\ldots,\beta_d)^{\top}`),
    p(r`Not every column of a table can be placed in $X$ directly. Numbers can; categories must be encoded; text must be converted to vectors; images and sequences become tensors; missing values must be represented explicitly or handled before the matrix is built. The table below lists the common data types and the representation each one usually receives.`),
    table('Data types and their usual numeric representation', ['Data type', 'Example', 'Typical representation', 'Caution'], [
      ['Continuous numeric', 'Age, temperature, income', 'One real-valued column', 'Units and scale differ between columns'],
      ['Count', 'Number of purchases', 'One integer column', 'Heavy skew; zeros may be meaningful'],
      ['Nominal categorical', 'Plan: basic, pro, enterprise', 'One-hot or dummy indicators', 'No order; k categories need k or k-1 columns'],
      ['Ordinal categorical', 'Satisfaction: low, medium, high', 'Integer code or indicators', 'Coding as 0, 1, 2 assumes equal spacing'],
      ['Text', 'Review, title, document', 'Bag-of-words counts, TF-IDF, embeddings', 'Vocabulary grows with the corpus'],
      ['Image', '224 × 224 RGB photograph', 'Tensor (channels, height, width)', 'Layout and normalisation must match the model'],
      ['Time series', 'Hourly sensor reading', 'Sequence tensor (time, features)', 'Order matters; windows overlap'],
      ['Missing value', 'Unknown income', 'Explicit mask or imputed value', 'Never encode missing as a real zero silently'],
    ]),
    example('Building a feature matrix by hand',
      'Five customers have ages 22, 35, 29, 41, 30 and plans basic, pro, basic, enterprise, pro. Build the feature matrix using age plus a one-hot encoding of plan, and write down its shape.',
      ['ages = (22, 35, 29, 41, 30)', 'plans = (basic, pro, basic, enterprise, pro)', 'categories sorted alphabetically: basic, enterprise, pro'],
      r`X=\big[\,\text{age}\;\big|\;e_{\text{basic}}\;\big|\;e_{\text{enterprise}}\;\big|\;e_{\text{pro}}\,\big]\in\mathbb R^{5\times 4}`,
      [r`Sorted categories: basic, enterprise, pro, so the one-hot columns are ordered basic, enterprise, pro.`, r`Row 1 (age 22, basic): $(22,\;1,0,0)$. Row 2 (age 35, pro): $(35,\;0,0,1)$.`, r`Row 3 (age 29, basic): $(29,\;1,0,0)$. Row 4 (age 41, enterprise): $(41,\;0,1,0)$. Row 5 (age 30, pro): $(30,\;0,0,1)$.`, r`Stacked rows: $X=${mxr(X, 0)}$ with shape $(n,d)=(5,4)$.`],
      r`$X$ is a $5\times4$ matrix: one numeric column and three indicator columns. Each row has exactly one 1 among the last three entries.`,
      r`The matrix is now numeric but its columns are on wildly different scales: age is in years (22 to 41) while indicators are 0 or 1. That mismatch is what standardisation addresses later.`),
    p(r`Two conventions are worth fixing early. First, the row axis is always the observation axis in this programme: $n$ rows, $d$ columns, and every algorithm documents which axis it treats as samples. Second, a feature matrix is a snapshot of decisions, not a property of the data: the same table can yield many valid matrices depending on which columns are encoded, scaled, transformed or dropped. Recording those decisions is part of the representation.`),
    note('info', 'Scope and synthetic data', r`The customer table in this planet is synthetic: five seeded rows with an age, a nominal plan and an ordinal satisfaction score. It is small enough to write out by hand and to verify every entry of every matrix shown. All matrices, shapes, byte counts and densities are computed by the shared numeric core and checked by unit tests.`),
  ] },
  { id: 'encodings', title: 'Numeric, Categorical, Ordinal and Text Encodings', kind: 'concepts' as const, blocks: [
    p(r`A numeric feature is placed in the matrix as it is, after deciding whether its units and distribution are acceptable. A categorical feature must be converted into numbers without inventing an order that does not exist. The three standard encodings make different trade-offs between the number of columns, the interpretation of distances and the assumptions imposed on the model.`),
    h3('One-hot encoding'),
    p(r`For a categorical variable with $k$ distinct categories, one-hot encoding creates $k$ binary columns, one per category, and sets exactly one of them to 1 for each row. The categories are ordered alphabetically (or by a fixed declared order) so that the column meaning is reproducible. A one-hot vector has unit Euclidean norm, and two different categories have squared Euclidean distance $1^2+(-1)^2=2$, so their distance is $\sqrt2$, regardless of which categories they are. That symmetry is the point: no category is treated as closer to another.`),
    eq('One-hot vector', r`e_c\in\{0,1\}^{k},\qquad e_c[j]=\mathbf 1[c=j],\qquad \sum_{j=1}^{k}e_c[j]=1`),
    h3('Dummy encoding and the dummy-variable trap'),
    p(r`One-hot encoding is redundant when the model already has an intercept: the sum of the $k$ indicator columns is the constant vector $\mathbf 1$, which is exactly the intercept column. The design matrix then has linearly dependent columns, so the normal equations have infinitely many solutions and coefficients become unstable. Dummy encoding drops one category — the reference — and keeps $k-1$ columns. Coefficients are then read relative to the reference category. For models without an intercept, or for regularised models where the penalty resolves the redundancy, full one-hot encoding is still common.`),
    eq('The dummy-variable trap', r`\mathbf 1=\sum_{j=1}^{k}e_j\quad\Longrightarrow\quad [\mathbf 1\;e_1\;\cdots\;e_k]\ \text{has linearly dependent columns}`),
    h3('Ordinal encoding'),
    p(r`When categories are genuinely ordered — low, medium, high — an integer code $0,1,\ldots,k-1$ uses a single column and preserves order. It also imposes a strong assumption: equal spacing. The difference between low and medium is declared to be the same as between medium and high, and a linear model can only respond to the ordered score linearly. When that assumption is plausible, ordinal coding is parsimonious; when it is not, one-hot is safer.`),
    eq('Ordinal code', r`\mathrm{ord}(c)=j\quad\text{where}\quad c=\text{order}[j],\qquad j\in\{0,\ldots,k-1\}`),
    table('Encoding choices compared', ['Encoding', 'Columns for k categories', 'Preserves order', 'Distance between different categories', 'Typical use'], [
      ['One-hot', 'k', 'No', '√2 for any pair', 'Nominal features, models without intercept'],
      ['Dummy', 'k − 1', 'No', '√2, or 1 against the reference', 'Linear models with an intercept'],
      ['Ordinal', '1', 'Yes', '|i − j| in code units', 'Genuinely ordered categories with roughly equal spacing'],
      ['Binary / hashing', 'log₂ k or a fixed m', 'No', 'Approximate', 'Very high cardinality where k columns are infeasible'],
      ['Target / mean', '1', 'No', 'Depends on target values', 'High cardinality, only with out-of-fold fitting to avoid leakage'],
    ]),
    chart({
      title: 'Columns needed to encode one 3-category feature',
      xLabel: 'encoding', yLabel: 'columns added to X',
      xCats: ['one-hot', 'dummy', 'ordinal', 'binary'],
      caption: `For the three plans in the synthetic table, one-hot adds ${oneHotCols} columns, dummy adds ${dummyCols}, ordinal adds 1 and binary coding needs ${binaryCols} (ceil(log2 3)). The fewer columns are not automatically better: they trade columns for assumptions about order and spacing.`,
      series: [{ name: 'columns added', kind: 'bar' as const, pts: [[0, oneHotCols], [1, dummyCols], [2, 1], [3, binaryCols]] as [number, number][] }],
    }),
    example('One-hot, dummy and ordinal on the same column',
      'Encode the plan column (basic, pro, basic, enterprise, pro) three ways: one-hot, dummy with basic as reference, and ordinal. Compare the resulting matrices and the distances between basic and pro.',
      ['plans = (basic, pro, basic, enterprise, pro)', 'sorted categories: basic, enterprise, pro', 'ordinal order: basic = 0, enterprise = 1, pro = 2'],
      r`e_{\text{basic}}=(1,0,0),\quad e_{\text{enterprise}}=(0,1,0),\quad e_{\text{pro}}=(0,0,1)`,
      [r`One-hot: categories ${oh.categories.join(', ')}; rows ${mxr(oh.matrix, 0)}; distance basic–pro $=\sqrt{(1-0)^2+(0-0)^2+(0-1)^2}=\sqrt2\approx1.414$.`, r`Dummy with reference basic: categories ${dm.categories.join(', ')}; rows ${mxr(dm.matrix, 0)}; distance basic–pro $=\sqrt{(0-0)^2+(0-1)^2}=1$.`, r`Ordinal: codes ${ord.join(', ')}; distance basic–pro $=|2-0|=2$, distance basic–enterprise $=1$.`, r`Shapes: one-hot $5\times3$, dummy $5\times2$, ordinal $5\times1$.`],
      r`One-hot gives $\sqrt2$ between every pair of distinct plans; dummy gives 1 against the reference and $\sqrt2$ between non-reference plans; ordinal gives 2 between basic and pro and 1 between adjacent plans.`,
      r`All three are valid, and they encode different beliefs. If the model should not assume that pro is "twice" basic, one-hot or dummy is the right choice; if the categories are levels of a severity score, the ordinal code is both smaller and meaningful.`),
    h3('Combining encodings and standardising numeric columns'),
    p(r`After encoding, the matrix mixes columns with different units and variances. Standardisation replaces each numeric column $x_j$ by $(x_j-\mu_j)/\sigma_j$, where $\mu_j$ and $\sigma_j$ are the column mean and sample standard deviation computed on the training data. The transformed column has mean zero and unit sample variance, so no column dominates a distance or a penalty by virtue of its units. Constant columns, for which $\sigma_j=0$, are mapped to zero. Binary indicators are often left unscaled because their variance already lies in $[0,1/4]$ and their coefficients remain interpretable, but centring them is sometimes useful for regularised models.`),
    eq('Column standardisation', r`z_{ij}=\frac{x_{ij}-\mu_j}{\sigma_j},\qquad \mu_j=\frac{1}{n}\sum_{i=1}^{n}x_{ij},\qquad \sigma_j=\sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(x_{ij}-\mu_j)^2}`),
    example('Standardising the customer matrix',
      'For the 5 × 4 customer matrix (age plus one-hot plan), compute the column means and sample standard deviations and standardise every column.',
      ['X rows: (22,1,0,0), (35,0,0,1), (29,1,0,0), (41,0,1,0), (30,0,0,1)', 'sample standard deviation uses n − 1 = 4 in the denominator'],
      r`\mu_j=\frac{1}{5}\sum_{i=1}^{5}x_{ij},\qquad \sigma_j=\sqrt{\frac{1}{4}\sum_{i=1}^{5}(x_{ij}-\mu_j)^2}`,
      [r`Age: mean $31.4$; squared deviations $88.36+12.96+5.76+92.16+1.96=201.2$; variance $201.2/4=50.3$; $\sigma=7.0922$.`, r`Plan indicators: means $0.4, 0.2, 0.4$; sample standard deviations $0.5477, 0.4472, 0.5477$.`, r`Standardised age: $(22-31.4)/7.0922=-1.3254$, $(35-31.4)/7.0922=0.5076$, $(29-31.4)/7.0922=-0.3384$, $(41-31.4)/7.0922=1.3536$, $(30-31.4)/7.0922=-0.1974$.`, r`Standardised matrix: $Z=${mxr(std.Z, 4)}$.`],
      r`Column means $(${std.mean.map(m => f(m, 2)).join(', ')})$ and sample standard deviations $(${std.sd.map(s => f(s, 4)).join(', ')})$. Every column of $Z$ now has mean 0 and sample standard deviation 1.`,
      r`The three indicator columns have small standard deviations (0.45 to 0.55) because most entries are zero. After standardisation their rare 1s become values around 1.8 to 2.2, which can dominate distances if indicators are scaled without thought — one reason practitioners often leave binary columns unscaled.`),
    p(r`For text, the simplest numeric representation is a bag of words: a vocabulary of $V$ tokens, one column per token, and a count in each cell. Raw counts favour long documents, so they are often replaced by term frequency–inverse document frequency, which multiplies the count of term $t$ in document $d$ by a factor that grows with rarity across the corpus. With thousands of tokens per document and tens of thousands of vocabulary entries, the resulting matrix is almost entirely zeros, which leads directly to sparse storage in the next chapters.`),
    eq('Smoothed TF-IDF weight', r`\mathrm{tfidf}(t,d)=\mathrm{tf}(t,d)\cdot\left[\log\!\left(\frac{1+N}{1+\mathrm{df}(t)}\right)+1\right]`),
    note('warn', 'Encodings carry assumptions', r`One-hot says "all categories are equally different". Ordinal says "categories are equally spaced on a line". Standardisation says "one standard deviation is the meaningful unit for every column". None of these is neutral; each should be chosen from what the variable means, not from convenience.`),
  ] },
  { id: 'tensors', title: 'Tensors, Shapes, Strides and Memory', kind: 'math' as const, blocks: [
    p(r`A tensor is an array with any number of axes. A scalar has shape (), a vector has shape $(n)$, a matrix has shape $(m,n)$, and a batch of colour images has shape $(B,C,H,W)$ or $(B,H,W,C)$ depending on the library. The shape is the type: it records how many axes there are and how long each one is. Two tensors with the same numbers but different shapes are different objects, and most tensor bugs are shape bugs.`),
    eq('Number of elements and row-major strides', r`N=\prod_{k=0}^{K-1}n_k,\qquad s_{K-1}=1,\qquad s_k=\prod_{j=k+1}^{K-1}n_j`),
    p(r`Memory is linear, so a multi-dimensional array is stored as a flat sequence in some order. Row-major (C) order stores the last axis contiguously: the last index advances fastest, and the stride $s_k$ tells how many flat positions one step along axis $k$ moves. Column-major (Fortran) order is the reverse. NumPy, PyTorch and the C family use row-major order by default, so the flat position of an index is the dot product of the index with the strides.`),
    eq('Flat index under row-major layout', r`\mathrm{flat}(i_0,\ldots,i_{K-1})=\sum_{k=0}^{K-1}i_k\,s_k,\qquad 0\le i_k<n_k`),
    eq('Memory footprint of a tensor', r`M=N\cdot b(\text{dtype})\ \text{bytes}`),
    table('dtype byte widths and typical uses', ['dtype', 'Bytes per element', 'Typical use'], [
      ['float64', '8', 'Scientific computing, NumPy default, accumulations'],
      ['float32', '4', 'Default for training neural networks'],
      ['float16', '2', 'Mixed-precision training and inference'],
      ['bfloat16', '2', 'Mixed precision with a wider exponent range'],
      ['int8', '1', 'Quantised weights and activations'],
      ['int32', '4', 'Column indices, moderate counters'],
      ['int64', '8', 'Labels, sizes, large indices'],
      ['bool', '1', 'Masks and indicators'],
    ]),
    example('Shape, strides and flat index of a (2, 3, 4) tensor',
      'For a tensor of shape (2, 3, 4) stored in row-major order, find the strides, the flat index of element [1, 2, 3], the number of elements and the bytes needed in float32, float64 and float16.',
      ['shape = (2, 3, 4)', 'row-major order', 'element index [1, 2, 3]'],
      r`s=(3\cdot4,\;4,\;1)=(12,4,1),\qquad \mathrm{flat}(1,2,3)=1\cdot12+2\cdot4+3\cdot1=23`,
      [r`Number of elements: $N=2\times3\times4=24$.`, r`Strides from the right: last axis $s_2=1$; $s_1=4$; $s_0=3\times4=12$.`, r`Flat index: $1\times12+2\times4+3\times1=12+8+3=23$, the last of the 24 positions (0-based).`, r`Bytes: float32 $24\times4=96$; float64 $24\times8=192$; float16 $24\times2=48$.`],
      r`Strides (12, 4, 1); flat index 23; 24 elements; 96 bytes in float32, 192 in float64 and 48 in float16.`,
      r`The element [0, 0, 0] is at flat position 0 and [1, 2, 3] at 23, so the stride formula visits every position exactly once. Getting the axis order wrong by transposing would keep 24 elements but change which element sits at each flat position.`),
    chart({
      title: 'Memory of a batch of RGB images as the batch grows',
      xLabel: 'batch size', yLabel: 'megabytes',
      caption: `Memory = batch × channels × height × height × bytes per element, with 1 MB = 10^6 bytes and 3 colour channels. At height 224 and 4 bytes per element, a batch of 16 needs ${f(batchBytes / 1e6, 2)} MB; halving the dtype to 2 bytes halves it, and doubling the height quadruples it.`,
      params: [{ id: 'height', label: 'image height and width (pixels)', min: 32, max: 256, step: 32, init: 224 }, { id: 'bpe', label: 'bytes per element (2 = float16, 4 = float32, 8 = float64)', min: 2, max: 8, step: 2, init: 4 }],
      build: (pv) => [{ name: `MB for (B, 3, ${pv.height}, ${pv.height}) at ${pv.bpe} bytes`, kind: 'line' as const, pts: Array.from({ length: 64 }, (_, i) => { const b = i + 1; return [b, b * 3 * pv.height * pv.height * pv.bpe / 1e6] as [number, number] }) }],
    }),
    chart({
      title: 'Memory versus number of parameters for three dtypes',
      xLabel: 'parameters (millions)', yLabel: 'megabytes',
      caption: 'Bytes = parameters × bytes per element. A model with 50 million parameters needs 200 MB in float32, 100 MB in float16 and 50 MB in int8 — before optimiser states, gradients and activations, which typically multiply the training footprint several times.',
      series: [
        { name: 'float32 (4 bytes)', kind: 'line' as const, pts: Array.from({ length: 21 }, (_, i) => { const m = i * 5; return [m, m * 1e6 * 4 / 1e6] as [number, number] }) },
        { name: 'float16 (2 bytes)', kind: 'line' as const, pts: Array.from({ length: 21 }, (_, i) => { const m = i * 5; return [m, m * 1e6 * 2 / 1e6] as [number, number] }) },
        { name: 'int8 (1 byte)', kind: 'line' as const, pts: Array.from({ length: 21 }, (_, i) => { const m = i * 5; return [m, m * 1e6 * 1 / 1e6] as [number, number] }) },
      ],
    }),
    example('Memory of an image batch',
      'A batch of 16 RGB images of size 224 × 224 is stored as float32 in layout (B, C, H, W). How many elements and how many megabytes does it occupy? What changes with float64, and with a batch of 64?',
      ['shape = (16, 3, 224, 224)', 'float32 = 4 bytes, float64 = 8 bytes', '1 MB = 10^6 bytes'],
      r`N=16\times3\times224\times224=2{,}408{,}448,\qquad M=2{,}408{,}448\times4=9{,}633{,}792\ \text{bytes}`,
      [r`$16\times3=48$ images-channels; $224\times224=50{,}176$ pixels each; $48\times50{,}176=2{,}408{,}448$ elements.`, r`float32: $2{,}408{,}448\times4=9{,}633{,}792$ bytes $\approx9.63$ MB.`, r`float64 doubles it to $19{,}267{,}584$ bytes $\approx19.27$ MB.`, r`Batch 64 is four times larger: $4\times9.63\approx38.54$ MB in float32.`],
      r`2,408,448 elements; 9.63 MB in float32, 19.27 MB in float64; 38.54 MB for a batch of 64.`,
      r`This is only the input tensor. Gradients, activations and optimiser state can add several times this amount during training, which is why batch size is one of the first knobs tuned when memory runs out.`),
    h3('Broadcasting'),
    p(r`Element-wise operations between tensors of different shapes use broadcasting: shapes are right-aligned, each axis must be equal or one of them must be 1, and axes of length 1 are stretched. The result takes the maximum length on each axis. Broadcasting avoids materialising copies and is how a per-feature mean vector is subtracted from a batch of samples or a per-channel scale is applied to an image tensor.`),
    eq('Broadcasting rule', r`\text{compatible}(a,b)\iff\forall k:\;a_k=b_k\ \text{or}\ a_k=1\ \text{or}\ b_k=1,\qquad \text{out}_k=\max(a_k,b_k)`),
    example('Which shapes broadcast?',
      'Decide whether (8, 1, 6) with (7, 6), (3, 1) with (1, 4), (2, 3) with (3) and (4, 3) with (2, 3) can broadcast, and give the result shape when they can.',
      ['right-align the shapes', 'each axis must match or have a 1'],
      r`(8,1,6)\;\text{with}\;(7,6)\;\longrightarrow\;(8,7,6)`,
      [r`(8,1,6) and (7,6) right-align as (8,1,6) and (1,7,6): axes 1 with 7 and 6 with 6 are compatible → result ${'(' + bShape.join(', ') + ')'}.`, r`(3,1) and (1,4): both axes stretch → (3,4).`, r`(2,3) and (3): right-align as (2,3) and (1,3) → (2,3).`, r`(4,3) and (2,3): the first axis has 4 versus 2, neither is 1 → not broadcastable; a library raises a shape error.`],
      r`(8, 1, 6) with (7, 6) gives (8, 7, 6); (3, 1) with (1, 4) gives (3, 4); (2, 3) with (3) gives (2, 3); (4, 3) with (2, 3) is an error.`,
      r`Broadcasting never copies data to make shapes match; it computes strides of zero along stretched axes. That is why it is memory-efficient, and why an unintended broadcast can silently produce a much larger tensor than expected.`),
    table('Common tensor layouts', ['Layout', 'Shape convention', 'Used by', 'Note'], [
      ['Tabular batch', '(n, d)', 'scikit-learn, linear models', 'Rows are samples, columns are features'],
      ['Sequence batch', '(B, T, D)', 'Transformers, recurrent networks', 'Time axis is usually second'],
      ['Image, channel-first', '(N, C, H, W)', 'PyTorch default', 'Convolution kernels expect C before H, W'],
      ['Image, channel-last', '(N, H, W, C)', 'TensorFlow/Keras default, many CPUs', 'Last axis contiguous, convenient for storage'],
      ['Convolution weights', '(C_out, C_in, kH, kW)', 'PyTorch Conv2d', 'Groups of channels are folded into C_in/groups'],
      ['Attention scores', '(B, heads, T, T)', 'Transformer attention', 'Quadratic in sequence length T'],
    ]),
    p(r`A reshape reinterprets the same flat buffer with a new shape, so it preserves row-major order: reshaping (2, 3, 4) to (6, 4) keeps the first 4 elements as the first row of the new matrix. A transpose permutes axes; in general it produces a non-contiguous view whose strides are permuted, and operations that need contiguous memory will copy it. Confusing reshape with transpose is a classic bug: flattening an (N, H, W, C) tensor to (N, H*W*C) keeps pixel channels interleaved, while flattening an (N, C, H, W) tensor produces channels-first blocks. Both have shape (N, 6) for a 2 × 3 image, but the columns mean different things.`),
    note('proof', 'Why strides matter for performance', r`An element-wise operation over a contiguous tensor walks memory in order. The same operation over a transposed view jumps by a large stride at every step, which is much slower on modern hardware. Libraries keep a contiguous flag and copy on demand; when a pipeline is unexpectedly slow, checking whether an intermediate tensor is contiguous often explains it.`),
  ] },
  { id: 'sparse', title: 'Sparse Representations, Columnar Storage and Data Leakage', kind: 'advanced' as const, blocks: [
    p(r`Many feature matrices are mostly zeros. A bag-of-words matrix with a 50,000-word vocabulary and 20 words per document has density 0.0004. A one-hot encoding of a user identifier with 100,000 users puts a single 1 in each row. A user–item rating matrix stores only the ratings that happened. Storing such matrices densely wastes memory and makes every multiplication touch zeros. Sparse formats store only the non-zeros and their positions.`),
    eq('Density of a matrix', r`\mathrm{density}(A)=\frac{\mathrm{nnz}(A)}{m\,n},\qquad \mathrm{nnz}(A)=\#\{(i,j):A_{ij}\ne0\}`),
    p(r`The most common general sparse format is compressed sparse row (CSR). Three arrays describe the matrix: values holds the non-zero entries row by row; column indices holds the column of each entry; row pointers has length $m+1$ and stores where each row starts, with $\mathrm{rowPtr}[i]$ the index of the first non-zero of row $i$ and $\mathrm{rowPtr}[i+1]$ one past its last. Row $i$'s entries are therefore values$[\mathrm{rowPtr}[i]\ldots\mathrm{rowPtr}[i+1]-1]$, and a row with no non-zeros has equal consecutive pointers.`),
    table('Dense row-major versus CSR storage for an m × n matrix', ['Component', 'Dense (float64)', 'CSR (float64 values, int32 indices)'], [
      ['Values', '8·m·n bytes', '8·nnz bytes'],
      ['Column indices', 'not stored', '4·nnz bytes'],
      ['Row pointers', 'not stored', '4·(m + 1) bytes'],
      ['Total', '8·m·n bytes', '12·nnz + 4·(m + 1) bytes'],
      ['Reading row i', 'Direct slice', 'Scan from rowPtr[i] to rowPtr[i+1]'],
    ]),
    eq('CSR memory and break-even density', r`M_{\text{CSR}}=12\,\mathrm{nnz}+4(m+1),\qquad M_{\text{dense}}=8\,mn,\qquad \mathrm{nnz}<\frac{8mn-4m-4}{12}\approx\frac{2}{3}mn-\frac{m}{3}`),
    p(r`CSR beats dense storage when $12\,\mathrm{nnz}+4(m+1)<8mn$, which for large square matrices means density below about $2/3$. With float32 values and int32 indices the per-non-zero cost falls to $4+4=8$ bytes, and the break-even density becomes about $1/2$. For a $1000\times1000$ matrix the exact thresholds are ${f(crossover64, 4)}$ for float64 and ${f(crossover32, 4)}$ for float32. Below the threshold, sparse storage saves memory; above it, CSR is larger than a dense array and slower to traverse because every non-zero requires an indirect lookup.`),
    chart({
      title: 'Dense versus CSR memory for a 1000 × 1000 matrix',
      xLabel: 'density nnz / (m·n)', yLabel: 'megabytes',
      caption: `Dense float64 storage is constant at ${f(dense1000 / 1e6, 1)} MB; CSR grows linearly as 12·nnz + 4(m+1) bytes and crosses it at density ${f(crossover64, 3)}. With float32 values the CSR line is lower (8·nnz + 4(m+1)) and the crossover moves to ${f(crossover32, 3)}. Sparse storage wins only below the crossing point.`,
      series: [
        { name: 'dense float64 (8 MB)', kind: 'line' as const, pts: [[0, 8], [1, 8]] as [number, number][] },
        { name: 'CSR float64 + int32', kind: 'line' as const, pts: Array.from({ length: 21 }, (_, i) => { const d = i * 0.05; return [d, csrAt(d)] as [number, number] }) },
        { name: 'CSR float32 + int32', kind: 'line' as const, pts: Array.from({ length: 21 }, (_, i) => { const d = i * 0.05; return [d, csrAt(d, 4)] as [number, number] }) },
      ],
    }),
    example('CSR for a 4 × 5 matrix',
      'Write the matrix with rows (1, 0, 0, 2, 0), (0, 0, 3, 0, 0), (0, 0, 0, 0, 0), (4, 0, 5, 0, 6) in CSR form, and compare its storage with a dense float64 array.',
      ['m = 4 rows, n = 5 columns', 'float64 values = 8 bytes, int32 indices = 4 bytes'],
      r`M_{\text{dense}}=8\cdot4\cdot5=160\ \text{bytes},\qquad M_{\text{CSR}}=12\cdot6+4\cdot5=92\ \text{bytes}`,
      [r`Row 0: non-zeros (col 0, value 1) and (col 3, value 2). Row 1: (col 2, value 3). Row 2: none. Row 3: (col 0, value 4), (col 2, value 5), (col 4, value 6).`, r`values = [${csr.values.join(', ')}]; colIndex = [${csr.colIndex.join(', ')}].`, r`Row pointers: [${csr.rowPtr.join(', ')}] — row 2 is empty because rowPtr[2] = rowPtr[3] = 3.`, r`$\mathrm{nnz}=6$, density $6/20=${f(csrDensity(csr), 2)}$; dense $160$ bytes, CSR $12\times6+4\times5=92$ bytes, a saving of ${f(100 * (1 - sparseB / denseB), 1)}\%.`],
      r`values [${csr.values.join(', ')}], colIndex [${csr.colIndex.join(', ')}], rowPtr [${csr.rowPtr.join(', ')}]; density ${f(csrDensity(csr), 2)}; 92 bytes versus 160 bytes dense.`,
      r`The empty row is represented by a repeated pointer, not by a special marker. That is what makes row slicing $O(1)$: the slice boundaries are read directly from rowPtr.`),
    h3('Columnar storage'),
    p(r`Row-major storage keeps all fields of one record together, which is ideal when a program reads whole records. Analytical workloads do the opposite: they read a few columns across millions of rows. Columnar formats store each column contiguously, so a query that needs three of fifty columns reads only those three, and each column's values compress well because they share a type and often repeat. Run-length encoding, dictionary encoding and delta encoding exploit that homogeneity, and predicate pushdown lets the reader skip whole row groups whose statistics cannot match a filter. Apache Parquet and Apache Arrow are the best-known examples.`),
    table('Row-major versus columnar layout', ['Aspect', 'Row-major (row store)', 'Columnar (column store)'], [
      ['Reading one full record', 'Contiguous, fast', 'One seek per column'],
      ['Reading one column across all rows', 'Touches every record', 'Contiguous, fast'],
      ['Compression', 'Mixed types per block', 'Homogeneous columns compress strongly'],
      ['Typical use', 'Transactional systems, sample-wise training', 'Analytics, feature aggregation, Parquet and Arrow'],
      ['ML feature matrices', 'Standard dense layout (n, d)', 'Converted to dense or CSR for training'],
    ]),
    h3('Representation and data leakage'),
    p(r`Every statistic used to build the representation is learned from data. Column means and standard deviations for standardisation, category vocabularies for one-hot encoding, token vocabularies for TF-IDF, target means for target encoding and even the choice of features are all fitted quantities. If they are computed on the whole dataset before splitting into training and test sets, information from the test rows leaks into the training representation and evaluation becomes optimistic. The rule is simple: split first, fit the representation on the training fold only, then apply the same transformation to validation and test data.`),
    eq('Standardisation fitted on the training fold only', r`z_{ij}=\frac{x_{ij}-\mu_j^{\text{train}}}{\sigma_j^{\text{train}}},\qquad \mu_j^{\text{train}}=\frac{1}{n_{\text{train}}}\sum_{i\in\text{train}}x_{ij}`),
    example('A leaky preprocessing pipeline',
      'A dataset has 800 training rows and 200 test rows. On a feature the training mean is 10 with standard deviation 2, and the test mean is 20. Compute the overall mean, and compare the standardised value of a test observation with x = 22 under the correct and the leaky pipelines.',
      ['n_train = 800, n_test = 200', 'train mean 10, train sd 2', 'test mean 20', 'test observation x = 22'],
      r`\mu_{\text{all}}=\frac{800\cdot10+200\cdot20}{1000}=12,\qquad z_{\text{correct}}=\frac{22-10}{2}=6,\qquad z_{\text{leaky}}=\frac{22-12}{2}=5`,
      [r`Overall mean: $(800\times10+200\times20)/1000=(8000+4000)/1000=12$.`, r`Correct: fit on train, so $z=(22-10)/2=6$.`, r`Leaky: fit on all rows, so $z=(22-12)/2=5$.`, r`The overall mean is a function of the test rows; it carries information about them into every training feature. With many features and a target-encoded variable the leak can make a useless model look accurate.`],
      r`Overall mean 12; the correct z-score is 6 and the leaky one is 5. The leak is not only a shifted value — the transformation itself depends on the test set.`,
      r`Use a pipeline object that is fitted on the training split and then applied unchanged to validation and test splits. Target encoding needs an extra layer of care: compute it out of fold, never on the full training set.`),
    code('python',
      "import numpy as np\nfrom scipy import sparse\n\nrows = np.array([0, 0, 1, 3, 3, 3])\ncols = np.array([0, 3, 2, 0, 2, 4])\nvals = np.array([1, 2, 3, 4, 5, 6], dtype=np.float64)\nA = sparse.csr_matrix((vals, (rows, cols)), shape=(4, 5))\nprint(A.nnz, A.nnz / (4 * 5))\nprint(A.data, A.indices, A.indptr)\nprint(np.allclose(A.toarray(), S))\n",
      'Building the 4 × 5 CSR matrix with SciPy: csr_matrix((values, (row_indices, col_indices))) sorts and compresses the entries, and data, indices and indptr are the three CSR arrays.'),
    note('warn', 'Sparse is not automatically faster', r`CSR saves memory only below the break-even density, and even there its matrix–vector product is slower per non-zero than a dense product because of the index lookups. Some operations (adding a constant, certain decompositions) densify the matrix or need a different format such as CSC or COO. Choose the format from the access pattern: CSR for row slicing and row-wise products, CSC for column access.`),
  ] },
  { id: 'applications', title: 'Applications, Pitfalls and Limitations', kind: 'applications' as const, blocks: [
    p(r`Representation decisions appear in every applied pipeline. A credit-risk table mixes numeric balances with nominal product codes and an ordinal rating; a document classifier turns text into a sparse TF-IDF matrix with tens of thousands of columns; a vision model receives batches shaped (N, C, H, W); a recommender stores a sparse user–item matrix and learns low-rank embeddings from it; a time-series model consumes windows shaped (batch, time, features). The mathematics of each model assumes a particular representation, and the most common production failures are representation mistakes rather than optimisation problems.`),
    table('Representation pitfalls: symptom and fix', ['Pitfall', 'Symptom', 'Fix'], [
      ['Dummy-variable trap', 'Perfectly collinear columns, unstable coefficients', 'Drop one reference category or drop the intercept'],
      ['One-hot on a high-cardinality id', 'Memory blow-up, thousands of sparse columns', 'Hashing, embeddings or grouping rare categories'],
      ['Ordinal code for nominal categories', 'Model invents an order and equal spacing', 'Use one-hot or dummy encoding'],
      ['Scaling fitted before the split', 'Test metrics better than reality', 'Fit the scaler on the training fold only'],
      ['Channel-order mismatch', 'Slow or nonsensical predictions', 'Permute axes explicitly; assert shapes'],
      ['int8 accumulation overflow', 'Weights or sums wrap around silently', 'Accumulate in int32 or float32'],
      ['reshape instead of transpose', 'Right shape, wrong element order', 'Use permute/transpose before reshape'],
      ['CSR for a dense matrix', 'More memory and slower products than dense', 'Check density against the break-even point'],
    ]),
    h3('Pitfalls worth naming'),
    list([
      'Treating the shape as documentation rather than as a contract: assert shapes at every pipeline boundary.',
      'Standardising binary indicators without thinking, so rare categories acquire huge z-scores.',
      'Fitting a token vocabulary or category list on the full corpus, then splitting: that is leakage too.',
      'Forgetting that a transposed or sliced tensor may be non-contiguous and then wondering why an operation copies memory.',
      'Assuming sparse formats preserve order of insertion: CSR sorts column indices within each row.',
      'Using a single integer code for an unordered category because it is convenient for tree models — trees can split on any subset, but linear and distance-based models cannot.',
    ]),
    note('info', 'Synthetic data in this planet', r`The five-customer table, the 4 × 5 sparse matrix and all tensor shapes are synthetic and reproducible. The memory figures are exact byte counts for the stated shapes and dtypes; they exclude allocator overhead, which in practice adds a small amount per tensor.`),
    details('Checklist for a defensible feature matrix', [
      list([
        'Is every row one observation and every column one feature, with a documented unit or category set?',
        'Are nominal categories one-hot or dummy encoded, and is the reference category stated?',
        'Are ordered categories encoded in a way that matches their spacing assumption?',
        'Are numeric columns on comparable scales, with scalers fitted on the training split only?',
        'Is the shape of every tensor asserted at the boundary of each pipeline stage?',
        'Is the dtype wide enough for accumulation, and is the memory footprint computed before allocating?',
        'Is a sparse format used only where density is below the break-even point?',
        'Is the representation itself documented (categories, vocabulary, scaler parameters) so it can be reproduced?',
      ], true),
    ]),
    h3('Limitations'),
    p(r`A representation is a modelling choice, not a neutral transcription. One-hot encoding asserts that categories are equally far apart; standardisation asserts that a standard deviation is the right unit; a bag of words asserts that word order does not matter; a dense matrix asserts that every entry is worth storing. Tensors and sparse formats are containers: they make certain operations fast and cheap but do not make the data meaningful. And because representation is usually fitted on data, it is also a place where leakage hides. Every choice above should be written down, tested and reproducible from the training fold alone.`),
  ] },
  { id: 'lab', title: 'Interactive Lab: Encodings, Shapes and Sparse Storage', kind: 'lab' as const, blocks: [
    p(r`The laboratory builds the feature matrix for the synthetic customer table while you change the representation. Choose the encoding for the plan column (one-hot, dummy or ordinal), switch the intercept column on or off and toggle standardisation, and watch the matrix, its shape, column means and standard deviations, density and memory update. A second panel is a tensor shape calculator that shows the strides, the number of elements, the flat index of a chosen position and the memory for each dtype.`),
    list([
      'Start with one-hot, no intercept, no standardisation: the matrix is 5 × 4 with age in years and three indicator columns.',
      'Switch to dummy encoding: the matrix becomes 5 × 3 and the basic column disappears into the reference category.',
      'Add the intercept column: the design matrix becomes 5 × 5, and the sum of the one-hot columns equals the intercept — the dummy trap in one glance.',
      'Turn standardisation on: age and indicators are rescaled to zero mean and unit sample variance, and the rare 1s of the indicators become values above 1.8.',
      'In the tensor panel set the shape to (2, 3, 4) and check that strides are (12, 4, 1), index [1, 2, 3] maps to flat position 23 and float32 memory is 96 bytes.',
      'Try the shape (16, 3, 224, 224) with float32: 9.63 MB. Change the dtype to float16 and see it halve.',
    ], true),
    lab(),
    note('info', 'What the lab computes', r`The matrix is assembled from the same functions as the guide: one-hot, dummy and ordinal encoders with sorted categories, an optional intercept column, and column-wise standardisation with the sample standard deviation. Density and memory compare the dense row-major footprint $8mn$ with the CSR footprint $12\,\mathrm{nnz}+4(m+1)$ bytes. The tensor panel evaluates $N=\prod n_k$, row-major strides, the flat index of the selected position and $N\cdot b(\text{dtype})$.`),
  ] },
  { id: 'practice', title: 'Knowledge Check, Exercises and Academic Library', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'A feature matrix has 250 rows and 12 columns. Its shape is', options: ['(12, 250)', '(250, 12)', '(250,)', '(12,)'], correct: 1, why: 'Rows are observations (n = 250), columns are features (d = 12).' },
      { q: 'A nominal feature has 5 categories. Dummy encoding produces how many columns?', options: ['5', '4', '1', '6'], correct: 1, why: 'Dummy encoding drops one reference category, leaving k − 1 = 4.' },
      { q: 'Why is one-hot encoding plus an intercept problematic in ordinary least squares?', options: ['It creates too many rows', 'The indicators sum to the intercept column, so the design is rank deficient', 'It makes all coefficients zero', 'It changes the labels'], correct: 1, why: 'The sum of the k one-hot columns equals the intercept column, so columns are linearly dependent.' },
      { q: 'The Euclidean distance between the one-hot vectors of two different categories is', options: ['1', '√2', '2', '0'], correct: 1, why: 'They differ in two coordinates by 1, so the distance is √(1 + 1) = √2.' },
      { q: 'A tensor has shape (2, 3, 4) in row-major order. Its strides are', options: ['(1, 2, 3)', '(4, 3, 2)', '(12, 4, 1)', '(24, 12, 4)'], correct: 2, why: 'Last stride is 1, then 4, then 3 × 4 = 12.' },
      { q: 'How many bytes does a (16, 3, 224, 224) float32 tensor occupy?', options: ['9,633,792', '2,408,448', '19,267,584', '4,816,896'], correct: 0, why: '16 × 3 × 224 × 224 = 2,408,448 elements × 4 bytes = 9,633,792 bytes.' },
      { q: 'For a large square matrix stored as float64 values with int32 indices, CSR beats dense storage below density of about', options: ['1/4', '1/2', '2/3', '0.9'], correct: 2, why: '12·nnz + 4(m+1) < 8mn gives density below about 2/3; float32 values move the threshold to about 1/2.' },
      { q: 'Fitting a standardiser on the full dataset before the train/test split causes', options: ['slower training', 'data leakage', 'a shape mismatch', 'rank deficiency'], correct: 1, why: 'Test rows influence the mean and standard deviation used to transform training rows.' },
    ]),
    exercises([
      { level: 'basic', q: 'A one-hot encoder is applied to colours (red, green, blue, green, red). List the categories in sorted order and the matrix.', answer: 'Categories blue, green, red; rows (0,0,1), (0,1,0), (1,0,0), (0,1,0), (0,0,1).' },
      { level: 'basic', q: 'How many bytes does a float16 tensor of shape (2, 3, 4) need?', answer: '24 elements × 2 bytes = 48 bytes.' },
      { level: 'intermediate', q: 'A (4, 6) matrix has 9 non-zeros. Compute its density, its CSR footprint (float64 values, int32 indices) and the dense float64 footprint.', answer: 'Density 9/24 = 0.375; CSR = 12×9 + 4×5 = 108 + 20 = 128 bytes; dense = 8×24 = 192 bytes.' },
      { level: 'intermediate', q: 'Shapes (5, 1, 8) and (3, 8) are combined element-wise. Is broadcasting valid, and what is the result shape?', answer: 'Right-aligned: (5, 1, 8) and (1, 3, 8) → valid, result (5, 3, 8).' },
      { level: 'challenge', q: 'An ordinal feature has categories low, medium, high coded 0, 1, 2. Give one situation where this is appropriate and one where it is harmful.', answer: 'Appropriate when the levels are evenly spaced on a latent scale and a linear effect is plausible (for example a severity score). Harmful when the spacing is unknown or the effect is non-monotone, for example satisfaction where medium may differ from both extremes in a way 0, 1, 2 cannot express.' },
      { level: 'challenge', q: 'A bag-of-words matrix has 20,000 rows and 50,000 columns with 15 non-zeros per row on average. Estimate the dense float32 footprint, the CSR footprint (float32 values, int32 indices) and the density.', answer: 'nnz = 300,000; density = 300,000 / 1,000,000,000 = 0.0003; dense = 4 × 10^9 bytes = 4 GB; CSR = (4 + 4) × 300,000 + 4 × 20,001 ≈ 2.48 MB — roughly 1,600 times smaller.' },
    ]),
    refs([
      'Harris, C. R., Millman, K. J., van der Walt, S. J. et al. (2020). Array programming with NumPy. Nature, 585, 357–362. https://doi.org/10.1038/s41586-020-2649-2',
      'Paszke, A., Gross, S., Massa, F. et al. (2019). PyTorch: An Imperative Style, High-Performance Deep Learning Library. Advances in Neural Information Processing Systems 32. arXiv:1912.01703. https://arxiv.org/abs/1912.01703',
      'Pedregosa, F., Varoquaux, G., Gramfort, A. et al. (2011). Scikit-learn: Machine Learning in Python. Journal of Machine Learning Research, 12, 2825–2830. https://jmlr.org/papers/v12/pedregosa11a.html',
      'Saad, Y. (2003). Iterative Methods for Sparse Linear Systems (2nd ed.). SIAM. Chapter 3 on sparse matrix formats including CSR. ISBN 978-0-89871-534-7.',
      'Wickham, H. (2014). Tidy Data. Journal of Statistical Software, 59(10), 1–23. https://doi.org/10.18637/jss.v059.i10',
      'Goodfellow, I., Bengio, Y. and Courville, A. (2016). Deep Learning. MIT Press. Chapter 2 on linear algebra and tensors. https://www.deeplearningbook.org/',
      'Apache Arrow. Columnar Format specification. https://arrow.apache.org/docs/format/Columnar.html',
      'scikit-learn user guide: Preprocessing data (encoding, scaling, pipelines). https://scikit-learn.org/stable/modules/preprocessing.html',
      'PyTorch documentation: Broadcasting semantics. https://pytorch.org/docs/stable/notes/broadcasting.html',
      'Géron, A. (2022). Hands-On Machine Learning with Scikit-Learn, Keras and TensorFlow (3rd ed.). O\'Reilly Media. ISBN 978-1-0981-2597-4.',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'representation', title: 'Data Representation', subtitle: 'Feature matrices, encodings, labels, tensors and sparse storage',
  intro: r`Before a model can learn, a table must become an array. This planet covers how records become a feature matrix and label vector, how nominal and ordinal categories are encoded and what each encoding assumes, how tensors are laid out in memory through shapes and strides, when sparse formats such as CSR save space, and why the statistics used to build a representation must be fitted on the training fold only. Every matrix, shape, stride and byte count is computed from the same kernels that power the interactive laboratory.`,
}, chapters)
export default content
