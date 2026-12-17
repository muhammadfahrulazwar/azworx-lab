# AZWORX LAB — Technical Architecture

**Document:** LAB-ARCH-001 · **Revision:** 0.1 · **Date:** 17 December 2026  
**Status:** Proposed design only — no source code, scaffolding, infrastructure, or repository created.

## 1. Architecture decision

Build a static client-side web app. The application obtains its own bundled assets at initial load, then runs physics, display, controls and scientific content locally. No paid API, database, authentication, remote simulation, external font/CDN at runtime, or server function is required.

| Option | Decision and rationale |
|---|---|
| TypeScript + React + Vite | Proposed; typed boundaries, familiar component architecture, static build. Use maintained compatible versions pinned after approval, not invented version numbers. |
| Canvas 2D | Proposed orbit rendering; efficient for two markers, vectors, grids, analytic curves and bounded trails. DOM controls and data are accessible separately. |
| Web Worker (one) | Proposed solver scheduling off UI thread; local bundled module, no network communication. Pure core also works synchronously in tests; if worker unavailable, bounded main-thread fallback may run with lower throughput. |
| WebGL / Three.js | Not needed for a planar two-body MVP; avoid weight and 3D complexity. |
| Python backend / WASM | Not needed for two-body computations; consider only after evidence of a real need in future domains. |
| State | React state and a small reducer/context or equivalent for app orchestration, no heavy global store by default. |
| Test tools | Vitest (pure core/unit), Playwright (browser flows), axe-core (automated a11y subset); independent analytic tests plus manual review. Versions and compatibility verified in implementation. |
| Deployment | GitHub Pages or other static host; default recommendation GitHub Pages after repo/owner approval. Relative base paths and static URLs; no pricing or hosting-capacity guarantee assumed. |

No internal AZWORXSCIENCE package coupling until its contracts, license and release status are checked. Science model remains pure and could later become interoperable with Core.

## 2. System boundaries and data flow

```text
 User / keyboard / touch
            |
            v
 Accessible UI (inputs, controls, readouts, science)
            |
            v
 Draft validation ---> applied scenario + run identity
            |
            v
 Run controller / time scheduler  <---- command acknowledgements
            |
            v
 Local worker: fixed-step engine + safeguards + diagnostics
            |
            v
 Snapshot + bounded trail samples (run ID, sequence, sim time)
            |
            v
 View model: unit formatting / analytic overlay / camera
            |
            +----------------> Canvas 2D viewport
            +----------------> accessible numeric readouts and export
```

The UI never calculates its own alternative gravity. The canvas never supplies state to the physics engine. Scientific explanation and preset metadata share the same constants/definitions as the solver, while QA reference solutions are independent.

## 3. Proposed repository organization

Conceptual layout for review only — no directories of source code have been created.

```text
azworx-lab/
  docs/
    planning/                 six approved specifications + decision history
    science/                  model derivations, references, limits
    validation/               versioned validation reports and fixtures
  src/
    app/                      lifecycle, theme, module routing
    modules/orbital/
      model/                  pure units, physics, elements, diagnostics
      scenarios/              validation, presets, snapshot/export metadata
      solver/                 worker entry, scheduler, integration protocol
      visualization/          transforms, camera, trail buffer, canvas
      ui/                     input, readouts, controls, content
    shared/                   small reusable UI, theme, utility contracts
  tests/
    unit/
    scientific/
    e2e/
  public/                     original static assets only
  .github/workflows/          proposed CI
  README.md, SECURITY.md, CONTRIBUTING.md, LICENSE*, CITATION.cff
```

Do not create unrelated lab modules, monorepo packages, microservices, or data services in V1. Keep one module registry entry for Orbit; extract abstractions only when a second real module needs them.

## 4. Domain contracts (conceptual schema, not implementation)

| Contract | Required fields and invariants |
|---|---|
| ScenarioDraft | massA, massB, separation, speed, angle, unit preferences, optional preset ID. Mutable only in form. |
| AppliedScenario | Canonical SI massA/B, r0, v0, thetaRad; G/set ID, modelVersion, schemaVersion, derived μ,L,V,τ, δ, guard, validated=true. Immutable for a run. |
| SolverState | Normalized position x/y, relative velocity wx/wy, integer step index, accepted time s=nδ, status; all finite. |
| Snapshot | Run ID, increasing sequence/step index, physical elapsed seconds, barycentric positions/velocities, diagnostics and stop reason if any. Last valid accepted state only. |
| Diagnostics | Initial orbital category, ε̂ and ĥ baseline, current SI separation/relative speed/ε/h, errors, support boundaries, actual time rate; unavailable a/T explicitly null/not applicable, never Infinity. |
| TrailSample | Sim time, both barycentric positions or relative position with immutable reconstruction scale. Ordered, bounded, not a substitute for full scientific output. |
| ExperimentExport | Schema/model/app version, constant set and G, initial SI values, original preset ID if any, algorithm and δ/Δt, frame, cutoff/caps, optional final snapshot metadata and stop reason; no arbitrary user-provided executable content. |

Input parser converts exact selected units to canonical SI, rejects invalid forms and finite/range constraints per Doc 02. A draft does not silently update an applied physical run. Derived presets and speed helpers use the applied or clearly labeled draft inputs, not stale scale values.

For serialization use sufficient decimal precision for double round-trip. Include a stable unit convention and versioned schema; export is not a promise of byte-identical cross-platform floating-point trajectories. Schema validation, compatibility policy, and import are separate P1 work.

## 5. Run lifecycle and protocol

| State | Valid actions and transition |
|---|---|
| Ready | Start → Running; Step → Paused or Terminal; edit/apply valid parameters → fresh Ready; invalid draft remains draft, applied state unchanged. |
| Running | Pause → Paused after acknowledgement; Restart → Ready; rate and view controls remain enabled; parameter edits become draft only. |
| Paused | Resume → Running; Step exactly one accepted step or terminal event; Restart/Apply → Ready. |
| Terminal | No resume or step; user can inspect/export, restart, or apply changed inputs. |

A valid Apply while running explicitly announces that it will terminate the old run; after confirmation, replace it with a fresh paused run. Cancel keeps old run and draft. Restart uses applied settings, not an unapplied draft. Restore defaults explicitly resets inputs. A reset or apply increments run identity and invalidates pending messages; late worker results with stale run ID are ignored. Every command has sequence and acknowledgement as appropriate; disabled/busy controls prevent conflicting commands, and timeout leads to recoverable terminal error.

Commands: initialize scenario, start, pause, restart via new run ID, single step, update time multiplier, terminate. Responses: acknowledgement, snapshots, samples, terminal reason, recoverable worker error. Snapshot ordering is monotonic; no post-acknowledgement physical progress while paused. Theme/resize/camera controls are presentation only.

## 6. Numerical execution and scheduling

- Solver uses Doc 02's relative normalized velocity Verlet, fixed δ throughout one run. Reconstruct barycentric coordinates and SI readouts independently of screen scale.
- Wall clock monotonic elapsed time creates requested simulated-time budget. Baseline 1× = τ/2 simulated seconds per real second; multipliers 0.25, 0.5, 1, 2, 5, 10, 25, 50. Retain only fractional-step time remainder; cap catch-up work at bounded batch size (proposed max 512 substeps per pump, yield at most 8 ms measured wall time, snapshots ≤30 Hz). If target cannot be met, discard excess wall-time demand, retain the physical state, and show actual achieved rate/throttling. Never increase δ or skip physical steps.
- Simulation time is nδτ, independent of requestAnimationFrame. The worker and renderer are decoupled; UI uses latest complete snapshot and may interpolate visual marker positions only between accepted samples. Scientific readouts use committed state, not interpolation.
- When document becomes hidden, pause explicitly and resume only on user action; no tab-background catch-up. Reduce update frequency under load; time caps and guards always apply.
- Check state at every substep; event check before evaluating force at a candidate crossing exclusion radius. Terminal events defined in Doc 02. Do not hide drift via clamping/coercion.
- Bounded ring buffer: up to 2,048 trajectory samples total (one sample represents both bodies), capture at fixed intervals of simulated steps (example every ceil(0.01/δ) steps, at least initial/final samples). May decimate or drop oldest samples for rendering; disclose that trail is recent and sampled. Sample count, not run duration, bounds memory. Analytic overlay computed from initial elements on demand, ≤2,048 finite clipped points per conic, not an infinite polyline.
- Canvas resize updates device-pixel-ratio transform (cap DPR at 2 for budget), not physics; redraw on snapshots or interaction. Scientific scale bar derived from linear screen transform; body markers have minimum readable radius but no physical size claim.

## 7. Interaction, accessibility and presentation

Use native form elements where practical and accessible components for dialogs/toolbar. Focus never moves unexpectedly while simulation updates. Numeric readouts published to DOM at a reasonable rate; live status announcements only on state/validation transitions, not every frame. Canvas has text description and equivalent applied input/status/output; keyboard zoom/pan/fit actions have buttons and no gesture-only dependency. Theme uses design tokens and local preference with graceful fallback. Scientific equations rendered using bundled lightweight renderer or accessible HTML/math presentation; no third-party math CDN.

## 8. Persistence, deployment and security

Only theme and unit preferences persisted locally (storage unavailable → in-memory defaults). No remote data collection required. Export uses local file generation or copy, requires user action; handle denied clipboard and offer local save instead. No hidden eval, remote script imports, HTML injection, cookies, credential collection, or URL-query custom code.

Use dependency lockfile, license/provenance inventory, dependency audits, strict static header/config checks where host supports them, sanitized preset/content strings and versioned export format. On static hosting where custom headers aren't available, document that deployment limitation and apply equivalent supported controls; no false guarantees. P0 allows no external runtime requests beyond same-origin app files. Offline-after-first-load is not implied; a versioned service worker requires its own lifecycle tests in P1.

Build pipeline: lint → type check → unit/scientific tests → production build → E2E/accessibility smoke → artifact + manifest. No deployment or branch merge until release gate; publish static artifacts only after owner authorizes. Verify deployed paths and direct entry page under repository base path.

## 9. Failure mode matrix

| Failure | Expected behavior |
|---|---|
| Invalid scientific inputs | Field-level reason; disable Apply; prior applied state intact. |
| Close approach or reach boundary | Terminal with last valid state, simulation time, exact reason, restart. |
| Nonfinite/large residual/speed limit | Reject invalid candidate or terminate using last finite committed state; report model/numerical warning, not physical diagnosis. |
| Performance cannot meet time multiplier | Honest actual rate, lower throughput, unchanged integrator and trajectory. |
| Worker unavailable or crashes | Bounded fallback if supported; otherwise stop and offer restart. Never continue with guessed or stale values. |
| Storage blocked | Default theme/units, physics unaffected. |
| Network lost after app assets ready | Existing run continues locally. |
| Exports unavailable | Display accessible error; allow retry/copy when available; no state loss. |

## 10. Traceability

Science contracts: Doc 02. Functional scope and NFRs: Doc 01. UI states: Doc 04. Gate and sequencing: Doc 05. Evidence and test thresholds: Doc 06. All performance limits are initial design targets, not benchmark results.
