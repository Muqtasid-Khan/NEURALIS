# NOESITARA: 100-planet content and visualisation standard

This standard governs the learning data and interactive experiences for all 100 planets in the 10-galaxy catalogue. It is an implementation and review contract, not a claim that all planets are already complete.

## 1. Planet identity and non-overlap

Every planet must have its own learning identity, grounded in its catalogue ID and intended learning outcome. A planet's dossier must state:

- the exact question its subject answers;
- its own concepts, vocabulary, assumptions and mathematical model;
- a worked example with its own inputs and intermediate calculations;
- a practical artifact that fits the planet's purpose;
- a validation protocol and meaningful metrics;
- limitations and failure modes specific to the subject;
- traceable, topic-relevant sources.

Do not copy a neighbouring planet's explanation, formula, worked example, dataset, controls or practical task. Related planets may share prerequisites, mathematical notation or a dataset where justified, but must explain the distinct question they answer and must not duplicate the same learning exercise. Exact-field uniqueness tests are a first-line guard; human subject review is still required to detect semantic overlap.

## 2. Data and numerical correctness

Every numerical example must be reproducible from the values shown. Define units, symbols, assumptions, random seeds and data provenance. Clearly label synthetic demonstrations as synthetic; never describe generated values as measured real-world evidence. Real datasets require a verifiable source, licence/usage note, feature description and split protocol.

Use leakage-safe preprocessing. Fit transformations only on training data or training folds. Report the metric that matches the task; do not use accuracy as a universal score. Distinguish training, validation and held-out test results.

## 3. Reactive 2D visualisations

A parameterised graph must be computed from its current control values. Each control must have a valid range, step and initial value. Changing a control must recompute the underlying series, not merely move a decorative marker or relabel the chart.

A useful experiment should expose:
- named axes, units and a concise interpretation;
- the data points, fitted model, decision boundary, distribution or diagnostic relevant to the planet;
- the parameter values used to generate the current result;
- derived outputs and metrics computed from the same current state;
- reset/reproducible seeds where randomness is involved.

Tests must verify that changing each advertised parameter changes the relevant computed output. Static reference plots must be labelled as such and must not be presented as interactive experiments.

## 4. 3D visualisations

Use 3D when the underlying concept genuinely has three-dimensional geometry or a useful higher-dimensional projection: for example, a regression surface, decision surface, feature-space geometry, clustering, PCA projection or neural-network structure. A 3D scene is not automatically a learning visualisation.

The learner must be able to rotate or inspect the geometry, identify axes and units, and change meaningful parameters where appropriate. The surface, point cloud, boundary or projection must be computed from the selected data and current parameters. Provide a 2D or accessible textual alternative when 3D adds no explanatory value or is unavailable.

## 5. Per-planet completion gate

A planet is not complete merely because its route, title, description, dossier or 3D sphere exists. A complete study guide must pass the language-neutral content audit, include its required chapters, equations, tables, charts, worked examples, quiz and exercises, and embed its associated working lab. A lab must have real calculations, responsive controls, computed outputs and appropriate validation. Until the content and its integration are tested, keep the status partial or pending.

## 6. Implementation sequence

Build and verify the algorithm galaxy first in this order: Linear Regression, Logistic Regression, Decision Trees, k-Means, PCA, then SVM, Random Forests, Manifold Learning and Face Detection. Then complete mathematical and data-science foundations, followed by the remaining artifact, visualisation, simulation, comparison, application, Python and assessment planets.

Reuse tested rendering and experiment infrastructure, not generic educational content. Each planet still needs its own subject-specific data, explanation, examples, metrics and visual behaviour.

## 7. Language and accessibility

English is the default for new guides. Existing Urdu guides remain intact unless an explicit translation task is approved. Controls need readable labels, keyboard access and mobile-friendly layouts. Avoid requiring 3D or colour perception alone to understand a result.
