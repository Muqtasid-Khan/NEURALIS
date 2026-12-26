import type { PlanetContent, Chapter, Series } from '../types'

const T = String.raw

const priorSeries: Series[] = [
  { name: 'Class A prior', pts: [[0,0.5],[1,0.5],[2,0.5],[3,0.5]] },
  { name: 'Class B prior', pts: [[0,0.5],[1,0.5],[2,0.5],[3,0.5]] },
]
const smoothingSeries: Series[] = [
  { name: 'No smoothing', pts: [[0,0],[1,1/3],[2,2/3],[3,1]] },
  { name: 'Laplace α = 1', pts: [[0,0.2],[1,0.4],[2,0.6],[3,0.8]] },
]
const gaussianSeries: Series[] = [
  { name: 'Class A: μ = 2, σ = 1', pts: [[-1,0.0044],[0,0.054],[1,0.242],[2,0.399],[3,0.242],[4,0.054],[5,0.0044]] },
  { name: 'Class B: μ = 4, σ = 1', pts: [[-1,0],[0,0.0001],[1,0.0044],[2,0.054],[3,0.242],[4,0.399],[5,0.242]] },
]

const chapters: Chapter[] = [
{ id:'foundations', title:'The Probabilistic Idea Behind Naive Bayes', kind:'fundamentals', blocks:[
{t:'p',text:T`Naive Bayes is a family of probabilistic classification methods built from Bayes’ theorem and a simplifying conditional-independence assumption. Given a feature vector, the classifier evaluates how plausible that feature vector is under each candidate class, combines that evidence with the class prior, and selects a class with the largest posterior probability. The word “naive” refers to the feature-independence assumption conditional on the class—not to careless computation or an absence of learning.`},
{t:'def',term:'Prior probability',text:T`P(Y=c) is the probability assigned to class c before observing the feature vector. It reflects the class frequency in the training population under the basic frequency estimate, or a prior specified by the modelling design.`},
{t:'def',term:'Likelihood',text:T`P(X=x | Y=c) describes how probable the observed features are under class c. It is a probability of the data conditional on a class, not the posterior probability that the class is correct.`},
{t:'def',term:'Posterior probability',text:T`P(Y=c | X=x) is the probability of class c after conditioning on the observed features, under the fitted probabilistic model.`},
{t:'eq',label:'Bayes’ theorem',tex:T`P(Y=c\mid X=x)=\frac{P(X=x\mid Y=c)P(Y=c)}{P(X=x)}`},
{t:'p',text:T`The denominator P(X=x) is the same for every candidate class. For classification, it is therefore sufficient to compare the unnormalised scores P(X=x | Y=c)P(Y=c). If posterior probabilities are required, normalise all class scores by their sum. This distinction is important: an argmax score is enough to choose a class, but it is not itself a posterior probability.`},
{t:'example',title:'A prior can change the decision',problem:'Two classes have equal likelihood for an observation, but different priors. Which class has the larger posterior?',given:['P(x|A)=0.3','P(x|B)=0.3','P(A)=0.8 and P(B)=0.2'],formula:T`P(c\mid x)\propto P(x\mid c)P(c)`,steps:['Score A = 0.3 × 0.8 = 0.24.','Score B = 0.3 × 0.2 = 0.06.','Normalising gives P(A|x)=0.24/0.30=0.8 and P(B|x)=0.2.'],answer:'Class A has posterior probability 0.8 and is selected.',interpretation:'When the likelihoods are equal, the prior determines the posterior ranking. Priors matter especially when class frequencies are unequal.'},
{t:'table',caption:'The four quantities that are often confused',head:['Quantity','Notation','Question answered'],rows:[
['Prior','P(Y=c)','How common is class c before seeing x?'],
['Likelihood','P(X=x|Y=c)','How compatible is x with class c?'],
['Evidence','P(X=x)','How probable is x across all classes?'],
['Posterior','P(Y=c|X=x)','How plausible is class c after observing x?']
]},
{t:'note',kind:'info',title:'A model is only as good as its assumptions and data',text:'Naive Bayes produces probabilities relative to its fitted model. If the training sample is unrepresentative, labels are noisy, or the likelihood model is badly misspecified, a mathematically correct calculation can still be a poor prediction.'}
]},
{ id:'independence',title:'The Conditional-Independence Assumption',kind:'concepts',blocks:[
{t:'p',text:T`For features X₁,…,X_d, Naive Bayes assumes that the features are mutually conditionally independent given the class. In symbols, the joint class-conditional likelihood is approximated by the product of one-feature likelihoods. The assumption is often unrealistic: word counts, measurements and behavioural variables can be correlated. Yet the resulting classifier can still perform well when the factorisation preserves enough information to rank classes correctly.`},
{t:'eq',label:'Naive conditional-independence factorisation',tex:T`P(\mathbf X=\mathbf x\mid Y=c)=\prod_{j=1}^{d}P(X_j=x_j\mid Y=c)`},
{t:'p',text:T`The factorisation turns a difficult joint distribution into a collection of one-dimensional distributions. Rather than estimating every possible combination of feature values, the model estimates a class prior and a likelihood contribution for each feature. This can substantially reduce the amount of data needed, particularly when the feature space is sparse.`},
{t:'example',title:'A simple factorised likelihood',problem:'A binary document contains the words “offer” and “today”. Under class spam, the fitted conditional probabilities are 0.7 and 0.6. Under class ham, they are 0.1 and 0.2. Calculate the factorised likelihoods.',given:['P(offer|spam)=0.7; P(today|spam)=0.6','P(offer|ham)=0.1; P(today|ham)=0.2'],formula:T`P(x_1,x_2\mid c)\approx P(x_1\mid c)P(x_2\mid c)`,steps:['Spam likelihood ≈ 0.7 × 0.6 = 0.42.','Ham likelihood ≈ 0.1 × 0.2 = 0.02.','The observed pair is 21 times as likely under the spam factorisation.'],answer:'Approximate likelihoods: 0.42 for spam and 0.02 for ham.',interpretation:'This comparison is not yet a posterior. Class priors must still be multiplied in, and the resulting class scores normalised if probabilities are required.'},
{t:'table',caption:'Consequences of the simplifying assumption',head:['Aspect','Benefit','Risk'],rows:[
['Parameter estimation','Fewer parameters to estimate','Dependence structure is discarded'],
['Sparse inputs','Unseen combinations are less problematic','Correlated evidence can be counted repeatedly'],
['Interpretability','Feature-wise contributions are inspectable','Individual contributions may mislead when features depend'],
['Prediction','Fast products or log-sums','Probability estimates can be poorly calibrated']
]},
{t:'note',kind:'warn',title:'Independence is conditional on the class',text:'The model does not claim that features are independent in the whole population. It assumes independence after conditioning on Y. Marginally dependent features can still satisfy conditional independence in some data-generating processes.'}
]},
{ id:'decision-rule',title:'Deriving the Classifier and Working in Log Space',kind:'math',blocks:[
{t:'p',text:T`For a feature vector x, the maximum a posteriori (MAP) classifier selects the class with the largest posterior. Since the evidence term is common across classes, the same decision is obtained by maximising the prior multiplied by the factorised likelihood. Direct multiplication can underflow when many small probabilities are combined, so implementations commonly work with logarithms.`},
{t:'eq',label:'MAP decision rule',tex:T`\hat c=\arg\max_c P(Y=c)\prod_{j=1}^{d}P(X_j=x_j\mid Y=c)`},
{t:'eq',label:'Log-joint score',tex:T`s_c(\mathbf x)=\log P(Y=c)+\sum_{j=1}^{d}\log P(X_j=x_j\mid Y=c)`},
{t:'eq',label:'Posterior normalisation using log-sum-exp',tex:T`P(Y=c\mid\mathbf x)=\exp\left(s_c-\log\sum_r\exp(s_r)\right)`},
{t:'p',text:T`The logarithm is strictly increasing, so it preserves the ranking of positive class scores. Products become sums, which are more numerically stable. When converting scores back to probabilities, log-sum-exp subtracts the largest score before exponentiation, avoiding avoidable underflow.`},
{t:'example',title:'A complete two-class posterior calculation',problem:'A binary classifier gives prior-weighted likelihood scores 0.18 for class A and 0.12 for class B. Find the posterior probabilities.',given:['Score A = 0.18','Score B = 0.12'],formula:T`P(A\mid x)=\frac{0.18}{0.18+0.12}`,steps:['Evidence score sum = 0.30.','P(A|x)=0.18/0.30=0.60.','P(B|x)=0.12/0.30=0.40.'],answer:'Posterior: A = 0.60, B = 0.40; predict A under equal misclassification costs.',interpretation:'The cost qualification matters. If false positives and false negatives have different consequences, the best decision threshold may differ from the largest-posterior class.'},
{t:'table',caption:'Probability and log-probability computation',head:['Operation','Probability space','Log space'],rows:[
['Combine features','Multiply likelihoods','Add log-likelihoods'],
['Include prior','Multiply by prior','Add log prior'],
['Compare classes','Compare products','Compare sums'],
['Recover posterior','Divide by evidence','Use log-sum-exp normalisation']
]},
{t:'note',kind:'proof',title:'Why the argmax is unchanged',text:'For positive class scores a and b, a>b if and only if log(a)>log(b), because log is strictly increasing. Therefore taking logarithms changes numerical scale but not the winning class.'}
]},
{ id:'variants',title:'Gaussian, Multinomial, Bernoulli and Categorical Models',kind:'advanced',blocks:[
{t:'p',text:T`“Naive Bayes” is not one single likelihood model. The variant is chosen to match the feature representation. Gaussian Naive Bayes models continuous features with class-specific normal distributions. Multinomial Naive Bayes is commonly used for non-negative count features such as word frequencies. Bernoulli Naive Bayes models binary feature presence or absence. Categorical Naive Bayes models discrete categories.`},
{t:'h3',text:'Gaussian Naive Bayes'},
{t:'eq',label:'Gaussian class-conditional density',tex:T`p(x_j\mid c)=\frac{1}{\sqrt{2\pi\sigma_{cj}^{2}}}\exp\left(-\frac{(x_j-\mu_{cj})^2}{2\sigma_{cj}^{2}}\right)`},
{t:'p',text:T`For each class c and feature j, Gaussian Naive Bayes estimates a mean μ_cj and variance σ²_cj from the training observations belonging to c. The product of feature densities forms the class-conditional density under the independence assumption. A small variance floor may be used for numerical stability when a feature is constant or nearly constant within a class; this changes the fitted model and should be documented.`},
{t:'chart',chart:{title:'Illustrative Gaussian class-conditional densities',xLabel:'Feature value x',yLabel:'Density (illustrative)',series:gaussianSeries,caption:'Two normal density profiles with unit variance and means 2 and 4. The curves illustrate likelihood shape, not fitted measurements from a dataset.'}},
{t:'h3',text:'Multinomial Naive Bayes'},
{t:'eq',label:'Multinomial likelihood for count vector',tex:T`P(\mathbf x\mid c)=\frac{(\sum_j x_j)!}{\prod_j x_j!}\prod_{j=1}^{d}\theta_{cj}^{x_j}`},
{t:'p',text:T`Here x_j is a non-negative count and θ_cj is the class-specific probability of feature j, with the feature probabilities summing to one under the multinomial parameterisation. In text classification, a document is represented by token counts or term frequencies. The multinomial coefficient is the same across classes for a fixed document, so it can be omitted when comparing class scores.`},
{t:'h3',text:'Bernoulli and categorical variants'},
{t:'eq',label:'Bernoulli feature likelihood',tex:T`P(\mathbf x\mid c)=\prod_{j=1}^{d}\theta_{cj}^{x_j}(1-\theta_{cj})^{1-x_j},\quad x_j\in\{0,1\}`},
{t:'table',caption:'Choosing a Naive Bayes likelihood family',head:['Variant','Feature form','Typical example'],rows:[
['Gaussian','Continuous-valued measurements','Sensor readings or physical measurements'],
['Multinomial','Non-negative counts','Document word counts'],
['Bernoulli','Binary presence / absence','Whether a token occurs in a document'],
['Categorical','Discrete category values','A category code such as colour or device type']
]},
{t:'note',kind:'warn',title:'Do not choose a variant by name alone',text:'Check the actual feature matrix. Multinomial models require non-negative count-like values; Gaussian models make a distributional assumption about continuous features. Preprocessing that creates negative values may make a multinomial likelihood inappropriate.'}
]},
{ id:'smoothing',title:'Estimating Parameters and Smoothing Zero Counts',kind:'math',blocks:[
{t:'p',text:T`For categorical or count-based models, maximum-likelihood estimates use observed class-conditional frequencies. A feature value absent from a class can receive probability zero. Because Naive Bayes multiplies feature likelihoods, a single zero can force the entire class score to zero. Smoothing avoids this brittle behaviour by adding prior mass to possible outcomes.`},
{t:'eq',label:'Laplace / additive smoothing',tex:T`\hat\theta_{cj}=\frac{N_{cj}+\alpha}{N_c+\alpha V}`},
{t:'p',text:T`N_c is the relevant class count, N_cj is the count for category j within class c, V is the number of possible categories, and α is a non-negative smoothing parameter. α=1 gives Laplace smoothing. α=0 recovers the unsmoothed frequency estimate when the denominator is positive. Larger α pulls estimates toward a more uniform distribution; it should be tuned or justified rather than selected blindly.`},
{t:'chart',chart:{title:'Illustration of additive smoothing for a binary outcome',xLabel:'Observed successes out of 3 trials',yLabel:'Estimated probability',series:smoothingSeries,caption:'The second series shows (count + 1)/(3 + 2) for α=1: 0.2, 0.4, 0.6 and 0.8. The unsmoothed series is count/3: 0, 1/3, 2/3 and 1. It is shown as a limiting illustration, not a recommendation to use zero probabilities.'}},
{t:'example',title:'Laplace smoothing by hand',problem:'A token appears 3 times in a class with 10 total token observations. There are 5 possible vocabulary terms. Estimate its probability using α=1.',given:['N_cj=3','N_c=10','V=5','α=1'],formula:T`\hat\theta=\frac{N_{cj}+\alpha}{N_c+\alpha V}`,steps:['Add one to the token count: 3+1=4.','Add V pseudo-counts to the denominator: 10+5=15.','Divide: 4/15≈0.2667.'],answer:'Smoothed estimate = 4/15 ≈ 0.2667.',interpretation:'Smoothing assigns non-zero probability to unseen categories and shrinks observed frequencies toward a less extreme distribution.'},
{t:'table',caption:'How α changes the estimate',head:['α','Estimate for the example','Interpretation'],rows:[
['0','3/10 = 0.30','No smoothing'],
['0.5','3.5/12.5 = 0.28','Moderate shrinkage'],
['1','4/15 ≈ 0.267','Laplace smoothing'],
['2','5/20 = 0.25','Stronger shrinkage']
]},
{t:'note',kind:'info',title:'Smoothing is model regularisation',text:'Additive smoothing prevents extreme estimates from small counts. It does not create new observed evidence, and a very large α can wash out meaningful differences between classes.'}
]},
{ id:'evaluation',title:'Evaluation, Calibration and Imbalanced Classes',kind:'applications',blocks:[
{t:'p',text:T`Classification quality must be evaluated on data not used to estimate the model. Accuracy can be useful when classes and error costs are balanced, but it can conceal poor minority-class performance. Report a confusion matrix and metrics suited to the task. For probabilistic applications, evaluate calibration as well as ranking or classification accuracy.`},
{t:'eq',label:'Precision, recall and F1',tex:T`\mathrm{Precision}=\frac{TP}{TP+FP},\quad \mathrm{Recall}=\frac{TP}{TP+FN},\quad F_1=2\frac{PR}{P+R}`},
{t:'eq',label:'Log loss for N observations',tex:T`L=-\frac{1}{N}\sum_{i=1}^{N}\log p_{i,y_i}`},
{t:'table',caption:'Evaluation questions and useful metrics',head:['Question','Metric / tool','Caution'],rows:[
['How often is the predicted label correct?','Accuracy','Can hide minority-class errors'],
['How many predicted positives are correct?','Precision','Depends on the positive-class definition'],
['How many actual positives are found?','Recall','Does not measure false-positive burden alone'],
['How good are probability forecasts?','Log loss / Brier score / calibration plot','Sensitive to overconfident wrong predictions'],
['How does performance vary by threshold?','Precision–recall or ROC curve','Choose based on operating context']
]},
{t:'p',text:T`Naive Bayes can rank classes well while producing overconfident or poorly calibrated posterior estimates, especially when correlated features contribute repeated evidence. If probabilities drive decisions, use held-out calibration methods such as sigmoid or isotonic calibration where appropriate, and evaluate the calibrated model on separate data. Calibration must not be fitted on the final test set.`},
{t:'h3',text:'Class imbalance and decision costs'},
{t:'p',text:T`The default MAP rule selects the class with the largest posterior, which corresponds to equal misclassification costs. If the cost of a false negative differs from the cost of a false positive, the decision rule should minimise expected cost using the posterior probabilities and an explicit cost matrix. Changing class priors is not a substitute for documenting the decision costs.`},
{t:'note',kind:'warn',title:'Avoid data leakage',text:'Vocabulary construction, feature selection, scaling, smoothing choices and calibration must be learned using training data only. In cross-validation, place these steps inside the pipeline so each validation fold remains held out.'}
]},
{ id: 'gaussian-by-hand', title: 'Gaussian Naive Bayes by hand', kind: 'concepts', blocks: [
  { t: 'p', text: 'Objectives: estimate class parameters and compute a posterior in log space. Prerequisites: Bayes’ theorem, the normal density and logarithms.' },
  { t: 'eq', label: 'Maximum-likelihood estimates within class c', tex: String.raw`\hat\mu_{cj}=\frac1{n_c}\sum_{i:y_i=c}x_{ij},\qquad\hat\sigma^2_{cj}=\frac1{n_c}\sum_{i:y_i=c}(x_{ij}-\hat\mu_{cj})^2` },
  { t: 'eq', label: 'Log-sum-exp normalisation, with s the log-joint score', tex: String.raw`P(c\mid\mathbf x)=\frac{e^{s_c-m}}{\sum_k e^{s_k-m}},\qquad m=\max_k s_k` },
  { t: 'example', title: 'Two classes, two features', problem: 'Classify (3, 4).', given: ['Class 0: (1,2), (3,4)', 'Class 1: (5,5), (7,9)'], formula: String.raw`s_c=\log P(c)+\sum_j\log N(x_j;\mu_{cj},\sigma^2_{cj})`, steps: ['Priors are 0.5 and 0.5', 'Class 0: means (2, 3), variances (1, 1); class 1: means (6, 7), variances (1, 4)', 'Class 0 log terms: -0.693147, -1.418939, -1.418939; total -3.531025', 'Class 1 log terms: -0.693147, -5.418939, -2.737086; total -8.849171', 'Posterior of class 1 = 1 / (1 + e^5.318147) = 0.004878'], answer: 'Class 0, with posterior 0.995122', interpretation: 'The code adds 0.000001 to every variance to avoid division by zero, so its digits differ very slightly.' },
  { t: 'code', lang: 'text', code: 'for each class c: prior, means, variances (+ 1e-6)\nfor a query: s_c = log prior + sum of log densities\nnormalise with log-sum-exp; pick the largest', caption: 'Fit O(nd); predict O(Kd) for K classes.' }] },
 { id:'practice-lab',title:'Interactive Lab and Reproducible Experiments',kind:'lab',blocks:[
{t:'p',text:T`The embedded laboratory is Gaussian Naive Bayes on seeded synthetic two-dimensional blobs. It exposes class separation, feature spread, random seed and the query coordinates, and reports class-wise means, variances, log-joint scores, normalised posteriors and held-out accuracy. It does not expose class priors or additive smoothing; use the worked examples and table above for those calculations.`},
{t:'list',ordered:true,items:['Record the fitted class priors, means, variances, log-joint scores and posterior probabilities for one query.','Move the query point across the boundary and explain how the Gaussian likelihoods change the posterior.','Change the class separation or spread and explain how class overlap affects the held-out accuracy.','Discuss how conditional dependence could make the product of feature likelihoods overstate evidence.','Using the worked examples above, recompute the effect of changing a class prior and of changing the smoothing parameter α.','Record the random seed, dataset, variant, query and evaluation metric.']},
{t:'lab'},
{t:'note',kind:'info',title:'Lab reporting standard',text:'Separate observed lab output from theoretical claims. State the data source, model variant, settings and evaluation split. A synthetic demonstration can illustrate a mechanism but cannot establish real-world performance.'}
]},
{ id:'review',title:'Knowledge Check, Problems and Further Reading',kind:'practice',blocks:[
{t:'example',title:'Posterior with unequal priors',problem:'Class A has prior 0.6 and likelihood 0.2. Class B has prior 0.4 and likelihood 0.5. Find the posterior for each class.',given:['A score = 0.6×0.2','B score = 0.4×0.5'],formula:T`P(A\mid x)=\frac{0.12}{0.12+0.20}`,steps:['A score = 0.12; B score = 0.20.','Evidence = 0.32.','P(A|x)=0.375 and P(B|x)=0.625.'],answer:'Predict B; posterior probabilities are A=0.375 and B=0.625.',interpretation:'A lower prior can be overcome by stronger class-conditional evidence.'},
{t:'quiz',items:[
{q:'What does “naive” refer to in Naive Bayes?',options:['The model ignores class labels','Conditional independence of features given the class','The prior is always uniform','The algorithm has no parameters'],correct:1,why:'The joint likelihood is factorised into feature-wise class-conditional terms.'},
{q:'Which term is common to all classes in Bayes’ theorem?',options:['Prior','Likelihood','Evidence P(X=x)','Posterior'],correct:2,why:'The evidence is the same denominator for every candidate class.'},
{q:'Why are log probabilities used?',options:['To make probabilities larger','To turn products into sums and improve numerical stability','To remove the prior','To guarantee calibration'],correct:1,why:'Logarithms avoid underflow from multiplying many small likelihoods.'},
{q:'Which variant is commonly used for word-count features?',options:['Gaussian','Multinomial','Bernoulli only','Linear regression'],correct:1,why:'Multinomial Naive Bayes models non-negative count vectors.'},
{q:'What problem does additive smoothing address?',options:['Zero likelihoods from unseen categories','Too many classes','Feature scaling','Missing labels'],correct:0,why:'Pseudo-counts prevent a single unseen category from forcing a zero product.'},
{q:'What does α=1 represent in additive smoothing?',options:['No smoothing','Laplace smoothing','A Gaussian prior','A class threshold'],correct:1,why:'Adding one to each category count is Laplace smoothing.'},
{q:'Does the largest posterior always minimise decision cost?',options:['Yes, for every cost matrix','No, only under equal misclassification costs','Only for Gaussian NB','Only with balanced classes'],correct:1,why:'Unequal error costs require an expected-cost decision rule.'},
{q:'Why can Naive Bayes probabilities be overconfident?',options:['It never uses probabilities','Correlated features may contribute repeated evidence','It always sets priors to zero','It cannot handle multiple features'],correct:1,why:'The independence factorisation can double-count correlated evidence.'}
]},

{t:'exercises',items:[
{level:'basic',q:'Given P(A)=0.7, P(x|A)=0.2, P(B)=0.3 and P(x|B)=0.4, calculate both posteriors.',answer:'Scores are 0.14 and 0.12; evidence is 0.26. P(A|x)=0.53846 and P(B|x)=0.46154.'},
{level:'basic',q:'Explain the difference between a likelihood and a posterior in one or two sentences.',answer:'A likelihood P(x|c) evaluates the observed data under a proposed class. A posterior P(c|x) updates the class probability after observing the data, combining likelihood and prior and normalising by evidence.'},
{level:'intermediate',q:'A token occurs 0 times in a class. With α=1 and vocabulary size V=4, what is its smoothed probability if the class has 20 total token observations?',answer:'(0+1)/(20+4)=1/24≈0.04167.'},
{level:'intermediate',q:'Why is the multinomial coefficient often omitted from a class comparison for a fixed document?',answer:'The coefficient depends on the observed count vector but not on the candidate class. It is common to all class scores and therefore does not change the argmax.'},
{level:'intermediate',q:'Give one reason why a Naive Bayes model can classify accurately but have poorly calibrated probabilities.',answer:'Conditional dependence between features can cause the factorised likelihood to count related evidence repeatedly, producing posterior scores that are too extreme.'},
{level:'challenge',q:'Describe a leakage-safe evaluation pipeline for text Naive Bayes.',hint:'Think about vocabulary fitting, model fitting, validation and the final test.',answer:'Split data before learning vocabulary or feature selection. Within each training fold, fit the text vectoriser and Naive Bayes model using only fold-training documents; evaluate on the held-out fold. Tune choices using cross-validation, refit the selected pipeline on all training data, and evaluate once on the untouched test set.'}
]},
{t:'refs',items:[
'Rish, I. (2001). An empirical study of the naive Bayes classifier. IJCAI Workshop on Empirical Methods in Artificial Intelligence.',
'Domingos, P. and Pazzani, M. (1997). On the optimality of the simple Bayesian classifier under zero-one loss. Machine Learning, 29, 103–130. https://doi.org/10.1023/A:1007413511361',
'Zhang, H. (2004). The optimality of Naive Bayes. FLAIRS Conference.',
' scikit-learn User Guide: Naive Bayes. https://scikit-learn.org/stable/modules/naive_bayes.html',
' scikit-learn API: GaussianNB. https://scikit-learn.org/stable/modules/generated/sklearn.naive_bayes.GaussianNB.html',
' scikit-learn API: MultinomialNB. https://scikit-learn.org/stable/modules/generated/sklearn.naive_bayes.MultinomialNB.html',
' scikit-learn API: BernoulliNB. https://scikit-learn.org/stable/modules/generated/sklearn.naive_bayes.BernoulliNB.html'
]}
]}
]

const content: PlanetContent = {
 id:'naive-bayes',
 language:'en',
 title:'Naive Bayes',
 subtitle:'Bayesian classification through priors, likelihoods and posterior evidence',
 intro:'A mathematical and experiment-led guide to Naive Bayes: Bayes’ theorem, conditional independence, MAP decisions, log-space computation, Gaussian and count-based likelihoods, additive smoothing, evaluation, calibration and decision costs. It distinguishes model assumptions from empirical evidence and includes worked calculations, reproducible lab protocols and further reading.',
 chapters
}
export default content
