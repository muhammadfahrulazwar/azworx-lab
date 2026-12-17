# Mission 02 — Scientific Engine validation report

Date: 2026-12-17 (Asia/Jakarta). Status: **local numerical candidate PASS, S01–S12**. App package baseline 0.1.0-foundation.0; model 0.1.0-engine.0, schema 1, CODATA-2022/IAU-2012. Environment: Linux x86_64, Node 24.24.0, npm 11.21.3, Vitest 5.1.2. Owner-approved independent placement and M2 scope. Foundation base commit: 350fd194d5a816bb8f772bd5e697317e66884522. Exact candidate inputs/code identified by [source manifest](mission-02-source-sha256.json) and the reviewed PR head; this report does not invent a future commit SHA.

## Engineering checks

- Final corrected `npm run check`: lint PASS; strict TypeScript PASS; 17/17 tests (5 foundation + 12 scientific groups) PASS; Vite build PASS (68469 bytes gzip for scaffold only; not the future full UI).
- Verbose `npm run test:scientific`: 12/12 PASS; raw output includes all actual metrics and 104 named/numbered S11 case rows.
- `npm audit --json`: 0 reported vulnerabilities at execution. No added dependencies. No public application deployment.
- Original planning files: 7/7 exact preserved hashes. Initial run failure retained, not concealed.

## Scientific results and fixed acceptance

All positional/velocity/energy/angular errors below are **normalized absolute quantities**, not percentages except relative period error. No numerical tolerance was widened. See [machine-readable measurements](mission-02-metrics.json) for per-fixture values, seed, deltas and all sweep cases.

| ID | Measured result | Initial acceptance criterion | Status |
| --- | --- | --- | --- |
| S01 | max round-trip relative 2.06795e-16, constants exact | ≤1e−12, zero exact, SI scale identity | PASS |
| S02 | max barycentre 9.8695e-22; momentum 5.90078e-22; force relative 2.34855e-16 | ≤1e−12; inverse-square and μ both masses | PASS |
| S03 | 10 periods; position 0.000320989; velocity 0.000319572; energy 2.91079e-11; h 6.88338e-15; period relative 5.08622e-06 | x≤2e−3, w≤2e−3, radius≤1e−4, energy≤1e−5, h≤1e−9, T≤1e−3 | PASS |
| S04 | e=.36/.6; max position 9.31641e-05; velocity 0.000132696; energy 5.59683e-06; period relative 3.16524e-06 | x≤5e−3, w≤1e−2, energy≤1e−4, h≤1e−9, q/Q≤.002, T≤.002 | PASS |
| S05 | near ε̂=2.22045e-16; hyperbolic radius 10.0005; max energy 1.11423e-06, h 3.08642e-14 | near threshold no period; radius≥10, energy≤1e−4, h≤1e−9 | PASS |
| S06 | two fixture convergence ratios [3.99997946, 3.99999572, 3.99998485, 3.99999546] | both ratios in [3,5], equal simulated time | PASS |
| S07 | mirror discrepancy 0, retrograde h=-1 | ≤1e−10, angle canonicalization/sign | PASS |
| S08 | last radii [0.0100255297, 0.0100084519]; crafted crossing rejected; step brackets recorded | strictly >0.01, no invalid step, radial conic unavailable | PASS |
| S09 | 3 valid boundary cases, 13 invalid SI scenarios + parser and injected candidate cases | reject invalid pre-solver, previous state preserved, correct fail-closed reasons | PASS |
| S10 | outer distance 50.0001; step cap 3; time 0.0078125 ≤ requested 0.00976562 | correct terminal limits, no time/step overshoot, reset | PASS |
| S11 | 104 scenarios, 26,909,831 equal-time comparisons, 80,729,500 accepted steps; x=5.7157e-05, w=0.000125468, energy=0.000583466, h=2.66159e-12, scaling=0; 23 guard endpoints; 5 resource-shortened horizons | x/w≤1e−2, energy≤1e−3, h≤1e−7, scaling≤1e−10; guard bracket/last accepted compared; all finite or correctly labeled | PASS |
| S12 | 100 periods each; max energy 2.30521e-06; max h 4.10783e-14; reproducibility position/velocity 0/0 | energy≤1e−4, h≤1e−9, early/late bounded, same-step discrepancy≤1e−12 | PASS |

### Initial failure and resolution
The first run produced 16/17 PASS and S11 failure for cases 24, 30, 36, 43, 102 only: refined (half-step) paths hit their unchanged five-million-step resource limit before the requested 10 tau comparison. It was a test-horizon error, not an out-of-tolerance physical state. The approved S11 criterion already specifies the minimum of 10 tau and supported terminal-free duration. The harness now uses the same supported integer-step horizon for both runs, below the refined cap. All 104 cases retained; 5 resource-limited horizons recorded explicitly, guard time-gap maximum 1.95313e-06 tau and guard radius gap maximum 2.80924e-05 r0. No solver, step rule, caps or numerical acceptance values altered. See LAB-D005 and [initial failed log](mission-02-initial-check.log). Final check and separate verbose run both passed.

## Evidence and scientific limits

- [Initial failed test log](mission-02-initial-check.log)
- [Final full check](mission-02-check.log)
- [Detailed scientific log](mission-02-science-evidence.log)
- [Measured results and 104 case records](mission-02-metrics.json)
- [Audit](mission-02-npm-audit.json)
- [SHA-256 source/evidence manifest](mission-02-source-sha256.json)

Tests are AI-assisted implementation and independent **analytic oracle code**, not independent human reproduction or expert review. Local evidence supports a tested/L2 candidate in the project's evidence convention, not L3/L4, organizational certification, accuracy for every possible input, hardware performance, real mission planning or release readiness. Finite sampled sweep and convergence are empirical numerical checks within the specified idealized domain. P01–P12, real browser, accessibility, worker lifecycle and full viewport performance remain later mission tests. No product deployment or merge authorized.

Reviewer: AI-assisted engineering verification; human owner review pending. Source rights remain scoped by LICENSING.md. No new organization activity.
