import type { Chapter, Series } from '../../types'
import { moons, split, knnPredict, accuracy } from '../../../ml/core'
const T = String.raw
// Real computation using the repository's own kNN: two-moons data (noise 0.3, n=300, seed 7), 70/30 split.
const { train, test } = split(moons(300, 0.3, 7), 0.3, 7)
const KS = Array.from({ length: 51 }, (_, i) => 2 * i + 1)
const acc = (d: typeof train) => KS.map(k => [k, accuracy(d.X.map(x => knnPredict(train, x, k)), d.y)] as [number, number])
const trainAcc = acc(train), testAcc = acc(test)
const ch: Chapter = { id: 'choosing-k', title: 'k کا انتخاب: bias اور variance', kind: 'concepts', blocks: [
  { t: 'p', text: T`$k$ kNN کا واحد سب سے اہم ہائپر پیرامیٹر ہے۔ یہ ماڈل کی لچک (flexibility) کو کنٹرول کرتا ہے: چھوٹا $k$ بہت لچکدار ماڈل دیتا ہے جو ڈیٹا کے شور کو بھی یاد کر لیتا ہے، اور بڑا $k$ بہت سخت اور ہموار ماڈل بناتا ہے جو اہم ساخت بھی کھو سکتا ہے۔` },
  { t: 'table', caption: 'جدول 4.1: چھوٹے اور بڑے $k$ کا موازنہ', head: ['پہلو', T`چھوٹا $k$ (مثلاً $1$)`, T`بڑا $k$ (مثلاً $n$ کے قریب)`], rows: [
    ['فیصلہ کن سرحد', 'پیچیدہ، ٹیڑھی میڑھی', 'ہموار، سادہ'],
    ['Bias (انحراف)', 'کم', 'زیادہ'],
    ['Variance (تغیر)', 'زیادہ', 'کم'],
    ['شور کے لیے حساسیت', 'بہت حساس', 'کم حساس'],
    ['خطرہ', 'Overfitting', 'Underfitting'],
    ['انتہائی صورت', T`$k=1$: تربیتی درستگی $100\%$ (جب تک ایک جیسے نقاط کے لیبل مختلف نہ ہوں)`, T`$k=n$: ہر نقطے پر وہی اکثریتی زمرہ`],
  ] },
  { t: 'chart', chart: { title: 'شکل 4.1: $k$ کے مقابلے میں تربیتی اور آزمائشی درستگی (two-moons، noise = 0.3)', xLabel: 'k (ہمسایوں کی تعداد)', yLabel: 'درستگی (accuracy)', yMin: 0.6, yMax: 1.02,
    series: [{ name: 'تربیتی درستگی', pts: trainAcc }, { name: 'آزمائشی درستگی', pts: testAcc }] as Series[],
    caption: T`یہ منحنیاں اسی ویب سائٹ کے kNN کوڈ سے براہِ راست حساب کی گئی ہیں (مصنوعی two-moons ڈیٹا، $210$ تربیتی اور $90$ آزمائشی نقاط، مقررہ seed)۔ $k=1$ پر تربیتی درستگی بالکل $1$ ہے کیونکہ ہر تربیتی نقطہ اپنا ہی قریب ترین ہمسایہ ہے۔ $k$ بڑھانے پر تربیتی درستگی گھٹتی ہے، اور بہت بڑے $k$ پر آزمائشی درستگی بھی گر جاتی ہے (underfitting)۔ تربیتی درستگی اکیلی ماڈل چننے کے لیے ناقابلِ اعتماد ہے؛ آزمائشی (یا validation) درستگی دیکھنی چاہیے۔ آزمائشی ڈیٹا صرف $90$ نقاط پر مشتمل ہے، اس لیے اس کی منحنی میں معمولی اتار چڑھاؤ نمونے کی محدودیت کی وجہ سے ہے۔` } },
  { t: 'h3', text: 'Bias–Variance کی ریاضی (ریگریشن)' },
  { t: 'p', text: T`فرض کریں $y=f(\mathbf{x})+\varepsilon$ جہاں شور $\varepsilon$ کا اوسط صفر اور variance $\sigma^2$ ہے اور شور مختلف نمونوں کے لیے آزاد ہے۔ اگر ہمسایوں کے مقامات $\mathbf{x}_{(1)},\dots,\mathbf{x}_{(k)}$ کو مقررہ مان لیں تو نقطہ $\mathbf{x}_0$ پر kNN ریگریشن کی متوقع مربع غلطی یوں تقسیم ہوتی ہے:` },
  { t: 'eq', tex: T`\mathbb{E}\big[(y_0-\hat{f}(\mathbf{x}_0))^2\big]=\underbrace{\sigma^2}_{\text{ناقابلِ کمی شور}}+\underbrace{\Big[f(\mathbf{x}_0)-\frac1k\sum_{l=1}^{k}f(\mathbf{x}_{(l)})\Big]^2}_{\text{Bias}^2}+\underbrace{\frac{\sigma^2}{k}}_{\text{Variance}}` },
  { t: 'p', text: T`variance کا حصہ اس لیے $\sigma^2/k$ ہے کہ $k$ آزاد شور والے اہداف کی اوسط کی variance $\sigma^2/k$ ہوتی ہے۔ لہٰذا $k$ بڑھانے سے variance گھٹتی ہے۔ دوسری طرف بڑا $k$ زیادہ دور کے نقاط شامل کرتا ہے جن کی $f$ کی قدر $f(\mathbf{x}_0)$ سے مختلف ہو سکتی ہے، اس لیے bias بڑھ جاتا ہے۔ یہی بنیادی تجارت (trade-off) ہے۔` },
  { t: 'h3', text: 'k کا انتخاب کیسے کریں' },
  { t: 'list', ordered: true, items: [
    'تربیتی ڈیٹا کو $K$ حصوں (folds) میں تقسیم کریں (عموماً $K=5$ یا $10$)۔',
    'ہر $k$ کے لیے باری باری ایک fold کو validation اور باقی کو تربیت کے لیے رکھیں اور غلطی ناپیں۔',
    'تمام folds کی اوسط غلطی نکالیں اور اس $k$ کو چنیں جس کی اوسط غلطی کم سے کم ہو۔',
    'آخر میں چنا ہوا $k$ استعمال کر کے پوری تربیتی ڈیٹا پر ماڈل بنائیں اور صرف ایک بار علیحدہ test set پر ناپیں۔',
  ] },
  { t: 'eq', label: 'باہمی توثیق (Cross-validation) کی اوسط غلطی', tex: T`\mathrm{CV}(k)=\frac{1}{K}\sum_{m=1}^{K}\mathrm{Err}_m(k)` },
  { t: 'note', kind: 'info', title: 'عملی اصول (heuristic)', text: T`کبھی کبھی $k\approx\sqrt{n}$ کو ابتدائی نقطہ مانا جاتا ہے۔ یہ محض ایک تجرباتی اندازہ ہے، کوئی ثابت شدہ نظریہ نہیں؛ حتمی انتخاب ہمیشہ validation سے ہونا چاہیے۔ دو زمروں کی درجہ بندی میں برابری سے بچنے کے لیے $k$ طاق رکھیں۔` },
  { t: 'note', kind: 'warn', title: 'Data leakage سے بچیں', text: T`scaling (اور کوئی بھی preprocessing) کو ہر fold کے تربیتی حصے پر fit کریں، پورے ڈیٹا پر نہیں۔ ورنہ validation کے نقاط کی معلومات پہلے ہی ماڈل میں شامل ہو جاتی ہیں اور درستگی بڑھی ہوئی نظر آتی ہے۔ scikit-learn کی Pipeline یہ خود سنبھال لیتی ہے۔` },
] }
export default ch
