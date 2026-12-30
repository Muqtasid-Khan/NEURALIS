# Animation stories

Each topic gets its own component in `src/components/story/`, with its maths in `src/ml/` under test.
A story is a list of scenes (equation, caption, camera) driven by one progress value. SVG projection, no extra WebGL context.

| Pilot | Status |
|---|---|
| Gradient descent | Implemented; visual and mobile review pending |
| Neural network and backpropagation | Implemented; visual and mobile review pending |
| PCA | Implemented; visual and mobile review pending |
| k-Nearest Neighbors | Implemented; visual and mobile review pending |

Verified by tests: gradient (finite differences), first update, convergence at 16 steps, growth for eta > 2/L.
Planet-by-planet coverage is documented in `docs/ANIMATION_COVERAGE.md`. The current patch adds PCA only; this is not complete universe-wide animation coverage.

Neural lesson: 2-2-1 network, half squared error, single training example. Sigmoid output, except the learning-rate and training steps (linear output, so divergence is possible). Gradients checked by finite differences for all 9 parameters, 3 activations, both outputs. ReLU slope at 0 is taken as 0.

The kNN lesson uses deterministic two-moons data and tests Euclidean/Manhattan ranking, majority voting and nearest-class tie-breaking.
