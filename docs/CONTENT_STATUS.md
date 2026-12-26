# NOESITARA content ledger

Generated from the current 97-planet catalogue and English-only content registry. "Partial" means an English guide is registered but has not passed the full academic completion review. Structural audit results do not certify mathematical correctness or reference quality.

- Planets: 97
- Registered English guides: 59
- Guides marked complete: 0
- Batch 4 added k-Means, PCA and Manifold Learning (theory only, no lab).
- Batch 5 added Linear Algebra, Probability Theory and Statistics (no labs). No guide is academically verified; 84 planets had no guide at that point.
- Batch 6 added Differential Calculus, Optimization and Vectors and Matrices (no labs). No guide is academically verified; 81 planets have no guide.
- Batch 7 added Eigenvalues and Eigenvectors, Distance and Similarity, Loss Functions, Gradient Descent, Bayes' Theorem and Regularization, each with an interactive lab and a shared numerical core (`src/ml/foundations.ts`, `src/ml/qtable.ts`) covered by `src/ml/batch7.test.ts`. No guide is academically verified; 75 planets had no guide at that point.
- Batch 8a added Data Acquisition, Web Scraping, Data Representation and Data Exploration, each with an interactive lab and a shared numerical core (`src/ml/datasci.ts`) covered by `src/ml/batch8a.test.ts`. Audit counts: acquisition eq 8 / tables 6 / charts 4 / examples 8 / quiz 8 / exercises 6 / code 3 / words 5380; scraping 9 / 9 / 3 / 6 / 8 / 6 / 3 / 5263; representation 14 / 7 / 4 / 8 / 8 / 6 / 1 / 5446; exploration 11 / 6 / 7 / 8 / 8 / 6 / 1 / 5506. No guide is academically verified; 71 planets have no guide.
- Batch 8b added Data Wrangling, Missing Values, Outlier Detection and Feature Engineering, each with an interactive lab and a shared numerical core (`src/ml/dataprep.ts`) covered by `src/ml/batch8b.test.ts` (27 tests). Audit counts: wrangling eq 9 / tables 8 / charts 3 / examples 4 / quiz 10 / exercises 6 / code 2 / words 5812; missing-values 15 / 9 / 5 / 7 / 10 / 6 / 1 / 6460; outliers 14 / 8 / 5 / 8 / 10 / 6 / 1 / 7274; feature-engineering 14 / 12 / 5 / 8 / 10 / 6 / 1 / 7184. No guide is academically verified; 67 planets had no guide at that point.
- Batch 8c added Feature Scaling, Encoding, Dataset Repository and Data Preprocessing, each with an interactive lab and a shared numerical core (`src/ml/prep.ts`) covered by `src/ml/batch8c.test.ts` (31 tests). Audit counts: scaling eq 11 / tables 7 / charts 3 / examples 4 / quiz 10 / exercises 6 / code 1 / words 5592; encoding 12 / 11 / 3 / 4 / 11 / 7 / 1 / 6748; dataset-repository 8 / 9 / 3 / 4 / 10 / 6 / 1 / 6134; preprocessing 8 / 10 / 3 / 4 / 10 / 6 / 2 / 6308. No guide is academically verified; 63 planets have no guide.
- Guides awaiting academic review: 59
- Batch 1 is rows 1–45; batch 2 is rows 46–97.

| # | Planet | ID | Status | Audit | English | Validation notes |
|---|---|---|---|---|---|---|
| 1 | k-Nearest Neighbors | `knn` | Partial | Structural checks pass | Yes | English guide registered; academic correctness, code and references still require review |
| 2 | Naive Bayes | `naive-bayes` | Partial | Structural checks pass | Yes | English guide registered; academic correctness, code and references still require review |
| 3 | Linear Regression | `linear-regression` | Partial | Structural checks pending | Yes | English guide registered with a lab block; mathematical and reference review pending |
| 4 | Logistic Regression | `logistic-regression` | Partial | Structural checks pending | Yes | English guide registered with lab; academic review pending |
| 5 | Support Vector Machines | `svm` | Partial | Structural checks pending | Yes | English guide registered with lab; academic review pending |
| 6 | Decision Trees | `decision-trees` | Partial | Structural checks pending | Yes | English guide registered with lab; academic review pending |
| 7 | Random Forests | `random-forests` | Partial | Structural checks pending | Yes | English guide registered with lab; academic review pending |
| 8 | k-Means Clustering | `k-means` | Partial | Structural checks pending | Yes | English guide registered with lab; academic review pending |
| 9 | Principal Component Analysis | `pca` | Partial | Structural checks pending | Yes | English guide registered with lab; academic review pending |
| 10 | Manifold Learning | `manifold-learning` | Partial | Structural checks pending | Yes | English guide registered (theory only, no lab); academic review pending |
| 11 | Face Detection | `face-detection` | Partial | Structural checks pass | Yes | Concise English guide with demonstration lab; academic review pending |
| 12 | Student Performance Predictor | `student-performance` | Partial | Structural checks pass | Yes | Concise English guide with demonstration lab; academic review pending |
| 13 | Customer Segmentation Studio | `customer-segmentation` | Partial | Structural checks pass | Yes | Concise English guide with demonstration lab; academic review pending |
| 14 | House Price / Demand Estimator | `house-price` | Partial | Structural checks pass | Yes | Concise English guide with demonstration lab; academic review pending |
| 15 | Spam / News Classification Tool | `text-classifier` | Partial | Structural checks pass | Yes | Concise English guide with demonstration lab; academic review pending |
| 16 | Preprocessing and Model Evaluation Workbench | `eval-workbench` | Partial | Structural checks pass | Yes | Concise English guide with demonstration lab; academic review pending |
| 17 | Customer Churn Demonstrator | `churn` | Partial | Structural checks pass | Yes | Concise English guide with demonstration lab; academic review pending |
| 18 | Dimensionality Reduction Studio | `dimred-studio` | Partial | Structural checks pass | Yes | Concise English guide with demonstration lab; academic review pending |
| 19 | Face Detection Demonstrator | `face-demo` | Partial | Structural checks pass | Yes | Concise English guide with demonstration lab; academic review pending |
| 20 | Linear Algebra | `linear-algebra` | Partial | Structural checks pass | Yes | English guide registered (no lab); academic review pending |
| 21 | Probability Theory | `probability` | Partial | Structural checks pass | Yes | English guide registered (no lab); academic review pending |
| 22 | Statistics | `statistics` | Partial | Structural checks pass | Yes | English guide registered (no lab); academic review pending |
| 23 | Differential Calculus | `calculus` | Partial | Structural checks pass | Yes | English guide registered (no lab); academic review pending |
| 24 | Optimization | `optimization` | Partial | Structural checks pass | Yes | English guide registered (no lab); academic review pending |
| 25 | Vectors and Matrices | `vectors-matrices` | Partial | Structural checks pass | Yes | English guide registered (no lab); academic review pending |
| 26 | Eigenvalues and Eigenvectors | `eigen` | Partial | Structural checks pass | Yes | English guide with interactive lab (2D ellipse/unit-circle visual, power-iteration trace); numeric core in `foundations.ts` tested by `batch7.test.ts`; academic review pending |
| 27 | Distance and Similarity | `distance` | Partial | Structural checks pass | Yes | English guide with interactive lab (draggable points, unit balls, p-sweep, standardisation table); numeric core tested by `batch7.test.ts`; academic review pending |
| 28 | Loss Functions | `loss-functions` | Partial | Structural checks pass | Yes | English guide with interactive lab (loss curves, residuals, gradient-descent trace); numeric core tested by `batch7.test.ts`; academic review pending |
| 29 | Gradient Descent | `gradient-descent` | Partial | Structural checks pass | Yes | English guide with interactive lab (contour plot, GD/momentum/Newton, optimal-step tools); worked quadratic verified by `batch7.test.ts`; academic review pending |
| 30 | Bayes' Theorem | `bayes` | Partial | Structural checks pass | Yes | English guide with interactive lab (prevalence/sensitivity/FPR, sequential stream, Working-Hotelling band computed from `foundations.ts`); numeric core tested by `batch7.test.ts`; academic review pending |
| 31 | Regularization | `regularization` | Partial | Structural checks pass | Yes | English guide with interactive lab (ridge vs forward-stagewise cubic fit, coefficient paths); forward-stagewise and spectral helpers tested by `batch7.test.ts`; academic review pending |
| 32 | Data Acquisition | `acquisition` | Partial | Structural checks pass | Yes | English guide with interactive lab (CSV parser/cleaner, missingness and funnel bars, storage and download model); synthetic seeded sensor export `SENSOR_CSV`; numeric core in `src/ml/datasci.ts` tested by `src/ml/batch8a.test.ts`; academic review pending |
| 33 | Web Scraping | `scraping` | Partial | Structural checks pass | Yes | English guide with interactive lab (robots.txt rule evaluation, HTML extractor, crawl-time curve, backoff bars); synthetic catalogue `CATALOGUE_HTML`; numeric core tested by `src/ml/batch8a.test.ts`; academic review pending |
| 34 | Data Representation | `representation` | Partial | Structural checks pass | Yes | English guide with interactive lab (one-hot/dummy/ordinal matrix, standardisation, CSR sparse view, tensor strides/memory, broadcasting); numeric core tested by `src/ml/batch8a.test.ts`; academic review pending |
| 35 | Data Exploration | `exploration` | Partial | Structural checks pass | Yes | English guide with interactive lab (Anscombe quartet, Pearson/Spearman/Kendall, histogram and KDE, outlier presets); Anscombe values from the 1973 paper, synthetic log-normal seeded sample; numeric core tested by `src/ml/batch8a.test.ts`; academic review pending |
| 36 | Data Wrangling | `wrangling` | Partial | Structural checks pass | Yes | English guide with interactive lab (wide/long reshape, cast aggregation, six join types on `ORDERS` x `CUSTOMERS`, group-by with derived revenue); synthetic tables `STORE_WIDE`, `ORDERS`, `CUSTOMERS`; numeric core in `src/ml/dataprep.ts` tested by `src/ml/batch8b.test.ts`; academic review pending |
| 37 | Missing Values | `missing-values` | Partial | Structural checks pass | Yes | English guide with interactive lab (MCAR/MAR/MNAR mechanisms, complete-case, mean/median/regression/kNN/EM imputation, bias and RMSE bars, completed scatter); synthetic survey from `syntheticSurvey` (seed 7); numeric core tested by `src/ml/batch8b.test.ts`; academic review pending |
| 38 | Outlier Detection | `outliers` | Partial | Structural checks pass | Yes | English guide with interactive lab (z-score, modified z, Tukey fences, Grubbs, Mahalanobis with chi-square quantile, LOF, isolation forest, leverage and Cook distance; masking and leverage presets); seeded normal clouds and a ten-value univariate example; numeric core tested by `src/ml/batch8b.test.ts`; academic review pending |
| 39 | Feature Engineering | `feature-engineering` | Partial | Structural checks pass | Yes | English guide with interactive lab (Box-Cox/Yeo-Johnson with profile likelihood, polynomial degree with 5-fold CV, target encoding with smoothing and leave-one-out, hashing, mutual information/chi-square, equal-width vs quantile binning); synthetic house table `syntheticHouses(120, 5)` and seeded log-normal sample; numeric core tested by `src/ml/batch8b.test.ts`; academic review pending |
| 40 | Feature Scaling | `scaling` | Partial | Structural checks pass | Yes | English guide with interactive lab (four column scalers compared on the ten-row customer table, transformed values next to raw, nearest-neighbour ranking before/after, Gram condition number and gradient-descent loss raw vs standardised); synthetic `SCALING_TABLE`; numeric core in `src/ml/prep.ts` tested by `src/ml/batch8c.test.ts`; academic review pending |
| 41 | Encoding | `encoding` | Partial | Structural checks pass | Yes | English guide with interactive lab (one-hot/dummy/ordinal/count/binary/hashing encodings of the sixteen-row subscriber table, encoded values next to raw, matrix rank and storage statistics, collisions by bucket count); synthetic `ENCODING_TABLE`; numeric core tested by `src/ml/batch8c.test.ts`; academic review pending |
| 42 | Dataset Repository | `dataset-repository` | Partial | Structural checks pass | Yes | English guide with interactive lab (seven synthetic dataset cards scored against a stated requirement: weighted suitability, hard failures vs warnings, provenance checks, ranking under default/strict/lenient profiles); synthetic `DATASET_CARDS`; numeric core tested by `src/ml/batch8c.test.ts`; academic review pending |
| 43 | Data Preprocessing | `preprocessing` | Partial | Structural checks pass | Yes | English guide with interactive lab (train/test and stratified splits, missingness injection, mean/median imputer, impute-then-scale pipeline fitted on training rows only, row-by-row transformation trace, leakage experiments for feature selection, target encoding, scaling, imputation and the full pipeline); synthetic house table `syntheticHouses(120, 5)`, `syntheticNoiseRegression`, `syntheticHighCardinality`; numeric core tested by `src/ml/batch8c.test.ts`; academic review pending |
| 44 | 2D Visualization Lab | `viz-2d` | Partial | Structural checks pass | Yes | Concise English guide with lab; academic review pending |
| 45 | 3D Visualization Lab | `viz-3d` | Partial | Structural checks pass | Yes | Concise English guide with lab; academic review pending |
| 46 | Algorithm Animation Lab | `animation-lab` | Partial | Structural checks pass | Yes | Concise English guide with lab; academic review pending |
| 47 | Neural Network Visualization | `neural-net` | Partial | Structural checks pass | Yes | Concise English guide with lab; academic review pending |
| 48 | Decision Boundary Explorer | `decision-boundary` | Partial | Structural checks pass | Yes | Concise English guide with lazy-loaded synthetic lab; academic review pending |
| 49 | Regression Surface Explorer | `regression-surface` | Partial | Structural checks pass | Yes | Concise English guide with lazy-loaded synthetic lab; academic review pending |
| 50 | Clustering Visualizer | `clustering-viz` | Partial | Structural checks pass | Yes | Concise English guide with lazy-loaded synthetic lab; academic review pending |
| 51 | Dimensionality Reduction Explorer | `dimred-viz` | Partial | Structural checks pass | Yes | Concise English guide with lazy-loaded synthetic lab; academic review pending |
| 52 | Mathematical Geometry Lab | `geometry-lab` | Partial | Structural checks pass | Yes | Concise English guide with lazy-loaded synthetic lab; academic review pending |
| 53 | Scientific Plot Gallery | `plot-gallery` | Partial | Structural checks pass | Yes | Concise English guide with lazy-loaded synthetic lab; academic review pending |
| 54 | Model Training Simulator | `training-sim` | Partial | Structural checks pass | Yes | Concise English guide with lazy-loaded synthetic lab; academic review pending |
| 55 | Gradient Descent Simulator | `gd-sim` | Partial | Structural checks pass | Yes | Concise English guide with lazy-loaded synthetic lab; academic review pending |
| 56 | Classification Simulator | `classification-sim` | Partial | Structural checks pass | Yes | Concise English guide with lazy-loaded synthetic lab; academic review pending |
| 57 | Regression Simulator | `regression-sim` | Pending | Not run: no guide | No |  |
| 58 | Clustering Simulator | `clustering-sim` | Pending | Not run: no guide | No |  |
| 59 | Probability Simulator | `probability-sim` | Pending | Not run: no guide | No |  |
| 60 | Overfitting and Underfitting Simulator | `overfitting-sim` | Pending | Not run: no guide | No |  |
| 61 | Model Validation Simulator | `validation-sim` | Pending | Not run: no guide | No |  |
| 62 | Hyperparameter Simulator | `hyperparameter-sim` | Pending | Not run: no guide | No |  |
| 63 | Performance Analysis Simulator | `performance-sim` | Pending | Not run: no guide | No |  |
| 64 | What-if Playground | `playground` | Pending | Not run: no guide | No |  |
| 65 | Hyperparameter Explorer | `hyperparameter-explorer` | Pending | Not run: no guide | No |  |
| 66 | Model Comparison Workbench | `model-comparison` | Pending | Not run: no guide | No |  |
| 67 | Learning Rate Experiments | `learning-rate` | Pending | Not run: no guide | No |  |
| 68 | Classification Threshold Explorer | `threshold` | Pending | Not run: no guide | No |  |
| 69 | Feature Scaling Experiments | `scaling-experiments` | Pending | Not run: no guide | No |  |
| 70 | Dataset Noise Experiments | `noise-experiments` | Pending | Not run: no guide | No |  |
| 71 | Model Complexity Experiments | `complexity-experiments` | Pending | Not run: no guide | No |  |
| 72 | Initialization Experiments | `initialization` | Pending | Not run: no guide | No |  |
| 73 | Sensitivity Analysis | `sensitivity` | Pending | Not run: no guide | No |  |
| 74 | Healthcare Demonstrations | `healthcare` | Pending | Not run: no guide | No |  |
| 75 | Financial Applications | `finance` | Pending | Not run: no guide | No |  |
| 76 | Education Applications | `education` | Pending | Not run: no guide | No |  |
| 77 | Business Intelligence | `business` | Pending | Not run: no guide | No |  |
| 78 | Image Recognition | `image-recognition` | Pending | Not run: no guide | No |  |
| 79 | Face Detection Pipeline | `face-pipeline` | Partial | Structural checks pass | No | Concise English guide; academic review pending |
| 80 | Real-world ML Case Studies | `case-studies` | Pending | Not run: no guide | No |  |
| 81 | Complete Semester Project | `semester-project` | Partial | Structural checks pass | Yes | Concise English guide; academic review pending |
| 82 | Python Fundamentals for ML | `python-basics` | Pending | Not run: no guide | No |  |
| 83 | NumPy | `numpy` | Pending | Not run: no guide | No |  |
| 84 | Pandas | `pandas` | Pending | Not run: no guide | No |  |
| 85 | Matplotlib | `matplotlib` | Pending | Not run: no guide | No |  |
| 86 | Scikit-learn | `sklearn` | Partial | Structural checks pass | No | Concise English guide; academic review pending |
| 87 | Model Implementation | `model-implementation` | Pending | Not run: no guide | No |  |
| 88 | Code Examples | `code-examples` | Pending | Not run: no guide | No |  |
| 89 | Interactive Python Laboratory | `python-lab` | Pending | Not run: no guide | No |  |
| 90 | MCQ Assessment | `mcq` | Pending | Not run: no guide | No |  |
| 91 | Numerical Exercises | `numerical` | Pending | Not run: no guide | No |  |
| 92 | Algorithm Questions | `algorithm-questions` | Pending | Not run: no guide | No |  |
| 93 | Mathematical Challenges | `math-challenges` | Pending | Not run: no guide | No |  |
| 94 | Interactive Quizzes | `quizzes` | Pending | Not run: no guide | No |  |
| 95 | Instant Feedback | `feedback` | Pending | Not run: no guide | No |  |
| 96 | Viva Preparation | `viva` | Pending | Not run: no guide | No |  |
| 97 | Learning Progress | `progress` | Pending | Not run: no guide | No |  |
