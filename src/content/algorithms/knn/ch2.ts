import type { Chapter, Series } from '../../types'
const T = String.raw
// Points on |x|^p + |y|^p = 1 (the unit ball of the L_p norm in the plane).
const ball = (p: number): [number, number][] => Array.from({ length: 241 }, (_, i) => { const t = i / 240 * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t)
  return [Math.sign(c) * Math.pow(Math.abs(c), 2 / p), Math.sign(s) * Math.pow(Math.abs(s), 2 / p)] as [number, number] })
const ch: Chapter = { id: 'distance', title: 'فاصلہ اور مماثلت کے پیمانے', kind: 'concepts', blocks: [
  { t: 'p', text: T`kNN میں "قریب" کا مطلب مکمل طور پر اس بات پر منحصر ہے کہ ہم فاصلہ کیسے ناپتے ہیں۔ فاصلے کا پیمانہ بدلنے سے ہمسائے بدل جاتے ہیں اور اسی طرح پیشگوئی بھی بدل جاتی ہے۔ اس لیے فاصلے کا انتخاب kNN کا سب سے اہم ڈیزائن فیصلہ ہے۔` },
  { t: 'def', term: 'Metric (فاصلے کا تفاعل)', text: T`تفاعل $d:\mathbb{R}^d\times\mathbb{R}^d\to[0,\infty)$ کو metric کہتے ہیں اگر ہر $\mathbf{x},\mathbf{y},\mathbf{z}$ کے لیے: (1) $d(\mathbf{x},\mathbf{y})\ge 0$؛ (2) $d(\mathbf{x},\mathbf{y})=0 \iff \mathbf{x}=\mathbf{y}$؛ (3) $d(\mathbf{x},\mathbf{y})=d(\mathbf{y},\mathbf{x})$؛ (4) $d(\mathbf{x},\mathbf{z})\le d(\mathbf{x},\mathbf{y})+d(\mathbf{y},\mathbf{z})$ (مثلثی عدم مساوات)۔` },
  { t: 'h3', text: 'Minkowski فاصلہ' },
  { t: 'eq', label: 'Minkowski فاصلہ ($p\\ge 1$ کے لیے)', tex: T`d_p(\mathbf{x},\mathbf{y})=\left(\sum_{j=1}^{d}\left|x_j-y_j\right|^{p}\right)^{1/p}` },
  { t: 'p', text: T`یہاں $x_j$ اور $y_j$ دونوں نقاط کی $j$-ویں خصوصیت ہیں، $d$ خصوصیات کی کل تعداد ہے اور $p\ge 1$ ایک حقیقی عدد ہے۔ $p<1$ لینے پر مثلثی عدم مساوات ٹوٹ جاتی ہے، اس لیے وہ حقیقی metric نہیں رہتا۔ تین خاص صورتیں سب سے زیادہ استعمال ہوتی ہیں:` },
  { t: 'eq', tex: T`d_1=\sum_{j}|x_j-y_j|,\qquad d_2=\sqrt{\sum_{j}(x_j-y_j)^2},\qquad d_\infty=\lim_{p\to\infty}d_p=\max_{j}|x_j-y_j|` },
  { t: 'chart', chart: { title: 'شکل 2.1: Minkowski فاصلے کی اکائی گیند (unit ball) — $d_p(\\mathbf{x},\\mathbf{0})=1$', xLabel: 'x₁', yLabel: 'x₂', square: true, xMin: -1.3, xMax: 1.3, yMin: -1.3, yMax: 1.3,
    params: [{ id: 'p', label: 'p کی قدر', min: 1, max: 10, step: 0.5, init: 3 }],
    build: (v): Series[] => [{ name: `p = ${v.p} (منتخب)`, pts: ball(v.p) }, { name: 'p = 1 (Manhattan)', pts: ball(1), dashed: true }, { name: 'p = 2 (Euclidean)', pts: ball(2), dashed: true },
      { name: 'p = ∞ (Chebyshev)', pts: [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 1]], dashed: true }],
    caption: T`ہر منحنی ان تمام نقاط کا سیٹ ہے جو مرکز سے ایک جیسے فاصلے پر ہیں۔ $p=1$ پر یہ ہیرا (rhombus)، $p=2$ پر دائرہ اور $p\to\infty$ پر مربع بنتا ہے۔ سلائیڈر بڑھانے سے شکل ہیرے سے دائرے کے راستے مربع کی طرف جاتی ہے۔ یعنی فاصلے کا انتخاب بدلنے سے "ہمسائیگی" کی شکل بدلتی ہے، لہٰذا ہمسائے بھی بدل سکتے ہیں۔` } },
  { t: 'table', caption: 'جدول 2.1: عام فاصلے اور مماثلت کے پیمانے', head: ['پیمانہ', 'کلیہ', 'خاصیت', 'عام استعمال'], rows: [
    ['Manhattan ($L_1$)', T`$\sum_j|x_j-y_j|$`, 'انفرادی بڑے انحرافات کی طرف کم حساس', 'شہری گرڈ جیسے راستے، اونچے ابعاد، sparse ڈیٹا'],
    ['Euclidean ($L_2$)', T`$\sqrt{\sum_j (x_j-y_j)^2}$`, 'گردش (rotation) کے تحت غیر متغیر', 'پہلا اور سب سے عام انتخاب، مسلسل خصوصیات'],
    ['Chebyshev ($L_\infty$)', T`$\max_j|x_j-y_j|$`, 'صرف سب سے بڑا فرق دیکھتا ہے', 'کنٹرول، گرڈ پر چال (شطرنج کا بادشاہ)'],
    ['Cosine فاصلہ', T`$1-\dfrac{\mathbf{x}\cdot\mathbf{y}}{\|\mathbf{x}\|\|\mathbf{y}\|}$`, 'لمبائی نظر انداز، صرف زاویہ دیکھتا ہے', 'متن، ٹیکسٹ کے TF-IDF سمتیے'],
    ['Hamming', T`$\sum_j \mathbb{1}[x_j\ne y_j]$`, 'غیر مماثل مقامات گنتا ہے', 'درجہ وار (categorical) یا بائنری خصوصیات'],
    ['Mahalanobis', T`$\sqrt{(\mathbf{x}-\mathbf{y})^{\top}\Sigma^{-1}(\mathbf{x}-\mathbf{y})}$`, 'خصوصیات کے باہمی تعلق اور پیمانے کو شامل کرتا ہے', 'جب خصوصیات میں correlation ہو'],
  ] },
  { t: 'example', title: 'ایک ہی نقاط پر تین فاصلے', problem: T`نقاط $\mathbf{x}=(1,2)$ اور $\mathbf{y}=(4,6)$ کے درمیان Manhattan، Euclidean اور Chebyshev فاصلے معلوم کریں۔`,
    given: [T`$\mathbf{x}=(1,2)$`, T`$\mathbf{y}=(4,6)$`], formula: T`d_p=\Big(\sum_j|x_j-y_j|^p\Big)^{1/p}`,
    steps: [T`فرق نکالیں: $x_1-y_1=1-4=-3$، $x_2-y_2=2-6=-4$، مطلق قدریں $3$ اور $4$۔`, T`$d_1=3+4=7$۔`, T`$d_2=\sqrt{3^2+4^2}=\sqrt{25}=5$۔`, T`$d_\infty=\max(3,4)=4$۔`],
    answer: T`$d_1=7,\ d_2=5,\ d_\infty=4$`, interpretation: T`ہمیشہ $d_\infty\le d_2\le d_1$ ہوتا ہے۔ ایک ہی جوڑی کے لیے "دوری" کی مقدار پیمانے کے ساتھ بدلتی ہے، اسی لیے kNN میں پیمانے کا انتخاب مقابلے کی ترتیب بدل سکتا ہے۔` },
  { t: 'h3', text: 'Cosine مماثلت' },
  { t: 'eq', label: 'Cosine مماثلت اور فاصلہ', tex: T`\cos\theta=\frac{\mathbf{x}\cdot\mathbf{y}}{\|\mathbf{x}\|_2\,\|\mathbf{y}\|_2},\qquad d_{\cos}(\mathbf{x},\mathbf{y})=1-\cos\theta` },
  { t: 'example', title: 'Cosine فاصلہ', problem: T`$\mathbf{u}=(1,0)$ اور $\mathbf{v}=(1,1)$ کے درمیان cosine مماثلت اور فاصلہ نکالیں۔`,
    given: [T`$\mathbf{u}=(1,0)$، $\mathbf{v}=(1,1)$`], formula: T`\cos\theta=\frac{\mathbf{u}\cdot\mathbf{v}}{\|\mathbf{u}\|\|\mathbf{v}\|}`,
    steps: [T`اندرونی ضرب: $\mathbf{u}\cdot\mathbf{v}=1\cdot1+0\cdot1=1$۔`, T`لمبائیاں: $\|\mathbf{u}\|=1$، $\|\mathbf{v}\|=\sqrt{2}$۔`, T`$\cos\theta=\dfrac{1}{\sqrt{2}}\approx0.7071$ جو $45^\circ$ کے زاویے کے مطابق ہے۔`, T`$d_{\cos}=1-0.7071=0.2929$۔`],
    answer: T`$\cos\theta\approx0.7071,\quad d_{\cos}\approx0.2929$`, interpretation: T`اگر $\mathbf{v}$ کو $10$ سے ضرب دے دیں تو cosine فاصلہ نہیں بدلتا، جبکہ Euclidean فاصلہ بہت بدل جاتا ہے۔ اسی لیے متن جیسے ڈیٹا میں، جہاں دستاویز کی لمبائی اہم نہیں، cosine مناسب ہے۔` },
  { t: 'h3', text: 'خصوصیات کی scaling کیوں ضروری ہے' },
  { t: 'p', text: T`اگر ایک خصوصیت کی عددی حد دوسری سے بہت بڑی ہو (مثلاً عمر $20$ سے $60$ اور آمدنی $30{,}000$ سے $90{,}000$) تو فاصلے کے حساب میں بڑی حد والی خصوصیت حاوی ہو جاتی ہے اور چھوٹی حد والی عملاً نظر انداز ہو جاتی ہے۔ اس کا حل یہ ہے کہ تمام خصوصیات کو ایک جیسے پیمانے پر لایا جائے۔` },
  { t: 'eq', label: 'Min-max اور z-score scaling', tex: T`x'_j=\frac{x_j-\min_j}{\max_j-\min_j},\qquad z_j=\frac{x_j-\mu_j}{\sigma_j}` },
  { t: 'p', text: T`یہاں $\min_j,\max_j$ تربیتی ڈیٹا میں $j$-ویں خصوصیت کی کم از کم اور زیادہ سے زیادہ قدریں ہیں، $\mu_j$ اوسط اور $\sigma_j$ معیاری انحراف ہے۔ یاد رکھیں کہ یہ اعداد صرف **تربیتی ڈیٹا** سے نکالے جائیں اور پھر آزمائشی ڈیٹا پر وہی لاگو ہوں، ورنہ data leakage ہوتا ہے۔` },
  { t: 'example', title: 'Scaling سے ہمسایہ بدل جاتا ہے', problem: T`استفساری نقطہ $Q=(30,\,50000)$ (عمر، آمدنی) ہے۔ دو امیدوار ہیں: $A=(30,\,55000)$ اور $B=(60,\,50500)$۔ عمر کی حد $20$ تا $60$ اور آمدنی کی حد $30000$ تا $90000$ ہے۔ scaling سے پہلے اور بعد میں کون سا نقطہ قریب ہے؟`,
    given: [T`$Q=(30,50000),\ A=(30,55000),\ B=(60,50500)$`, T`عمر کی range $=40$، آمدنی کی range $=60000$`], formula: T`d_2=\sqrt{\sum_j (x_j-y_j)^2},\qquad \Delta x'_j=\frac{\Delta x_j}{\max_j-\min_j}`,
    steps: [T`**خام اعداد:** $d(Q,A)=\sqrt{0^2+5000^2}=5000$۔`, T`$d(Q,B)=\sqrt{30^2+500^2}=\sqrt{250900}\approx 500.9$۔ یعنی $B$ قریب نظر آتا ہے حالانکہ عمر میں $30$ سال کا فرق ہے۔`, T`**Min-max کے بعد:** $A$ کے فرق: $\left(0,\ \tfrac{5000}{60000}\right)=(0,\,0.0833)$ اس لیے $d(Q,A)=0.0833$۔`, T`$B$ کے فرق: $\left(\tfrac{30}{40},\ \tfrac{500}{60000}\right)=(0.75,\,0.00833)$ اس لیے $d(Q,B)\approx 0.75$۔`],
    answer: T`خام اعداد پر $B$ قریب تر ہے؛ scaling کے بعد $A$ قریب تر ہے ($0.0833<0.75$)۔`, interpretation: T`خام پیمانے پر آمدنی کے بڑے اعداد نے فاصلے پر قبضہ کر لیا اور عمر کا $30$ سال کا فرق تقریباً غائب ہو گیا۔ scaling کے بعد دونوں خصوصیات برابر حیثیت سے شامل ہوئیں اور نتیجہ منطقی ہوا۔` },
  { t: 'note', kind: 'warn', title: 'احتیاط', text: T`درجہ وار (categorical) خصوصیات کو بغیر سوچے $1,2,3$ کوڈ دے کر Euclidean فاصلے میں ڈالنا غلط ہے، کیونکہ اس سے ایسی ترتیب اور فاصلہ پیدا ہوتا ہے جو حقیقت میں موجود نہیں۔ ایسی خصوصیات کے لیے one-hot encoding یا Hamming فاصلہ استعمال کریں۔` },
  { t: 'details', summary: 'Mahalanobis فاصلہ: تفصیل', blocks: [
    { t: 'p', text: T`جب خصوصیات میں باہمی تعلق (correlation) ہو یا ان کے پھیلاؤ مختلف ہوں تو Euclidean فاصلہ دائرے کی شکل کی ہمسائیگی بناتا ہے جو ڈیٹا کی اصل شکل سے مطابقت نہیں رکھتی۔ Mahalanobis فاصلہ covariance matrix $\Sigma$ کے ذریعے ہمسائیگی کو ellipse میں بدل دیتا ہے۔` },
    { t: 'eq', tex: T`d_M(\mathbf{x},\mathbf{y})=\sqrt{(\mathbf{x}-\mathbf{y})^{\top}\Sigma^{-1}(\mathbf{x}-\mathbf{y})}` },
    { t: 'p', text: T`اگر $\Sigma=I$ ہو تو یہ Euclidean فاصلے میں بدل جاتا ہے۔ اگر $\Sigma$ ترچھی (diagonal) ہو تو یہ ہر خصوصیت کو اس کے معیاری انحراف سے تقسیم کرنے کے برابر ہے، یعنی z-score scaling والا Euclidean فاصلہ۔` },
  ] },
] }
export default ch
