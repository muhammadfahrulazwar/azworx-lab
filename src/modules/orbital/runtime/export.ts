// SPDX-License-Identifier: Apache-2.0
import { ORBITAL_MODEL } from '../model/contracts';
import type { ScenarioSI } from '../model/contracts';
import type { PreparedScenario } from '../model/scenario';
import { MAX_COMPACTNESS, MAX_RELATIVE_BETA, MAX_STEPS, MAX_TIME_NORMALIZED, RANGE_NORMALIZED } from '../model/physics';
import type { Update } from './scheduler';
export function experimentExport(applied:ScenarioSI, scenario:PreparedScenario, update:Update) {
  return {schemaVersion:1,appVersion:'0.1.0-mission03.0',modelVersion:ORBITAL_MODEL.version,constantSet:ORBITAL_MODEL.constantSet,
    constantsSI:ORBITAL_MODEL.constantsSI,units:'SI (kg,m,s,rad)',frame:ORBITAL_MODEL.frame,integrator:ORBITAL_MODEL.integrator,
    scenario:applied,scales:{lengthM:scenario.lengthScaleM,velocityMps:scenario.velocityScaleMps,timeS:scenario.timeScaleS},
    delta:scenario.dimensionlessStep,stepSeconds:scenario.dimensionlessStep*scenario.timeScaleS,guardM:scenario.guardM,
    limits:{rangeM:RANGE_NORMALIZED*scenario.lengthScaleM,maxSteps:MAX_STEPS,maxTimeNormalized:MAX_TIME_NORMALIZED,maxCompactness:MAX_COMPACTNESS,maxRelativeBeta:MAX_RELATIVE_BETA},
    lastSnapshot:update.snapshot,closeApproachBracketNormalized:update.bracket, exportedAt:new Date().toISOString()};
}
