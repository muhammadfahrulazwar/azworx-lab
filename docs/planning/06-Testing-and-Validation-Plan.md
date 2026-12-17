# AZWORX LAB — Testing and Validation Plan

**Document:** LAB-QA-001 · **Revision:** 0.1 · **Date:** 17 December 2026  
**Status:** Proposed test design; no tests implemented or executed. All thresholds below are proposed release requirements, not measured performance or guarantees.

## 1. Validation principles

Validate numerical correctness separately from appearance. Use analytic reference solutions, independent formulas, convergence studies, invariant residuals, lifecycle tests, and manual review. A plausible animation or small energy residual alone is insufficient. A solved reference is not an empirical astronomy validation; external citations document theory and constants, while the code must supply its own test evidence.

Target: P0 coverage, deterministic same-input execution for equal accepted step counts within tolerance, no unsupported claim of universal precision across all parameter space.

## 2. Oracle and fixture conventions

Scientific source list is Doc 02 R1–R7. Core tests run without browser renderer or worker scheduling. Independent reference formulas are implemented in QA separately, not by calling production diagnostics/integrator to create expected outputs. Fixture files record inputs, expected theoretical results, source/derivation, tolerance, step size, model/constant version and expected terminal behavior.

Use normalized reference length/velocity/time (L=r0, V=√(μ/L), τ=L/V). Let position/velocity errors be ||x_num−x_ref|| and ||w_num−w_ref|| at equal normalized simulation time. Dimensionless error metrics:

- E_err = |ε̂_num−ε̂_initial|;
- H_err = |ĥ_num−ĥ_initial|;
- barycentric center residual normalized by L: ||mA rA+mB rB||/((mA+mB)L);
- total momentum residual normalized by (mA+mB)V.

For bound or near-zero energy, use absolute dimensionless residuals, not relative division by zero. Period error = absolute observed−analytic T difference divided by analytic T. Compare against analytic time using accepted integer step n, not wall time. Record expected tolerance before running test. For series use maximum residual over sampled or all accepted states as specified; never judge only final value.

### Reference fixtures

| Fixture | Initial normalized position | Initial velocity (w_x,w_y) | Independent expectations |
|---|---|---|---|
| F1 Circular | (1,0) | (0,1) | x_ref=(cos s,sin s), w_ref=(−sin s,cos s); radius=1, period=2π, ε̂=−0.5, ĥ=1, e=0. |
| F2 Ellipse | (1,0) | (0,0.8) | ε̂=−0.68, ĥ=0.8, e=0.36, a/L=1/1.36, q/L=0.64/1.36≈0.470588, Q/L=1. Starts at apocentre. |
| F3 Higher eccentricity | (1,0) | (0,√0.4) | e=0.6, a/L=0.625, q/L=0.25, Q/L=1, T/τ=2π(0.625)^(3/2). |
| F4 Near-parabolic | (1,0) | (0,√2) | ε̂≈0, e≈1; no period shown. |
| F5 Hyperbolic | (1,0) | (0,1.1√2) | ε̂=0.21, e=1.42; starts at pericentre followed by outward separation. |
| F6 Equal masses | (1,0) | (0,1) | Barycentric positions/velocities equal-opposite, each radius L/2. |
| F7 Radial fall | (1,0) | (0,0) | ĥ=0, radial category; monotonic inward approach to guard, no collision simulation. |
| F8 Retrograde | (1,0) | (0,−1) | Mirror of F1 about x-axis, h_z sign reversed. |

Use Doc 02 standard illustrative physical pair S for F1–F5/F7/F8 and equal-mass preset for F6, plus different accepted physical scaling in S11. F3 and F8 are QA fixtures, not extra required UI presets.

Ellipse analytic oracle: for F2/F3, eccentric vector points along −x, use pericentre-oriented axes, initial eccentric anomaly E0=π. At time s, M=π+s/(a/L)^(3/2). Solve M=E−e sin E using a separate bracketed root solver; reconstruct position in pericentre frame (â(cos E−e), â√(1−e²) sin E), rotate by π into original axes. Velocity from derivative with dE/ds=(â^(-3/2))/(1−e cos E). Validate oracle itself at t=0 and known pericentre/apocentre; do not derive expectations from the tested engine. Hyperbolic fixture may add independent hyperbolic Kepler reference as enhancement, but mandatory tests include energy/sign/radius and convergence.

## 3. Scientific test matrix (blocking)

Thresholds assume double precision and Doc 02 default fixed-step rule. If thresholds cannot be met, investigate integrator, step rule, domain, reference or expectation and ask for review. Do not silently change acceptance.

| ID | Test | Proposed passing criterion |
|---|---|---|
| S01 | Constants and units | CODATA G central value, fixed AU/c match Doc 02; km/m, km/s/m/s and time conversions; round-trip relative error ≤1e−12 for valid nonzero fixture magnitudes; zero handled exactly. SI dimensions independently reviewed. |
| S02 | Gravity and reconstruction | Acceleration at x=(1,0) is (−1,0); verify magnitude inverse-square at 2× distance, pair force equal/opposite and μ includes both masses. For F1/F6 and mass ratio extremes, barycentric residuals ≤1e−12. |
| S03 | Circular trajectory | F1 across 10 analytic periods, sample at accepted steps; max normalized position error ≤2e−3, velocity error ≤2e−3, max radius error ≤1e−4, E_err≤1e−5, H_err≤1e−9. Observed period from interpolated positive-y crossing of y=0 near x>0 (or unwrapped phase) relative error ≤1e−3. |
| S04 | Elliptical trajectory | F2 & F3 over 10 periods, compare with independent analytic position/velocity oracle at equal time; max position error ≤5e−3, velocity error ≤1e−2, E_err≤1e−4, H_err≤1e−9. Observed q and Q within 0.2% of r0 (absolute normalized error ≤0.002); relative period error ≤0.2%. |
| S05 | Near-parabolic / unbound | F4 ε̂ within UI threshold, no period/NaN; F5 initial category unbound, outward separation reaches ≥10r0 (unless an explicit supported terminal event first, which fails standard fixture), finite values, E_err≤1e−4, H_err≤1e−9 during test segment. No unsupported escape prediction from range alone. |
| S06 | Convergence | For F2/F3 at common smooth time (choose T rounded down to a shared coarse-step multiple; all runs end at same time), test δ, δ/2, δ/4. Nonzero position errors versus analytic oracle decrease; ratios approximately 4 (proposed [3,5] for both successive pairs where above round-off floor). Record error table; investigate if accidental cancellation or saturation. |
| S07 | Direction and angle | F8 mirrors F1 within 1e−10 normalized component error for same fixed-step count when exact fixture vectors used; show signed h. Angle conversion tests with ±90°, 0°, ±180° in UI-generated case, using tolerance for trig. v_c radial heading not labeled circular. |
| S08 | Degenerate and close approach | F7, small angular momentum, and constructed candidate drift segment with both endpoints outside exclusion region but segment crossing it. No force evaluation at/below guard; no invalid step committed; last valid position and one-step time bracket reported; no regular conic/period for radial. |
| S09 | Domain validation | Valid boundary values and invalid blanks, NaN/Infinity, negative/zero masses, bad angle/speed/unit, over-compact pairs, invalid derived scale. Reject before solver; previous state intact. Inject nonfinite/overspeed/large drift to test fail-closed behavior and correct reason. |
| S10 | Resource and outer limits | Verify range boundary, accepted-step cap and time cap (inject small test-only caps rather than wait millions of steps where appropriate); no overshoot of enforced time/step cap, no fake escape/collision, controls recover via reset. |
| S11 | Scaling invariance | Same normalized initial state at physically different valid mass/separation, correct SI scaling, normalized positions/velocities agree ≤1e−10 for same step count. Numerical sweeps over accepted mass ratios, radii, speed ratios {0, 0.4, 0.8, 1, √2, 2, 3}, direction classes, close-to-guard/pericentre, near classification boundaries: all finite or correctly labeled terminals; smooth nonterminal samples converge under refinement. |
| S12 | Long run and reproducibility | F1/F2 run 100 periods where limits permit (both standard fixtures: below 1000τ and 5M steps), E_err≤1e−4, H_err≤1e−9; compare early and late windows for bounded residual. Same input/algorithm/δ and N accepted steps produce same state within 1e−12 normalized components in same environment, no speed/render effects. |

For S11, predefine deterministic pairwise boundary and seeded sample matrix (suggest ≥100 accepted scenarios plus rejected boundary cases), including extreme mass ratio both orderings. For smooth nonterminal cases compare default with refined at common times; require ≤1e−2 normalized position and velocity discrepancy over first min(10τ, supported terminal-free duration), E_err≤1e−3 and H_err≤1e−7. For near-guard terminals compare last accepted and bracket behavior against refined run; precise event time/physical collision prediction not asserted. Any accepted regime failing accuracy must be narrowed or step policy revised with review. Random sweeps do not prove all possible states.

## 4. Product and integration matrix

| ID | Requirement(s) | Proposed acceptance |
|---|---|---|
| P01 | FR-01,02,05,14 | Six presets usable; applying selected values creates exact applied initial state paused. Invalid or cancelled draft never changes currently applied run. Unit switching preserves SI. |
| P02 | FR-04 | Start progresses accepted steps; Pause ack freezes them; Step commits exactly one fixed step when valid; resume continues; restart restores applied initial inputs and t=0, clears trail. Restore defaults distinct. |
| P03 | FR-04,08,14 | Rapid start/pause/reset/apply with delayed/out-of-order worker responses; old run IDs discarded, controls coherent, no post-pause state mutation. Tested worker crash and fallback/error. |
| P04 | FR-04,08 | Compare time multipliers and synthetic frame rates at same N accepted steps (not same wall time) with S12 tolerance. Throttled status accurate; δ unchanged. Hidden tab pauses then explicit resume without catch-up. |
| P05 | FR-03,07 | Both bodies reconstructed and plot coordinates consistent with accepted snapshots and y-axis inversion; scale correct at multiple zooms; solid simulated trail versus dashed analytic prediction; radial overlay unavailable; no invented physical radius. |
| P06 | FR-06,08 | SI quantities and classifications match independent fixtures, equations/units/assumptions/source URLs visible; unavailable period shown not applicable; terminal/guard and time caps explained. |
| P07 | FR-09,10 | 320, 375, 390, 768, 1024, 1280, 1440 px viewport widths; landscape; both themes; 200% zoom; no inaccessible controls, unintended horizontal overflow or clipped critical data. |
| P08 | FR-11 | Load production build with third-party network blocked, then disconnect network after app files ready; all P0 simulation features continue. Inspect requests; zero app runtime remote APIs/trackers. |
| P09 | FR-12 | Export validates version/units/parameters/step metadata and round-trip numeric precision in separate parser; optional final state finite; draft not confused with applied settings. Test clipboard/download denial and storage blocked. P0 does not require import. |
| P10 | FR-13 | Three guided explorations correspond to grounded formulas and actions; no incorrect claims regarding radial/circular/escape. Formative user tasks documented. |
| P11 | FR-09,10 | Keyboard and screen reader flow, zoom/pan buttons, noncolor cues, contrast, reduced motion, status transitions, focus/error handling/manual a11y. Theme persists/fallback if unavailable. |
| P12 | NFR-03,07,09 | Production asset size and versioned manifest; clean architecture/code license audit; model/version/G/δ recorded; bounded sample history; inspect no duplicate physics source in renderer. |

## 5. Browser, device and accessibility matrix

Test current supported Chromium and Firefox on desktop, Safari/WebKit where available, plus real Android Chromium and iOS Safari if available. Browser automation emulation alone does not substitute for real touch/performance verification. Document exact OS, device model/hardware, browser version, DPR and viewport. If an unavailable platform cannot be verified, disclose as a release review exception rather than claim pass.

Automated: unit/scientific suite on every PR, production build + desktop/mobile E2E, axe-core on main and invalid/terminal states, contrast checks from computed tokens. Manual: keyboard-only and screen reader (desktop and mobile where available), touch/multi-touch, font zoom, screen orientation, focus boundaries, theme transitions and interpretation checks. Use W3C WCAG 2.2 guidance referenced in Doc 04; target AA for applicable criteria but do not claim certification from automated scan.

Project touch target ≥44×44 CSS px for primary controls; normal text contrast ≥4.5:1, large text ≥3:1, essential non-text control/status contrast ≥3:1.

## 6. Performance and robustness protocol

Targets are preliminary, measured after approved implementation on declared reference devices (at least one ordinary desktop/laptop and one midrange mobile; select actual available devices and record them before tests).

- B01: default F1 simulation, viewport visible, trail enabled, 1×, measure 60 seconds after warmup. Target median animation FPS ≥60 desktop (or native refresh rate if lower), ≥30 mobile and no UI interaction freeze >200 ms. Record frame-time p50/p95, long tasks, actual time throughput and device conditions.
- B02: same 60 s at 10× and 50×, including F3/radial-style low step; target ≥30 FPS mobile if visible and responsive controls; throttle achieved time rate as necessary, no physics-step relaxation; validate reference state by accepted steps.
- B03: ten-minute active session covering restart after finite caps; bounded trail ≤2048 samples, no unbounded message queue, no monotonic memory growth after warmup/reset beyond expected runtime GC fluctuations. Record traces and peak memory, not universal guarantees.
- B04: production initial transfer ≤500 KiB compressed for required app files, measure actual content coding/asset size; no heavy 3D assets/CDN; record cold-load connection profile.
- B05: repeated resize, rotate, DPR/theme switches, active run reset, CPU throttle and network drop; no stale state, no accidental physics mutation; worker cancellation acknowledged.
- B06: resource limits and security: verify no remote API, external analytics, account, eval/untrusted HTML; dependency/lockfile audit and rights inventory. Document findings and remediation.

## 7. Release evidence, severity, and gates

| Severity | Handling |
|---|---|
| Blocker | Wrong physics or units, false accuracy claim, singular/nonfinite state published, unhandled invalid input/state loss, broken essential accessibility or core flow, unsafe dependency/rights blocker. No release. |
| High | Major responsiveness, compatibility, or repeatability regression; P0 unmet. Fix before release, with explicit owner/scientific review for any genuinely noncritical exception. |
| Medium/low | Cosmetic/documentation issues not affecting interpretation/control; record rationale and owner-approved follow-up. |

Every release validation report records build commit, app/model/schema version, constants and method, machine/browser/device, fixture ID, actual and expected values/tolerance, pass/fail, evidence paths, defects, and reviewer/date. Use machine-readable results plus a human-readable summary. No fictional pass records.

**Required before merging/publishing:** S01–S12 pass, P01–P12 pass for required reference platforms, performance/resource/rights review complete, no blocker/high unresolved on required P0 scope, scientific limitations and source links reviewed, and founder approves. Record explicitly any unavailable non-reference browser or optional formative pilot; do not claim tested. If pilot not run, mark NFR/product success target unassessed and obtain founder review — never fabricate participants/results.

## 8. Current status

- Requirements/design: drafted, pending approval.
- Implementation: NOT STARTED.
- Test suite: NOT IMPLEMENTED.
- Numerical results / performance evidence / accessibility review: NOT EXECUTED.
- Release/deployment: NOT AUTHORIZED.

This document proposes criteria and a process, not validation of any existing simulation.
