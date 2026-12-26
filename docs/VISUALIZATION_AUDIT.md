# Lab visualization audit (partial)
Base: c6c9fa7. Static code reading only; no browser review. Unlisted columns are not yet checked.

| Lab | What was seen | Verdict |
|---|---|---|
| Customer segmentation (before) | Synthetic; k-means run to completion; static scatter | Insufficiently interactive: process hidden. Upgraded here |
| k-Means | Synthetic blobs; Step / Run to end; shared `Plot` | Repetitive scatter, process partly visible |
| Face detection | Synthetic 24-row schematic; threshold and noise; boxes drawn | Distinctive image, no stepping |
| Student performance | 90 train / 30 test synthetic; linear fit; actual-vs-predicted scatter | Repetitive: no contribution breakdown |

## Not yet reviewed in depth
Built on the shared Plot (first suspects for repetition): Naive Bayes, Linear regression, Logistic regression, Decision tree, PCA, kNN, Random forest.

Unclassified: House price, Spam, Evaluation, Churn, Dimensionality reduction, Face scanner, SVM, 2D plots, 3D surfaces, Animation, Neural network, Acquisition, Bayes' theorem, Dataset repository, Distance, Eigen, Encoding, Exploration, Feature engineering, Gradient descent, Loss, Missing data, Outliers, Preprocessing, Regularization, Representation, Scaling, Scraping, Wrangling.

## Suggested order
1. Decision tree (expandable tree, highlighted path)
2. Student performance (contribution breakdown)
3. PCA (rotatable 3D cloud, projection)
4. Spam (word-level evidence)
5. Face detection (stepped scan and suppression)

## Student performance (third upgrade)
Before: one actual-vs-predicted scatter. After: contribution bars, exact calculation, two-profile what-if, train/test metrics, residual plot.
Verification reported in supplied patch: unit tests; headless Chromium at 360/768/1280 px. Re-run on this branch; real phones, screen reader and full keyboard pass remain unchecked.

## PCA (fourth upgrade)
Before: 2D cloud on the shared `Plot`. After: rotatable 3D cloud, stepped centring/axes/projection/reconstruction, eigenpair tables.
Checked: unit tests; headless Chromium desktop and mobile. Not checked: real phones, pinch gesture, screen reader.
