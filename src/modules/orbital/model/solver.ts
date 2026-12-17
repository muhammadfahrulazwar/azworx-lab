// SPDX-License-Identifier: Apache-2.0
import { ORBITAL_MODEL } from './contracts';
import type { ScenarioSI, SolverSnapshot, SolverState, TerminalReason, Vec2 } from './contracts';
import { prepareScenario } from './scenario';
import type { PreparedScenario } from './scenario';
import { acceleration, barycentric, finiteVec, GUARD_NORMALIZED, invariants, MAX_RELATIVE_BETA, MAX_STEPS, MAX_TIME_NORMALIZED, norm, RANGE_NORMALIZED, scaledInvariants, segmentMinimumDistance } from './physics';
import type { Invariants } from './physics';

/** QA-only options may reduce default step/caps, never enlarge the physical envelope. */
export interface RunOptions {
  readonly stepScale?: number;
  readonly maxSteps?: number;
  readonly maxTimeNormalized?: number;
}
interface ResolvedOptions {
  readonly stepScale: number;
  readonly maxSteps: number;
  readonly maxTimeNormalized: number;
}
export interface CandidateMetrics extends Invariants {
  readonly energyResidual: number;
  readonly angularMomentumResidual: number;
  readonly warning: boolean;
}
export type CandidateInspection = {readonly ok:true; readonly metrics:CandidateMetrics} |
  {readonly ok:false; readonly reason:TerminalReason};

export interface OrbitalRun {
  readonly scenario: PreparedScenario;
  readonly options: ResolvedOptions;
  readonly delta: number;
  readonly state: SolverState;
  readonly metrics: CandidateMetrics;
  readonly reason: TerminalReason | null;
  readonly approachBracketNormalized: readonly [number, number] | null;
}

function optionsOf(options: RunOptions): ResolvedOptions {
  const stepScale = options.stepScale ?? 1, maxSteps = options.maxSteps ?? MAX_STEPS,
    maxTimeNormalized = options.maxTimeNormalized ?? MAX_TIME_NORMALIZED;
  if (!Number.isFinite(stepScale) || stepScale <= 0 || stepScale > 1 ||
      !Number.isSafeInteger(maxSteps) || maxSteps < 1 || maxSteps > MAX_STEPS ||
      !Number.isFinite(maxTimeNormalized) || maxTimeNormalized <= 0 || maxTimeNormalized > MAX_TIME_NORMALIZED) {
    throw new RangeError('Unsupported run limits or refinement.');
  }
  return {stepScale, maxSteps, maxTimeNormalized};
}

/** Reject unsafe/unrepresentable candidate before committing it. No force evaluation here. */
export function inspectCandidate(scenario: PreparedScenario, x: Vec2, w: Vec2): CandidateInspection {
  if (!finiteVec(x) || !finiteVec(w)) return {ok:false,reason:'nonfinite'};
  const r = norm(x), speed = norm(w);
  if (!Number.isFinite(r) || !Number.isFinite(speed)) return {ok:false,reason:'nonfinite'};
  if (r <= GUARD_NORMALIZED) return {ok:false,reason:'close-approach'};
  if (speed * scenario.velocityScaleMps / ORBITAL_MODEL.constantsSI.c > MAX_RELATIVE_BETA) return {ok:false,reason:'speed-limit'};
  const values = invariants(x,w);
  const energyResidual = Math.abs(values.energy-scenario.elements.energy);
  const angularMomentumResidual = Math.abs(values.angularMomentum-scenario.elements.angularMomentum);
  if (![values.energy,values.angularMomentum,energyResidual,angularMomentumResidual].every(Number.isFinite)) return {ok:false,reason:'nonfinite'};
  if (energyResidual > 1e-2 || angularMomentumResidual > 1e-5) return {ok:false,reason:'numerical-error'};
  return {ok:true,metrics:{...values,energyResidual,angularMomentumResidual,warning:energyResidual>1e-3||angularMomentumResidual>1e-7}};
}

export function createRun(input:ScenarioSI, requested:RunOptions={}):OrbitalRun {
  const scenario=prepareScenario(input), options=optionsOf(requested), delta=scenario.dimensionlessStep*options.stepScale;
  if (!Number.isFinite(delta)||delta<=0) throw new RangeError('Fixed step is not representable.');
  const initial=inspectCandidate(scenario,scenario.initialPosition,scenario.initialVelocity);
  if(!initial.ok) throw new RangeError('Invalid initial candidate: '+initial.reason);
  return {scenario,options,delta,state:{position:scenario.initialPosition,velocity:scenario.initialVelocity,
    stepIndex:0,dimensionlessTime:0,status:'ready'},metrics:initial.metrics,reason:null,approachBracketNormalized:null};
}

function stop(run:OrbitalRun, reason:TerminalReason, bracket:readonly [number,number]|null=null):OrbitalRun {
  return {...run,state:{...run.state,status:'terminal'},reason,approachBracketNormalized:bracket};
}

/** One constant normalized kick-drift-kick step. A rejected candidate never replaces
 * last accepted finite physical state. Terminal accepted states retain their step count.
 * The engine has no wall-clock, rendering, speed-multiplier input or side effects.
 */
export function stepRun(run:OrbitalRun):OrbitalRun {
  if(run.reason!==null||run.state.status==='terminal') return run;
  const {scenario,state,delta,options}=run;
  const n=state.stepIndex+1, nextTime=n*delta;
  if(n>options.maxSteps) return stop(run,'step-limit');
  if(nextTime>options.maxTimeNormalized) return stop(run,'time-limit');
  const x=state.position,w=state.velocity;
  if(!finiteVec(x)||!finiteVec(w)) return stop(run,'nonfinite');
  const a=acceleration(x);
  const half:Vec2=[w[0]+delta*a[0]/2,w[1]+delta*a[1]/2];
  const candidate:Vec2=[x[0]+delta*half[0],x[1]+delta*half[1]];
  const closest=segmentMinimumDistance(x,candidate);
  if(!Number.isFinite(closest)) return stop(run,'nonfinite');
  if(closest<=GUARD_NORMALIZED) return stop(run,'close-approach',[state.dimensionlessTime,nextTime]);
  const aNext=acceleration(candidate);
  const velocity:Vec2=[half[0]+delta*aNext[0]/2,half[1]+delta*aNext[1]/2];
  const checked=inspectCandidate(scenario,candidate,velocity);
  if(!checked.ok) return stop(run,checked.reason);
  const result:OrbitalRun={...run,state:{position:candidate,velocity,stepIndex:n,dimensionlessTime:nextTime,status:'paused'},
    metrics:checked.metrics,reason:null,approachBracketNormalized:null};
  if(norm(candidate)>=RANGE_NORMALIZED) return stop(result,'range-limit');
  if(n>=options.maxSteps) return stop(result,'step-limit');
  if((n+1)*delta>options.maxTimeNormalized) return stop(result,'time-limit');
  return result;
}

export function resetRun(run:OrbitalRun):OrbitalRun {
  return createRun(run.scenario,run.options);
}

/** Canonical, committed SI projection for consumption by a future scheduler/renderer. */
export function snapshot(run:OrbitalRun,runId:string,sequence:number):SolverSnapshot {
  const {scenario,state,metrics}=run;
  const pos=barycentric(state.position,scenario.massAKg,scenario.massBKg,scenario.lengthScaleM);
  const vel=barycentric(state.velocity,scenario.massAKg,scenario.massBKg,scenario.velocityScaleMps);
  const scaled=scaledInvariants(metrics,scenario);
  return {runId,sequence,stepIndex:state.stepIndex,elapsedSeconds:state.dimensionlessTime*scenario.timeScaleS,
    positionAM:pos.a,positionBM:pos.b,velocityAMps:vel.a,velocityBMps:vel.b,status:state.status,
    diagnostics:{initialCategory:scenario.elements.category,initialEccentricity:scenario.elements.eccentricity,
      periodSeconds:scenario.elements.periodNormalized===null?null:scenario.elements.periodNormalized*scenario.timeScaleS,
      separationM:norm(state.position)*scenario.lengthScaleM,relativeSpeedMps:norm(state.velocity)*scenario.velocityScaleMps,
      specificEnergyJPerKg:scaled.energy,specificAngularMomentumM2PerS:scaled.angularMomentum,
      energyResidualNormalized:metrics.energyResidual,angularMomentumResidualNormalized:metrics.angularMomentumResidual},
    stopReason:run.reason};
}
