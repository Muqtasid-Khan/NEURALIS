import type { PlanetContent, Chapter, Series } from '../types'

const T = String.raw

// English-first, independently authored kNN guide. Synthetic chart data are labelled as such.
const distanceCurve: Series[] = [
  { name: 'Euclidean distance', pts: [[0,0],[1,Math.SQRT2],[2,2*Math.SQRT2],[3,3*Math.SQRT2],[4,4*Math.SQRT2]] },
  { name: 'Manhattan distance', pts: [[0,0],[1,2],[2,4],[3,6],[4,8]] },
]
const bayesCurve: Series[] = [
  { name: 'Bayes error', pts: Array.from({length:11},(_,i)=>{const r=i/20;return [r,r] as [number,number]}) },
  { name: 'Cover–Hart upper bound', pts: Array.from({length:11},(_,i)=>{const r=i/20;return [r,2*r*(1-r)] as [number,number]}) },
]
const dimensionalCurve: Series[] = [
  { name: 'r = 0.10', pts: [1,2,5,10,20,50,100].map(d=>[d,Math.pow(.1,1/d)] as [number,number]) },
  { name: 'r = 0.01', pts: [1,2,5,10,20,50,100].map(d=>[d,Math.pow(.01,1/d)] as [number,number]) },
]

const chapters: Chapter[] = [
{ id:'foundations', title:'What k-Nearest Neighbours Actually Learns', kind:'fundamentals', blocks:[
{t:'p',text:T`The **k-nearest neighbours (kNN)** method predicts the response for a query point by examining the labelled training observations closest to it under a chosen distance or dissimilarity measure. Its central modelling assumption is local: observations that are close in the selected feature space tend to have similar responses. This is an assumption about the representation and the data-generating process, not a universal law.`},
{t:'def',term:'Instance-based learning',text:T`A learning approach that retains training examples and uses them directly when answering a new query, rather than first compressing them into a fixed set of fitted coefficients.`},
{t:'def',term:'Lazy learning',text:T`A method in which little computation is performed during the nominal training phase; much of the work is deferred until prediction. kNN stores the training set, then computes query-to-training distances when a prediction is requested.`},
{t:'def',term:'Non-parametric method',text:T`A method whose model complexity is not restricted to a fixed finite-dimensional parameter vector. This does not mean that kNN has no choices: k, the distance, feature scaling, weighting and tie policy are design choices or hyperparameters.`},
{t:'h3',text:'Notation and prediction task'},
{t:'eq',label:'Training sample',tex:T`\\mathcal D=\\{(\\mathbf x_i,y_i)\\}_{i=1}^{n},\\qquad \\mathbf x_i\\in\\mathbb R^d`},
{t:'p',text:T`Here n is the number of observations, d is the number of features, and y_i is either a class label or a numerical response. For a query \\(\\mathbf x\\), the algorithm ranks training observations by distance and selects the k closest. The selected index set is written N_k(\\mathbf x). A deterministic tie rule is needed when distances at the selection boundary are equal.`},
{t:'table',caption:'The main design choices in a kNN model',head:['Choice','What it controls','Typical alternatives'],rows:[
['k','Number of neighbours used','Small, moderate, or large positive integer'],
['Distance','Meaning of “near”','Euclidean, Manhattan, Minkowski, cosine, domain-specific'],
['Weights','Influence of selected neighbours','Uniform or distance-weighted'],
['Preprocessing','Feature geometry','Standardisation, robust scaling, feature selection'],
['Task','How neighbour responses are combined','Majority vote or numerical average']
]},
{t:'h3',text:'Classification and regression are different prediction rules'},
{t:'eq',label:'Uniform-vote classification',tex:T`\\hat y(\\mathbf x)=\\operatorname{mode}\\{y_i:i\\in N_k(\\mathbf x)\\}`},
{t:'eq',label:'Uniform kNN regression',tex:T`\\hat f(\\mathbf x)=\\frac1k\\sum_{i\\in N_k(\\mathbf x)}y_i`},
{t:'p',text:T`For classification, the fraction of selected neighbours in class c is often reported as a local class-proportion estimate, \\(\\hat P(Y=c\\mid\\mathbf x)=k^{-1}\\sum_{i\\in N_k(\\mathbf x)}\\mathbb 1[y_i=c]\\). It is not automatically a well-calibrated probability: calibration should be assessed on held-out data. For regression, the simple mean is sensitive to extreme target values; a median or a robust local estimator may be preferable in some settings, although it is not the standard kNN regression rule.`},
{t:'note',kind:'warn',title:'A critical distinction',text:T`“Nearest” is defined by the chosen feature representation and metric. If the features are poorly chosen, irrelevant, badly scaled, or encode the target through leakage, kNN can produce misleading neighbours even when the implementation is mathematically correct.`}
]},
{ id:'geometry',title:'Distance, Similarity and Feature Geometry',kind:'concepts',blocks:[
{t:'p',text:T`A distance function changes the ranking of training observations and therefore can change the prediction. The metric should reflect what differences between observations mean in the application. Before choosing a metric, determine whether features are continuous, binary, categorical, sparse, correlated, or measured on incomparable scales.`},
{t:'eq',label:'Minkowski distance (p ≥ 1)',tex:T`d_p(\\mathbf x,\\mathbf z)=\\left(\\sum_{j=1}^{d}|x_j-z_j|^p\\right)^{1/p}`},
{t:'table',caption:'Common distances and when they may be appropriate',head:['Measure','Definition','Interpretation / caution'],rows:[
['Manhattan (L1)',T`\\sum_j|x_j-z_j|`,'Adds absolute coordinate differences; sometimes useful for grid-like movement or sparse representations.'],
['Euclidean (L2)',T`(\\sum_j(x_j-z_j)^2)^{1/2}`,'Straight-line distance; sensitive to scale and squared large coordinate differences.'],
['Chebyshev (L∞)',T`\\max_j|x_j-z_j|`,'Uses the largest coordinate difference.'],
['Cosine distance',T`1-\\frac{\\mathbf x^T\\mathbf z}{\\|\\mathbf x\\|\\|\\mathbf z\\|}`,'Compares direction; undefined for a zero vector and not a metric in every convention.'],
['Hamming',T`\\sum_j\\mathbb 1[x_j\\ne z_j]`,'Counts coordinate mismatches for categorical or binary vectors.']
]},
{t:'chart',chart:{title:'Illustrative distance growth for two fixed coordinate patterns',xLabel:'Coordinate difference a',yLabel:'Distance',series:distanceCurve,caption:'Illustrative values for a two-dimensional difference (a,a): Euclidean distance is √2 a, while Manhattan distance is 2a. The chart is a proportional illustration, not measured data.'}},
{t:'example',title:'A hand calculation',problem:T`Compute L1, L2 and L∞ distances between x=(1,2) and z=(4,6).`,given:[T`x=(1,2), z=(4,6)`],formula:T`|x-z|=(3,4)`,steps:[T`L1=|1-4|+|2-6|=3+4=7.`,T`L2=\\sqrt{(1-4)^2+(2-6)^2}=\\sqrt{9+16}=5.`,T`L∞=\\max(3,4)=4.`],answer:T`d_1=7, d_2=5, d_\\infty=4.`,interpretation:'The same pair has three different distances. A change of metric can change the ordering of candidate neighbours, not merely rescale every distance by one common constant.'},
{t:'h3',text:'Scaling is part of the model'},
{t:'eq',label:'Z-score standardisation',tex:T`z_{ij}=\\frac{x_{ij}-\\mu_j}{s_j}`},
{t:'p',text:T`Suppose a dataset contains age in years and annual income in currency units. Without scaling, income differences can dominate Euclidean distance simply because their numerical values are much larger. Standardisation uses the training-set mean \\(\\mu_j\\) and standard deviation \\(s_j\\) for feature j. Fit the scaler only on the training portion of each split or cross-validation fold, then apply those stored values to validation and test data. Fitting preprocessing on all observations leaks information from evaluation data.`},
{t:'note',kind:'warn',title:'Categorical variables need care',text:T`Integer-encoding nominal categories and then applying Euclidean distance creates an artificial ordering. Use a representation and dissimilarity appropriate to the data type, or a mixed-data distance designed for the application.`}
]},
{ id:'algorithm',title:'The Algorithm and Its Mathematical Behaviour',kind:'math',blocks:[
{t:'h3',text:'Neighbour selection'},
{t:'eq',label:'Neighbour set',tex:T`N_k(\\mathbf x)=\\operatorname{indicesOfKSmallest}_i\\ d(\\mathbf x,\\mathbf x_i)`},
{t:'list',ordered:true,items:['Store the training feature vectors and their responses.','Apply the preprocessing transformation learned from training data.','Compute the selected distance from the query to each eligible training observation.','Select the k smallest distances using a documented tie policy.','Aggregate labels by voting, or numerical targets by averaging / weighted averaging.','Return the prediction and, when useful, diagnostics such as neighbour distances and class vote counts.']},
{t:'h3',text:'Distance-weighted prediction'},
{t:'eq',label:'Inverse-distance weighted regression',tex:T`\\hat f_w(\\mathbf x)=\\frac{\\sum_{i\\in N_k(\\mathbf x)}w_i y_i}{\\sum_{i\\in N_k(\\mathbf x)}w_i},\\qquad w_i=\\frac{1}{d(\\mathbf x,\\mathbf x_i)^q}`},
{t:'p',text:T`The exponent q is a modelling choice. Some software uses inverse distance (q=1), while other formulations use inverse squared distance (q=2). If one or more selected observations have zero distance, the implementation must handle that case explicitly rather than divide by zero; a common policy is to use the responses of exact matches only.`},
{t:'example',title:'Uniform versus weighted vote',problem:T`Three selected neighbours have labels A, B, B and distances 1, 2, 2. Compare uniform voting with inverse-squared-distance voting.`,given:[T`A at distance 1; B at distance 2; B at distance 2.`],formula:T`w_i=1/d_i^2`,steps:[T`Uniform vote: A receives one vote and B receives two, so the prediction is B.`,T`Weighted scores: A=1/1^2=1; B=1/2^2+1/2^2=0.5.`,T`Since 1>0.5, the weighted prediction is A.`],answer:'Uniform vote predicts B; inverse-squared weighting predicts A.',interpretation:'Weighting changes the aggregation rule. It should be selected using validation data, not because it happens to produce a preferred answer on one query.'},
{t:'h3',text:'Computational cost'},
{t:'table',caption:'Brute-force computational complexity',head:['Operation','Typical cost','Comment'],rows:[
['Storage','O(nd)','n vectors with d features'],
['Distance computation per query','O(nd)','Compare query with all n training vectors'],
['Full sorting','O(n log n)','Sort all distances; partial selection can be cheaper'],
['Prediction aggregation','O(k) or O(k log C)','Depends on task and implementation']
]},
{t:'p',text:T`A brute-force query is often described as O(nd) for distance calculations, plus neighbour-selection cost. Tree-based indexes can accelerate some low-dimensional workloads, but their advantage can deteriorate as dimension increases. Approximate-nearest-neighbour methods trade exactness for speed and must be evaluated for recall and downstream prediction quality.`},
{t:'note',kind:'info',title:'Training time is not the whole story',text:'kNN can have almost no fitting computation, but prediction may be expensive and memory-intensive. For a deployed system, measure latency, memory, throughput and update cost—not only training time.'}
]},
{ id:'selection',title:'Choosing k, Validation and the Bias–Variance Trade-off',kind:'advanced',blocks:[
{t:'p',text:T`The neighbourhood size k controls locality. A small k creates a flexible decision rule that can react strongly to individual observations. A large k averages over a wider region, often reducing variance but potentially smoothing away real local structure. This is the familiar bias–variance trade-off, expressed through a neighbourhood estimator.`},
{t:'table',caption:'Qualitative effect of neighbourhood size',head:['Property','Small k','Large k'],rows:[
['Decision boundary','More irregular','Smoother'],
['Variance','Often higher','Often lower'],
['Bias','Often lower','Often higher'],
['Sensitivity to noise','Often greater','Often smaller'],
['Typical failure','Overfitting','Underfitting']
]},
{t:'eq',label:'Cross-validation score for a candidate k',tex:T`CV(k)=\\frac1K\\sum_{m=1}^{K}Err_m(k)`},
{t:'list',ordered:true,items:['Choose a candidate grid of k values and all other hyperparameters to compare.','For each fold, fit preprocessing using only that fold’s training partition.','Fit / evaluate the kNN rule for every candidate using the same fold definitions.','Aggregate validation scores across folds; use a metric suitable for the task and class balance.','Select the configuration using validation results, then evaluate the chosen pipeline once on an untouched test set.']},
{t:'chart',chart:{title:'Cover–Hart asymptotic bound for two-class 1-NN',xLabel:'Bayes error R*',yLabel:'Asymptotic error bound',series:bayesCurve,caption:'For two classes under the theorem’s regularity assumptions, the asymptotic 1-NN risk satisfies R* ≤ R_1NN ≤ 2R*(1−R*) ≤ 2R*. These curves show the lower and upper bounds, not an empirical performance curve.'}},
{t:'h3',text:'A theoretical result: Cover–Hart'},
{t:'p',text:T`Let R* denote the Bayes error, the lowest possible classification risk when the true conditional distribution is known. For two classes, the Cover–Hart asymptotic result gives the bound shown above under suitable regularity conditions. It is an upper bound, not a promise that 1-NN will achieve a particular accuracy on a finite dataset. In particular, it does not remove the need for validation, good features, or a suitable distance.`},
{t:'eq',label:'Stone consistency conditions',tex:T`k_n\\to\\infty,\\qquad \\frac{k_n}{n}\\to0\\quad(n\\to\\infty)`},
{t:'p',text:T`Stone’s universal consistency result gives a theoretical route by which kNN classification can approach Bayes risk when the sample grows and the neighbourhood size grows more slowly than n. The first condition allows the local estimate to average enough observations; the second prevents the neighbourhood from remaining a non-local fraction of the entire sample. These are asymptotic conditions, not a finite-sample recipe for choosing k.`},
{t:'note',kind:'warn',title:'Do not tune on the test set',text:'Repeatedly trying k, metrics, scaling methods or feature subsets against the test score turns the test set into validation data. Keep a separate test set for a final, one-time assessment.'}
]},
{ id:'limits',title:'High Dimensions, Failure Modes and Practical Remedies',kind:'applications',blocks:[
{t:'p',text:T`kNN relies on meaningful local geometry. In high-dimensional spaces, observations can become sparse and distance values can concentrate. A nearest point may then be only marginally nearer than a typical or farthest point. This phenomenon is one aspect of the curse of dimensionality; it is not a claim that all high-dimensional data are unusable.`},
{t:'eq',label:'Volume calculation in a unit hypercube',tex:T`\\ell^d=r\\quad\\Longrightarrow\\quad\\ell=r^{1/d}`},
{t:'chart',chart:{title:'Side length needed to contain a fixed volume fraction',xLabel:'Dimension d',yLabel:'Required side length ℓ',series:dimensionalCurve,caption:'Exact formula for an axis-aligned sub-cube of [0,1]^d with volume fraction r. As dimension increases, the side length approaches one; this illustrates why a fixed volume fraction is not spatially local in high dimensions.'}},
{t:'table',caption:'Common kNN failure modes and responses',head:['Failure mode','Why it matters','Possible response'],rows:[
['Irrelevant features','Noise distorts distances','Feature selection or domain-informed representation'],
['Different feature scales','Large-scale features dominate','Train-only standardisation or robust scaling'],
['High dimension','Distances become less discriminative','Dimensionality reduction, feature selection, metric learning'],
['Class imbalance','Majority class can dominate votes','Balanced metrics, weights, resampling within training folds'],
['Large training set','Slow queries and high memory use','Indexing, approximate search, compression, alternative models'],
['Noisy labels / outliers','Local predictions can be unstable','Data quality review, robust aggregation, validation']
]},
{t:'h3',text:'When kNN is a reasonable candidate'},
{t:'p',text:T`kNN is worth testing when the dataset is not too large for the required query workload, the feature representation has meaningful local geometry, and similar inputs plausibly have similar outputs. It is also a useful baseline because its behaviour is relatively transparent: inspect the selected neighbours, their labels, distances and contributions. It is less attractive when latency or memory is tightly constrained, when dimensions are numerous and mostly irrelevant, or when the data geometry is poorly understood.`},
{t:'h3',text:'Responsible interpretation'},
{t:'p',text:T`A neighbour-based prediction is not a causal explanation. Similarity in recorded features does not establish that changing those features would change the outcome. In sensitive applications, audit whether protected or proxy variables influence distance, whether training examples are representative, and whether errors differ across relevant groups. Do not present a local neighbour vote as a calibrated probability or a causal reason without additional validation.`}
]},
{ id: 'by-hand', title: 'By hand: neighbours, ties and scaling', kind: 'concepts', blocks: [
  { t: 'p', text: 'Objectives: rank neighbours, vote and explain how k changes a prediction. Prerequisites: vectors, distances and basic probability.' },
  { t: 'eq', label: 'Euclidean (Pythagoras applied coordinate by coordinate) and Manhattan', tex: String.raw`d_2(\mathbf a,\mathbf b)=\sqrt{\sum_j(a_j-b_j)^2},\qquad d_1(\mathbf a,\mathbf b)=\sum_j|a_j-b_j|` },
  { t: 'example', title: 'The vote depends on k', problem: 'Classify (2, 2).', given: ['Class 0: A(1,1), B(2,1)', 'Class 1: C(4,3), D(5,4), E(3,3)'], formula: String.raw`d_2^2=\sum_j(a_j-b_j)^2`, steps: ['Squared Euclidean distances: A 2, B 1, C 5, D 13, E 2', 'Ranking: B, then A and E (tied), C, D', 'k = 3 votes: two for class 0, one for class 1', 'k = 5 votes: two for class 0, three for class 1'], answer: 'Class 0 for k = 3; class 1 for k = 5', interpretation: 'Manhattan distances are A 2, B 1, C 3, D 5, E 2: the same three nearest points here.' },
  { t: 'code', lang: 'text', code: 'store training data\nfor a query x:\n  compute distance to all n points\n  sort, keep k nearest\n  return majority class (tie: class of the nearest tied neighbour)', caption: 'Training only stores data. This sort-based prediction costs O(nd + n log n).' },
  { t: 'note', kind: 'info', title: 'What the lab implements', text: 'Unweighted voting with squared Euclidean distance, which ranks points like Euclidean distance. It has no Manhattan option, distance weighting or feature scaling, and uses synthetic data. In your own work, fit scaling on training data only.' }] },
 { id:'lab',title:'Interactive Laboratory and Experimental Protocol',kind:'lab',blocks:[
{t:'p',text:T`Use the embedded kNN laboratory to explore how k and the synthetic data geometry affect predictions. The lab exposes k, noise, sample size and random seed, and uses squared Euclidean distance with uniform voting. It does not implement Manhattan distance, distance weighting or feature scaling; use the hand calculations above or extend the code for those comparisons.`},
{t:'h3',text:'Experiments to run'},
{t:'list',ordered:true,items:['Set k=1. Inspect the decision regions and training score. Explain why training performance can be deceptively high.','Increase k gradually. Record where the held-out test score is strongest and where the boundary becomes too smooth.','Using the hand calculation above or your own implementation, compare Euclidean and Manhattan distance on the same query and identify when the predicted class changes.','For a query whose closest neighbour differs from the majority of the selected neighbours, compute the inverse-distance weighted vote by hand and compare it with the lab’s uniform vote.','Increase noise or reduce sample size. Repeat with multiple random seeds and report the variability, not only the best run.','Write down the dataset, seed, split, metric, k, weighting rule and evaluation metric so the experiment is reproducible.']},
{t:'lab'},
{t:'note',kind:'info',title:'How to report a lab result',text:'State whether the data are synthetic or real, distinguish training from validation/test metrics, include the random seed and split, and explain at least one limitation. A single accuracy value without this context is not a reproducible result.'}
]},
{ id:'practice',title:'Worked Problems, Quiz and Further Study',kind:'practice',blocks:[
{t:'example',title:'Classification with k=3',problem:T`The three nearest training observations to a query have labels {red, blue, red}. What does uniform kNN predict, and what local class proportion does it report?`,given:['Three selected labels: red, blue, red.'],formula:T`\hat P(c\mid\mathbf x)=\frac{\#\{i\in N_k:y_i=c\}}{k}`,steps:['Red receives two votes and blue receives one.','The red proportion is 2/3 and the blue proportion is 1/3.'],answer:'Prediction: red; local proportions: red 2/3, blue 1/3.',interpretation:'These proportions are local vote fractions. They should not be assumed calibrated probabilities without an independent calibration assessment.'},
{t:'quiz',items:[
{q:'Why is kNN called a lazy learner?',options:['It never stores data','Most query-specific computation is deferred until prediction','It has no hyperparameters','It only works on small datasets'],correct:1,why:'kNN retains examples and performs neighbour search when a query arrives.'},
{q:'Which quantity is directly controlled by k?',options:['Number of selected neighbours','Number of features','Number of classes','Training-set size'],correct:0,why:'k determines how many training observations contribute to the local prediction.'},
{q:'For points (1,2) and (4,6), what is Euclidean distance?',options:['4','5','7','25'],correct:1,why:'The distance is sqrt(3²+4²)=5.'},
{q:'Why should a scaler be fitted inside each training fold?',options:['To increase k','To avoid information leakage from validation data','To remove all outliers','To guarantee perfect accuracy'],correct:1,why:'Validation observations must not influence preprocessing parameters.'},
{q:'What is a common effect of increasing k?',options:['Lower variance and potentially higher bias','Higher variance and lower bias in all cases','No change to the prediction','It removes the need for validation'],correct:0,why:'A larger neighbourhood averages more observations but may smooth local structure.'},
{q:'What does Hamming distance count?',options:['Squared numerical differences','Coordinate mismatches','Angles between vectors','The largest coordinate difference'],correct:1,why:'Hamming distance counts positions where two categorical or binary vectors differ.'},
{q:'What is the brute-force distance computation cost for one query?',options:['O(1)','O(d)','O(nd)','O(n²d)'],correct:2,why:'The query is compared with n observations across d features.'},
{q:'What do Stone consistency conditions require?',options:['k stays fixed','k/n tends to one','k grows while k/n tends to zero','d must equal one'],correct:2,why:'The neighbourhood size grows, but remains a vanishing fraction of the sample.'}
]},
{t:'exercises',items:[
{level:'basic',q:'Calculate L1, L2 and L∞ distances between (2,−1,3) and (5,3,3).',hint:'The absolute coordinate differences are 3, 4 and 0.',answer:'L1=7; L2=sqrt(9+16)=5; L∞=4.'},
{level:'basic',q:'A query has five nearest labels A, A, B, B, B. Give the uniform kNN prediction and local vote fractions.',answer:'Prediction B; A=2/5 and B=3/5.'},
{level:'intermediate',q:'Three neighbours have labels A, B, B and distances 1, 2, 2. Compare uniform and inverse-squared weighted votes.',answer:'Uniform predicts B (2 votes to 1). Weighted scores: A=1; B=1/4+1/4=1/2, so weighted prediction is A.'},
{level:'intermediate',q:'Explain why fitting standardisation parameters on the complete dataset before cross-validation is leakage.',answer:'The validation folds influence the means and standard deviations used to transform training data. The validation data are no longer independent of the fitted pipeline, making performance estimates optimistic or otherwise biased.'},
{level:'intermediate',q:'For a unit hypercube, calculate ℓ for r=0.1 at d=2 using ℓ=r^(1/d).',answer:'ℓ=sqrt(0.1)≈0.3162.'},
{level:'challenge',q:'Explain the two competing effects behind the kNN bias–variance trade-off as k increases.',hint:'Consider the size of the local averaging neighbourhood.',answer:'A larger k averages more responses, reducing sensitivity to individual noisy observations and typically reducing variance. It also includes more distant observations, which can blur local structure and increase bias.'}
]},
{t:'refs',items:[
'Fix, E. and Hodges, J. L. (1951). Discriminatory Analysis: Nonparametric Discrimination. USAF School of Aviation Medicine, Technical Report 4.',
'Cover, T. M. and Hart, P. E. (1967). Nearest neighbor pattern classification. IEEE Transactions on Information Theory, 13(1), 21–27. https://doi.org/10.1109/TIT.1967.1053964',
'Stone, C. J. (1977). Consistent nonparametric regression. The Annals of Statistics, 5(4), 595–620. https://doi.org/10.1214/aos/1176343886',
'Beyer, K., Goldstein, J., Ramakrishnan, R. and Shaft, U. (1999). When is “nearest neighbor” meaningful? International Conference on Database Theory, 217–235. https://doi.org/10.1007/3-540-49257-7_15',
' scikit-learn User Guide: Nearest Neighbors. https://scikit-learn.org/stable/modules/neighbors.html',
' scikit-learn API: KNeighborsClassifier. https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.KNeighborsClassifier.html',
' scikit-learn API: KNeighborsRegressor. https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.KNeighborsRegressor.html'
]}
]}
]

const content: PlanetContent = {
  id:'knn',
  language:'en',
  title:'k-Nearest Neighbours (kNN)',
  subtitle:'Local learning through distance, neighbourhoods and evidence',
  intro:'A rigorous, experiment-led guide to kNN: its local prediction rule, metric geometry, scaling, computational cost, validation, asymptotic theory, high-dimensional limitations and responsible use. Synthetic laboratory outputs are distinguished from empirical evidence, and the embedded lab should be used to test claims rather than merely watch an animation.',
  chapters
}
export default content
