# Planet animation identity audit

**Base:** `main` at `cc75e1bda02251dedd366f3169fb403dc192ec75`  
**Scope:** all registered planets in the current universe registry.  
**Count correction:** the current registry contains **100 planets across 10 galaxies**, including DactyloVox, FMCG Demand Intelligence & Replenishment, and Predictive Maintenance & Equipment Health.

## Registry coverage

| Galaxy | Registered planets |
|---|---:|
| Algorithm Galaxy | 11 |
| Digital Artifacts Galaxy | 11 |
| Mathematical Foundations Galaxy | 12 |
| Data Science Galaxy | 12 |
| Visualization & Animation Galaxy | 10 |
| Simulation & Experimentation Galaxy | 10 |
| What-If & Model Comparison Galaxy | 10 |
| Applications & Semester Project Galaxy | 8 |
| Python & Scientific Computing Galaxy | 8 |
| Assessment & Knowledge Galaxy | 8 |
| **Total** | **100** |

## Findings from source inspection

- `src/three/planets.tsx` gives each planet a deterministic seeded surface and motion signature (shape, spin axis/rate, wobble, phase, tilt and ring state). This creates numerical uniqueness, but does not by itself guarantee recognizable subject-specific animation.
- The surface renderer currently has 11 reusable physical shader families. Several unrelated topics share the same family; the family is a planetary material treatment, not a complete topic animation.
- `src/three/GalaxyScene.tsx` mounts dedicated, opt-in subject overlays for DactyloVox, FMCG Demand Intelligence and Predictive Maintenance.
- `src/three/DactyloVoxOrbit.tsx` is a bespoke signal-translation composition. Its hands, arcs, nodes and waveform elements establish a strong project-specific direction, although the hand geometry is an abstract silhouette rather than a realistic hand model.
- Face Detection currently receives the generic data-world surface and does not have a dedicated facial-landmark/scan overlay in the galaxy scene.
- The existing visual test checks deterministic uniqueness of generated signatures across all 100 planets. The two new applied-artifact planets also receive dedicated 3D overlays; DactyloVox uses a landmark-rig treatment rather than pictogram hands and decorative orbital rings. It does not test semantic distinction, rendered appearance, frame rate, camera-angle legibility, or browser behaviour.
- The older `docs/FINAL_97_PLANET_AUDIT.md` is a guide/content structural audit, not an animation audit. Its historical count is superseded by the current 100-planet registry.

## Review limitations

This is a source-level audit. It does not claim that all 100 planets have been visually inspected in a running browser, nor that FPS or reduced-motion behaviour has been measured. Those checks must be reported separately after implementation and browser QA.

## Refinement principles

1. Preserve the existing planet surface shaders, geometry and strongest established effects unless a concrete regression or mismatch is found.
2. Keep topic-specific overlays opt-in by planet ID; do not replace them with a universal orbit/particle template.
3. Give each overlay meaningful geometry and motion tied to the planet's concept, with deterministic variation where appropriate.
4. Reuse no heavyweight external assets or new dependencies.
5. Honour the existing reduced-motion flag and current graphics-quality controls.
6. Keep galaxy structure, planet IDs, routes, educational content and navigation unchanged.
