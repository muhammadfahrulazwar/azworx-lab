# AZWORX LAB — Orbital Mechanics

**Mission 03 — Celestial Mathematical Atlas · review candidate**

An independent open-source virtual science laboratory affiliated with AZWORXSCIENCE, founded by Muhammad Fahrul Azwar. Explore planar finite-mass Newtonian two-body motion using the Mission 02 scientific engine, with an interactive atlas, local Worker, original astronomical illustration, precise SI inputs and diagnostic export. Mathematics and other disciplines remain planned, not implemented. Educational model only; no operational navigation or ephemeris prediction.

Owner-approved independent public repository: **muhammadfahrulazwar/azworx-lab**. The former organization repository proposal is cancelled. No AZWORXSCIENCE governance, registry or other repository changes. No public application deployment.

## Local development

Use the pinned Node version in `.nvmrc` and checked-in lockfile.

```sh
npm ci --ignore-scripts
npm run check
npm run dev
```

`npm run check` runs lint, strict TypeScript checks, tests and a local build. The suite includes 5 foundation checks, 12 scientific validation groups S01–S12 and 4 runtime tests. Run `npm run test:scientific` to reproduce detailed scientific metrics.

## Mission 03 review

- Homepage and responsive orbital workspace; light, dark and system themes.
- Six synthetic presets, draft/apply semantics, single step, pause/resume, restart and fixed-step time scheduling.
- Linear barycentric Canvas 2D, actual trails, analytic predictions, vectors, zoom and pan.
- Scientific diagnostics, model assumptions, equations, guided experiments and versioned local JSON export.
- [Mission 03 implementation and validation report](docs/validation/MISSION-03-REPORT.md).

Run browser smoke against a production build (local only): start `python -m http.server 4173 --bind 127.0.0.1 --directory dist`, install the optional QA tools Python Playwright and axe-core, then invoke `AXE_PATH=/path/to/axe.min.js python tests/e2e/mission03.py`. Set `CHROMIUM_PATH` for a custom Chromium executable. See the report for actual versions and review limitations.

## Planning

- [PRD](docs/planning/01-Product-Requirements-Document.md)
- [Scientific specification](docs/planning/02-Scientific-Specification.md)
- [Technical architecture](docs/planning/03-Technical-Architecture.md)
- [UI/UX](docs/planning/04-UI-UX-Specification.md)
- [Roadmap](docs/planning/05-Development-Roadmap.md)
- [Testing and validation](docs/planning/06-Testing-and-Validation-Plan.md)
- [Panduan Indonesia](docs/planning/00-README-ID.md)
- [Approval and decisions](docs/DECISIONS.md) (supersedes historical status and placement; original plans unchanged)
- [Scientific reference index](docs/science/REFERENCES.md)
- [Foundation validation](docs/validation/FOUNDATION-REPORT.md)
- [Scientific engine](docs/science/ENGINE.md)
- [Mission 02 scientific validation](docs/validation/MISSION-02-REPORT.md)

**Lisensi:** source code asli Apache-2.0 dan dokumentasi asli CC BY 4.0 sesuai cakupan [LICENSING.md](LICENSING.md). Tidak ada lisensi menyeluruh terhadap merek, aset pihak ketiga atau materi yang haknya belum terverifikasi.

### Indonesia

AZWORX LAB merupakan laboratorium pembelajaran independen. Fondasi telah disetujui. Mission 03 menggunakan engine Mission 02 tanpa perubahan, dengan antarmuka atlas celestial, simulasi lokal, data dan kajian ilmiah. Kandidat ini belum merupakan rilis publik; audit perangkat nyata, pembaca layar dan tinjauan independen masih diperlukan. Tidak ada deployment.
