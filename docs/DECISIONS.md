# LAB decisions — foundation candidate

## LAB-D001 — planning and scope

- Date: 2026-12-17 (Asia/Jakarta).
- Decision: founder Muhammad Fahrul Azwar approved all six planning documents and D1–D5, and authorized LAB Mission 01 only.
- D6: conditional on verification of current AZWORXSCIENCE governance. Repository registration, licensing grants, and remote writes are not implied.
- Evidence: founder's explicit approval in the project conversation; see the frozen planning documents and their SHA-256 manifest.
- Scope: isolated foundation scaffold, dependency/toolchain baseline, test harness, documentation and draft governance/rights records. No integrator, solver, orbital dynamics implementation, scientific release, or network API.
- No merge, deploy, public publication, permission changes or writes to existing AZWORXSCIENCE repositories. Mission 07 is unaffected.

## LAB-D002 — proposed foundation form

Keep a single Vite/React/TypeScript package, Canvas 2D intended for the future orbit module, local Worker only when M3 needs it. No backend, cloud, monorepo, global state library, routing, data store, UI kit or external runtime fonts. Foundation smoke view deliberately states the model has not been implemented. Test metadata/contracts separately from future scientific validation. All historical planning documents are unchanged; this decision supersedes their earlier approval-status headers, not their specifications.

## LAB-D003 — pending placement and rights

See [placement proposal](GOVERNANCE-PLACEMENT.md) and [licensing manifest](../LICENSING.md). A local candidate is not an activated AZWORXSCIENCE repository; founder and canonical registry action are required before remote provisioning. No license grant has been made.

## LAB-D004 — approved independent placement and Mission 02

2026-12-17: Muhammad Fahrul Azwar approved Mission 01, cancelled the proposed 31st AZWORXSCIENCE repository, authorized publication of rights-verified foundation source in the independent public personal repository `muhammadfahrulazwar/azworx-lab`, and authorized Mission 02 after repository preparation. This supersedes the pending placement/implementation gate in D003 and the historical D6 placement proposal. Do not modify any organization repository, merge PRs or deploy. Scope licenses to verified original works; see LICENSING.md. All scientific/product planning specifications and thresholds remain unchanged.

## LAB-D005 — Mission 02 scientific harness clarification

The initial S11 run executed the approved 104-case matrix; five comparisons were incorrectly marked terminal mismatches because the refined run (two steps per coarse step) hit its 5,000,000-step cap before the requested 10 tau horizon. LAB-QA-001 explicitly requires comparison through min(10 tau, supported terminal-free duration). The harness was corrected to use the same common terminal-free integer-step horizon for both runs, capped below the first applicable resource limit; resource-limited comparison horizons are recorded explicitly. No change was made to the scientific equations, fixed-step rule, guard, time/step caps, case matrix, numerical drift limits or acceptance tolerances. The initial failed log is retained. The test timeout was raised to allow the full sweep on the local and CI environments; this is not permission to change resource limits in the engine.

## LAB-D006 — Mission 03 authorization and visual direction

2026-12-17: founder approved Mission 02, authorized PR #1 merge (main commit `5778e3373f14c846d819c3c5f12c97a4223c0a09`), and then explicitly authorized Mission 03 using the Celestial Mathematical Atlas concept and two attached visual references. The references are visual only; the six approved planning documents and Mission 02 contracts control all scientific values, units, limits, and controls. Homepage and responsive workspace, three themes, original illustrative art, educational content and data export are within this Mission 03 candidate. Mathematics and other disciplines remain planned. No change to the engine, organization governance, other repositories, merge or deployment authorized.
