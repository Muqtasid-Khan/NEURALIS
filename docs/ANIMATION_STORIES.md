# Animation stories

Each topic has a dedicated component in `src/components/story/`, with topic mathematics separated into `src/ml/` and covered by unit tests where appropriate. Storyboards use SVG/HTML and existing application styling; they do not create an additional WebGL context.

| Topic | Status |
|---|---|
| Gradient Descent | Implemented; visual and mobile review pending |
| PCA | Implemented; visual and mobile review pending |
| Neural Networks and Backpropagation | Implemented; visual and mobile review pending |
| k-Nearest Neighbors | Implemented; visual and mobile review pending |\n| Decision Trees | Implemented; visual and mobile review pending |

## Current coverage

Five of the 100 registered planets have dedicated storyboards. See `docs/ANIMATION_COVERAGE.md` for the galaxy-by-galaxy status and remaining work.

## Mathematical validation

- Gradient Descent: finite-difference gradient checks, first update, convergence and large-step divergence.
- PCA: rotation rigidity and alignment checks.
- Neural Networks: finite-difference checks for all nine parameters across three hidden-layer activations and sigmoid/linear output modes.
- k-Nearest Neighbors: Euclidean and Manhattan ranking, majority vote, deterministic tie-breaking and invalid-input checks.\n- Decision Trees: pure/mixed-node Gini values, weighted child impurity, information gain and invalid split checks.

The storyboards are implemented but should not be considered fully reviewed until desktop and mobile visual checks are completed.
