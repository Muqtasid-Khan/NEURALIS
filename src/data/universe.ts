// Single source of truth for the NEURALIS universe: galaxies, planets, routes, status.
// status: 'planned' = no destination built yet; 'partial' = a working lab exists but not yet at full rubric depth.
export type PlanetStatus = 'planned' | 'partial' | 'complete'
export interface Planet { id: string; title: string; blurb: string; status: PlanetStatus; lab?: string }
export interface Galaxy { id: string; n: number; title: string; short: string; purpose: string; color: string; planets: Planet[] }
const P = (id: string, title: string, blurb: string, lab?: string): Planet => ({ id, title, blurb, status: lab ? 'partial' : 'planned', lab })

export const GALAXIES: Galaxy[] = [
  { id: 'algorithms', n: 1, title: 'Algorithm Galaxy', short: 'Algorithms', color: '#4F9E96',
    purpose: 'The mandatory machine learning algorithms, each with its own learning environment.',
    planets: [
      P('knn', 'k-Nearest Neighbors', 'Classification by a vote of the k closest points.', 'knn'),
      P('naive-bayes', 'Naive Bayes', 'Posterior probabilities from priors and class-conditional densities.', 'naive-bayes'),
      P('linear-regression', 'Linear Regression', 'Least squares, residuals and gradient descent.', 'linear-regression'),
      P('logistic-regression', 'Logistic Regression', 'Sigmoid probabilities and the decision threshold.', 'logistic-regression'),
      P('svm', 'Support Vector Machines', 'Maximum-margin separation, kernels and feature lifting.', 'svm'),
      P('decision-trees', 'Decision Trees', 'Recursive splitting by impurity reduction.', 'decision-tree'),
      P('random-forests', 'Random Forests', 'Bagged trees with random feature subsets.', 'random-forest'),
      P('k-means', 'k-Means Clustering', 'Alternating assignment and centroid updates.', 'kmeans'),
      P('pca', 'Principal Component Analysis', 'Principal axes from the covariance eigenproblem.', 'pca'),
      P('manifold-learning', 'Manifold Learning', 'MDS, Isomap and LLE on the Swiss roll.'),
      P('face-detection', 'Face Detection', 'Sliding windows, features and detection thresholds.', 'face'),
    ] },
  { id: 'artifacts', n: 2, title: 'Digital Artifacts Galaxy', short: 'Artifacts', color: '#C49A5C',
    purpose: 'Working machine learning tools that solve concrete tasks.',
    planets: [
      P('student-performance', 'Student Performance Predictor', 'Predict outcomes from academic features.', 'student'),
      P('customer-segmentation', 'Customer Segmentation Studio', 'Explore customer groups with clustering.', 'segments'),
      P('house-price', 'House Price / Demand Estimator', 'Predict a continuous value with regression.', 'house'),
      P('text-classifier', 'Spam / News Classification Tool', 'Classify text typed by the visitor.', 'text'),
      P('eval-workbench', 'Preprocessing and Model Evaluation Workbench', 'Clean data, compare models, interpret results.', 'evaluation'),
      P('churn', 'Customer Churn Demonstrator', 'Class probabilities and decision thresholds.', 'churn'),
      P('dimred-studio', 'Dimensionality Reduction Studio', 'PCA and manifold views of high-dimensional data.', 'dimred'),
      P('face-demo', 'Face Detection Demonstrator', 'Candidate-window scanning with live scores.', 'facescan'),
      P('dactylovox', 'DactyloVox — Gesture-to-Speech Communication', 'An accessibility-focused two-way communication system using on-device hand tracking, few-shot sign recognition and live speech captions.', 'dactylovox'),
      P('fmcg-demand', 'FMCG Demand Intelligence & Replenishment', 'Forecast food-product demand and convert uncertainty, supplier lead time and inventory position into explainable replenishment decisions.', 'fmcg-demand'),
      P('predictive-maintenance', 'Predictive Maintenance & Equipment Health', 'Estimate equipment failure risk from condition-monitoring signals and plan maintenance before costly downtime.', 'predictive-maintenance'),
    ] },
  { id: 'mathematics', n: 3, title: 'Mathematical Foundations Galaxy', short: 'Mathematics', color: '#8B98D6',
    purpose: 'The mathematics that powers machine learning.',
    planets: [
      P('linear-algebra', 'Linear Algebra', 'Spaces, maps and decompositions.'),
      P('probability', 'Probability Theory', 'Random variables, distributions and expectation.'),
      P('statistics', 'Statistics', 'Estimation, variance and inference.'),
      P('calculus', 'Differential Calculus', 'Derivatives, gradients and Jacobians.'),
      P('optimization', 'Optimization', 'Objectives, constraints and convergence.', 'simplex'),
      P('vectors-matrices', 'Vectors and Matrices', 'Operations, norms and geometry.'),
      P('eigen', 'Eigenvalues and Eigenvectors', 'Invariant directions and spectra.', 'eigen'),
      P('distance', 'Distance and Similarity', 'Metrics that define neighborhoods.', 'distance'),
      P('loss-functions', 'Loss Functions', 'What a model is asked to minimize.', 'loss-functions'),
      P('gradient-descent', 'Gradient Descent', 'Iterative descent on a loss surface.', 'gradient-descent'),
      P('bayes', "Bayes' Theorem", 'Updating beliefs with evidence.', 'bayes'),
      P('regularization', 'Regularization', 'Penalties that control complexity.', 'regularization'),
    ] },
  { id: 'data-science', n: 4, title: 'Data Science Galaxy', short: 'Data Science', color: '#5D9FC4',
    purpose: 'Acquiring, understanding, preparing and representing data.',
    planets: [
      P('acquisition', 'Data Acquisition', 'Where data comes from and how to load it.', 'acquisition'),
      P('scraping', 'Web Scraping', 'Responsible extraction from web pages.', 'scraping'),
      P('representation', 'Data Representation', 'Feature matrices, labels and tensors.', 'representation'),
      P('exploration', 'Data Exploration', 'Summaries, distributions and relationships.', 'exploration'),
      P('wrangling', 'Data Wrangling', 'Reshaping and joining messy tables.', 'wrangling'),
      P('missing-values', 'Missing Values', 'Deletion and imputation strategies.', 'missing-values'),
      P('outliers', 'Outlier Detection', 'Z-scores, IQR and robust methods.', 'outliers'),
      P('feature-engineering', 'Feature Engineering', 'Constructing informative inputs.', 'feature-engineering'),
      P('scaling', 'Feature Scaling', 'Standardization and min-max scaling.', 'scaling'),
      P('encoding', 'Encoding', 'One-hot and ordinal encodings.', 'encoding'),
      P('dataset-repository', 'Dataset Repository', 'Documented datasets with sources and licenses.', 'dataset-repository'),
      P('preprocessing', 'Data Preprocessing', 'A leakage-free preprocessing pipeline.', 'preprocessing'),
    ] },
  { id: 'visualization', n: 5, title: 'Visualization & Animation Galaxy', short: 'Visualization', color: '#C47B93',
    purpose: 'Understanding algorithms through visual experience.',
    planets: [
      P('viz-2d', '2D Visualization Lab', 'Interactive plots of real data.', 'viz2d'),
      P('viz-3d', '3D Visualization Lab', 'Rotatable feature spaces and surfaces.', 'viz3d'),
      P('animation-lab', 'Algorithm Animation Lab', 'Play, pause, step and reset algorithms.', 'animation'),
      P('neural-net', 'Neural Network Visualization', 'Architecture and activations.', 'neural'),
      P('decision-boundary', 'Decision Boundary Explorer', 'Regions learned by classifiers.', 'decision-boundary'),
      P('regression-surface', 'Regression Surface Explorer', 'Fitted planes and residuals.', 'regression-surface'),
      P('clustering-viz', 'Clustering Visualizer', 'Clusters and centroids in 2D and 3D.', 'clustering-viz'),
      P('dimred-viz', 'Dimensionality Reduction Explorer', 'Projections and embeddings.', 'dimred-viz'),
      P('geometry-lab', 'Mathematical Geometry Lab', 'Surfaces, hyperplanes and margins.', 'geometry-lab'),
      P('plot-gallery', 'Scientific Plot Gallery', 'A gallery of computed figures.', 'plot-gallery'),
    ] },
  { id: 'simulation', n: 6, title: 'Simulation & Experimentation Galaxy', short: 'Simulation', color: '#C88363',
    purpose: 'Run experiments and watch behavior change as inputs change.',
    planets: [
      P('training-sim', 'Model Training Simulator', 'Watch loss fall during training.', 'training-sim'),
      P('gd-sim', 'Gradient Descent Simulator', 'Step sizes, paths and divergence.', 'gd-sim'),
      P('classification-sim', 'Classification Simulator', 'Generate data, fit, evaluate.', 'classification-sim'),
      P('regression-sim', 'Regression Simulator', 'Noise, sample size and fit quality.'),
      P('clustering-sim', 'Clustering Simulator', 'Cluster structure versus k.'),
      P('probability-sim', 'Probability Simulator', 'Monte Carlo and the law of large numbers.'),
      P('overfitting-sim', 'Overfitting and Underfitting Simulator', 'Complexity versus generalization.'),
      P('validation-sim', 'Model Validation Simulator', 'Hold-out and cross-validation.'),
      P('hyperparameter-sim', 'Hyperparameter Simulator', 'Search over settings.'),
      P('performance-sim', 'Performance Analysis Simulator', 'Confusion matrices, ROC and PR curves.'),
    ] },
  { id: 'what-if', n: 7, title: 'What-If & Model Comparison Galaxy', short: 'What-If', color: '#9A7CBD',
    purpose: 'Compare models and test alternative assumptions under one protocol.',
    planets: [
      P('playground', 'What-if Playground', 'Change one assumption, compare outcomes.'),
      P('hyperparameter-explorer', 'Hyperparameter Explorer', 'Sweeps with identical splits.'),
      P('model-comparison', 'Model Comparison Workbench', 'Fair comparison across models.'),
      P('learning-rate', 'Learning Rate Experiments', 'Too small, just right, too large.'),
      P('threshold', 'Classification Threshold Explorer', 'Precision-recall trade-offs.'),
      P('scaling-experiments', 'Feature Scaling Experiments', 'Which models need scaling.'),
      P('noise-experiments', 'Dataset Noise Experiments', 'Robustness to label and feature noise.'),
      P('complexity-experiments', 'Model Complexity Experiments', 'Bias-variance in practice.'),
      P('initialization', 'Initialization Experiments', 'Sensitivity to starting points.'),
      P('sensitivity', 'Sensitivity Analysis', 'Which inputs move the output most.'),
    ] },
  { id: 'applications', n: 8, title: 'Applications & Semester Project Galaxy', short: 'Applications', color: '#90A97D',
    purpose: 'Machine learning applied to real problems, ending in a complete project.',
    planets: [
      P('healthcare', 'Healthcare Demonstrations', 'Risk modelling on open clinical data.'),
      P('finance', 'Financial Applications', 'Return and risk modelling.'),
      P('education', 'Education Applications', 'Learning analytics.'),
      P('business', 'Business Intelligence', 'Segmentation and demand.'),
      P('image-recognition', 'Image Recognition', 'Classifying images.'),
      P('face-pipeline', 'Face Detection Pipeline', 'End-to-end detection pipeline.'),
      P('case-studies', 'Real-world ML Case Studies', 'Documented applied cases.'),
      P('semester-project', 'Complete Semester Project', 'Problem to decision, end to end.', 'project'),
    ] },
  { id: 'python', n: 9, title: 'Python & Scientific Computing Galaxy', short: 'Python', color: '#C8A85E',
    purpose: 'Practical programming for machine learning.',
    planets: [
      P('python-basics', 'Python Fundamentals for ML', 'The language features ML code relies on.'),
      P('numpy', 'NumPy', 'Arrays, broadcasting, linear algebra.'),
      P('pandas', 'Pandas', 'Tables, grouping and cleaning.'),
      P('matplotlib', 'Matplotlib', 'Figures for analysis.'),
      P('sklearn', 'Scikit-learn', 'Estimators, pipelines, metrics.'),
      P('model-implementation', 'Model Implementation', 'Algorithms written from scratch.'),
      P('code-examples', 'Code Examples', 'Ten explained examples.'),
      P('python-lab', 'Interactive Python Laboratory', 'Run code in the browser.'),
    ] },
  { id: 'assessment', n: 10, title: 'Assessment & Knowledge Galaxy', short: 'Assessment', color: '#5AA9A2',
    purpose: 'Check understanding and prepare for assessment and viva.',
    planets: [
      P('mcq', 'MCQ Assessment', 'Graded multiple-choice questions.'),
      P('numerical', 'Numerical Exercises', 'Worked calculations with checks.'),
      P('algorithm-questions', 'Algorithm Questions', 'Reasoning about methods.'),
      P('math-challenges', 'Mathematical Challenges', 'Derivations and proofs.'),
      P('quizzes', 'Interactive Quizzes', 'Timed topic quizzes.'),
      P('feedback', 'Instant Feedback', 'Explanations for every answer.'),
      P('viva', 'Viva Preparation', 'Likely questions with model answers.'),
      P('progress', 'Learning Progress', 'Track coverage and scores.'),
    ] },
]

export const GALAXY_COUNT = GALAXIES.length
export const PLANET_COUNT = GALAXIES.reduce((total, galaxy) => total + galaxy.planets.length, 0)

export const galaxyById = (id: string) => GALAXIES.find(g => g.id === id)
export const planetOf = (gid: string, pid: string) => galaxyById(gid)?.planets.find(p => p.id === pid)
export const planetPath = (gid: string, pid: string) => `/galaxy/${gid}/${pid}`

// Deterministic orbital parameters: distinct radius, speed, direction, inclination and size per planet.
export interface Orbit { radius: number; speed: number; incl: number; node: number; phase: number; size: number; hue: number }
export function orbitFor(index: number, total: number): Orbit {
  const f = (k: number) => { const x = Math.sin((index + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) }
  const radius = 2.4 + index * (5.2 / Math.max(total - 1, 1)) + f(1) * 0.3
  const dir = index % 3 === 2 ? -1 : 1
  return { radius, speed: dir * (0.55 / Math.sqrt(radius)) * (0.8 + f(2) * 0.5), incl: (f(3) - 0.5) * 0.7, node: f(4) * Math.PI * 2, phase: f(5) * Math.PI * 2, size: 0.26 + f(6) * 0.26, hue: f(7) }
}
