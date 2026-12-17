// SPDX-License-Identifier: Apache-2.0
import { ORBITAL_MODEL } from './contracts';
import type { AppliedScenario, PresetId, ScenarioSI, Vec2 } from './contracts';
import { GUARD_NORMALIZED, initialElements, MAX_COMPACTNESS, MAX_RELATIVE_BETA } from './physics';
import type { InitialElements } from './physics';
import { InputError, parseFinite, toSI } from './units';

export interface ScenarioDraft {
  readonly massA: unknown;
  readonly massB: unknown;
  readonly separation: unknown;
  readonly separationUnit: string;
  readonly speed: unknown;
  readonly speedUnit: string;
  readonly angle: unknown;
  readonly angleUnit: string;
}
export interface PreparedScenario extends AppliedScenario {
  readonly initialPosition: Vec2;
  readonly initialVelocity: Vec2;
  readonly elements: InitialElements;
}

export function readDraft(draft: ScenarioDraft): ScenarioSI {
  return {
    massAKg: toSI(draft.massA, 'mass', 'kg'), massBKg: toSI(draft.massB, 'mass', 'kg'),
    separationM: toSI(draft.separation, 'distance', draft.separationUnit),
    relativeSpeedMps: toSI(draft.speed, 'speed', draft.speedUnit),
    angleRad: toSI(draft.angle, 'angle', draft.angleUnit),
  };
}

function inRange(value: unknown, min: number, max: number, field: string): number {
  if (typeof value !== 'number') throw new InputError(field, 'Nilai SI harus berupa angka.');
  const v = parseFinite(value, field);
  if (v < min || v > max) throw new InputError(field, 'Nilai di luar rentang model yang didukung.');
  return v;
}

function direction(theta: number): Vec2 {
  if (theta === 0) return [1, 0];
  if (theta === Math.PI / 2) return [0, 1];
  if (theta === -Math.PI / 2) return [0, -1];
  if (Math.abs(theta) === Math.PI) return [-1, 0];
  return [Math.cos(theta), Math.sin(theta)];
}

/** Validate SI inputs and derive a frozen, independent initial scenario. */
export function prepareScenario(input: ScenarioSI): PreparedScenario {
  if (input === null || typeof input !== 'object') throw new InputError('scenario', 'Skenario tidak valid.');
  const { G, c } = ORBITAL_MODEL.constantsSI;
  const massAKg = inRange(input.massAKg, 1e12, 1e31, 'massA');
  const massBKg = inRange(input.massBKg, 1e12, 1e31, 'massB');
  const separationM = inRange(input.separationM, 1e6, 1e13, 'separation');
  const mu = G * (massAKg + massBKg);
  const vScale = Math.sqrt(mu / separationM);
  const tScale = separationM / vScale;
  const guardM = GUARD_NORMALIZED * separationM;
  if (![mu,vScale,tScale,guardM].every(v => Number.isFinite(v) && v > 0)) throw new InputError('scale','Skala turunan tidak valid.');
  if (mu / (guardM * c * c) > MAX_COMPACTNESS) throw new InputError('compactness','Kombinasi massa dan jarak terlalu kompak untuk model ini.');
  const relativeSpeedMps = inRange(input.relativeSpeedMps, 0, Math.min(3 * vScale, MAX_RELATIVE_BETA * c), 'speed');
  const rawAngle = inRange(input.angleRad, -Math.PI, Math.PI, 'angle');
  const angleRad = rawAngle === Math.PI ? -Math.PI : rawAngle;
  const presetId = input.presetId;
  if (presetId !== undefined && !ORBITAL_MODEL.presetIds.includes(presetId)) throw new InputError('preset','Preset tidak didukung.');
  const d = direction(angleRad), speedNormalized = relativeSpeedMps / vScale;
  const initialPosition: Vec2 = Object.freeze([1, 0] as const);
  const initialVelocity: Vec2 = Object.freeze([speedNormalized * d[0], speedNormalized * d[1]] as const);
  const calculated = initialElements(initialPosition, initialVelocity);
  const elements: InitialElements = Object.freeze({...calculated, eccentricityVector: Object.freeze(calculated.eccentricityVector)});
  const z = elements.pericentre === null ? GUARD_NORMALIZED : Math.max(GUARD_NORMALIZED, Math.min(1, elements.pericentre));
  const delta = Math.min(1, z ** 1.5, z / Math.max(1, speedNormalized)) / 256;
  if (!Number.isFinite(delta) || delta <= 0) throw new InputError('step','Langkah integrasi tidak valid.');
  return Object.freeze({
    massAKg, massBKg, separationM, relativeSpeedMps, angleRad, ...(presetId === undefined ? {} : {presetId}),
    modelVersion: ORBITAL_MODEL.version, schemaVersion: 1, constantSet: ORBITAL_MODEL.constantSet,
    gravitationalConstantSI: G, gravitationalParameter: mu, lengthScaleM: separationM,
    velocityScaleMps: vScale, timeScaleS: tScale, dimensionlessStep: delta, guardM, validated: true,
    initialPosition, initialVelocity, elements,
  });
}

/** Illustrative synthetic configurations, not measured celestial data. */
export function preset(id: PresetId): ScenarioSI {
  const {G, AU} = ORBITAL_MODEL.constantsSI;
  const pair = id === 'equal-mass' ? {massAKg:1e25,massBKg:1e25,separationM:1e9} :
    {massAKg:2e30,massBKg:6e24,separationM:AU};
  const ratios: Record<PresetId,number> = {
    circular:1, elliptical:0.8, 'near-parabolic':Math.SQRT2,'unbound':1.1*Math.SQRT2,'equal-mass':1,radial:0,
  };
  if (!Object.hasOwn(ratios,id)) throw new InputError('preset','Preset tidak didukung.');
  return {...pair, relativeSpeedMps: ratios[id]*Math.sqrt(G*(pair.massAKg+pair.massBKg)/pair.separationM),
    angleRad:id==='radial'?0:Math.PI/2,presetId:id};
}
