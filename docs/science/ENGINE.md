# Orbital mechanics engine — Mission 02 candidate

Model: `0.1.0-engine.0` · schema 1 · CODATA-2022 / IAU-2012. The approved six plans remain immutable. This module implements LAB-SCI-001 rather than a new research scope.

## Boundaries

- Isolated planar two-body Newtonian point masses, finite A and B; inertial barycentric reconstruction.
- Relative position/velocity integrated in dimensionless units L=r0, V=sqrt(mu/L), tau=L/V; canonical input/output SI.
- Fixed velocity Verlet kick–drift–kick. Step uses the approved heuristic exactly, unchanged from the plan. No Euler fallback, energy repair, gravitational softening, adaptive step, wall-clock input, or renderer feedback.
- Strict decimal/scientific input parsing; no coercion of blanks/NaN/unknown units. Compactness and speed scope checks, positive masses/separation and angular range as approved.
- Close-approach distance 0.01 r0, straight-segment guard before second acceleration, last accepted state and one-step bracket (not impact physics); outer distance 50 r0, cap 5,000,000 accepted steps or normalized time 1000. Terminal reasons distinguish numerical/resource/model limits. Neither cap is physical escape evidence.
- Specific energy and angular momentum monitored in normalized units; warnings and terminal drift thresholds per source specification. Initial category never flips because of round-off/drift.
- Analytic relative conic segments clipped to the model's supported distance interval; viewport clipping and barycentric visual overlays are future renderer responsibilities. Radial trajectories have no analytic conic overlay or regular-conic period.

## Small local interface

```ts
import { preset } from '../src/modules/orbital/model/scenario';
import { createRun, stepRun, snapshot } from '../src/modules/orbital/model/solver';

const run = createRun(preset('circular'));
const next = stepRun(run);
const committed = snapshot(next, 'demo', 1);
```

Module boundaries: `units.ts` (strict parser/conversion), `physics.ts` (normalized dynamics and mathematical topology), `scenario.ts` (validation, scales, fixed initial elements and six synthetic presets), `solver.ts` (fixed steps, guard/caps, immutable run updates, SI snapshots). Carry the run returned by stepRun; a rejected step retains the last accepted finite state. QA-only stepScale and reduced caps never increase the supported production step or limits. The actual step for a refined run is run.delta, not the original default step in scenario.dimensionlessStep. Runtime wall-clock scheduling, worker messages, drafts, UI, responsive design, accessibility and deployment are out of Mission 02.

The separate analytic oracle in tests/scientific/oracle.ts uses circular formulas and a bracketed solution of Kepler's equation for ellipses; it does not import the implementation being checked. The reference constants and numeric thresholds are those fixed in LAB-SCI-001 and LAB-QA-001; see reports under docs/validation for actual measured outcomes.

## Catatan pembelajaran (Indonesia)

Dua benda bergerak terhadap pusat massa bersama. Besaran yang ditampilkan merupakan keadaan numerik dalam model Newtonian ideal, bukan pengukuran astronomi. Radius penanda visual nanti bukan ukuran fisik. Energi yang hampir konstan tidak membuktikan posisi orbit tepat; karena itu pengujian membandingkan lintasan, fase, periode, dan konvergensi secara terpisah. Tidak ada simulasi tumbukan, efek relativistik, atau prediksi untuk navigasi wahana nyata.
