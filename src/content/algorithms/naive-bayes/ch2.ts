import type { Chapter, Series } from '../../types'
const T = String.raw
const priors = Array.from({ length: 100 }, (_, i) => (i + 1) / 100)
const post = (sens: number, fp: number) => priors.map(p => [p, sens * p / (sens * p + fp * (1 - p))] as [number, number])
const ch: Chapter = { id: 'bayes', title: "Bayes' Theorem اور امکان کا جائزہ", kind: 'concepts', blocks: [
  { t: 'p', text: T`Naive Bayes کی ساری عمارت مشروط امکان (conditional probability) پر کھڑی ہے۔ اس باب میں ضروری تصورات اور Bayes' theorem کی اخذ کاری (derivation) کو آہستہ آہستہ سمجھتے ہیں۔` },
  { t: 'def', term: 'مشروط امکان', text: T`واقعہ $B$ کے ہونے کی شرط پر واقعہ $A$ کا امکان: $P(A\mid B)=\dfrac{P(A\cap B)}{P(B)}$، بشرطیکہ $P(B)>0$۔ یہاں $P(A\cap B)$ دونوں کے ایک ساتھ ہونے کا امکان ہے۔` },
  { t: 'details', summary: "اخذ: Bayes' theorem", blocks: [
    { t: 'p', text: T`مشروط امکان کی تعریف سے $P(A\cap B)=P(A\mid B)\,P(B)$ اور اسی طرح $P(A\cap B)=P(B\mid A)\,P(A)$۔ دونوں دائیں اطراف برابر ہیں:` },
    { t: 'eq', tex: T`P(A\mid B)\,P(B)=P(B\mid A)\,P(A)` },
    { t: 'p', text: T`$P(B)>0$ سے تقسیم کریں تو:` },
    { t: 'eq', tex: T`P(A\mid B)=\frac{P(B\mid A)\,P(A)}{P(B)}` },
    { t: 'p', text: T`اگر $A_1,\dots,A_C$ ایک دوسرے کو خارج کرنے والے اور مکمل واقعات ہوں (جیسے $C$ زمرے) تو **کل امکان کا قانون** (law of total probability) کہتا ہے $P(B)=\sum_{i=1}^{C}P(B\mid A_i)P(A_i)$۔ اسے نسب نما میں رکھنے سے Bayes' theorem کی عمومی شکل بنتی ہے۔ $\blacksquare$` },
  ] },
  { t: 'eq', label: "Bayes' theorem برائے درجہ بندی", tex: T`P(c\mid\mathbf{x})=\frac{P(\mathbf{x}\mid c)\,P(c)}{\sum_{c'=1}^{C}P(\mathbf{x}\mid c')\,P(c')}` },
  { t: 'p', text: T`یہاں $c$ زمرہ ہے، $\mathbf{x}$ مشاہدہ شدہ خصوصیات، $P(c)$ prior، $P(\mathbf{x}\mid c)$ likelihood اور نسب نما evidence $P(\mathbf{x})$ ہے۔ نسب نما تمام زمروں کے لیے ایک ہی عدد ہے، اس لیے صرف سب سے بڑے زمرے کی تلاش کے لیے اسے حذف کر کے $P(c\mid\mathbf{x})\propto P(\mathbf{x}\mid c)P(c)$ لکھنا کافی ہے۔` },
  { t: 'eq', label: 'Odds کی شکل (سمجھنے میں آسان)', tex: T`\underbrace{\frac{P(c_1\mid\mathbf{x})}{P(c_0\mid\mathbf{x})}}_{\text{posterior odds}}=\underbrace{\frac{P(c_1)}{P(c_0)}}_{\text{prior odds}}\times\underbrace{\frac{P(\mathbf{x}\mid c_1)}{P(\mathbf{x}\mid c_0)}}_{\text{likelihood ratio}}` },
  { t: 'example', title: 'امکانی ٹیسٹ اور prior کا کردار (محض تعلیمی مثال)', problem: T`ایک فرضی ٹیسٹ ہے جو کسی خصوصیت کے ہونے پر $90\%$ مرتبہ مثبت آتا ہے (sensitivity) اور نہ ہونے پر $5\%$ مرتبہ غلطی سے مثبت آتا ہے۔ فرض کریں آبادی میں اس خصوصیت کی شرح $1\%$ ہے۔ ٹیسٹ مثبت آنے پر خصوصیت ہونے کا امکان کیا ہے؟ (یہ عددی مثال سمجھانے کے لیے فرضی ہے، کسی حقیقی طبی ٹیسٹ کے نتائج نہیں۔)`,
    given: [T`$P(H)=0.01$، $P(\neg H)=0.99$`, T`$P(+\mid H)=0.90$، $P(+\mid\neg H)=0.05$`], formula: T`P(H\mid +)=\frac{P(+\mid H)P(H)}{P(+\mid H)P(H)+P(+\mid\neg H)P(\neg H)}`,
    steps: [T`شمار کنندہ: $0.90\times0.01=0.009$۔`, T`دوسرا حصہ: $0.05\times0.99=0.0495$۔`, T`نسب نما: $0.009+0.0495=0.0585$۔`, T`$P(H\mid +)=0.009/0.0585\approx0.1538$۔`],
    answer: T`$P(H\mid +)\approx 0.154$، یعنی تقریباً $15.4\%$`, interpretation: T`ٹیسٹ $90\%$ حساس ہونے کے باوجود مثبت نتیجے کے بعد امکان صرف $15\%$ کے قریب ہے، کیونکہ prior (شرح $1\%$) بہت چھوٹا ہے اور غیر متاثرہ لوگوں کی تعداد اتنی زیادہ ہے کہ ان کے false positives بھی کافی بن جاتے ہیں۔ یہ **base rate fallacy** سے بچنے کی مثال ہے: posterior کو سمجھنے کے لیے prior کو نظر انداز نہ کریں۔` },
  { t: 'chart', chart: { title: 'شکل 2.1: prior کے ساتھ posterior کی تبدیلی (sensitivity $0.9$)', xLabel: 'Prior امکان P(H)', yLabel: 'Posterior P(H | مثبت)', xMin: 0, xMax: 1, yMin: 0, yMax: 1.02,
    series: [{ name: 'false positive شرح = 0.05', pts: post(0.9, 0.05) }, { name: 'false positive شرح = 0.20', pts: post(0.9, 0.2) }, { name: 'بغیر معلومات (y = x)', pts: priors.map(p => [p, p] as [number, number]), dashed: true }] as Series[],
    caption: T`یہ منحنیاں Bayes' theorem کے کلیہ سے براہِ راست نکالی گئی ہیں۔ چھوٹے prior پر posterior بھی چھوٹا رہتا ہے (مثلاً $P(H)=0.01$ پر $0.154$)۔ false positive کی شرح بڑھنے سے posterior گھٹتا ہے۔ نقطہ دار لکیر وہ صورت ہے جب ٹیسٹ کوئی نئی معلومات نہ دے؛ ہر منحنی اس سے اوپر ہے کیونکہ ٹیسٹ معلومات دیتا ہے۔` } },
  { t: 'table', caption: 'جدول 2.1: مختلف prior پر وہی ٹیسٹ (sensitivity 0.9، false positive 0.05)', head: ['Prior $P(H)$', 'Posterior $P(H\\mid+)$', 'تبصرہ'], rows: [
    ['0.001', '0.0177', 'بہت نایاب: مثبت نتیجہ بھی زیادہ تر false positive'],
    ['0.01', '0.1538', 'ٹیسٹ معلومات دیتا ہے مگر یقین نہیں'],
    ['0.1', '0.6667', 'اب مثبت نتیجے کا امکان دو تہائی'],
    ['0.5', '0.9474', 'prior برابر ہو تو ٹیسٹ پر مضبوط اعتماد'],
  ] },
  { t: 'note', kind: 'warn', title: 'یاد رکھیں', text: T`$P(A\mid B)$ اور $P(B\mid A)$ ایک جیسے نہیں ہوتے۔ "مثبت ہو تو بیمار" اور "بیمار ہو تو مثبت" دو مختلف مقداریں ہیں؛ انہیں جوڑنے کا ذریعہ Bayes' theorem ہے۔` },
] }
export default ch
