# Cross-planet duplication audit

## Method and limits
Scanned every lesson's chapter blocks for **exactly identical** blocks over 80 characters (7 found) and for library names. Paraphrased repetition, repeated numbers, similar graphs and conflicting explanations are **not** detected and remain unreviewed.

## Climate response model
Defined in `src/components/planet/climate.ts`, drawn by `WorldSection.tsx`, rendered by `PlanetExperience.tsx` on every planet page. It models the temperature of the planet's scenery. It is not a linear algebra, optimisation or gradient descent application, so no subject-specific explanation is invented for it.

| Item | Canonical planet | Other appearances | Type of repetition | Recommended action |
|---|---|---|---|---|
| Climate response model (WorldSection) | Planet environment section | All planet pages | 7. Same section everywhere; not subject content | Keep; collapse and label it (done) |
| Identical p block | python-basics | numpy, pandas, matplotlib, model-implementation, code-examples, python-lab | 2. Repeated introduction | Keep: short notice needed on each page |
| Identical refs block | customer-segmentation | clustering-viz | Shared bibliography entry | Keep for now; move to a shared reference list |
| Identical refs block | face-demo | face-pipeline | Shared bibliography entry | Keep for now; move to a shared reference list |
| Identical refs block | decision-boundary | regression-surface, training-sim | Shared bibliography entry | Keep for now; move to a shared reference list |
| Identical refs block | classification-sim | performance-sim | Shared bibliography entry | Keep for now; move to a shared reference list |
| Identical refs block | regression-sim | clustering-sim, overfitting-sim, validation-sim, playground, hyperparameter-explorer, model-comparison, scaling-experiments, complexity-experiments, education, mcq, numerical, algorithm-questions, math-challenges, quizzes, feedback, viva, progress | Shared bibliography entry | Keep for now; move to a shared reference list |
| Identical refs block | python-basics | python-lab | Shared bibliography entry | Keep for now; move to a shared reference list |
| scikit-learn mentions | sklearn | knn, naive-bayes, linear-regression, distance, gradient-descent, regularization, representation, missing-values, outliers, feature-engineering, scaling, encoding, preprocessing, semester-project, code-examples | 1. Possible legitimate use (not reviewed) | Keep; add a link to the canonical planet where it is introduced |
| NumPy mentions | numpy | k-means, linear-algebra, probability, statistics, calculus, vectors-matrices, eigen, representation, exploration, missing-values, outliers, feature-engineering, scaling, matplotlib, model-implementation | 1. Possible legitimate use (not reviewed) | Keep; add a link to the canonical planet where it is introduced |
| SciPy mentions | none yet | fmcg-demand, bayes, representation, exploration, predictive-maintenance | 1. Possible legitimate use (not reviewed) | Keep; add a link to the canonical planet where it is introduced |
| pandas mentions | pandas | wrangling, encoding | 1. Possible legitimate use (not reviewed) | Keep; add a link to the canonical planet where it is introduced |
| Matplotlib mentions | matplotlib |  | 1. Possible legitimate use (not reviewed) | Keep; add a link to the canonical planet where it is introduced |
