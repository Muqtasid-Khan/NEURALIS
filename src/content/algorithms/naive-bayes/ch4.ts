import type { Chapter, Series } from '../../types'
const T = String.raw
const N = (x: number, m: number, s: number) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI))
const xs = Array.from({ length: 241 }, (_, i) => -4 + i * 0.05)
const ch: Chapter = { id: 'gaussian', title: 'Gaussian Naive Bayes: مسلسل خصوصیات', kind: 'concepts', blocks: [
  { t: 'p', text: T`جب خصوصیات مسلسل اعداد ہوں (قد، وزن، آمدنی) تو ہر زمرے میں ہر خصوصیت کو عموماً **normal (Gaussian) تقسیم** سے ماڈل کیا جاتا ہے۔ اسی ماڈل کو **Gaussian Naive Bayes** کہتے ہیں اور یہی NEURALIS کی لیبارٹری میں استعمال ہوتا ہے۔` },
  { t: 'eq', label: 'ہر زمرے اور خصوصیت کی likelihood', tex: T`P(x_j\mid c)=\frac{1}{\sqrt{2\pi\sigma_{cj}^{2}}}\exp\!\left(-\frac{(x_j-\mu_{cj})^{2}}{2\sigma_{cj}^{2}}\right)` },
  { t: 'p', text: T`یہاں $\mu_{cj}$ زمرہ $c$ میں خصوصیت $j$ کی اوسط ہے اور $\sigma_{cj}^2$ اس کی variance۔ یہ دونوں تربیتی ڈیٹا سے سیکھے جاتے ہیں۔ مثلاً دو زمرے اور دو خصوصیات ہوں تو کل $2\times2$ اوسط اور $2\times2$ variances اور دو priors سیکھنے پڑیں گے۔` },
  { t: 'details', summary: 'اخذ: اوسط اور variance کا maximum likelihood تخمینہ', blocks: [
    { t: 'p', text: T`ایک زمرے کی ایک خصوصیت کے نمونے $x_1,\dots,x_n$ لیں۔ ان کی log-likelihood یہ ہے:` },
    { t: 'eq', tex: T`\ell(\mu,\sigma^{2})=-\frac{n}{2}\ln(2\pi\sigma^{2})-\frac{1}{2\sigma^{2}}\sum_{i=1}^{n}(x_i-\mu)^2` },
    { t: 'p', text: T`$\mu$ کے لحاظ سے derivative صفر کے برابر رکھیں: $\dfrac{\partial\ell}{\partial\mu}=\dfrac{1}{\sigma^2}\sum_i(x_i-\mu)=0$، اس سے $\hat\mu=\dfrac1n\sum_i x_i=\bar{x}$۔ پھر $\sigma^2$ کے لحاظ سے: $\dfrac{\partial\ell}{\partial\sigma^2}=-\dfrac{n}{2\sigma^2}+\dfrac{1}{2\sigma^4}\sum_i(x_i-\mu)^2=0$، جس سے:` },
    { t: 'eq', tex: T`\hat{\mu}=\frac{1}{n}\sum_{i=1}^{n}x_i,\qquad \hat{\sigma}^{2}=\frac{1}{n}\sum_{i=1}^{n}(x_i-\hat{\mu})^2` },
    { t: 'p', text: T`یاد رہے کہ ML تخمینہ $\frac1n$ استعمال کرتا ہے جبکہ نمونے کی unbiased variance $\frac1{n-1}$ سے نکلتی ہے؛ بڑے $n$ پر فرق معمولی ہے۔ $\blacksquare$` },
  ] },
  { t: 'example', title: 'اوسط اور variance کا تخمینہ', problem: T`ایک زمرے میں ایک خصوصیت کے نمونے $2,\ 4,\ 6$ ہیں۔ $\hat\mu$ اور $\hat\sigma^2$ (ML) اور unbiased variance معلوم کریں۔`,
    given: [T`$x=\{2,4,6\}$، $n=3$`], formula: T`\hat\mu=\bar{x},\quad \hat\sigma^2=\tfrac1n\sum(x_i-\hat\mu)^2,\quad s^2=\tfrac1{n-1}\sum(x_i-\hat\mu)^2`,
    steps: [T`$\hat\mu=(2+4+6)/3=4$۔`, T`مربعی انحرافات: $(2-4)^2=4,\ (4-4)^2=0,\ (6-4)^2=4$، مجموعہ $8$۔`, T`ML: $\hat\sigma^2=8/3\approx2.667$۔`, T`Unbiased: $s^2=8/2=4$۔`],
    answer: T`$\hat\mu=4,\ \hat\sigma^2=8/3\approx2.667,\ s^2=4$`, interpretation: T`چھوٹے نمونے میں ML variance کم اندازہ لگاتی ہے۔ scikit-learn کا GaussianNB ML variance (کے ساتھ ایک چھوٹی استحکام والی مقدار) استعمال کرتا ہے۔` },
  { t: 'example', title: 'ایک خصوصیت پر Gaussian NB کا posterior', problem: T`دو زمرے ہیں: زمرہ $0$ میں $x\sim\mathcal{N}(2,1^2)$ اور زمرہ $1$ میں $x\sim\mathcal{N}(5,1.5^2)$۔ priors $P(0)=0.6$ اور $P(1)=0.4$ ہیں۔ $x=3.5$ پر posterior معلوم کریں۔ (پیرامیٹر فرضی ہیں، سمجھانے کے لیے منتخب کیے گئے ہیں۔)`,
    given: [T`$\mu_0=2,\ \sigma_0=1,\ P(0)=0.6$`, T`$\mu_1=5,\ \sigma_1=1.5,\ P(1)=0.4$`, T`$x=3.5$`], formula: T`P(c\mid x)=\frac{P(c)\,\mathcal{N}(x;\mu_c,\sigma_c^2)}{\sum_{c'}P(c')\,\mathcal{N}(x;\mu_{c'},\sigma_{c'}^2)}`,
    steps: [T`زمرہ $0$: $\mathcal{N}(3.5;2,1)=\dfrac{1}{\sqrt{2\pi}}e^{-1.5^2/2}\approx0.1295$۔`, T`زمرہ $1$: $\mathcal{N}(3.5;5,1.5)=\dfrac{1}{1.5\sqrt{2\pi}}e^{-1.5^2/(2\cdot1.5^2)}=\dfrac{e^{-0.5}}{1.5\sqrt{2\pi}}\approx0.1613$۔`, T`اسکور: $0.6\times0.1295\approx0.0777$ اور $0.4\times0.1613\approx0.0645$۔`, T`مجموعہ $\approx0.1422$ ⇒ $P(0\mid x)\approx0.0777/0.1422\approx0.546$، $P(1\mid x)\approx0.454$۔`],
    answer: T`$P(0\mid 3.5)\approx0.546$، $P(1\mid 3.5)\approx0.454$ ⇒ فیصلہ: زمرہ $0$`, interpretation: T`$x=3.5$ دونوں اوسطوں $2$ اور $5$ کے درمیان ہے، اس لیے فیصلہ سخت نہیں؛ زمرہ $1$ کا likelihood زیادہ ہے مگر زمرہ $0$ کا prior $0.6$ اسے برتری دیتا ہے۔ یہاں prior اور likelihood کا مقابلہ صاف نظر آتا ہے۔` },
  { t: 'chart', chart: { title: 'شکل 4.1: دو Gaussian زمرے اور ان کا posterior (برابر priors)', xLabel: 'خصوصیت x', yLabel: 'کثافت / posterior', xMin: -4, xMax: 8, yMin: 0, yMax: 1.05,
    params: [{ id: 'd', label: 'اوسطوں کا فاصلہ μ₁ − μ₀', min: 0.5, max: 6, step: 0.5, init: 3 }, { id: 's', label: 'مشترک معیاری انحراف σ', min: 0.5, max: 2.5, step: 0.25, init: 1 }],
    build: (v): Series[] => { const m1 = v.d, s = v.s
      return [{ name: 'کثافت زمرہ 0 (μ=0)', pts: xs.map(x => [x, N(x, 0, s)] as [number, number]) }, { name: 'کثافت زمرہ 1 (μ=فاصلہ)', pts: xs.map(x => [x, N(x, m1, s)] as [number, number]) },
        { name: 'P(زمرہ 1 | x)', pts: xs.map(x => { const a = N(x, 0, s), b = N(x, m1, s); return [x, b / (a + b)] as [number, number] }) }] },
    caption: T`یہ منحنیاں سلائیڈر کی قدروں سے Gaussian کلیہ اور Bayes' theorem (برابر priors) کے ساتھ حساب ہوتی ہیں۔ posterior کی منحنی sigmoid کی شکل کی ہے اور $x=(\mu_0+\mu_1)/2$ پر بالکل $0.5$ ہوتی ہے۔ فاصلہ بڑھانے سے زمرے زیادہ الگ ہوتے ہیں اور posterior کی تبدیلی تیز ہوتی ہے؛ $\sigma$ بڑھانے سے منحنیاں پھیلتی ہیں اور ہر نقطے پر غیر یقینی بڑھتی ہے۔` } },
  { t: 'h3', text: 'فیصلہ کن سرحد کی شکل' },
  { t: 'p', text: T`اگر دونوں زمروں میں ہر خصوصیت کی variance ایک جیسی ہو ($\sigma_{0j}=\sigma_{1j}$) تو log-اسکور میں $x_j^2$ کے جملے کٹ جاتے ہیں اور فیصلہ کن سرحد **خطی (hyperplane)** بن جاتی ہے۔ اگر variances مختلف ہوں تو $x_j^2$ کے جملے باقی رہتے ہیں اور سرحد **دوسرے درجے کی (quadratic)** ہوتی ہے۔ NEURALIS لیبارٹری میں spread بڑھانے اور class separation بدلنے سے اس کا اثر دیکھا جا سکتا ہے۔` },
] }
export default ch
