/**
 * LAB-SCI-001 / LAB-ARCH-001 foundation contract.
 * Typed boundary and fixed scientific metadata; numerical implementation in solver.ts.
 */
export type Vec2 = readonly [number, number];
export type PresetId = 'circular' | 'elliptical' | 'near-parabolic' | 'unbound' | 'equal-mass' | 'radial';

export const ORBITAL_MODEL = {
  name: 'Newtonian Two-Body Problem',
  version: '0.1.0-engine.0',
  status: 'engine-candidate',
  frame: 'barycentric-inertial-2d',
  integrator: 'velocity-verlet-fixed-step',
  constantSet: 'CODATA-2022/IAU-2012',
  constantsSI: { G: 6.67430e-11, c: 299792458, AU: 149597870700 },
  presetIds: ['circular', 'elliptical', 'near-parabolic', 'unbound', 'equal-mass', 'radial'],
} as const satisfies {
  readonly presetIds: readonly PresetId[];
  readonly name: string;
  readonly version: string;
  readonly status: 'engine-candidate';
  readonly frame: 'barycentric-inertial-2d';
  readonly integrator: 'velocity-verlet-fixed-step';
  readonly constantSet: string;
  readonly constantsSI: Readonly<{ G: number; c: number; AU: number }>;
};

export interface ScenarioSI {
  readonly massAKg: number;
  readonly massBKg: number;
  readonly separationM: number;
  readonly relativeSpeedMps: number;
  readonly angleRad: number;
  readonly presetId?: PresetId;
}

export interface AppliedScenario extends ScenarioSI {
  readonly modelVersion: string;
  readonly constantSet: string;
  readonly gravitationalConstantSI: number;
  readonly schemaVersion: number;
  readonly gravitationalParameter: number;
  readonly lengthScaleM: number;
  readonly velocityScaleMps: number;
  readonly timeScaleS: number;
  readonly dimensionlessStep: number;
  readonly guardM: number;
  readonly validated: true;
}

export type RunStatus = 'ready' | 'running' | 'paused' | 'terminal';
export type TerminalReason = 'close-approach' | 'range-limit' | 'time-limit' | 'step-limit' | 'nonfinite' | 'speed-limit' | 'numerical-error' | 'worker-error';
export interface SolverState {
  readonly position: Vec2;
  readonly velocity: Vec2;
  readonly stepIndex: number;
  readonly dimensionlessTime: number;
  readonly status: RunStatus;
}

export type OrbitCategory = 'radial' | 'near-circular' | 'elliptical' | 'near-parabolic' | 'hyperbolic';

export interface Diagnostics {
  readonly initialCategory: OrbitCategory;
  readonly initialEccentricity: number;
  readonly periodSeconds: number | null;
  readonly separationM: number;
  readonly relativeSpeedMps: number;
  readonly specificEnergyJPerKg: number;
  readonly specificAngularMomentumM2PerS: number;
  readonly energyResidualNormalized: number;
  readonly angularMomentumResidualNormalized: number;
}

export interface SolverSnapshot {
  readonly runId: string;
  readonly sequence: number;
  readonly stepIndex: number;
  readonly elapsedSeconds: number;
  readonly positionAM: Vec2;
  readonly positionBM: Vec2;
  readonly velocityAMps: Vec2;
  readonly velocityBMps: Vec2;
  readonly status: RunStatus;
  readonly diagnostics: Diagnostics;
  readonly stopReason: TerminalReason | null;
}
