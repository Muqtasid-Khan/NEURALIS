import type { Chapter, Series } from '../../types'
const T = String.raw
const ms = Array.from({ length: 11 }, (_, i) => i)
const ch: Chapter = { id: 'theory', title: 'اعلیٰ نکات: Logistic Regression سے تعلق، calibration اور حدود', kind: 'advanced', blocks: [
  { t: 'h3', text: 'Gaussian Naive Bayes کا log-odds اور logistic function' },
  { t: 'p', text: T`دو زمروں کے لیے Bayes' theorem سے $P(1\mid\mathbf{x})=\dfrac{1}{1+e^{-a}}$ ہے جہاں $a=\ln\dfrac{P(1)P(\mathbf{x}\mid1)}{P(0)P(\mathbf{x}\mid0)}$ log-odds ہے۔ یعنی کسی بھی generative ماڈل کا posterior sigmoid کی شکل میں لکھا جا سکتا ہے۔ سوال یہ ہے کہ Gaussian Naive Bayes میں $a$ کی شکل کیا بنتی ہے۔` },
  { t: 'details', summary: 'اخذ: مشترک variance کی صورت میں log-odds خطی ہے', blocks: [
    { t: 'p', text: T`فرض کریں ہر خصوصیت $j$ کی variance دونوں زمروں میں ایک ہے: $\sigma_{0j}=\sigma_{1j}=\sigma_j$۔ تب log-odds:` },
    { t: 'eq', tex: T`a=\ln\frac{P(1)}{P(0)}+\sum_{j=1}^{d}\left[-\frac{(x_j-\mu_{1j})^2}{2\sigma_j^2}+\frac{(x_j-\mu_{0j})^2}{2\sigma_j^2}\right]` },
    { t: 'p', text: T`قوسین کھولیں تو $x_j^2$ کے جملے کٹ جاتے ہیں، اور بچتا ہے:` },
    { t: 'eq', tex: T`a=\underbrace{\ln\frac{P(1)}{P(0)}-\sum_{j}\frac{\mu_{1j}^2-\mu_{0j}^2}{2\sigma_j^2}}_{w_0}+\sum_{j=1}^{d}\underbrace{\frac{\mu_{1j}-\mu_{0j}}{\sigma_j^{2}}}_{w_j}\,x_j=w_0+\mathbf{w}^{\top}\mathbf{x}` },
    { t: 'p', text: T`یعنی $P(1\mid\mathbf{x})=\sigma(w_0+\mathbf{w}^\top\mathbf{x})$ جو بالکل logistic regression کی شکل ہے۔ فرق صرف یہ ہے کہ Naive Bayes میں $\mathbf{w}$ اور $w_0$ ڈیٹا کے اعداد و شمار (means، variances، priors) سے ایک قدم میں بن جاتے ہیں، جبکہ logistic regression انہیں likelihood کو براہِ راست optimize کر کے سیکھتی ہے۔ $\blacksquare$` },
  ] },
  { t: 'p', text: T`Ng اور Jordan (2001) کا تجزیہ دکھاتا ہے کہ Naive Bayes اور logistic regression کے اس تعلق کے باوجود ان کے رویے میں فرق ہے: generative ماڈل (Naive Bayes) عموماً کم نمونوں پر اپنی بہترین کارکردگی کے قریب پہنچ جاتا ہے، جبکہ discriminative ماڈل (logistic regression) کی asymptotic (بہت بڑے ڈیٹا پر) غلطی عموماً کم ہوتی ہے۔` },
  { t: 'h3', text: 'Naive مفروضہ غلط ہو پھر بھی درجہ بندی کیوں چل جاتی ہے؟' },
  { t: 'p', text: T`حقیقی ڈیٹا میں خصوصیات اکثر باہم منسلک ہوتی ہیں، یعنی مفروضہ ٹوٹتا ہے، مگر Naive Bayes پھر بھی اچھی درجہ بندی دے سکتا ہے۔ وجہ یہ ہے کہ درجہ بندی کو صرف posterior کی **ترتیب** (کون سا زمرہ بڑا ہے) درکار ہے، نہ کہ امکانات کی درست عددی قدریں۔ Domingos اور Pazzani (1997) نے دکھایا کہ zero-one loss کے لحاظ سے سادہ Bayesian classifier ان صورتوں میں بھی بہترین ہو سکتا ہے جہاں آزادی کا مفروضہ واضح طور پر غلط ہو۔ البتہ امکانات کی قدریں (probabilities) خراب ہو سکتی ہیں۔` },
  { t: 'example', title: 'ایک ہی شہادت کی نقل سے overconfidence', problem: T`فرض کریں ایک خصوصیت کا likelihood ratio $\dfrac{P(x\mid1)}{P(x\mid0)}=2$ ہے اور prior برابر ہیں ($P(1)=P(0)=0.5$)۔ اگر یہی خصوصیت ماڈل میں $m=3$ بار (بالکل ایک جیسی نقلوں کی صورت میں) شامل ہو جائے تو Naive Bayes کا posterior کیا ہوگا؟`,
    given: [T`prior odds $=1$`, T`فی خصوصیت likelihood ratio $=2$`, T`$m=3$ نقلیں`], formula: T`\text{posterior odds}=\text{prior odds}\times\mathrm{LR}^{m},\qquad P(1\mid\mathbf{x})=\frac{\text{odds}}{1+\text{odds}}`,
    steps: [T`Naive مفروضے کی وجہ سے ہر نقل کو الگ آزاد ثبوت مانا جاتا ہے، اس لیے ratio $2$ تین بار ضرب ہوتا ہے: $2^3=8$۔`, T`posterior odds $=1\times8=8$۔`, T`$P(1\mid\mathbf{x})=8/(1+8)\approx0.889$۔`, T`اگر خصوصیت صرف ایک بار ہوتی: $2/3\approx0.667$۔`],
    answer: T`نقلوں کے ساتھ $0.889$؛ ایک بار پر $0.667$`, interpretation: T`حقیقت میں نقلیں کوئی نئی معلومات نہیں دیتیں، مگر ماڈل انہیں نیا ثبوت سمجھ کر اعتماد بڑھا دیتا ہے۔ یہ بتاتا ہے کہ مضبوطی سے باہم منسلک خصوصیات Naive Bayes کے posterior کو انتہا کی طرف دھکیلتی ہیں۔ فیصلہ (کون سا زمرہ جیتا) نہیں بدلا، مگر امکان کی قدر بدل گئی۔` },
  { t: 'chart', chart: { title: 'شکل 7.1: نقل شدہ شہادت کی تعداد m بڑھنے سے posterior (LR = 2، برابر priors)', xLabel: 'ایک جیسی نقلوں کی تعداد m', yLabel: 'Posterior P(زمرہ 1 | x)', yMin: 0.5, yMax: 1.02,
    series: [{ name: 'Naive Bayes: 2^m / (1 + 2^m)', pts: ms.slice(1).map(m => [m, 2 ** m / (1 + 2 ** m)] as [number, number]) }, { name: 'درست (نقلیں نئی معلومات نہیں): 2/3', pts: ms.slice(1).map(m => [m, 2 / 3] as [number, number]), dashed: true }] as Series[],
    caption: T`دونوں منحنیاں کلیہ سے بنی ہیں۔ Naive Bayes ہر نقل کو آزاد ثبوت سمجھتا ہے اس لیے posterior تیزی سے $1$ کی طرف جاتا ہے، جبکہ حقیقی معلومات (ایک ہی ثبوت) $0.667$ پر رہتی ہیں۔ اس لیے Naive Bayes کے امکانات کو براہِ راست "اعتماد" نہ سمجھیں؛ ان کی calibration جانچ لیں۔` } },
  { t: 'table', caption: 'جدول 7.1: Naive Bayes کے فوائد اور حدود', head: ['فوائد', 'حدود'], rows: [
    ['تربیت اور پیشگوئی بہت تیز، لاگت تقریباً $O(nd)$ تربیت میں', 'آزادی کا مفروضہ، باہم منسلک خصوصیات پر posterior حد سے زیادہ پر اعتماد'],
    ['کم ڈیٹا پر بھی معقول کام، اور اعلیٰ ابعاد میں مستحکم', 'Gaussian ماڈل میں خصوصیت کی تقسیم غیر normal ہو تو likelihood غلط'],
    ['نتیجہ قابلِ تشریح: ہر خصوصیت کا حصہ log-اسکور میں جمع ہوتا ہے', 'نادیدہ مجموعوں/الفاظ کے لیے smoothing درکار'],
    ['Multiclass کے لیے بغیر کسی تبدیلی کے قابلِ استعمال', 'فیصلہ کن سرحد محدود شکلوں (خطی یا quadratic) تک'],
    ['Online/incremental تربیت آسان (گنتیاں بڑھاتے جائیں)', 'امکانات کی calibration عموماً کمزور'],
  ] },
  { t: 'refs', items: [
    'Domingos, P. & Pazzani, M. (1997). On the optimality of the simple Bayesian classifier under zero-one loss. Machine Learning, 29, 103–130.',
    'Ng, A. Y. & Jordan, M. I. (2001). On discriminative vs. generative classifiers: a comparison of logistic regression and naive Bayes. Advances in Neural Information Processing Systems 14.',
  ] },
] }
export default ch
