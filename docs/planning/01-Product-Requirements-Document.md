# AZWORX LAB — Product Requirements Document (PRD)

**Document:** LAB-PRD-001 · **Revision:** 0.1 · **Date:** 17 December 2026  
**Owner:** Muhammad Fahrul Azwar · **Ecosystem:** AZWORXSCIENCE  
**Status:** Proposed — awaiting founder approval. No implementation authorized.

## 1. Vision and problem

AZWORX LAB is an open-source virtual science laboratory that helps learners investigate physical laws through reproducible, interactive experiments. V1 is the first laboratory module, **Orbital Mechanics**. It is a learning tool, not mission-planning software, an astronomy ephemeris, or a claim of professional-grade prediction.

Many orbit diagrams show a final shape without exposing the relation between separation, velocity, mass, and gravitational acceleration. LAB should let a learner form a hypothesis, change initial conditions, observe the outcome, and compare the result with mathematical theory.

**Positioning:** scientific transparency first; interactive experimentation second; visual polish supports both.

## 2. Target users and jobs

| User | Job to be done |
|---|---|
| Learner, beginning secondary/early university physics | Discover why an object orbits, escapes, or approaches another object. |
| Teacher or independent educator | Reproduce a simple demonstration without login, subscriptions, or a remote compute service. |
| Science/engineering enthusiast | Inspect input values, units, initial orbital elements, numerical residuals, and assumptions. |
| Open-source contributor | Add future laboratory modules without coupling their physics to the orbital UI. |

No claim is made that V1 covers a specific national curriculum.

## 3. Learning outcomes

After an experiment, a learner should be able to explain:
1. Increasing total mass at fixed separation increases circular-orbit and escape speed.
2. Initial velocity direction matters, not just speed.
3. For a fixed pair of masses, the circular-orbit speed falls as separation increases.
4. Bound and unbound trajectories differ in specific orbital energy; a bound orbit need not be circular.
5. Both masses respond to gravitational interaction; a near-stationary massive object is an approximation, not a physical rule.
6. A numerical trail, an ideal analytic orbit, and a real observed astronomical trajectory are different things.

## 4. Scope and priority

### P0 — mandatory V1 release

| ID | Requirement | Acceptance condition |
|---|---|---|
| FR-01 | Interactive planar Newtonian two-body gravity | Both bodies respond; core uses relative motion and reconstructs barycentric positions; validates against Doc 06. |
| FR-02 | Input mass A, mass B, initial separation, relative velocity magnitude, direction | Finite positive masses/separation, allowed velocity and model envelope enforced (Doc 02). Exact numeric values and units are available; invalid values never start a run. |
| FR-03 | Orbit viewport | Show both bodies, barycentre, traversed trails, physical distance scale, and optionally velocity/acceleration vectors. Body marker sizes are explicitly symbolic. |
| FR-04 | Run controls | Start, pause/resume, restart current approved initial conditions, restore defaults, single fixed step while paused, adjustable time multiplier. |
| FR-05 | Presets | Circular, elliptical, near-parabolic, unbound fly-away, equal mass, radial approach. All are idealized; all have reproducible initial conditions. |
| FR-06 | Scientific information | Live separation, relative speed, elapsed simulated time, specific energy; initial eccentricity/orbit category and period where applicable; equation cards with variables/units, assumptions, references. |
| FR-07 | Analytic comparison | Toggle an analytic relative conic projected into body paths about the barycentre; distinguish it from past samples. Disable for radial/degenerate cases. Clip to view; never present prediction as measured output. |
| FR-08 | Protection against invalid regimes | Model-limit or numerical-error stop with reason, last valid state, and restart path; no force evaluation below the exclusion distance. |
| FR-09 | Responsive accessible web app | Desktop, mobile portrait/landscape, keyboard controls, accessible text equivalent for viewport, usable at 320 CSS px, explicit reduced-motion behavior. |
| FR-10 | Themes | Light, dark and follow-system; manual setting survives refresh when storage is available. Both satisfy design contrast targets. |
| FR-11 | No paid services or account | All runtime calculation and visual assets local to browser; no application backend, no external runtime API, no analytics by default. |
| FR-12 | Reproducible experiments | Show applied conditions, algorithm/step/version, and units; copy or download a compact experiment JSON including initial conditions and reproducibility metadata, not full unbounded trail. |
| FR-13 | Experiment guidance | Three short investigations (mass, separation, speed/direction) with prediction prompts and comparison guidance, not gated behind completion. |
| FR-14 | Data and run boundaries | Input edits become draft; Apply starts a fresh paused experiment and clears old trail. Speed/time/display edits do not change physical initial conditions or integration step. |

### P1 — desirable only after P0 is validated
- Installable/offline-after-first-load experience via service worker, with cache/version and update tests.
- Energy/relative speed chart with bounded samples and clear units.
- Re-import validated exported experiment JSON; no arbitrary code or HTML.
- English localization in addition to V1 Bahasa Indonesia.

### Explicit exclusions (V1)
No N-body systems, 3D, relativity, real-time astronomical data, atmospheric drag, thrust, tidal forces, orbital maneuvers, collision/rebound/merger physics, spacecraft navigation, login/cloud sync, multiplayer, paid API, AI assistant, or native mobile app. No use of real planets as live or accurate ephemerides. No separate authoring/admin platform.

## 5. Primary user flow

1. Open LAB / Orbital Mechanics → default circular setup, paused at t=0.
2. Read current conditions and predict result; select a preset or edit inputs.
3. Validate draft → Apply → new initial state paused.
4. Start → observe paths; zoom/pan; toggle vectors/model prediction.
5. Pause → inspect quantities and scientific explanation → step once or resume.
6. Restart current settings to reproduce the experiment; optionally export conditions.
7. Change one independent variable in draft and start a new run; compare manually with the previous recorded observation.

A learner can start the default experiment with one action, but automatic motion on page load is not required and is intentionally avoided.

### Starter investigations

- **Mass:** hold separation; double total mass and keep initial speed unchanged. Predict whether the initial circular state remains circular. Then compare the computed circular speed with the original.
- **Distance:** double initial separation with masses fixed; use the circular speed tool and compare periods from theory.
- **Speed and heading:** use tangential circular speed, then 0.8× circular speed, then 1.1× escape speed, and finally a radial heading. Explain why outcomes differ. Stop at model limits, not simulated impact physics.

## 6. Non-functional requirements

| ID | Proposed target (not measured) |
|---|---|
| NFR-01 Accuracy | Scientific release tests and error thresholds in Doc 06 pass. No frame-rate-dependent integration. |
| NFR-02 Responsiveness | Target 60 FPS desktop and at least 30 FPS on reference mobile under default scene; no UI freeze >200 ms during ordinary interaction. Time acceleration throttles instead of increasing numerical step. |
| NFR-03 Footprint | Initial app assets ≤500 KiB compressed excluding optional cached files; bounded trail history; initial online load serves with no third-party runtime calls. |
| NFR-04 Accessibility | Target WCAG 2.2 AA for applicable controls/text; meaningful keyboard and screen reader alternatives; tests in two themes. |
| NFR-05 Reliability | No NaN/Infinity displayed, finite state checks, explicit recovery, storage/network failure must not break simulation after load. |
| NFR-06 Privacy | No required account or tracking. Store only theme/unit preference locally; experiment data travels only on user's export. |
| NFR-07 Maintainability | Separate numerical core, scenario validation, application orchestration, visualization, and scientific content. |
| NFR-08 Availability | Static deployment, capable of zero paid API use. Hosting plan limitations and internet access for first load are separate; offline install is P1. |
| NFR-09 Transparency | Metadata records constant set, model version, precision, frame, step, and stop reason. Distinguish illustrative inputs from observations. |

## 7. Success and release criteria

- Mandatory FR-01–14 and NFR gates have evidence in the QA matrix; all scientific blocker tests pass.
- 4 of 5 formative testers (proposed, consent-based, no personal data retained) run and modify a preset without assistance and correctly identify one effect of changing speed or mass. This small pilot is formative, not statistical proof.
- Both themes and mobile can complete the core flow.
- Entire application works after initial load without an external scientific API.
- Founder approves V1 scope and release; scientific model limitations remain visible.

## 8. Branding, governance, and open source

Recommended repository slug: **azworx-lab** in the AZWORXSCIENCE organization (availability/registry not verified). Use ecosystem naming, branding and conventions after checking current AZWORXSCIENCE registry and standards; do not invent a new organization or modify an existing science/core repository.

Proposed policy consistent with the previously described AZWORXSCIENCE multi-license direction: Apache-2.0 for original code with verified rights; CC BY 4.0 for original educational text/illustrations where eligible; CC0 only for suitable datasets with verified rights; protect name/logo/brand separately. Third-party materials remain under applicable terms; use original diagrams and cite sources rather than copying them. No license application or asset-rights certification has been performed.

## 9. Decision register (approval needed)

| ID | Proposal |
|---|---|
| D1 | V1 = planar two-body Newtonian lab, finite-mass barycentric model, education-only. |
| D2 | Browser-first static app, TypeScript + React + Vite + Canvas 2D; no backend. |
| D3 | Fixed-step normalized velocity Verlet with documented exclusion radius and accuracy limits. |
| D4 | Indonesian-first, scientific UI terminology, desktop/mobile, light/dark/system. |
| D5 | Six idealized presets and export settings; P1 offline install, charts, import, English. |
| D6 | Proposed license split, repository placement, validation targets and phased roadmap; verify against ecosystem policy before release. |

All proposals are subject to founder review. Approving these documents does not automatically approve public deployment, publishing, or merge; those are later gates in Doc 05.

## 10. Linked specifications

02 Scientific Specification · 03 Technical Architecture · 04 UI/UX Specification · 05 Development Roadmap · 06 Testing and Validation Plan.
