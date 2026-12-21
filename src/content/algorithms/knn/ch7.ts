import type { Chapter } from '../../types'
const T = String.raw
const ch: Chapter = { id: 'applications', title: 'عملی اطلاقات اور Python نفاذ', kind: 'applications', blocks: [
  { t: 'p', text: T`kNN وہاں خاص طور پر مفید ہے جہاں "مماثل مثال" کا تصور فطری ہو اور ڈیٹا کی مقدار اور ابعاد حد سے بڑھے ہوئے نہ ہوں۔ اس باب میں اطلاقات کے ساتھ ایک مکمل عملی ورک فلو بھی دیا گیا ہے۔` },
  { t: 'table', caption: 'جدول 7.1: kNN کے حقیقی دنیا کے اطلاقات', head: ['شعبہ', 'مسئلہ', 'kNN کیسے استعمال ہوتا ہے', 'عام فاصلہ'], rows: [
    ['سفارشی نظام (Recommender)', 'صارف کو نئی چیز تجویز کرنا', 'ملتے جلتے صارفین یا اشیاء کے ہمسائے تلاش کر کے ان کی پسند کی اوسط لینا', 'Cosine، correlation'],
    ['طب', 'مریض کے کیس کی درجہ بندی', 'ملتی جلتی علامات والے ماضی کے مریضوں کے نتائج دیکھنا', 'Euclidean (scaled)، Hamming (درجہ وار)'],
    ['تصویر اور ہاتھ کی لکھائی', 'ہندسوں اور اشکال کی شناخت', 'پکسلز یا نکالی گئی خصوصیات کے قریب ترین تربیتی نمونے', 'Euclidean'],
    ['متن', 'ای میل / خبر کی درجہ بندی', 'TF-IDF سمتیوں پر قریب ترین دستاویزات', 'Cosine'],
    ['گمشدہ قدریں', 'Missing values بھرنا (imputation)', 'ملتے جلتے نمونوں کی قدروں کی اوسط (scikit-learn کا KNNImputer)', 'Euclidean (nan-aware)'],
    ['بے ضابطگی کی شناخت', 'Anomaly detection', 'جس نقطے کا $k$-واں ہمسایہ بہت دور ہو وہ ممکنہ outlier ہے', 'Euclidean'],
    ['جائیداد اور قیمتوں کا اندازہ', 'مکان کی قیمت کا ریگریشن', 'ملتے جلتے مکانات (comparables) کی قیمتوں کی اوسط', 'Euclidean (scaled) + جغرافی فاصلہ'],
  ] },
  { t: 'h3', text: 'سفارشی نظام: ایک مختصر مثال' },
  { t: 'example', title: 'ملتے جلتے صارفین سے اندازہ', problem: T`صارف $U$ نے فلم $M$ کو ابھی ریٹنگ نہیں دی۔ اسی فلم کو تین سب سے ملتے جلتے صارفین نے ریٹنگ $4,\ 5,\ 3$ دی ہے، اور ان کی مماثلت (cosine similarity) بالترتیب $0.9,\ 0.8,\ 0.5$ ہے۔ $U$ کی متوقع ریٹنگ معلوم کریں۔`,
    given: [T`$k=3$، ریٹنگز $r=(4,5,3)$`, T`مماثلتیں $s=(0.9,0.8,0.5)$`], formula: T`\hat{r}_{U,M}=\frac{\sum_{i\in N_k}s_i\,r_i}{\sum_{i\in N_k}s_i}`,
    steps: [T`شمار کنندہ: $0.9\cdot4+0.8\cdot5+0.5\cdot3=3.6+4.0+1.5=9.1$۔`, T`نسب نما: $0.9+0.8+0.5=2.2$۔`, T`$\hat{r}=9.1/2.2\approx4.136$۔`],
    answer: T`متوقع ریٹنگ $\approx 4.14$`, interpretation: T`سادہ اوسط $(4+5+3)/3=4$ ہوتی؛ مماثلت کے وزن نے ریٹنگ کو زیادہ ملتے جلتے صارفین (ریٹنگ $4$ اور $5$) کی طرف کھینچا۔ یہ وزن دار kNN ریگریشن کی عملی شکل ہے۔` },
  { t: 'h3', text: 'Python: scikit-learn کا مکمل ورک فلو' },
  { t: 'p', text: T`عملی کام میں تین باتوں کا خیال رکھیں: scaling کو pipeline کے اندر رکھیں تاکہ leakage نہ ہو، $k$ اور وزن کا طریقہ cross-validation سے چنیں، اور آخر میں علیحدہ test set پر صرف ایک بار کارکردگی ناپیں۔` },
  { t: 'code', lang: 'python', caption: 'scaling + cross-validation کے ساتھ kNN', code: `from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import KNeighborsClassifier
from sklearn.model_selection import GridSearchCV

pipe = make_pipeline(StandardScaler(), KNeighborsClassifier())
grid = GridSearchCV(
    pipe,
    {"kneighborsclassifier__n_neighbors": range(1, 31, 2),
     "kneighborsclassifier__weights": ["uniform", "distance"]},
    cv=5,
)
grid.fit(X_train, y_train)          # scaler is fit inside each CV fold
print(grid.best_params_)
print("test accuracy:", grid.score(X_test, y_test))` },
  { t: 'table', caption: 'جدول 7.2: scikit-learn کے اہم پیرامیٹرز', head: ['پیرامیٹر', 'مطلب', 'نوٹ'], rows: [
    ['n_neighbors', T`ہمسایوں کی تعداد $k$`, 'ڈیفالٹ $5$'],
    ['weights', '"uniform" یا "distance" (وزن $\\propto 1/d$)', T`اوپر نظری حصے میں $1/d^2$ بھی لیا گیا؛ scikit-learn کا "distance" وزن $1/d$ ہے`],
    ['metric / p', 'فاصلے کی قسم؛ Minkowski میں $p=2$ (Euclidean) یا $p=1$ (Manhattan)', 'Cosine کے لیے metric="cosine"'],
    ['algorithm', 'brute، kd_tree، ball_tree یا auto', 'تلاش کا ڈھانچہ؛ نتیجہ وہی رہتا ہے، صرف رفتار بدلتی ہے'],
  ] },
  { t: 'note', kind: 'info', title: 'عملی مشورہ', text: T`کسی بھی نئے مسئلے میں پہلے ایک سادہ baseline (مثلاً سب سے عام زمرہ) اور پھر scaling کے ساتھ kNN آزمائیں۔ اگر kNN بھی اچھا نہ چلے تو اکثر خصوصیات یا ڈیٹا کے معیار میں مسئلہ ہوتا ہے، نہ کہ صرف ماڈل کے انتخاب میں۔` },
] }
export default ch
