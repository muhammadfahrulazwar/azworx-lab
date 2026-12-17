# AZWORX LAB — Scientific Specification

**Document:** LAB-SCI-001 · **Revision:** 0.1 · **Date:** 17 December 2026  
**Status:** Proposed model; not yet numerically validated. Companion: Doc 06.

## 1. Model and scope

Two isolated point masses A and B move in a plane under their mutual Newtonian gravitational attraction. The inertial frame origin is the system's centre of mass (barycentre), initially at rest. The plane is an inertial x–y plane. The simulation is an idealized educational model, not a precision prediction of celestial observations.

Assumptions: constant positive masses; no third body; no drag, tides, rotation-dependent gravity, oblateness, radiation pressure, thrust, relativistic corrections or finite radii. Real bodies may collide well before the numerical cutoff, and their markers are not physical radii. No artificial gravitational softening is applied. An exclusion distance avoids the singularity without pretending to model a collision. [R1, R2]

## 2. Units and input domain

All inputs convert to SI for the physical scenario; the solver uses dimensionless internal values (Section 5). Display conversions must round only at UI layer.

| Quantity | Symbol | SI unit | Proposed accepted range |
|---|---|---|---|
| Mass A / B | mA, mB | kg | Each 1e12 to 1e31 inclusive |
| Initial separation | r0 | m | 1e6 to 1e13 inclusive |
| Initial relative speed | v0 | m/s | 0 to 3 × v_c(r0), additionally model envelope applies |
| Initial velocity angle from outward radial +x toward +y | θ | rad internally; ° in UI | [-180°, 180°], equivalent endpoints canonicalized |
| Time | t | s | Nonnegative; capped per run (§7) |
| Gravitation constant | G | m³ kg⁻¹ s⁻² | 6.67430 × 10⁻¹¹ fixed (CODATA 2022 recommended central value, not exact; uncertainty 0.00015 × 10⁻¹¹) [R3] |
| Speed of light (scope check only) | c | m/s | 299,792,458 exact [R3] |
| Distance display | AU | m | 149,597,870,700 exactly [R4] |
| Other display conversions | km, km/s, h, d | SI scaling | 1 km=1000 m; 1 h=3600 s; 1 d=86400 s |

Range choices are product restrictions, not universal physical limits. Reject nonfinite values, blanks, negative masses, out-of-range speeds, invalid unit conversions, coincident positions, and unsupported compact scenarios. Numeric fields accept decimal/scientific notation via strict parser; do not silently coerce empty input to zero.

Set exclusion distance r_guard = 0.01 r0; this is a numerical/educational boundary, not a physical surface. Require μ/(r_guard c²) ≤ 1e−4 and v0/c ≤ 0.02. These are conservative project heuristics to keep the accepted domain broadly nonrelativistic, **not** a certified error bound for Newtonian gravity. During a run, stop if relative speed exceeds 0.02c or a nonfinite state appears. Excluded regime should show an explanation and suggested adjustment of mass/distance, not an inferred real-world collision.

## 3. Governing equations

Define relative position r = rB − rA, scalar distance r = ||r||, relative velocity u = vB − vA, and gravitational parameter μ = G(mA + mB), in m³/s². Bold vectors are expressed here in component notation where necessary.

Newtonian mutual forces (on B by A and on A by B):

F_B = −G mA mB r_vector / r³,     F_A = −F_B.

Unit of force: N = kg·m/s². Each body's acceleration follows F/m. Subtracting the two accelerations yields:

$$
\ddot{\mathbf r}=-\mu\frac{\mathbf r}{\lVert\mathbf r\rVert^3}.
$$

This relative equation is exact for the assumed Newtonian two-body model with finite masses; it does not fix A at the origin. [R1, R2] Initial relative state:

$$
\mathbf r(0)=(r_0,0),\quad
\mathbf u(0)=v_0(\cos\theta,\sin\theta).
$$

Barycentric reconstruction (both positions and velocities):

$$
\mathbf r_A=-\frac{m_B}{m_A+m_B}\mathbf r,\qquad
\mathbf r_B=\frac{m_A}{m_A+m_B}\mathbf r,
$$

and replace r by u for velocities. The barycentre remains at zero and total linear momentum is zero by construction. Central body A may look almost fixed when mA ≫ mB; equal masses circle opposite sides of the barycentre.

## 4. Diagnostics and analytic reference

### 4.1 Scalar quantities (relative orbit)

| Quantity | Definition | Unit |
|---|---|---|
| Specific orbital energy, ε | norm(u)²/2 − μ/r | J/kg = m²/s² (per unit reduced mass, not total energy) |
| Reduced mass, m_red | mA mB/(mA+mB) | kg |
| Total mechanical energy in barycentric frame | E = m_red ε | J |
| Specific angular momentum, h_z | r_x u_y − r_y u_x | m²/s |
| Circular speed at separation r | v_c = √(μ/r), tangential | m/s |
| Escape-speed threshold at separation r | v_esc = √(2μ/r) | m/s |
| Eccentricity vector | e_vec = (u × h_vec)/μ − r_vec/r | dimensionless |
| Eccentricity, e | norm(e_vec) | dimensionless |
| Semilatus rectum, p | h_z²/μ | m |
| Semimajor axis for nonparabolic orbit | a = −μ/(2ε) | m (negative for hyperbola) |
| Pericentre for nondegenerate conic | q = p/(1+e) | m |
| Apocentre for nondegenerate ellipse | Q = a(1+e) | m |
| Period for nondegenerate bound ellipse/circle | T = 2π√(a³/μ) | s |

Energy and angular momentum are constants in the exact continuous model. Numerically computed values are approximate. Use relative speed, not the speed of B alone, for vis-viva and speed reference. If θ is not tangential, v_c alone does not imply circular motion. [R2, R5]

Vis-viva: ||u||² = μ(2/r − 1/a) for nonparabolic conics. The two-body form of Kepler's third law T² = 4π²a³/μ accounts for both finite masses; it is not the unit-dependent simplification T²=a³. Kepler's second law gives constant relative swept area rate |h_z|/2 when angular momentum is nonzero. [R2, R5]

### 4.2 Initial orbit category

Calculate initial dimensionless ε̂ = ε/(μ/r0), ĥ = h_z/(r0 v_c(r0)), and e from the initial state. Proposed categorization tolerance (for UI, not a physical law):
- |ĥ| ≤ 1e−8: radial / nearly radial (precedence; no regular-conic overlay or period).
- ε̂ < −1e−6: bound. Label near-circular when e ≤ 1e−3; otherwise elliptical.
- |ε̂| ≤ 1e−6: near-parabolic energy threshold; do not claim exact parabola or compute an ill-conditioned period.
- ε̂ > 1e−6: unbound / hyperbolic (nonradial).
- Initial category remains the initial analytic prediction; live numerical drift never silently switches category.
- A bound category does not guarantee a complete orbit within the exclusion radius or distance/time boundaries. Unbound energy also does not guarantee the body never approaches the exclusion radius first. A radial zero-speed case falls inward; radial outward energy may be bound or unbound but degeneracy is flagged.

For a nondegenerate conic, r(ν)=p/(1+e cosν) in the initial orbital plane, with ν measured from the eccentricity vector. For a circular state use initial position as orientation. Use only finite r>0 where denominator positive; sample and clip to viewport. Plot both barycentric analytic trajectories by scaling the relative conic with mass fractions. A near-parabolic conic may be drawn using computed e and p if numerically stable; no unstable a or period. Label as **model prediction**, visually separate from simulated trail, and show the exclusion region/boundary. A full theoretical ellipse may extend below r_guard or beyond session limits; distinguish unreachable portions or hide them. No real-world prediction is implied.

## 5. Dimensionless scale and solver

Let L=r0, V=√(μ/L), τ=L/V=√(L³/μ). Then x=r_vec/L, w=u/V, s=t/τ.

Dimensionless equation: d²x/ds² = −x/||x||³; x0=(1,0), w0=(v0/V)(cosθ,sinθ). Acceleration α(x)=−x/||x||³. This scaling avoids unnecessarily extreme SI numerical magnitudes; store double-precision floating point values. Conversion back into SI occurs for diagnostics, visualization scale, and export. Physical parameters and constants remain explicit.

**Proposed integrator:** fixed-step velocity Verlet (kick–drift–kick formulation), second-order and symplectic for the smooth conservative system with a constant step, not a guarantee of exact conservation. [R6, R7]

For step δ in dimensionless time:

$$
\mathbf w_{n+1/2}=\mathbf w_n+(\delta/2)\boldsymbol\alpha(\mathbf x_n)
$$
$$
\mathbf x_{n+1}=\mathbf x_n+\delta\mathbf w_{n+1/2}
$$
$$
\mathbf w_{n+1}=\mathbf w_{n+1/2}+(\delta/2)\boldsymbol\alpha(\mathbf x_{n+1})
$$

Algorithm choice is a proposal, not implemented. Do not use explicit Euler as release solver. Fixed steps separate simulation physics from animation frames; no automatic mid-run step change, energy correction, smoothing of state, or force softening to mask error.

### Step selection (proposed, validate before release)

From initial conditions compute q̂=p̂/(1+e), where p̂=ĥ². Let g=0.01, z=max(g, min(1, q̂)); for radial/near-radial use z=g. Set

δ = min(1, z^(3/2), z/max(1, ||w0||)) / 256.

Δt=δτ in SI. This heuristic is deliberately smaller for close approaches/high initial speed; it does **not** prove accuracy over all accepted inputs. Record chosen δ per run and adjust the formula only through versioned scientific review and convergence tests (Doc 06). Smaller periapsis leads to more computation and possible time-acceleration throttling. Users do not directly set δ in the beginner UI; QA harness can explicitly refine it.

## 6. Numerical monitoring

- At every accepted step, state and domain are validated before publication; diagnostics use finite values only.
- Use dimensionless drift residual E_err=|ε̂−ε̂0| and H_err=|ĥ−ĥ0|. This avoids a meaningless relative-energy denominator around zero or angular-momentum division in radial cases.
- Proposed runtime bands: warn if E_err>1e−3 or H_err>1e−7; pause terminal numerical-error if E_err>1e−2 or H_err>1e−5; display reason (not a false claim of a physical orbit transition). QA release thresholds are tighter for reference fixtures and separately defined in Doc 06.
- Energy residual is a diagnostic, not a position-accuracy certificate. Validate phase and trajectory separately; no exact indefinite stability claims.
- Rendering interpolation, decimation, camera transformations and speed multiplier must not feed back into the solver.

## 7. Boundaries and time semantics

1. At t=0 enforce valid inputs and reject incompatible compactness/speed.
2. During the drift stage, check the closest point of the straight segment from current x to candidate x against g=0.01. If its distance ≤g, stop at the last accepted state **before** the second force evaluation. Report “Batas pendekatan model” and a one-step bracket in simulated time (not an exact impact/closest-approach time). This is a numerical event detector, not continuous collision physics.
3. For an accepted candidate verify finite state and supported speed; terminate on invalid state without committing it.
4. If accepted distance reaches/exceeds 50r0, end the run as “Batas jangkauan simulasi”; if initial nonradial category was unbound and outward, note consistency with unbound prediction, but never treat this distance as proof of actual escape or physical boundary.
5. Stop no later than 5,000,000 accepted fixed steps or dimensionless time 1000 (first applicable bound; do not take a step past an enforced time limit). Display the cap explicitly. These are resource limits, not physical events.
6. Pause preserves state and time. Step commits one δ only when paused and valid. Reset returns t=0 applied conditions, clears history/diagnostics; restore default scenario separately. Time multiplier changes work scheduled per real second, not δ. Baseline 1× = τ/2 simulated seconds per wall second (one circular orbit ~12.57 wall seconds if throughput allows). Display actual sim-time rate and throttling.

## 8. Presets and sanity predictions

All inputs below are **synthetic/illustrative**, not an ephemeris, dataset observation, or exact Sun–Earth parameters. Standard pair S: mA=2.0e30 kg, mB=6.0e24 kg, r0=1 AU. Set θ=+90° unless indicated; velocity multiplier is defined using v_c for that preset's mass and separation. Keep full double precision on generated values.

| Preset | Inputs | Expected initial analytic outcome |
|---|---|---|
| Circular | S, v0=1 v_c | e≈0, a=r0, ε̂=−0.5, period defined |
| Elliptical | S, v0=0.8 v_c | e=0.36, start at apocentre, a=r0/1.36, q≈0.470588r0 |
| Near parabolic | S, v0=√2 v_c | ε̂≈0, e≈1, no displayed period |
| Unbound | S, v0=1.1√2 v_c | ε̂=+0.21, e=1.42, outward after pericentre |
| Equal masses | mA=mB=1e25 kg, r0=1e9 m, v0=v_c | Equal barycentric radii=r0/2; both move |
| Radial | S, v0=0, θ=0° | Radial inward approach; stop before exclusion boundary |

A real solar-system preset is out of scope until a separate sourced data convention is approved.

## 9. Scientific references

Consulted 17 December 2026; paraphrases/original derivations used instead of copied content.

- **R1.** Orbital Mechanics & Astrodynamics, “Relative Motion in the Two-Body Problem.” https://orbital-mechanics.space/the-n-body-problem/two-body-relative-motion/ — relative equation and barycentric reconstruction.
- **R2.** MIT OpenCourseWare, 16.50 Introduction to Propulsion Systems, Spring 2012, Lecture 3. https://live.ocw.mit.edu/courses/16-50-introduction-to-propulsion-systems-spring-2012/ed0c2e057d08d0d954a206a622962b3c_MIT16_50S12_lec3.pdf — conservation, vis-viva and orbital speed.
- **R3.** NIST SP 961 (May 2024), CODATA Recommended Values of the Fundamental Physical Constants: 2022. https://physics.nist.gov/cuu/pdf/wall_2022.pdf — G and c; freeze the constant set for reproducibility.
- **R4.** International Astronomical Union, XXVIII General Assembly, Resolution B2 (2012), re-definition of the astronomical unit of length. https://www.iau.org/static/resolutions/IAU2012_English.pdf — exact AU.
- **R5.** NASA Science, “Orbits and Kepler's Laws.” https://science.nasa.gov/solar-system/orbits-and-keplers-laws/ — conceptual description of Kepler's laws.
- **R6.** H. Rein and S.-F. Liu (2012), “REBOUND: an open-source multi-purpose N-body code for collisional dynamics,” Astronomy & Astrophysics 537, A128. https://doi.org/10.1051/0004-6361/201118085 — leapfrog, symplectic integration, step-size and convergence considerations. Publication copy consulted: https://files.sciengine.com/pdfs/0004-6361/775C640D7DC84ACD9C88D9EB7D80C299.pdf
- **R7.** Bielefeld University, Computational Physics lecture, “The Verlet Algorithm and Symplectic Integration.” https://roesner.pages.ub.uni-bielefeld.de/lectures/computational-physics/semester/sose2026/lecture/07_ode/06_verlet_symplectic.html — Verlet method and symplectic properties.

The numerical thresholds, UX presets, normalized time scaling and limits in this document are original proposed engineering policy; they are not claimed to come from NASA, NIST, IAU, MIT, or the cited numerical-method publications. No experimental simulation results exist yet.
