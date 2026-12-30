# Animation coverage audit

**Registry scope:** 100 planets across 10 galaxies in `src/data/universe.ts`.

**Storyboard status:** 5 of 100 planets have dedicated storyboarded lessons: Gradient Descent, PCA, Neural Networks, k-Nearest Neighbors and Decision Trees. The other 95 planets do not yet have dedicated storyboards. This is not a claim that the remaining planets have no working labs; existing labs and storyboards are tracked separately.

| Galaxy | Storyboarded topics | Remaining scope |
|---|---|---|
| Algorithm Galaxy | k-Nearest Neighbors, PCA, Decision Trees | Naive Bayes, regression, SVM, Random Forests, k-Means and other methods |
| Digital Artifacts Galaxy | None | All 11 artifact planets |
| Mathematical Foundations Galaxy | Gradient Descent | Other mathematical foundations |
| Data Science Galaxy | None | All data-science planets |
| Visualization & Animation Galaxy | Neural Networks | Other visualization topics |
| Simulation & Experimentation Galaxy | None | All simulation topics |
| What-If & Model Comparison Galaxy | None | All comparison and sensitivity topics |
| Applications & Semester Project Galaxy | None | All application topics |
| Python & Scientific Computing Galaxy | None | All programming topics |
| Assessment & Knowledge Galaxy | None | All assessment topics |

## Implemented storyboards

- **Gradient Descent:** loss surface, gradient, parameter update, learning-rate behaviour and convergence.
- **PCA:** data cloud, mean, centring, variance direction, eigenvectors/eigenvalues, rotation and projection.
- **Neural Networks:** 2-2-1 forward pass, activation functions, loss, chain-rule backpropagation, parameter updates and training behaviour.
- **k-Nearest Neighbors:** distance metrics, ranking, neighborhood selection, majority voting, tie-breaking and the effect of k.\n- **Decision Trees:** Gini impurity, candidate thresholds, weighted child impurity, impurity reduction, recursive partitioning and depth-controlled generalisation.

## Remaining work

- 95 registered planets still need topic-specific storyboard or interactive visual experiences.
- All four existing stories still require visual and mobile review.
- Coverage must be audited against the live registry as implementation proceeds.

## Completion criteria

A planet may be marked storyboard-complete only after its topic-specific experience is implemented, mathematically validated, integrated into the correct planet, and reviewed on desktop and mobile. An existing lab alone does not count as a storyboarded lesson.
