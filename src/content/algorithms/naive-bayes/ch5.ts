import type { Chapter } from '../../types'
const T = String.raw
const ch: Chapter = { id: 'discrete', title: 'Discrete Naive Bayes اور Laplace smoothing', kind: 'concepts', blocks: [
  { t: 'p', text: T`جب خصوصیات گنتی کے اعداد یا ہاں/نہیں ہوں، خاص طور پر متن میں لفظوں کی گنتی، تو Gaussian کی جگہ دوسری تقسیمیں استعمال ہوتی ہیں۔ ان میں سب سے اہم دو ہیں: **Multinomial** اور **Bernoulli**۔` },
  { t: 'table', caption: 'جدول 5.1: Naive Bayes کی اقسام', head: ['قسم', 'خصوصیات', 'Likelihood کا ماڈل', 'عام استعمال'], rows: [
    ['Gaussian NB', 'مسلسل اعداد', T`$\mathcal{N}(\mu_{cj},\sigma_{cj}^2)$`, 'ناپ تول، جسمانی پیمائشیں، عمومی عددی ڈیٹا'],
    ['Multinomial NB', 'گنتی (count)', T`$\prod_w\theta_{cw}^{\,n_w}$`, 'متن کی درجہ بندی (لفظوں کی تعداد)'],
    ['Bernoulli NB', 'بائنری (موجود/غیر موجود)', T`$\prod_w\theta_{cw}^{b_w}(1-\theta_{cw})^{1-b_w}$`, 'مختصر متن، بائنری خصوصیات؛ لفظ کی غیر موجودگی بھی استعمال ہوتی ہے'],
    ['Categorical NB', 'درجہ وار قدریں', T`ہر قدر کے لیے $P(x_j=v\mid c)$`, 'جدولی ڈیٹا کے درجہ وار کالم'],
  ] },
  { t: 'h3', text: 'Multinomial Naive Bayes' },
  { t: 'p', text: T`ایک دستاویز کو لفظوں کی گنتی کے سمتیہ $(n_1,\dots,n_V)$ کے طور پر دیکھیں، جہاں $V$ ذخیرۂ الفاظ (vocabulary) کا سائز ہے اور $n_w$ لفظ $w$ کے آنے کی تعداد۔ ہر زمرہ $c$ میں لفظ $w$ کے آنے کا امکان $\theta_{cw}$ ہے (اور $\sum_w\theta_{cw}=1$)۔ Naive مفروضے سے ترتیب نظر انداز کی جاتی ہے (bag-of-words) اور:` },
  { t: 'eq', tex: T`\ln P(c\mid\mathbf{n})=\ln P(c)+\sum_{w=1}^{V}n_w\ln\theta_{cw}+\text{const}` },
  { t: 'eq', label: 'زیادہ سے زیادہ likelihood تخمینہ اور Laplace smoothing', tex: T`\hat\theta_{cw}^{\text{ML}}=\frac{N_{cw}}{N_c},\qquad \hat\theta_{cw}=\frac{N_{cw}+\alpha}{N_c+\alpha V}` },
  { t: 'p', text: T`یہاں $N_{cw}$ زمرہ $c$ کی تمام تربیتی دستاویزات میں لفظ $w$ کی کل تعداد ہے، $N_c=\sum_wN_{cw}$ زمرہ $c$ کے کل الفاظ، $V$ ذخیرۂ الفاظ کا سائز اور $\alpha>0$ smoothing کا پیرامیٹر ہے ($\alpha=1$ کو Laplace smoothing کہتے ہیں)۔ نسب نما میں $\alpha V$ اس لیے آتا ہے کہ $\sum_w\hat\theta_{cw}=\dfrac{N_c+\alpha V}{N_c+\alpha V}=1$ برقرار رہے۔` },
  { t: 'note', kind: 'warn', title: 'Smoothing کیوں ضروری ہے', text: T`اگر کوئی لفظ تربیت میں کسی زمرے میں کبھی نہ آیا ہو تو $\hat\theta^{\text{ML}}_{cw}=0$ ہو جاتا ہے، اور حاصل ضرب (یا $\ln 0=-\infty$) اس زمرے کا پورا اسکور صفر کر دیتا ہے، چاہے باقی تمام الفاظ اسی زمرے کی طرف اشارہ کریں۔ smoothing ہر لفظ کو تھوڑا سا امکان دے کر یہ مسئلہ حل کرتی ہے۔` },
  { t: 'example', title: 'ایک چھوٹی spam / ham مثال', problem: T`چار الفاظ کا ذخیرہ ہے: free, money, meeting, project ($V=4$)۔ تربیتی گنتیاں (فرضی، سمجھانے کے لیے): spam میں free $=5$، money $=4$، meeting $=0$، project $=1$ (کل $N_{spam}=10$)؛ ham میں free $=1$، money $=1$، meeting $=5$، project $=5$ (کل $N_{ham}=12$)۔ priors: $P(spam)=0.4$، $P(ham)=0.6$۔ پیغام "free money meeting" (ہر لفظ ایک بار) کو Laplace smoothing ($\alpha=1$) کے ساتھ درجہ بند کریں۔`,
    given: [T`$V=4,\ \alpha=1$`, T`$N_{spam}=10,\ N_{ham}=12$`, T`$P(spam)=0.4,\ P(ham)=0.6$`], formula: T`\hat\theta_{cw}=\frac{N_{cw}+1}{N_c+V},\qquad \text{score}(c)=P(c)\prod_{w\in\text{msg}}\hat\theta_{cw}`,
    steps: [T`spam کا نسب نما: $N_{spam}+V=10+4=14$۔ $\theta_{free}=6/14\approx0.4286$، $\theta_{money}=5/14\approx0.3571$، $\theta_{meeting}=1/14\approx0.0714$۔`, T`ham کا نسب نما: $12+4=16$۔ $\theta_{free}=2/16=0.125$، $\theta_{money}=2/16=0.125$، $\theta_{meeting}=6/16=0.375$۔`, T`$\text{score}(spam)=0.4\times0.4286\times0.3571\times0.0714\approx0.004373$۔`, T`$\text{score}(ham)=0.6\times0.125\times0.125\times0.375\approx0.003516$۔`, T`نارملائز: $P(spam\mid\text{msg})=\dfrac{0.004373}{0.004373+0.003516}\approx0.554$۔`],
    answer: T`$P(spam\mid\text{msg})\approx0.554$، $P(ham\mid\text{msg})\approx0.446$ ⇒ spam`, interpretation: T`smoothing کے بغیر spam میں "meeting" کی گنتی $0$ ہونے سے spam کا اسکور بالکل $0$ ہو جاتا اور پیغام لازماً ham قرار پاتا، حالانکہ "free" اور "money" spam کی طرف زور دے رہے ہیں۔ smoothing کے ساتھ شواہد کا متوازن مقابلہ ہوا اور نتیجہ نسبتاً قریب ہے ($0.554$ بمقابلہ $0.446$)، جو اعتماد کی کمی کا درست اظہار ہے۔` },
  { t: 'example', title: 'Laplace smoothing کی قدر', problem: T`ایک زمرے میں کل $N_c=20$ الفاظ دیکھے گئے اور ذخیرۂ الفاظ $V=1000$ ہے۔ ایک لفظ کبھی نہیں آیا۔ $\alpha=1$ کے ساتھ اس کا امکان کیا ہوگا؟`,
    given: [T`$N_{cw}=0,\ N_c=20,\ V=1000,\ \alpha=1$`], formula: T`\hat\theta_{cw}=\frac{N_{cw}+\alpha}{N_c+\alpha V}`,
    steps: [T`شمار کنندہ: $0+1=1$۔`, T`نسب نما: $20+1\times1000=1020$۔`, T`$\hat\theta=1/1020\approx9.8\times10^{-4}$۔`],
    answer: T`$\hat\theta\approx 0.00098$`, interpretation: T`بغیر smoothing امکان $0$ ہوتا۔ البتہ جب $V$ زمرے کے مشاہدات $N_c$ سے بہت بڑا ہو تو $\alpha=1$ نادیدہ الفاظ کو ضرورت سے زیادہ امکان دے سکتا ہے؛ اسی لیے $\alpha$ کو cross-validation سے چھوٹا (مثلاً $0.1$) بھی چنا جاتا ہے۔` },
  { t: 'note', kind: 'info', title: 'Bernoulli اور Multinomial کا فرق', text: T`Bernoulli NB دستاویز میں لفظ کی غیر موجودگی کو بھی ثبوت مانتا ہے (ہر لفظ کے لیے $1-\theta_{cw}$ کا جملہ آتا ہے) جبکہ Multinomial صرف موجود الفاظ اور ان کی تعداد دیکھتا ہے۔ لمبے متن میں عموماً Multinomial بہتر رہتا ہے، مگر یہ ڈیٹا پر منحصر ہے اور validation سے طے ہونا چاہیے۔` },
] }
export default ch
