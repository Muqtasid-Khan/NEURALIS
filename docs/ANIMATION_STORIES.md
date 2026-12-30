# Animation stories

Each topic gets its own component in `src/components/story/`, with its maths in `src/ml/` under test.
A story is a list of scenes (equation, caption, camera) driven by one progress value. SVG projection, no extra WebGL context.

| Pilot | Status |
|---|---|
| Gradient descent | Implemented; visual and mobile review pending |
| Neural network | Not started |
| PCA | Implemented; visual and mobile review pending |

Verified by tests: gradient (finite differences), first update, convergence at 16 steps, growth for eta > 2/L.
Planet-by-planet coverage is documented in `docs/ANIMATION_COVERAGE.md`. The current patch adds PCA only; this is not complete universe-wide animation coverage.
