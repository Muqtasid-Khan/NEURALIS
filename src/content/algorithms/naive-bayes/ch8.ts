import type { Chapter } from '../../types'
const T = String.raw
const ch: Chapter = { id: 'applications', title: 'اطلاقات اور Python نفاذ', kind: 'applications', blocks: [
  { t: 'table', caption: 'جدول 8.1: Naive Bayes کے عام اطلاقات', head: ['شعبہ', 'مسئلہ', 'موزوں قسم', 'کیوں موزوں'], rows: [
    ['ای میل اور SMS', 'Spam / ham کی شناخت', 'Multinomial یا Bernoulli', 'الفاظ کی اعلیٰ ابعادی گنتی، تیز تربیت'],
    ['خبریں اور دستاویزات', 'موضوع کی درجہ بندی', 'Multinomial', 'بہت سے زمروں کے لیے سادہ اور تیز'],
    ['جذبات کا تجزیہ', 'مثبت / منفی رائے', 'Multinomial یا Bernoulli', 'بہترین baseline، کم ڈیٹا پر بھی چلتا ہے'],
    ['طبی اور تعلیمی تحقیق (محض نمونہ)', 'علامات یا اعداد سے خطرے کا تخمینہ', 'Gaussian یا Categorical', 'قابلِ تشریح ہر خصوصیت کا حصہ؛ حقیقی استعمال میں ماہرین کی توثیق ضروری'],
    ['حقیقی وقت کے نظام', 'تیز فلٹرنگ', 'کوئی بھی', 'پیشگوئی کی لاگت بہت کم'],
  ] },
  { t: 'note', kind: 'warn', title: 'ذمہ دارانہ استعمال', text: T`اس کورس کی طبی یا مالیاتی مثالیں تعلیمی مظاہرے ہیں۔ انہیں کسی حقیقی طبی تشخیص یا مالیاتی فیصلے کے لیے استعمال نہیں کیا جا سکتا۔` },
  { t: 'h3', text: 'Gaussian Naive Bayes: خالص NumPy میں' },
  { t: 'p', text: T`نیچے کا کوڈ باب 3 اور 4 کے کلیوں کا براہِ راست ترجمہ ہے: priors، ہر زمرے کا اوسط اور (ML) variance تربیت میں، اور log-اسکورز کا $\arg\max$ پیشگوئی میں۔` },
  { t: 'code', lang: 'python', caption: 'Gaussian Naive Bayes (NumPy)', code: `import numpy as np

class GaussianNB:
    def fit(self, X, y):
        self.classes = np.unique(y)
        self.prior = np.array([(y == c).mean() for c in self.classes])         # P(c)
        self.mu = np.array([X[y == c].mean(axis=0) for c in self.classes])      # mu_cj
        self.var = np.array([X[y == c].var(axis=0) for c in self.classes]) + 1e-9  # ML variance (ddof=0)
        return self

    def log_scores(self, X):
        # shape (n, C): ln P(c) + sum_j ln N(x_j; mu_cj, var_cj)
        ll = -0.5 * (np.log(2 * np.pi * self.var)[None] + (X[:, None, :] - self.mu[None]) ** 2 / self.var[None]).sum(axis=2)
        return np.log(self.prior)[None] + ll

    def predict(self, X):
        return self.classes[np.argmax(self.log_scores(X), axis=1)]

    def predict_proba(self, X):
        s = self.log_scores(X)
        s = s - s.max(axis=1, keepdims=True)          # log-sum-exp trick
        p = np.exp(s)
        return p / p.sum(axis=1, keepdims=True)` },
  { t: 'h3', text: 'متن کی درجہ بندی: scikit-learn' },
  { t: 'code', lang: 'python', caption: 'Multinomial Naive Bayes کے ساتھ spam فلٹر', code: `from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

model = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))   # alpha = Laplace smoothing
model.fit(train_texts, train_labels)
print(model.predict(["free money now"]))
print(model.predict_proba(["free money now"]))` },
  { t: 'table', caption: 'جدول 8.2: scikit-learn کے متعلقہ پیرامیٹرز', head: ['پیرامیٹر', 'ماڈل', 'مفہوم'], rows: [
    ['alpha', 'MultinomialNB، BernoulliNB', T`smoothing $\alpha$؛ ڈیفالٹ $1.0$`],
    ['var_smoothing', 'GaussianNB', 'تمام خصوصیات کی سب سے بڑی variance کا ایک چھوٹا حصہ variance میں جمع کرنا (عددی استحکام کے لیے)'],
    ['priors', 'تمام اقسام', 'اگر نہ دیے جائیں تو ڈیٹا کے تناسب سے سیکھے جاتے ہیں'],
    ['fit_prior', 'Multinomial، Bernoulli', 'False کرنے پر priors برابر لیے جاتے ہیں'],
  ] },
  { t: 'note', kind: 'info', title: 'پروفیسر کو کیسے سمجھائیں', text: T`"Naive Bayes ہر زمرے کے لیے خصوصیات کی تقسیم سیکھتا ہے اور Bayes' theorem سے posterior نکالتا ہے۔ مشروط آزادی کے مفروضے کی وجہ سے joint تقسیم کے $2^d-1$ پیرامیٹر کی جگہ صرف $d$ درکار ہیں۔ فیصلہ MAP اصول سے ہوتا ہے، اور عملی طور پر log-امکانات جمع کیے جاتے ہیں تاکہ underflow نہ ہو۔"` },
] }
export default ch
