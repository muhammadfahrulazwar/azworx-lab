// SPDX-License-Identifier: Apache-2.0
import type { AppliedScenario, OrbitCategory, Vec2 } from './contracts';

export const GUARD_NORMALIZED = 0.01;
export const RANGE_NORMALIZED = 50;
export const MAX_STEPS = 5_000_000;
export const MAX_TIME_NORMALIZED = 1000;
export const MAX_RELATIVE_BETA = 0.02;
export const MAX_COMPACTNESS = 1e-4;

export function finiteVec(v: Vec2): boolean {
  return Number.isFinite(v[0]) && Number.isFinite(v[1]);
}

export function norm(v: Vec2): number { return Math.hypot(v[0], v[1]); }
export function cross(a: Vec2, b: Vec2): number { return a[0] * b[1] - a[1] * b[0]; }

/** Normalized acceleration for a valid point strictly outside the model guard. */
export function acceleration(x: Vec2): Vec2 {
  const r = norm(x);
  if (!finiteVec(x) || !Number.isFinite(r) || r <= GUARD_NORMALIZED) {
    throw new RangeError('Force evaluation outside the supported model domain.');
  }
  const inverseCube = 1 / (r * r * r);
  return [-x[0] * inverseCube, -x[1] * inverseCube];
}

/** Exact for the straight Verlet drift segment, not an exact continuous event time. */
export function segmentMinimumDistance(a: Vec2, b: Vec2): number {
  if (!finiteVec(a) || !finiteVec(b)) return NaN;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const square = dx * dx + dy * dy;
  if (square === 0) return norm(a);
  if (!Number.isFinite(square)) return NaN;
  const t = Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / square));
  return Math.hypot(a[0] + t * dx, a[1] + t * dy);
}

export interface Invariants {
  readonly energy: number;
  readonly angularMomentum: number;
}
export function invariants(x: Vec2, w: Vec2): Invariants {
  return { energy: (w[0] * w[0] + w[1] * w[1]) / 2 - 1 / norm(x), angularMomentum: cross(x, w) };
}

export interface InitialElements extends Invariants {
  readonly category: OrbitCategory;
  readonly eccentricity: number;
  readonly eccentricityVector: Vec2;
  readonly semilatusRectum: number | null;
  readonly semimajorAxis: number | null;
  readonly pericentre: number | null;
  readonly apocentre: number | null;
  readonly periodNormalized: number | null;
}

/** Dimensionless, initial analytic elements; classify once, never from evolving drift. */
export function initialElements(x: Vec2, w: Vec2): InitialElements {
  const {energy, angularMomentum: h} = invariants(x, w);
  const r = norm(x);
  const ev: Vec2 = [w[1] * h - x[0] / r, -w[0] * h - x[1] / r];
  const e = norm(ev);
  const category: OrbitCategory = Math.abs(h) <= 1e-8 ? 'radial' :
    energy < -1e-6 ? (e <= 1e-3 ? 'near-circular' : 'elliptical') :
      energy > 1e-6 ? 'hyperbolic' : 'near-parabolic';
  const radial = category === 'radial';
  const p = radial ? null : h * h;
  const a = radial || category === 'near-parabolic' ? null : -1 / (2 * energy);
  const bound = !radial && energy < -1e-6;
  return {
    energy, angularMomentum: h, category, eccentricity: e, eccentricityVector: ev,
    semilatusRectum: p, semimajorAxis: a, pericentre: p === null ? null : p / (1 + e),
    apocentre: bound && a !== null ? a * (1 + e) : null,
    periodNormalized: bound && a !== null ? 2 * Math.PI * a ** 1.5 : null,
  };
}

/** Barycentric SI pair; the same mass coefficients apply to relative position and velocity. */
export function barycentric(relative: Vec2, massA: number, massB: number, scale: number): { a: Vec2; b: Vec2 } {
  const total = massA + massB;
  const fa = -massB / total * scale, fb = massA / total * scale;
  return {a: [relative[0] * fa, relative[1] * fa], b: [relative[0] * fb, relative[1] * fb]};
}

/** Initial analytic conic, dimensionless relative positions. Gaps are intentional, where
 * the model boundary excludes the branch. Renderer must separately clip to viewport.
 * No radial conic, no nonfinite points, no unbounded asymptote.
 */
export function conicSegments(elements: InitialElements, samples = 720): readonly (readonly Vec2[])[] {
  if (elements.category === 'radial' || elements.semilatusRectum === null) return [];
  if (!Number.isInteger(samples) || samples < 8 || samples > 2048) throw new RangeError('Conic sample count out of bounds.');
  const angle = elements.eccentricity <= 1e-12 ? 0 :
    Math.atan2(elements.eccentricityVector[1], elements.eccentricityVector[0]);
  const segments: Vec2[][] = [];
  let current: Vec2[] = [];
  for (let i = 0; i <= samples; i++) {
    const nu = -Math.PI + 2 * Math.PI * i / samples;
    const denominator = 1 + elements.eccentricity * Math.cos(nu);
    const r = denominator > 0 ? elements.semilatusRectum / denominator : Infinity;
    if (!Number.isFinite(r) || r <= GUARD_NORMALIZED || r > RANGE_NORMALIZED) {
      if (current.length) segments.push(current);
      current = [];
      continue;
    }
    current.push([r * Math.cos(angle + nu), r * Math.sin(angle + nu)]);
  }
  if (current.length) segments.push(current);
  return segments;
}

/** Convert valid relative dimensionless diagnostics to SI. */
export function scaledInvariants(value: Invariants, scenario: AppliedScenario): {energy: number; angularMomentum: number} {
  return {
    energy: value.energy * scenario.velocityScaleMps ** 2,
    angularMomentum: value.angularMomentum * scenario.lengthScaleM * scenario.velocityScaleMps,
  };
}
