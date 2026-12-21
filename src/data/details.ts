export interface Detail { idea: string; how: string; use: string }
const D = (idea: string, how: string, use: string): Detail => ({ idea, how, use })
export const DETAILS: Record<string, Detail> = {
  knn: D('A new point takes the label most common among its nearest labelled examples.', 'Measure the distance to every training point, keep the k closest and let them vote. A small k follows noise; a large k smooths over real boundaries.', 'Recommendation, pattern recognition and quick baselines.'),
  'naive-bayes': D("Bayes' theorem picks the most probable class for the evidence.", 'Multiply each class prior by the likelihood of every feature, assuming features are independent given the class.', 'Spam filtering and text categorisation.'),
  'linear-regression': D('A straight line, or hyperplane, predicts a continuous quantity.', 'Choose the weights that minimise the sum of squared residuals, directly or by gradient descent.', 'Price, demand and trend estimation.'),
  'logistic-regression': D('A linear score becomes a probability between 0 and 1.', 'Pass the score through the sigmoid, fit by minimising cross-entropy, then apply a decision threshold.', 'Pass or fail, churn and risk scoring.'),
  svm: D('The best separator leaves the widest margin between classes.', 'Only the closest points, the support vectors, fix the boundary. Kernels allow curved boundaries.', 'Text and image classification with many features.'),
  'decision-trees': D('A sequence of simple questions leads to a prediction.', 'At each node, pick the split that most reduces impurity, measured by Gini or entropy. Limit depth to avoid overfitting.', 'Decisions that must be explained.'),
  'random-forests': D('Many varied trees together are steadier than one.', 'Train each tree on a bootstrap sample with random feature subsets, then vote or average.', 'Strong general-purpose prediction on tables.'),
  'k-means': D('Unlabelled points are grouped around k centres.', 'Assign each point to its nearest centre, move each centre to the mean of its points, and repeat until stable.', 'Customer segments and image colour compression.'),
  pca: D('Fewer axes can keep most of the variation in the data.', 'Centre the data, find the eigenvectors of the covariance matrix and project onto the leading ones.', 'Compression, noise reduction and plotting.'),
  'manifold-learning': D('High-dimensional data often lies on a curved, low-dimensional surface.', 'MDS preserves distances, Isomap preserves distances along the surface and LLE preserves local neighbourhoods.', 'Unrolling structures that PCA would flatten.'),
  'face-detection': D('The task is to locate faces in an image, not to identify anyone.', 'Slide a window across positions and scales, score its features and keep detections above a threshold.', 'Camera focus and photo organisation.'),
}
