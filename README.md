# AZWORX LAB — Orbital Mechanics

**Mission 01 foundation baseline · draft educational software**

An independent open-source virtual science laboratory affiliated with AZWORXSCIENCE, founded by Muhammad Fahrul Azwar. The initial module will demonstrate planar finite-mass Newtonian two-body motion. The foundation establishes the typed contract and verification workflow; no gravity solver or validated simulation is available in this baseline.

Owner-approved independent public repository: **muhammadfahrulazwar/azworx-lab**. The former organization repository proposal is cancelled. No AZWORXSCIENCE governance, registry or other repository changes. No public application deployment.

## Local development

Use the pinned Node version in `.nvmrc` and checked-in lockfile.

```sh
npm ci --ignore-scripts
npm run check
npm run dev
```

`npm run check` runs lint, strict TypeScript checks, tests and a local build. The baseline checks are engineering scaffold checks, not orbital-model validation.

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

**Lisensi:** source code asli Apache-2.0 dan dokumentasi asli CC BY 4.0 sesuai cakupan [LICENSING.md](LICENSING.md). Tidak ada lisensi menyeluruh terhadap merek, aset pihak ketiga atau materi yang haknya belum terverifikasi.

### Indonesia

AZWORX LAB merupakan laboratorium pembelajaran independen. Fondasi telah disetujui; Mission 02 mengembangkan dan menguji mesin mekanika orbit, bukan software navigasi wahana atau prediksi astronomi nyata. Model belum divalidasi pada baseline ini.
