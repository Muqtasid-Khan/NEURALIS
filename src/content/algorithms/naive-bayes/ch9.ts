import type { Chapter } from '../../types'
const T = String.raw
const ch: Chapter = { id: 'practice', title: 'مشق، کوئز اور viva کی تیاری', kind: 'practice', blocks: [
  { t: 'h3', text: 'خود جانچ کوئز' },
  { t: 'quiz', items: [
    { q: 'Naive Bayes میں "naive" کس مفروضے کی طرف اشارہ ہے؟', options: ['تمام زمرے برابر امکان کے ہیں', 'زمرہ معلوم ہو تو خصوصیات ایک دوسرے سے آزاد ہیں', 'خصوصیات ہمیشہ normal تقسیم رکھتی ہیں', 'تربیتی ڈیٹا میں شور نہیں ہوتا'], correct: 1, why: T`Naive Bayes $P(\mathbf{x}\mid c)=\prod_jP(x_j\mid c)$ مانتا ہے، یعنی زمرہ دیا ہو تو خصوصیات مشروط طور پر آزاد ہیں۔` },
    { q: "Bayes' theorem میں evidence $P(\\mathbf{x})$ کا کیا کردار ہے؟", options: ['یہ posterior کو ایک (1) تک normalize کرتا ہے', 'یہ prior کو بدلتا ہے', 'یہ likelihood کو حذف کرتا ہے', 'یہ ہمیشہ صفر ہوتا ہے'], correct: 0, why: T`$P(\mathbf{x})=\sum_cP(\mathbf{x}\mid c)P(c)$ تمام زمروں کے لیے ایک ہی عدد ہے، اس لیے صرف normalization کا کام کرتا ہے اور $\arg\max$ پر اثر نہیں ڈالتا۔` },
    { q: T`$d=20$ بائنری خصوصیات اور ایک زمرے کے لیے مکمل joint تقسیم میں آزاد پیرامیٹر کتنے ہیں؟`, options: ['$20$', '$2^{20}-1$', '$20^2$', '$2\\times20$'], correct: 1, why: T`$2^{20}$ مجموعے ہیں اور مجموعۂ امکان $1$ ہونے کی وجہ سے ایک قید ہے، لہٰذا $2^{20}-1=1{,}048{,}575$۔ Naive مفروضے میں صرف $20$۔` },
    { q: 'امکانات کو multiply کرنے کے بجائے logarithms جمع کیوں کیے جاتے ہیں؟', options: ['تاکہ زمرے بدل جائیں', 'تاکہ بہت چھوٹے اعداد کی وجہ سے underflow نہ ہو اور argmax نہ بدلے', 'تاکہ posterior ہمیشہ $0.5$ رہے', 'تاکہ ڈیٹا کم ہو جائے'], correct: 1, why: T`$\ln$ بڑھتا ہوا تفاعل ہے اس لیے $\arg\max$ نہیں بدلتا، اور بہت سے چھوٹے امکانات کا حاصل ضرب کمپیوٹر میں صفر ہو جاتا ہے جبکہ logarithms کا مجموعہ مستحکم رہتا ہے۔` },
    { q: 'Laplace smoothing کا بنیادی مقصد کیا ہے؟', options: ['تربیت تیز کرنا', 'صفر شمار والے واقعات کو صفر امکان سے بچانا', 'خصوصیات کی تعداد کم کرنا', 'Gaussian ماڈل کو Bernoulli میں بدلنا'], correct: 1, why: T`ورنہ ایک نادیدہ لفظ پورے حاصل ضرب کو صفر کر دیتا ہے۔ $\hat\theta=(N_{cw}+\alpha)/(N_c+\alpha V)$ ہر لفظ کو کچھ امکان دیتا ہے۔` },
    { q: T`ایک Gaussian NB میں دونوں زمروں کی ہر خصوصیت کی variance ایک جیسی ہو تو فیصلہ کن سرحد کیسی ہوگی؟`, options: ['دوسرے درجے کی (quadratic)', 'خطی', 'دائرہ', 'غیر معین'], correct: 1, why: T`log-odds میں $x_j^2$ کے جملے کٹ جاتے ہیں اور $a=w_0+\mathbf{w}^\top\mathbf{x}$ بچتا ہے، یعنی خطی سرحد۔` },
    { q: 'ایک ہی خصوصیت کی کئی ایک جیسی نقلیں Naive Bayes میں شامل کرنے سے کیا ہوتا ہے؟', options: ['posterior بدلتا ہی نہیں', 'ماڈل ہر نقل کو آزاد ثبوت مان کر اعتماد بڑھا دیتا ہے', 'ماڈل کام کرنا بند کر دیتا ہے', 'prior بدل جاتا ہے'], correct: 1, why: T`ہر نقل likelihood ratio کو ایک بار اور ضرب دیتی ہے، اس لیے posterior انتہا کی طرف جاتا ہے حالانکہ نئی معلومات کوئی نہیں۔` },
    { q: T`MAP اصول $\hat{y}=\arg\max_cP(c\mid\mathbf{x})$ میں Naive Bayes کون سی مقدار maximize کرتا ہے؟`, options: [T`$P(\mathbf{x}\mid c)$ صرف`, T`$P(c)\prod_jP(x_j\mid c)$`, T`$\sum_jP(x_j\mid c)$`, T`$P(c)+P(\mathbf{x})$`], correct: 1, why: T`$P(c\mid\mathbf{x})\propto P(c)P(\mathbf{x}\mid c)=P(c)\prod_jP(x_j\mid c)$؛ صرف likelihood لینا prior کو نظر انداز کر دیتا ہے۔` },
    { q: 'متن کی گنتی (word counts) کے لیے سب سے فطری Naive Bayes کون سا ہے؟', options: ['Gaussian', 'Multinomial', 'Quadratic', 'Hierarchical'], correct: 1, why: 'Multinomial NB لفظوں کی تعداد کو ماڈل کرتا ہے (bag-of-words) اور متن کی درجہ بندی کا معیاری انتخاب ہے۔' },
  ] },
  { t: 'h3', text: 'مشقیں' },
  { t: 'exercises', items: [
    { level: 'basic', q: T`$P(A)=0.3$، $P(B\mid A)=0.8$، $P(B\mid\neg A)=0.2$ ہو تو $P(A\mid B)$ معلوم کریں۔`, hint: 'پہلے $P(B)$ کل امکان کے قانون سے نکالیں۔', answer: T`$P(B)=0.8\times0.3+0.2\times0.7=0.24+0.14=0.38$۔ $P(A\mid B)=0.24/0.38\approx0.632$۔` },
    { level: 'basic', q: T`$d=20$ بائنری خصوصیات والے ایک زمرے میں مکمل joint اور Naive مفروضے کے پیرامیٹر گنیں۔`, answer: T`مکمل joint: $2^{20}-1=1{,}048{,}575$۔ Naive: $20$۔` },
    { level: 'intermediate', q: T`نمونوں $1,3,5,7$ کا ML اوسط اور variance، اور unbiased variance نکالیں۔`, answer: T`$\hat\mu=(1+3+5+7)/4=4$۔ مربعی انحرافات: $9,1,1,9$ کا مجموعہ $20$۔ ML: $20/4=5$۔ Unbiased: $20/3\approx6.667$۔` },
    { level: 'intermediate', q: T`$\mathcal{N}(0,2^2)$ کی کثافت $x=2$ پر نکالیں۔`, hint: T`$\dfrac{1}{\sigma\sqrt{2\pi}}e^{-(x-\mu)^2/(2\sigma^2)}$`, answer: T`$\dfrac{1}{2\sqrt{2\pi}}e^{-4/8}=0.19947\times e^{-0.5}\approx0.19947\times0.60653\approx0.121$۔` },
    { level: 'intermediate', q: T`ایک زمرے میں کل $20$ الفاظ، ذخیرۂ الفاظ $V=1000$ اور $\alpha=1$ ہو تو ایک ایسے لفظ کا امکان معلوم کریں جو اس زمرے میں کبھی نہیں آیا۔`, answer: T`$(0+1)/(20+1000)=1/1020\approx9.8\times10^{-4}$۔` },
    { level: 'intermediate', q: T`باب 5 کی spam مثال میں اگر $\alpha=0.5$ لیں تو "meeting" کا spam میں امکان $\theta_{meeting}$ کیا ہوگا؟`, answer: T`$(0+0.5)/(10+0.5\times4)=0.5/12\approx0.0417$ (جبکہ $\alpha=1$ پر $1/14\approx0.0714$ تھا)۔ چھوٹا $\alpha$ نادیدہ لفظ کو کم امکان دیتا ہے۔` },
    { level: 'challenge', q: T`ثابت کریں کہ دو زمروں کے Gaussian Naive Bayes میں اگر ہر خصوصیت کی variance دونوں زمروں میں ایک جیسی ہو تو posterior $\sigma(w_0+\mathbf{w}^\top\mathbf{x})$ کی شکل کا ہے اور $w_j$ معلوم کریں۔`, hint: 'log-odds میں $x_j^2$ کے جملے کٹتے دیکھیں۔', answer: T`$a=\ln\frac{P(1)}{P(0)}+\sum_j\frac{(x_j-\mu_{0j})^2-(x_j-\mu_{1j})^2}{2\sigma_j^2}$۔ بریکٹ کھولیں: $(x_j-\mu_0)^2-(x_j-\mu_1)^2=2x_j(\mu_1-\mu_0)+\mu_0^2-\mu_1^2$۔ لہٰذا $w_j=(\mu_{1j}-\mu_{0j})/\sigma_j^2$ اور $w_0=\ln\frac{P(1)}{P(0)}-\sum_j\frac{\mu_{1j}^2-\mu_{0j}^2}{2\sigma_j^2}$۔ $P(1\mid\mathbf{x})=1/(1+e^{-a})$۔ $\blacksquare$` },
    { level: 'challenge', q: T`ایک خصوصیت کا likelihood ratio $2$ ہے اور prior برابر ہیں۔ اس خصوصیت کی $m$ ایک جیسی نقلیں ہوں تو Naive Bayes کا posterior کیا ہوگا؟ $m=3$ کے لیے عدد نکالیں اور بتائیں کہ posterior کی قدر کیوں گمراہ کن ہے۔`, answer: T`posterior odds $=2^m$ اس لیے $P(1\mid\mathbf{x})=\dfrac{2^m}{1+2^m}$۔ $m=3$: $8/9\approx0.889$۔ نقلیں نئی معلومات نہیں دیتیں (درست جواب $2/3$)، مگر ماڈل انہیں آزاد ثبوت مانتا ہے، اس لیے اعتماد حد سے زیادہ ہو جاتا ہے؛ فیصلہ وہی رہتا ہے مگر probability calibrated نہیں۔` },
  ] },
  { t: 'h3', text: 'مختصر جوابی سوالات (viva)' },
  { t: 'list', items: [
    'Generative اور discriminative درجہ بندی میں کیا فرق ہے؟ Naive Bayes کس زمرے میں آتا ہے؟',
    'Prior، likelihood اور posterior کی تعریف اور ایک مثال دیں۔',
    'Naive Bayes میں تربیت کے کتنے پیرامیٹر ہوتے ہیں اور یہ مکمل joint سے کتنے کم ہیں؟',
    'Smoothing کیوں ضروری ہے اور $\\alpha$ بڑھانے سے ماڈل کیسے بدلتا ہے؟',
    'Naive مفروضہ غلط ہونے کے باوجود Naive Bayes اکثر اچھا کیوں چلتا ہے، اور اس کے امکانات پر اعتماد کیوں نہیں کرنا چاہیے؟',
  ] },
] }
export default ch
