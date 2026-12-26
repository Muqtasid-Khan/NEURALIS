import { r, p, eq, example, list, code, quiz, exercises, refs, lab, planet } from './helpers'
export default planet({ id: 'sklearn', title: 'Scikit-learn', subtitle: 'Estimators, transformers and pipelines in one consistent interface', intro: 'Estimators, transformers and pipelines in one consistent interface.' }, [
 { id: 'idea', title: 'The estimator interface', kind: 'fundamentals', blocks: [p('Objectives: split data, build a pipeline and evaluate it. Prerequisites: Python basics, train and test sets.'), list(['An estimator learns with fit(X, y) and answers with predict(X).', 'A transformer learns with fit and changes data with transform.', 'A pipeline chains them, so preprocessing is fitted on training folds only.'])] },
 { id: 'math', title: 'What the pipeline computes', kind: 'math', blocks: [eq('Standardisation from training rows, then accuracy', r`z=\frac{x-\mu_{train}}{\sigma_{train}},\qquad \mathrm{acc}=\frac1m\sum_{i=1}^{m}\mathbf 1[\hat y_i=y_i]`), p('For k-nearest neighbours, predict returns the majority label among the k closest standardised training rows.')] },
 { id: 'code', title: 'A complete run', kind: 'concepts', blocks: [code('python', `from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import KNeighborsClassifier

X, y = load_iris(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=0)
model = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5))
model.fit(X_train, y_train)
print(X_train.shape, X_test.shape, round(model.score(X_test, y_test), 4))
# (120, 4) (30, 4) 0.9667`), example('Reading the score', 'The test set has 30 rows and accuracy is 0.9667.', ['30 test rows'], 'correct = accuracy × m', ['0.9667 × 30 = 29'], '29 correct, 1 wrong', 'One flower changes the score by about 3.3 points.')] },
 { id: 'use', title: 'Use and limits', kind: 'applications', blocks: [p('Use cross_val_score or GridSearchCV on the training data to choose settings, and touch the test set once. Defaults are not automatically suitable, and results can differ between library versions.')] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [quiz([{ q: 'Why put the scaler inside the pipeline?', options: ['To avoid leakage', 'To add features', 'To skip fit'], correct: 0, why: 'It is then fitted on training data only.' }]), exercises([{ level: 'basic', q: 'Which method learns a model?', answer: 'fit.' }]), refs(['Pedregosa, F. et al. (2011). Scikit-learn: machine learning in Python. Journal of Machine Learning Research, 12, 2825–2830.', 'scikit-learn developers. Common pitfalls and recommended practices. https://scikit-learn.org/stable/common_pitfalls.html'])] },
])
