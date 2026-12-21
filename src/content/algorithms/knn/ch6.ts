import type { Chapter, Series } from '../../types'
import { rng } from '../../../ml/core'
const T = String.raw
// Exact formula: edge length of a sub-cube holding fraction r of the unit hypercube volume is r^(1/d).
const dims = Array.from({ length: 100 }, (_, i) => i + 1)
const edge = (r: number): [number, number][] => dims.map(d => [d, Math.pow(r, 1 / d)])
// Simulation: n uniform points in [0,1]^d, one random query; relative contrast (Dmax - Dmin)/Dmin.
function contrast(d: number, n: number, seed: number) {
  const g = rng(seed), q = Array.from({ length: d }, () => g()); let mn = Infinity, mx = 0
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < d; j++) { const v = g() - q[j]; s += v * v } const e = Math.sqrt(s); mn = Math.min(mn, e); mx = Math.max(mx, e) }
  return (mx - mn) / mn
}
const SIM = [1, 2, 5, 10, 20, 50, 100, 200, 500].map(d => [Math.log10(d), Math.log10(contrast(d, 500, 11))] as [number, number])
const ch: Chapter = { id: 'high-dim', title: 'اونچے ابعاد، کارکردگی اور حدود', kind: 'advanced', blocks: [
  { t: 'h3', text: 'ابعاد کی لعنت (Curse of dimensionality)' },
  { t: 'p', text: T`kNN اس مفروضے پر قائم ہے کہ "قریب" نمونے ایک جیسے ہوتے ہیں۔ جب خصوصیات کی تعداد $d$ بہت بڑھ جائے تو یہ مفروضہ کمزور پڑ جاتا ہے، کیونکہ اونچے ابعاد کی فضا میں ڈیٹا بہت پھیل جاتا ہے اور کوئی نقطہ واقعی "قریب" نہیں رہتا۔ اس کی دو مثالیں ریاضی سے دیکھتے ہیں۔` },
  { t: 'h3', text: 'مثال 1: مقامی ہمسائیگی کا حجم' },
  { t: 'p', text: T`فرض کریں ڈیٹا اکائی مکعب $[0,1]^d$ میں یکساں پھیلا ہوا ہے اور ہم ایک چھوٹا مکعب (ہمسائیگی) چاہتے ہیں جو ڈیٹا کا حصہ $r$ شامل کرے (مثلاً $r=0.1$ یعنی $10\%$)۔` },
  { t: 'details', summary: 'اخذ (derivation): ہمسائیگی کی کنارے کی لمبائی', blocks: [
    { t: 'p', text: T`اگر چھوٹے مکعب کے کنارے کی لمبائی $\ell$ ہو تو $d$ ابعاد میں اس کا حجم $\ell^d$ ہے۔ یکساں تقسیم میں ڈیٹا کا حصہ حجم کے متناسب ہوتا ہے، اس لیے ہم چاہتے ہیں:` },
    { t: 'eq', tex: T`\ell^{d}=r\quad\Longrightarrow\quad \ell=r^{1/d}` },
    { t: 'p', text: T`$r=0.1$ کے لیے: $d=1$ میں $\ell=0.1$؛ $d=2$ میں $\ell=\sqrt{0.1}\approx0.316$؛ $d=10$ میں $\ell=0.1^{0.1}\approx0.794$؛ $d=100$ میں $\ell=0.1^{0.01}\approx0.977$۔ یعنی $d=100$ میں صرف $10\%$ ڈیٹا کو شامل کرنے کے لیے بھی ہر محور پر تقریباً پوری حد کا $97.7\%$ ناپنا پڑتا ہے، یہ ہمسائیگی ہرگز "مقامی" نہیں رہی۔` },
  ] },
  { t: 'chart', chart: { title: 'شکل 6.1: ڈیٹا کا حصہ شامل کرنے کے لیے درکار کنارے کی لمبائی $\\ell=r^{1/d}$', xLabel: 'ابعاد d', yLabel: 'ہمسائیگی کے کنارے کی لمبائی ℓ', xMin: 0, xMax: 100, yMin: 0, yMax: 1,
    series: [{ name: 'r = 0.10 (ڈیٹا کا 10٪)', pts: edge(0.1) }, { name: 'r = 0.01 (ڈیٹا کا 1٪)', pts: edge(0.01) }] as Series[],
    caption: T`یہ منحنیاں کلیہ $\ell=r^{1/d}$ سے بنائی گئی ہیں۔ ابعاد بڑھنے کے ساتھ $\ell$ تیزی سے $1$ کے قریب پہنچتا ہے، یعنی کسی بھی مقررہ حصے کو سمیٹنے کے لیے ہمسائیگی تقریباً پورے فضا جتنی بڑی کرنی پڑتی ہے۔ نتیجتاً "قریب ترین $k$ ہمسائے" بہت دور ہو سکتے ہیں اور مقامی اوسط کا تصور کمزور ہو جاتا ہے۔` } },
  { t: 'h3', text: 'مثال 2: فاصلوں کا ارتکاز (distance concentration)' },
  { t: 'def', term: 'نسبتی تضاد (Relative contrast)', text: T`$\mathrm{RC}=\dfrac{D_{\max}-D_{\min}}{D_{\min}}$ جہاں $D_{\min}$ اور $D_{\max}$ استفساری نقطے سے قریب ترین اور دور ترین نمونے کے فاصلے ہیں۔ بڑا RC ہو تو قریب ترین ہمسایہ دور ترین سے واضح طور پر ممتاز ہے۔` },
  { t: 'p', text: T`Beyer اور ساتھیوں (1999) نے دکھایا کہ کئی عام تقسیموں کے لیے $d\to\infty$ پر RC احتمال میں صفر کی طرف جاتا ہے، یعنی سب نمونے تقریباً برابر فاصلے پر نظر آنے لگتے ہیں۔ ذیل کا گراف اسی رجحان کی ایک چھوٹی نقالی (simulation) ہے۔` },
  { t: 'chart', chart: { title: 'شکل 6.2: ابعاد بڑھنے پر نسبتی تضاد کا گھٹنا (نقالی)', xLabel: 'log₁₀ d (ابعاد)', yLabel: 'log₁₀ (نسبتی تضاد)',
    series: [{ name: 'نقالی: n = 500 یکساں نقاط، ایک استفساری نقطہ', pts: SIM, kind: 'line' }, { name: 'نقاط', pts: SIM, kind: 'scatter' }] as Series[],
    caption: T`یہ تجرباتی نقالی ہے (مقررہ seed، $[0,1]^d$ میں یکساں مصنوعی ڈیٹا، ایک استفساری نقطہ)، کوئی حقیقی ڈیٹا نہیں۔ محور کا پیمانہ لوگارتھمی ہے۔ $d=1$ میں فرق بہت بڑا ہے اور $d=500$ تک آتے آتے دور ترین اور قریب ترین ہمسائے کے فاصلے تقریباً برابر ہو جاتے ہیں (RC صفر کی طرف)۔ یہی وجہ ہے کہ اونچے ابعاد میں خالص Euclidean kNN کمزور پڑ سکتا ہے۔` } },
  { t: 'h3', text: 'اونچے ابعاد سے نمٹنے کے طریقے' },
  { t: 'list', items: [
    '**ابعاد میں کمی:** PCA یا manifold طریقوں سے کم ابعاد میں جا کر فاصلے ناپنا۔',
    '**Feature selection:** غیر متعلقہ خصوصیات ہٹانا، کیونکہ ہر فالتو خصوصیت فاصلے میں شور شامل کرتی ہے۔',
    '**مناسب پیمانہ:** $L_1$ یا cosine فاصلہ بعض اوقات اونچے ابعاد میں بہتر کام کرتا ہے۔',
    '**Metric learning:** ایسا فاصلہ سیکھنا جو لیبلز کے لیے معنی خیز ہو (مثلاً Mahalanobis میں $\\Sigma$ سیکھنا)۔',
  ] },
  { t: 'h3', text: 'تیز تلاش کے ڈھانچے' },
  { t: 'table', caption: 'جدول 6.1: قریب ترین ہمسایہ تلاش کے طریقے', head: ['طریقہ', 'خیال', 'کب موزوں'], rows: [
    ['Brute force', T`ہر استفسار پر تمام $n$ نقاط سے فاصلہ؛ لاگت $O(nd)$`, 'چھوٹا ڈیٹا، اونچے ابعاد، سادہ اور درست'],
    ['k-d tree', 'فضا کو محوروں کے ساتھ بار بار دو حصوں میں بانٹنے والا درخت', 'کم ابعاد (کم $d$)؛ ابعاد بڑھنے پر فائدہ کم ہو جاتا ہے'],
    ['Ball tree', 'نقاط کو متداخل گیندوں میں گروہ بند کرنا', 'درمیانے ابعاد، غیر محوری ساخت'],
    ['Approximate NN (مثلاً LSH)', 'تھوڑی درستگی قربان کر کے رفتار حاصل کرنا', 'بہت بڑا ڈیٹا، اونچے ابعاد، تلاش (retrieval)'],
  ] },
  { t: 'h3', text: 'دیگر عملی مسائل' },
  { t: 'p', text: T`**غیر متوازن زمرے:** جب ایک زمرہ بہت زیادہ نمونوں والا ہو تو ہمسائیگی میں وہی غالب رہتا ہے۔ حل: وزن دار ووٹنگ، چھوٹے زمرے کو بڑھانا (oversampling) یا بڑے کو گھٹانا۔ **حافظہ اور رفتار:** پورا ڈیٹا محفوظ رکھنا پڑتا ہے؛ Hart (1968) کا condensed nearest neighbor اور Wilson (1972) کا edited nearest neighbor ڈیٹا گھٹانے یا شور والے نمونے ہٹانے کے طریقے ہیں۔ **شور:** چھوٹا $k$ شور والے لیبل کو بھی ہمسائے مان لیتا ہے، اس لیے $k$ بڑھانا یا صفائی کرنا مفید ہے۔` },
  { t: 'table', caption: 'جدول 6.2: kNN کے فوائد اور حدود', head: ['فوائد', 'حدود'], rows: [
    ['سمجھنے اور نافذ کرنے میں آسان', 'پیشگوئی کے وقت مہنگا (ہر استفسار پر $O(nd)$)'],
    ['تربیت کی ضرورت نہیں، نیا ڈیٹا فوراً شامل ہو سکتا ہے', 'پورا تربیتی ڈیٹا یادداشت میں رکھنا پڑتا ہے'],
    ['پیچیدہ، غیر خطی فیصلہ کن سرحدیں بنا سکتا ہے', 'scaling اور فاصلے کے انتخاب پر شدید انحصار'],
    ['درجہ بندی اور ریگریشن دونوں کے لیے کام کرتا ہے', 'اونچے ابعاد اور غیر متعلقہ خصوصیات میں کمزور'],
    ['بڑے ڈیٹا کی حد میں نظری ضمانتیں (Cover–Hart، Stone)', 'غیر متوازن زمروں اور شور والے ڈیٹا کے لیے حساس'],
  ] },
  { t: 'refs', items: [
    'Fix, E. & Hodges, J. L. (1951). Discriminatory analysis, nonparametric discrimination: consistency properties. USAF School of Aviation Medicine, Randolph Field, Texas.',
    'Cover, T. M. & Hart, P. E. (1967). Nearest neighbor pattern classification. IEEE Transactions on Information Theory, 13(1), 21–27.',
    'Stone, C. J. (1977). Consistent nonparametric regression. The Annals of Statistics, 5(4).',
    'Beyer, K., Goldstein, J., Ramakrishnan, R. & Shaft, U. (1999). When is "nearest neighbor" meaningful? International Conference on Database Theory (ICDT).',
  ] },
] }
export default ch
