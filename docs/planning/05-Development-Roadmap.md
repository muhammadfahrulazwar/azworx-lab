# AZWORX LAB — Development Roadmap

**Document:** LAB-ROAD-001 · **Revision:** 0.1 · **Date:** 17 December 2026  
**Status:** Proposed — no coding begins before founder explicitly approves the six planning documents.

## 1. Delivery intent

Deliver a small, scientifically defensible, accessible first laboratory module. Do not build a general-purpose simulation platform before validating the first experiment. Prioritize science verification before UI polishing or deployment.

Proposed estimate: approximately 12–18 developer working days after planning approval, excluding owner review, unexpected validation failures, and any independent academic review. This is a planning estimate, not a guaranteed schedule. One person can implement the phases in order; team roles indicate review responsibility, not a promise of additional staff.

## 2. Phases and gates

| Phase | Estimate | Main work after approval | Exit evidence |
|---|---:|---|---|
| M0 — planning and approval | Current phase | Review these 6 docs; confirm D1–D6, repo placement, exact scope; check current governance and brand rights | Written founder approval; decisions versioned; no code yet |
| M1 — foundation | 1–2 days | Initialize approved repo, typed static app structure, CI, contribution/license drafts and reference index; check dependency licenses; explicit science data contracts | Build/test skeleton; governance review; no public deploy |
| M2 — scientific core | 3–4 days | Unit conversion, input domain, relative two-body solver, orbital elements, six presets, boundaries, monitoring; independent reference cases | Unit & numerical scientific tests S01–S12 pass; evidence report; scientific review |
| M3 — runtime and UI | 4–5 days | Worker/protocol, state lifecycle, play/pause/step/reset, time multiplier; canvas, scale, trails, overlays, inputs, responsive and accessible readouts | All P0 FRs functional, runtime controls verified; no known critical UI or science defects |
| M4 — education, packaging, QA | 3–5 days | Equations/assumptions/references, guidance, export, two themes; full integration/accessibility/perf/browser and security/license checks; small formative pilot when possible | Complete validation matrix; reproducible artifact; no unresolved blockers |
| M5 — release review | 1–2 days | Present proof, compare applied decisions, changelog, final release candidate, deployment plan, owner approval | Founder authorizes merge and public release separately; verify deployment only if approved |

M1–M5 estimates total 12–18 working days. M2 is on the critical path. If a scientific test fails, return to M2 and record model/step/threshold change through review; do not weaken thresholds simply to obtain green CI. M3 partial work can proceed after scientific contracts stabilize, but no UI acceptance supersedes scientific gates.

## 3. Engineering backlog (ordered)

### M0 — planning gate (now)
- [ ] Review PRD, science, architecture, UI/UX, roadmap, testing plan.
- [ ] Confirm model boundaries, scientific tolerances, accepted input domain, content language and visual direction.
- [ ] Confirm repository name/placement and rights governance with current AZWORXSCIENCE docs; do not assume proposed policies are active.
- [ ] Approve the scope and give explicit instruction to begin coding.

### M1 — foundations
- [ ] Establish owner-approved repository structure and branch strategy; choose supported pinned dependencies and toolchain.
- [ ] Add architecture and scientific decision records, reference index, citation metadata draft; verify rights before applying license files.
- [ ] CI with type/lint/build/test; baseline no-runtime-third-party-network policy.
- [ ] Establish model contract and reusable test harness.

### M2 — scientific core
- [ ] Canonical SI, strict parser/constraints, mass/angle/speed validation, normalized scale.
- [ ] Relative acceleration, fixed-step integrator, barycentric reconstruction and finite checks.
- [ ] Initial orbital diagnostics, category tolerance, reference conic sampling and numerical monitor.
- [ ] Close-approach segment guard, speed/range/time/step stops, restart initialization, reproducible presets.
- [ ] Independent analytic/invariant/convergence tests; reviewed scientific validity statement.

### M3 — application and presentation
- [ ] Worker scheduling, lifecycle commands, race handling, bounded trail, actual achieved sim-rate indicator.
- [ ] Desktop/tablet/mobile workbench and viewport, symbolic body markers, scale/vectors/legend, camera.
- [ ] Accessible input draft and commit, presets, pause/resume/step/restart/default, snapshot data.
- [ ] Theme preferences, dark/light validation, reduced motion, keyboard and gesture alternatives.
- [ ] Science readouts and model prediction distinction; terminal/error state flow.

### M4 — completeness and QA
- [ ] Original educational explanation and three learning explorations; references, constant set and scope note visible.
- [ ] Reproducible experiment export, unit/theme storage fallback, copy/download failure handling.
- [ ] Run all Doc 06 tests; log evidence and exact configuration; benchmark desktop/mobile.
- [ ] Test offline-after-assets-loaded behavior and blocked external requests; avoid promising full offline install (P1).
- [ ] Manual accessibility and usability pilot; record fixes, gaps and known limitations.
- [ ] Review dependency/asset licenses, no analytics/API, build release artifact, docs and scientific caveats.

### M5 — release gate
- [ ] Present release candidate, acceptance IDs, test results, known limitations, artifact integrity, change log.
- [ ] Resolve all scientific, security, data-loss, and accessibility blockers.
- [ ] Obtain explicit founder merge and public deployment approval (planning approval alone does not authorize these).
- [ ] After authorized deployment, smoke-test actual URL, base path, runtime network and repeatability; prepare rollback to last validated artifact.

## 4. Roles and review responsibility

| Role | Accountability |
|---|---|
| Founder/product owner (Muhammad Fahrul Azwar) | Scope/brand decisions, review gate, repo permissions, public release/merge approval. |
| Scientific reviewer | Check model derivation, assumptions, source provenance, independent fixtures and numerical evidence. Independent expert review desirable; do not label reviewed by an expert unless it happened. |
| Lead developer | Architecture, implementation plan, reliable core/worker integration, dependency and licensing inventory. |
| Product designer | Screen hierarchy, interaction states, responsiveness and accessible presentation of evidence. |
| QA reviewer | Traceability, independent expected results, regression, browser/device matrix, defect severity, release report. |

A solo implementation may cover multiple roles, but QA analytic references must not reuse production implementation as the oracle.

## 5. Risks and mitigation

| Risk | Severity | Mitigation |
|---|---|---|
| Beautiful but scientifically wrong trajectories | High | Analytic, convergence and conservation evidence before visual acceptance; distinct trails. |
| Near-singular close encounters/time-step underresolution | High | Model exclusion region, fixed heuristic verified by sweep; fail closed, no invented collision physics. |
| Accelerated time/mobile resource limits | High | Fixed step independent of wall clock; bounded batches, ring buffer, honest throttle. |
| Draft/live conditions diverge or reset races | High | Applied scenario immutable, run ID, acknowledgements, integration tests. |
| UI scientific labels imply real observations | Medium | Idealization note, units, initial category, marker-size warning, model events. |
| Unsupported third-party rights or conflicting governance | Medium/High | Verify rights and current ecosystem policy before licenses/release; original diagrams. |
| Dependency/tooling changes | Medium | Pin supported versions, audit actual dependencies, use static lean stack. |
| Scope creep (3D, physics domains, dashboards) | High | Enforce P0, backlog P1 only after gate, change control. |
| Budget/hosting constraints | Medium | Static build and no API; verify host policies before any public deployment. |

## 6. Documentation, branch and release approach

Proposed workflow after founder approval: default branch protected where available; short feature branches per mission; PR review, scientific test evidence for changes to model, squashed or documented merges under repo policy. Do not introduce or alter existing organization's repositories without authorization. Versioned artifacts record app/model/schema/constant set and validation report; scientific threshold changes require rationale, regression result, and reviewer approval.

Release candidate uses semantic version proposal 0.1.0 (first public V1 scope), not a promise of stability. Keep scientific model version separate from app version. If founder wants 1.0.0 branding, confirm during gate; label educational scope clearly regardless of version.

## 7. Post-MVP possibilities (not authorized)

P1: offline install/update, charts, experiment import, English localization. Only after validated V1. Future proposals may include projectile motion, pendulum, waves and optics, or a separately validated N-body module. No specific schedule until founder decides.

## 8. Approval checklist

Founder may reply: “Saya menyetujui D1–D6 dan enam dokumen perencanaan; mulai M1.” Or list revisions. Until that explicit approval, only planning document revisions are allowed. Do not start coding, create a repo, configure CI, commit, merge, or deploy.
