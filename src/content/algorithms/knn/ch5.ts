import type { Chapter, Series } from '../../types'
const T = String.raw
const rs = Array.from({ length: 101 }, (_, i) => i / 200)           // R* from 0 to 0.5
const ch: Chapter = { id: 'theory', title: 'ریاضیاتی بنیاد: Voronoi، Cover–Hart اور consistency', kind: 'math', blocks: [
  { t: 'p', text: T`اس باب میں kNN کے نظری پہلو بیان کیے جاتے ہیں: 1-NN کی ہندسی ساخت (Voronoi خانے)، بہترین ممکن غلطی (Bayes error) کے مقابلے میں اس کی غلطی کی حد، اور اس بات کی شرط کہ ڈیٹا بڑھنے پر kNN بہترین ممکن کارکردگی تک پہنچ جائے۔` },
  { t: 'h3', text: '1-NN اور Voronoi خانے' },
  { t: 'def', term: 'Voronoi cell', text: T`تربیتی نقطے $\mathbf{x}_i$ کا Voronoi خانہ وہ تمام نقاط ہیں جو باقی ہر تربیتی نقطے کے مقابلے میں $\mathbf{x}_i$ کے زیادہ یا برابر قریب ہوں: $V_i=\{\mathbf{x}:\ \|\mathbf{x}-\mathbf{x}_i\|\le\|\mathbf{x}-\mathbf{x}_j\|\ \ \forall j\ne i\}$۔` },
  { t: 'p', text: T`1-NN اصول میں نقطہ $\mathbf{x}$ کو اسی خانے کے مرکز کا لیبل ملتا ہے جس میں وہ آتا ہے۔ لہٰذا 1-NN کی فیصلہ کن سرحد Voronoi خانوں کی ان سرحدوں پر مشتمل ہوتی ہے جو مختلف زمروں کے نقاط کو الگ کرتی ہیں۔` },
  { t: 'details', summary: 'ثبوت: Voronoi خانہ محدب کثیر السطحی (convex polytope) ہے', blocks: [
    { t: 'p', text: T`دو نقاط $\mathbf{x}_i$ اور $\mathbf{x}_j$ کے لیے شرط $\|\mathbf{x}-\mathbf{x}_i\|^2\le\|\mathbf{x}-\mathbf{x}_j\|^2$ کو پھیلائیں:` },
    { t: 'eq', tex: T`\|\mathbf{x}\|^2-2\mathbf{x}^{\top}\mathbf{x}_i+\|\mathbf{x}_i\|^2\ \le\ \|\mathbf{x}\|^2-2\mathbf{x}^{\top}\mathbf{x}_j+\|\mathbf{x}_j\|^2` },
    { t: 'p', text: T`دونوں طرف سے $\|\mathbf{x}\|^2$ کٹ جاتا ہے اور باقی رہ جاتا ہے:` },
    { t: 'eq', tex: T`2\,(\mathbf{x}_j-\mathbf{x}_i)^{\top}\mathbf{x}\ \le\ \|\mathbf{x}_j\|^2-\|\mathbf{x}_i\|^2` },
    { t: 'p', text: T`یہ $\mathbf{x}$ میں ایک **خطی** عدم مساوات ہے، یعنی ایک نیم فضا (half-space)۔ خانہ $V_i$ ایسی $n-1$ نیم فضاؤں کا تقاطع ہے، اور محدب سیٹوں کا تقاطع محدب ہوتا ہے۔ اس لیے ہر $V_i$ محدب ہے اور اس کی سرحد ہموار سطحوں (دو ابعاد میں سیدھی لکیروں) کے ٹکڑوں پر مشتمل ہے۔ $\blacksquare$` },
  ] },
  { t: 'h3', text: 'Bayes غلطی اور Cover–Hart نتیجہ' },
  { t: 'p', text: T`دو زمروں کی درجہ بندی لیں، $Y\in\{0,1\}$۔ تعریف کریں $\eta(\mathbf{x})=P(Y=1\mid X=\mathbf{x})$۔ سب سے بہتر ممکن (Bayes) اصول وہ زمرہ چنتا ہے جس کا امکان زیادہ ہو، اس لیے نقطہ $\mathbf{x}$ پر اس کی غلطی $r^*(\mathbf{x})=\min\{\eta(\mathbf{x}),1-\eta(\mathbf{x})\}$ ہے اور مجموعی **Bayes error** $R^*=\mathbb{E}[r^*(X)]$ ہے۔ کوئی بھی طریقہ $R^*$ سے کم غلطی حاصل نہیں کر سکتا۔` },
  { t: 'def', term: 'Cover–Hart نتیجہ (دو زمرے)', text: T`ہموار شرائط کے تحت، جب $n\to\infty$ ہو تو 1-NN کی غلطی $R_{1\mathrm{NN}}$ ایک حد پر پہنچتی ہے جو درج ذیل عدم مساوات پوری کرتی ہے:` },
  { t: 'eq', tex: T`R^*\ \le\ R_{1\mathrm{NN}}\ \le\ 2R^*\,(1-R^*)\ \le\ 2R^*` },
  { t: 'details', summary: 'ثبوت کا خاکہ (proof outline)', blocks: [
    { t: 'list', ordered: true, items: [
      T`جب $n\to\infty$ ہو تو $\mathbf{x}$ کا قریب ترین ہمسایہ $\mathbf{x}'$ احتمال میں $\mathbf{x}$ کی طرف مرکوز ہو جاتا ہے، اس لیے اس کا لیبل $Y'$ بھی امکان $\eta(\mathbf{x})$ والی تقسیم سے آتا ہے اور استفساری لیبل $Y$ سے آزاد ہوتا ہے۔`,
      T`نقطہ $\mathbf{x}$ پر 1-NN کی غلطی کا امکان یہ ہے کہ $Y\ne Y'$: $\ P(Y\ne Y')=\eta(1-\eta)+(1-\eta)\eta=2\eta(1-\eta)$۔`,
      T`چونکہ $\eta(1-\eta)=r^*(1-r^*)$ (دونوں $\eta$ اور $1-\eta$ کے لیے یکساں)، نقطہ وار غلطی $2r^*(1-r^*)$ ہے۔`,
      T`توقع لیں: $R_{1\mathrm{NN}}=\mathbb{E}[2r^*(1-r^*)]=2R^*-2\,\mathbb{E}[(r^*)^2]$۔`,
      T`Jensen کی عدم مساوات سے $\mathbb{E}[(r^*)^2]\ge(\mathbb{E}[r^*])^2=(R^*)^2$، لہٰذا $R_{1\mathrm{NN}}\le 2R^*-2(R^*)^2=2R^*(1-R^*)$۔`,
      T`نچلی حد: $r^*\le\tfrac12$ ہے اس لیے $2(1-r^*)\ge1$ اور نتیجتاً $2r^*(1-r^*)\ge r^*$؛ توقع لینے پر $R_{1\mathrm{NN}}\ge R^*$۔ $\blacksquare$`,
    ] },
    { t: 'p', text: T`یہ خاکہ بنیادی خیال دکھاتا ہے؛ نقطہ $\mathbf{x}$ کی طرف ہمسائے کی مرکوزیت کے لیے حسابی ثبوت میں تقسیم پر ہموار شرائط (مثلاً ہمسایہ تقریباً ہر $\mathbf{x}$ پر قریب آ جانا) درکار ہوتی ہیں۔` },
  ] },
  { t: 'chart', chart: { title: 'شکل 5.1: 1-NN کی asymptotic غلطی کی بالائی حد بمقابلہ Bayes غلطی', xLabel: 'Bayes غلطی R*', yLabel: '1-NN کی غلطی (حد)', xMin: 0, xMax: 0.5, yMin: 0, yMax: 0.55,
    series: [{ name: 'نچلی حد: R*', pts: rs.map(r => [r, r] as [number, number]) }, { name: 'بالائی حد: 2R*(1 − R*)', pts: rs.map(r => [r, 2 * r * (1 - r)] as [number, number]) }] as Series[],
    caption: T`دونوں منحنیاں کلیہ سے براہِ راست بنائی گئی ہیں۔ چھوٹے $R^*$ پر بالائی حد تقریباً $2R^*$ ہے، یعنی 1-NN کی غلطی Bayes غلطی کے دو گنا تک ہو سکتی ہے۔ مثلاً $R^*=0.1$ پر بالائی حد $2(0.1)(0.9)=0.18$ ہے۔ جب $R^*=0.5$ ہو (زمروں میں کوئی فرق ہی نہ ہو) تو دونوں حدیں $0.5$ پر مل جاتی ہیں۔` } },
  { t: 'note', kind: 'info', title: 'کثیر زمروں کے لیے', text: T`$C$ زمروں کی صورت میں Cover–Hart کی حد یوں بدلتی ہے: $R^*\le R_{1\mathrm{NN}}\le R^*\left(2-\dfrac{C}{C-1}R^*\right)$۔ $C=2$ رکھنے پر یہ پچھلی حد $2R^*(1-R^*)$ بن جاتی ہے۔` },
  { t: 'h3', text: 'Consistency: $k$ کو ڈیٹا کے ساتھ کیسے بڑھایا جائے' },
  { t: 'def', term: 'Universal consistency (Stone, 1977)', text: T`اگر $k=k_n$ ایسا ہو کہ $k_n\to\infty$ اور $k_n/n\to0$ جب $n\to\infty$، تو kNN اصول کی غلطی ہر تقسیم کے لیے Bayes غلطی $R^*$ کی طرف جاتی ہے۔` },
  { t: 'p', text: T`اس شرط کا مفہوم سمجھنا آسان ہے: $k\to\infty$ کی ضرورت اس لیے ہے کہ ہر نقطے پر امکان $\eta(\mathbf{x})$ کا اندازہ لگانے کے لیے ہمسائیگی میں بہت سے نمونے ہوں (شور اوسط ہو جائے، variance گھٹے)۔ $k/n\to0$ کی ضرورت اس لیے ہے کہ ہمسائیگی چھوٹی ہوتی جائے اور $\mathbf{x}$ کے قریب رہے (bias گھٹے)۔ دونوں شرائط مل کر bias اور variance دونوں کو کم کرتی ہیں۔` },
  { t: 'h3', text: 'وزن دار kNN اور kernel کا تعلق' },
  { t: 'p', text: T`وزن دار ریگریشن کا کلیہ $\hat{y}=\sum_i w_iy_i/\sum_i w_i$ دراصل **kernel regression** (Nadaraya–Watson تخمینہ) کی ایک شکل ہے، جس میں وزن ایک kernel تفاعل سے آتا ہے۔ فرق یہ ہے کہ kNN میں ہمسائیگی کا سائز $k$ سے طے ہوتا ہے (ڈیٹا کی کثافت کے مطابق بدلتا رہتا ہے) جبکہ kernel regression میں bandwidth مقررہ ہوتی ہے۔` },
] }
export default ch
