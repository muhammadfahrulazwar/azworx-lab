# AZWORX LAB — UI/UX Specification

**Document:** LAB-UX-001 · **Revision:** 0.1 · **Date:** 17 December 2026  
**Status:** Proposed design; no rendered / coded interface yet.

## 1. Design concept

**A modern scientific instrument, not a generic space-themed dashboard.** Keep the experiment visible and prioritize inputs, controls, numerical interpretation, and assumptions. Visual aesthetic: restrained, high-contrast, editorial scientific console; subtle grid, precise lines, clean typography, generous spacing. No ornamental starfield that obscures data, no planet textures implying actual sizes, no unrelated cards, no promotional badges.

Use valid AZWORXSCIENCE brand assets once ownership and current palette are confirmed. This proposal is an independent LAB interface palette, not a redesign of existing branding.

## 2. Information architecture

- Single principal view: **Laboratorium / Mekanika Orbit**.
- Inline header: AZWORX LAB identity, module name, theme control, Info/model and source-code link only when verified.
- Main scientific workbench: Parameter awal, orbit viewport + run toolbar, observed quantities.
- Scientific detail section: **Persamaan**, **Asumsi & batas model**, **Eksperimen panduan**, **Referensi** (expandable on small screens, not separate routes unless needed).
- Applied conditions and export near readouts; no account, onboarding carousel, navigation drawer or multi-module fake buttons.

Bahasa Indonesia first. Technical English term may be in parentheses at first occurrence (e.g. pusat massa / barycentre); use consistent terms. English UI is P1.

## 3. Desktop wireframe (≥1200 CSS px)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ AZWORX LAB   /   Mekanika Orbit                 Model & referensi   Tema ▾  │
├──────────────────┬───────────────────────────────────┬──────────────────────┤
│ PARAMETER AWAL    │ Orbit - kerangka pusat massa      │ HASIL SIMULASI      │
│ Preset ▾          │ jarak / grid / skala              │ Waktu simulasi       │
│ Massa A [  ] kg   │                                   │ Jarak saat ini       │
│ Massa B [  ] kg   │            · B                    │ Kecepatan relatif    │
│ Jarak [    ] AU   │         - -   - -                 │ Energi spesifik      │
│ Kelajuan [ ] km/s │        (   + A   )                │ Kategori awal        │
│ Arah [    ] °     │         - -   - -                 │ Eksentrisitas awal   │
│ v lingkar / lepas │             ─── skala             │ Periode (jika ada)    │
│ Terapkan          │ [Jejak] [Prediksi] [Vektor]       │ Deviasi numerik      │
│ Pulihkan default  │ [−] [+] [Pas/fit]                │ Ekspor eksperimen    │
├──────────────────┴───────────────────────────────────┴──────────────────────┤
│ Start/Pause/Resume  |  Langkah  |  Ulangi  |  Waktu: 1× ▾  |  status/aktual   │
├──────────────────────────────────────────────────────────────────────────────┤
│ Persamaan dan satuan   •   Asumsi & batas   •   Eksperimen panduan            │
│ Isi ilmiah dengan rumus, keterangan variabel, batas model, sumber             │
└──────────────────────────────────────────────────────────────────────────────┘
```

ASCII schematic indicates layout only, not exact spacing or literal decorative text. The control strip may sit immediately below the viewport within center column or span workbench width; it must remain close to plot. Proposed dimensions: left 260–300 px, center flexible min 320 px, right 260–300 px, 16–24 px gaps, maximum content width ~1600 px. At desktop fit default orbit including predicted extent if reasonable; do not resize every frame due to orbital radius.

## 4. Tablet/mobile wireframe

At 768–1199 px two columns: viewport+toolbar and parameter column; readouts/science follow across width. Below 768 px, single column; prioritize viewport, controls, current readouts, then parameters/science, with clear jump-to-parameters button near viewport. On wide phone landscape allow layout to reflow based on usable height. Nothing relies on hover.

```text
┌─────────────────────────────┐
│ LAB / Mekanika Orbit  Tema ▾ │
├─────────────────────────────┤
│ Preset: Orbit lingkaran ▾    │
│ [Ubah parameter]            │
│ ┌─────────────────────────┐ │
│ │  + A        ● B         │ │
│ │    • • • lintasan       │ │
│ │    − + Fit    skala     │ │
│ └─────────────────────────┘ │
│ [Mulai] [Langkah] [Ulangi]  │
│ Kecepatan waktu [1× ▾]      │
│ Status · t simulasi         │
│ Jarak | Kelajuan | Energi   │
│ Kategori / e / periode ▸    │
│ Parameter awal              │
│ Massa A [           ] kg    │
│ Massa B [           ] kg    │
│ Jarak   [          ] AU ▾   │
│ Kelajuan[         ] km/s ▾  │
│ Arah    [         ] °       │
│ [Terapkan] [Default]        │
│ Persamaan / Asumsi ▸        │
│ Eksperimen panduan ▸        │
│ Ekspor eksperimen           │
└─────────────────────────────┘
```

At 320 CSS px, avoid horizontal overflow in page text/forms. Viewport is a meaningful 2D work area but supports fit and buttons so essential operations require no clipping. Toolbar wraps rather than shrinking labels. If bottom controls sticky, reserve their full height and safe-area padding; they must not cover fields, focus, or status.

## 5. Component specification

| Component | Behavior |
|---|---|
| Preset select | Six scientifically defined presets from Doc 02. Sets draft; applying creates new paused run. Default circular already applied on first load. Preset changes never silently replace an active run. |
| Mass fields A/B | Numeric scientific notation accepted; explicit kg suffix. Display both values even if one marker appears static. |
| Separation | Input + m/km/AU unit selector; converts equivalent canonical value without changing pending/run physics. |
| Initial relative speed | Input + m/s, km/s selector; circular/escape computed hints identified as draft-based. Buttons “Gunakan v lingkar” (also set angle +90°, disclose) and “Gunakan v lepas” (speed only; heading retained). |
| Angle | Signed degrees from outward radial; +90° tangent CCW, 0° outward, ±180° inward, −90° tangent CW. Show small direction diagram and keyboard-operable numeric input. |
| Apply | Valid draft required; running experiment replacement confirmation. Old run and history otherwise remain. On success reset physical t and trail, Ready; label “Perubahan diterapkan”. |
| Restore default | Restore circular preset and fresh paused run after confirmation if data would be replaced. Distinct from Restart. |
| Run/Pause/Resume | One state-dependent primary action; explicit text and shortcut if provided. Ready/Paused: Step single fixed time step, Running: disabled. Terminal: disable run/step and offer Restart. |
| Restart | Current applied initial data, clear trail/time; invalidates pending worker result. Keep unapplied draft clearly labeled; use it only after Apply. |
| Time speed | Select 0.25×, 0.5×, 1×, 2×, 5×, 10×, 25×, 50×. Tooltip/help says 1× is τ/2 simulated sec per wall sec, not real astronomical time. Show actual rate if throttled. |
| View controls | Zoom in/out, fit initial/predicted bounds sensibly, pan (drag or directional controls), show/hide trails, model overlay, velocity/acceleration vectors. Camera affects display only. |
| Diagnostics | Applied-condition summary, current separation, u, ε, initial class/e/T, drift indicator and θ definition; expand detailed h, μ, a/q/Q and δ. Invalid/unavailable quantities marked “Tidak berlaku”. |
| Science content | Each equation has meaning, variables, unit, reference and limitation. Short explanations first and expandable details. |
| Export | Export versioned applied scenario metadata and optionally last finite result (Doc 03). Disable during unacknowledged reset; offer clear success/error after action. |

## 6. Viewport visualization rules

- Barycentre fixed at origin in physical coordinates. A and B markers colored distinctly and labeled, with a labelled +/cross for barycentre even if overlapping marker (offset labels).
- Marker radius in screen pixels only; keep note “Ukuran penanda tidak sesuai skala; jarak menggunakan skala linear.” Do not draw physical planet radii.
- Traversed trail: solid lines with distinct line/marker association; past path only, bounded and sampled. Analytic prediction: dashed lines, labeled “Prediksi model (analitis)”. Grid/scale axes have subtle contrast; preserve distinguishability.
- Vectors are arrows representing instantaneous body-specific velocity/acceleration with legend and declared scaled vector lengths, or turn off by default to avoid clutter. Do not mix relative vector with individual body vector labels.
- On close approach show boundary visually, state stops before cutoff; don't animate simulated explosion/impact. At crossing distance cap, do not imply physical disappearance.
- No auto-fit oscillation; explicit Fit or initial preset fit. Hyperbolic/unbound prediction clipped to viewport; direction and current coordinates remain inspectable.
- Trail/history limit is disclosed near toggle. No star textures or photorealistic pseudo-astronomy; numerical marks are the meaningful visual.
- Barycentric x-axis right, +y up; invert canvas y only in renderer. Scale bar updates with zoom; device DPR changes sharpness not world coordinates.

## 7. Design tokens (proposed starting point)

Colors are preliminary palette values, not a measured WCAG assessment. Verify pairings in Doc 06; adjust if needed.

| Role | Light | Dark |
|---|---|---|
| Page | #F3F6FA | #0B101A |
| Panel | #FFFFFF | #141C2A |
| Plot | #F9FBFE | #101827 |
| Primary text | #182334 | #E5EDF7 |
| Secondary text | #4B5B70 | #ACBACC |
| Border nonessential | #CED7E2 | #344155 |
| Strong control border | #687A91 | #8292AC |
| Interactive accent | #165CAE | #75B6FF |
| Body A / trail | #A85507 | #FFC36A |
| Body B / trail | #185ABC | #7BB9FF |
| Warning/error | #9B2D20 | #FFAA98 |

Use underlined/labelled links, outlines + icons/text, and distinctive trail styles, never color alone. White text only over sufficiently dark light-mode accent; dark text on bright dark-mode accent. Standard focus ring high contrast. Body marker + label distinguish A/B. No decorative gradients required.

Typography: system sans-serif stack (no remote font); tabular numbers, optional system monospace for parameter values. Suggested scale 12/14/16/20/24 px, body ≥16 px, scientific captions ≥13 px. Spacing tokens 4/8/12/16/24/32; soft 8–12 px radius and minimal shadows. Touch controls target ≥44×44 CSS px (project target exceeding typical minimum). Do not sacrifice legibility for dense console appearance.

Light/dark/system uses same hierarchy, spacing, and state; only token values change. Persist preference when available. Use prefers-reduced-motion to suppress decorative transitions and avoid auto-animation; explicit Start still runs requested scientific visualization.

## 8. Copy and edge-state requirements

| State | Suggested UI copy (Bahasa Indonesia) |
|---|---|
| Ready | “Siap. Mulai simulasi untuk mengamati orbit.” |
| Unapplied | “Parameter diubah. Terapkan untuk memulai eksperimen baru.” |
| Apply confirm | “Perubahan akan mengakhiri eksperimen ini dan menghapus jejak saat ini.” |
| Invalid | “Jarak awal harus positif dan berada dalam rentang yang didukung.” (specific field reason) |
| Model compactness | “Kombinasi massa dan jarak berada di luar batas model Newtonian yang digunakan.” |
| Throttled | “Perangkat membatasi kecepatan waktu. Langkah fisika tetap.” |
| Close approach | “Simulasi dihentikan di batas pendekatan model; tabrakan tidak dimodelkan.” |
| Range cap | “Batas jangkauan eksperimen tercapai. Ini bukan batas alam.” |
| Time/work cap | “Batas waktu atau langkah eksperimen tercapai. Ulangi untuk memulai lagi.” |
| Drift/error | “Ketelitian numerik melewati ambang. Simulasi dihentikan pada keadaan terakhir yang valid.” |
| Near-parabolic | “Mendekati ambang energi nol. Periode tidak ditampilkan.” |
| Export | “Pengaturan eksperimen berhasil diekspor.” only after success. |

## 9. Accessibility and review

Target applicable WCAG 2.2 AA, verified after implementation (not certification). Source: W3C, Web Content Accessibility Guidelines 2.2, https://www.w3.org/TR/WCAG22/ (consulted 17 Dec 2026). Proposed 4.5:1 minimum normal text, 3:1 large text and essential non-text control/state contrast; validate actual adjacent colors. Do not rely solely on axe.

- DOM heading hierarchy, associated labels, field error relationships, keyboard logical order and visible focus; dialogs trap and restore focus and support Escape.
- All gestures have labelled button/equivalent keyboard controls, no keyboard trap. Space shortcut if used only on viewport/toolbar context, never override text entry.
- Screen-reader-readable applied values, elapsed time, class, stop reason and trail description; accessible plot name. Rapid numeric changes not continuously announced. Status transition announced politely; error explicit.
- Readability at 200% zoom and 320 CSS px, mobile portrait and landscape; essential controls remain reachable with virtual keyboard and safe areas.
- Check both themes, OS theme change, reduced motion, keyboard-only, VoiceOver/TalkBack and desktop reader where available; log exact platform tested.
- Test user cannot mistake symbolic marker radius for physical body radius, a predicted conic for traversed history, or a model limit for a physical collision.

Final visual design subject to founder review. Wireframes are original text schematics, not visual assets or a coded prototype.
