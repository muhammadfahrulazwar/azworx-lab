// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { ORBITAL_MODEL } from '../../src/modules/orbital/model/contracts';
import type { ScenarioSI, Vec2 } from '../../src/modules/orbital/model/contracts';
import { acceleration, barycentric, conicSegments, GUARD_NORMALIZED, MAX_STEPS, MAX_TIME_NORMALIZED, segmentMinimumDistance } from '../../src/modules/orbital/model/physics';
import { prepareScenario, preset, readDraft } from '../../src/modules/orbital/model/scenario';
import { createRun, inspectCandidate, resetRun, snapshot, stepRun } from '../../src/modules/orbital/model/solver';
import type { OrbitalRun } from '../../src/modules/orbital/model/solver';
import { fromSI, parseFinite, toSI } from '../../src/modules/orbital/model/units';
import { circular, distance, ellipse, invariantOracle } from './oracle';
import type { RefState } from './oracle';

const C={G:6.67430e-11,c:299792458,AU:149597870700};
const standard={massAKg:2e30,massBKg:6e24,separationM:C.AU};
function synthetic(ratio:number,theta=Math.PI/2,masses=standard):ScenarioSI {
  return {...masses,relativeSpeedMps:ratio*Math.sqrt(C.G*(masses.massAKg+masses.massBKg)/masses.separationM),angleRad:theta};
}
function r(run:OrbitalRun):number {return Math.hypot(...run.state.position);}
function metric(id:string,values:Record<string,unknown>):void {console.log('LAB_SCI_METRIC '+JSON.stringify({id,...values}));}
function close(actual:number,expected:number,tol:number):void {expect(Math.abs(actual-expected)).toBeLessThanOrEqual(tol);}
function fixedSteps(run:OrbitalRun,count:number):OrbitalRun {
  for(let i=0;i<count;i++){run=stepRun(run);if(run.reason!==null)break;}
  return run;
}
function compareSeries(input:ScenarioSI,T:number,reference:(s:number)=>RefState,periods:number) {
  let run=createRun(input);
  const initial=invariantOracle(run.state.position,run.state.velocity);
  const steps=Math.floor(periods*T/run.delta);
  let maxX=0,maxW=0,maxE=0,maxH=0,minR=1,maxR=1,firstPeriod=NaN;
  for(let i=0;i<steps;i++){
    const old=run.state;
    run=stepRun(run);
    if(run.reason!==null) throw new Error('Unexpected terminal '+run.reason+' at '+run.state.stepIndex);
    const {position,velocity,dimensionlessTime}=run.state,ref=reference(dimensionlessTime);
    maxX=Math.max(maxX,distance(position,ref.x)); maxW=Math.max(maxW,distance(velocity,ref.w));
    const inv=invariantOracle(position,velocity);
    maxE=Math.max(maxE,Math.abs(inv.energy-initial.energy));maxH=Math.max(maxH,Math.abs(inv.h-initial.h));
    minR=Math.min(minR,r(run));maxR=Math.max(maxR,r(run));
    if(Number.isNaN(firstPeriod)&&old.position[1]<0&&position[1]>=0&&position[0]>0){
      firstPeriod=old.dimensionlessTime+run.delta*(-old.position[1])/(position[1]-old.position[1]);
    }
  }
  return {steps,delta:run.delta,maxX,maxW,maxE,maxH,minR,maxR,periodRelativeError:Math.abs(firstPeriod-T)/T};
}

describe('LAB-SCI S01–S12 (independent analytic and numerical checks)',()=>{
  it('S01 constants, SI dimensions and strict conversion round trips',()=>{
    expect(ORBITAL_MODEL.constantsSI).toEqual(C);
    const units=[['distance','m'],['distance','km'],['distance','AU'],['speed','m/s'],['speed','km/s'],
      ['mass','kg'],['time','s'],['time','h'],['time','d'],['angle','deg'],['angle','rad']] as const;
    let maxError=0;
    for(const [q,u] of units)for(const x of [1e-9,1,3.141592653589793,1e12,-1e6,0]){
      const back=fromSI(toSI(x,q,u),q,u);
      if(x===0)expect(back).toBe(0);else maxError=Math.max(maxError,Math.abs(back-x)/Math.abs(x));
    }
    expect(maxError).toBeLessThanOrEqual(1e-12);
    expect(toSI('1e2','distance','km')).toBe(100000);
    expect(toSI(1,'time','d')).toBe(86400);
    expect(toSI(1,'speed','km/s')).toBe(1000);
    expect(toSI(1,'distance','AU')).toBe(C.AU);
    // Independently check scale identities: V^2 L=mu, tau V=L, dimensional G(mA+mB).
    const p=prepareScenario(synthetic(1));
    close(p.velocityScaleMps**2*p.lengthScaleM/p.gravitationalParameter,1,1e-12);
    close(p.timeScaleS*p.velocityScaleMps/p.lengthScaleM,1,1e-12);
    close(p.gravitationalParameter/(C.G*(standard.massAKg+standard.massBKg)),1,1e-12);
    metric('S01',{maxRoundTripRelativeError:maxError,constantSet:'CODATA-2022/IAU-2012'});
  });

  it('S02 inverse-square acceleration, pair forces and barycentric residuals',()=>{
    expect(acceleration([1,0])[0]).toBe(-1);
    expect(acceleration([1,0])[1]).toBeCloseTo(0,15);
    close(acceleration([2,0])[0],-0.25,1e-15);
    const inputs=[synthetic(1),preset('equal-mass'),synthetic(1,Math.PI/2,{massAKg:1e12,massBKg:1e31,separationM:1e13}),
      synthetic(1,Math.PI/2,{massAKg:1e31,massBKg:1e12,separationM:1e13})];
    let maxCenter=0,maxMomentum=0,maxForce=0;
    for(const input of inputs){
      let run=createRun(input);
      for(let i=0;i<=20;i++){
        const s=snapshot(run,'test',i),M=input.massAKg+input.massBKg,L=input.separationM,V=run.scenario.velocityScaleMps;
        const massWeighted=(a:Vec2,b:Vec2,scale:number)=>Math.hypot((input.massAKg*a[0]+input.massBKg*b[0])/(M*scale),(input.massAKg*a[1]+input.massBKg*b[1])/(M*scale));
        maxCenter=Math.max(maxCenter,massWeighted(s.positionAM,s.positionBM,L));
        maxMomentum=Math.max(maxMomentum,massWeighted(s.velocityAMps,s.velocityBMps,V));
        // Reconstruct accelerations from independent mass fractions and compare equal/opposite forces.
        const ar=acceleration(run.state.position),pair=barycentric(ar,input.massAKg,input.massBKg,V**2/L);
        const fA=pair.a.map(x=>input.massAKg*x), fB=pair.b.map(x=>input.massBKg*x);
        maxForce=Math.max(maxForce,Math.hypot(fA[0]!+fB[0]!,fA[1]!+fB[1]!)/Math.hypot(...fB));
        close(run.scenario.gravitationalParameter/(C.G*M),1,1e-12);
        run=stepRun(run);
      }
    }
    expect(maxCenter).toBeLessThanOrEqual(1e-12);
    expect(maxMomentum).toBeLessThanOrEqual(1e-12);
    expect(maxForce).toBeLessThanOrEqual(1e-12);
    metric('S02',{maxCenter,maxMomentum,maxForce});
  });

  it('S03 circular trajectory over 10 periods, phase and conserved quantities',()=>{
    const stats=compareSeries(synthetic(1),2*Math.PI,circular,10);
    expect(stats.maxX).toBeLessThanOrEqual(2e-3);
    expect(stats.maxW).toBeLessThanOrEqual(2e-3);
    expect(Math.max(1-stats.minR,stats.maxR-1)).toBeLessThanOrEqual(1e-4);
    expect(stats.maxE).toBeLessThanOrEqual(1e-5);
    expect(stats.maxH).toBeLessThanOrEqual(1e-9);
    expect(stats.periodRelativeError).toBeLessThanOrEqual(1e-3);
    metric('S03',stats);
  });

  it('S04 two eccentric ellipses against independent Kepler equation',()=>{
    const results=[];
    for(const [ratio,a,e,q] of [[0.8,1/1.36,0.36,0.64/1.36],[Math.sqrt(0.4),0.625,0.6,0.25]] as const){
      const T=2*Math.PI*a**1.5;
      expect(distance(ellipse(0,a,e).x,[1,0])).toBeLessThan(1e-12);
      expect(distance(ellipse(0,a,e).w,[0,ratio])).toBeLessThan(1e-12);
      close(Math.hypot(...ellipse(T/2,a,e).x),q,1e-12);
      const initial=prepareScenario(synthetic(ratio)).elements;
      expect(initial.category).toBe('elliptical');
      close(initial.eccentricity,e,1e-12);
      close(initial.semimajorAxis!,a,1e-12);
      close(initial.pericentre!,q,1e-12);
      close(initial.periodNormalized!,T,1e-12);
      const stats=compareSeries(synthetic(ratio),T,s=>ellipse(s,a,e),10);
      expect(stats.maxX).toBeLessThanOrEqual(5e-3);
      expect(stats.maxW).toBeLessThanOrEqual(1e-2);
      expect(stats.maxE).toBeLessThanOrEqual(1e-4);
      expect(stats.maxH).toBeLessThanOrEqual(1e-9);
      expect(Math.abs(stats.minR-q)).toBeLessThanOrEqual(0.002);
      expect(Math.abs(stats.maxR-1)).toBeLessThanOrEqual(0.002);
      expect(stats.periodRelativeError).toBeLessThanOrEqual(0.002);
      results.push({e,q,...stats});
    }
    metric('S04',{fixtures:results});
  });

  it('S05 near-parabolic and hyperbolic energy, finite outward segment, no false period',()=>{
    const near=createRun(preset('near-parabolic'));
    expect(near.scenario.elements.category).toBe('near-parabolic');
    expect(Math.abs(near.scenario.elements.energy)).toBeLessThanOrEqual(1e-6);
    expect(snapshot(near,'p',0).diagnostics.periodSeconds).toBeNull();
    let run=createRun(preset('unbound'));
    const e0=run.scenario.elements.energy,h0=run.scenario.elements.angularMomentum;
    expect(run.scenario.elements.category).toBe('hyperbolic');
    close(e0,0.21,1e-12);close(run.scenario.elements.eccentricity,1.42,1e-12);
    let maxE=0,maxH=0;
    while(r(run)<10&&run.reason===null){
      run=stepRun(run);
      const iv=invariantOracle(run.state.position,run.state.velocity);
      maxE=Math.max(maxE,Math.abs(iv.energy-e0));maxH=Math.max(maxH,Math.abs(iv.h-h0));
      if(!Number.isFinite(r(run))||!Number.isFinite(iv.energy))throw new Error('Invalid trace');
    }
    expect(run.reason).toBeNull();
    expect(r(run)).toBeGreaterThanOrEqual(10);
    expect(maxE).toBeLessThanOrEqual(1e-4);expect(maxH).toBeLessThanOrEqual(1e-9);
    const nearTrace=fixedSteps(near,Math.floor(10/near.delta));
    expect(nearTrace.reason).toBeNull();expect(Number.isFinite(r(nearTrace))).toBe(true);
    expect(snapshot(nearTrace,'p',1).diagnostics.periodSeconds).toBeNull();
    const conic=conicSegments(run.scenario.elements).flat();
    expect(conic.length).toBeGreaterThan(0);
    expect(conic.every(x=>Math.hypot(...x)<=50&&Math.hypot(...x)>0.01)).toBe(true);
    expect(prepareScenario(synthetic(Math.sqrt(2*(1+0.99e-6)))).elements.category).toBe('near-parabolic');
    expect(prepareScenario(synthetic(Math.sqrt(2*(1+1.01e-6)))).elements.category).toBe('hyperbolic');
    expect(prepareScenario(synthetic(Math.sqrt(2*(1-1.01e-6)))).elements.category).toBe('elliptical');
    const predictedCircle=conicSegments(prepareScenario(preset('circular')).elements).flat();
    expect(predictedCircle.length).toBeGreaterThan(0);
    expect(Math.abs(Math.hypot(...predictedCircle[0]!)-1)).toBeLessThanOrEqual(1e-12);
    metric('S05',{nearEnergy:near.scenario.elements.energy,reachedRadius:r(run),maxE,maxH,nearRadius:r(nearTrace)});
  });

  it('S06 second-order refinement at identical dimensionless time',()=>{
    const rows=[];
    for(const [ratio,a,e] of [[0.8,1/1.36,0.36],[Math.sqrt(0.4),0.625,0.6]] as const){
      const input=synthetic(ratio),base=createRun(input),T=2*Math.PI*a**1.5,n=Math.floor(T/base.delta),t=n*base.delta;
      const ref=ellipse(t,a,e);
      const errors=[1,2,4].map(k=>{
        const o=fixedSteps(createRun(input,{stepScale:1/k}),n*k);
        expect(o.reason).toBeNull();close(o.state.dimensionlessTime,t,1e-12);
        return distance(o.state.position,ref.x);
      });
      const ratios=[errors[0]!/errors[1]!,errors[1]!/errors[2]!];
      for(const ratioError of ratios){expect(ratioError).toBeGreaterThanOrEqual(3);expect(ratioError).toBeLessThanOrEqual(5);}
      rows.push({e,time:t,errors,ratios});
    }
    metric('S06',{rows});
  });

  it('S07 retrograde mirror, canonical angles, radial speed not circular',()=>{
    const a=createRun(synthetic(1)),b=createRun(synthetic(1,-Math.PI/2));
    let plus=a,minus=b,maxMirror=0;
    for(let n=0;n<Math.floor(2*Math.PI/a.delta);n++){
      plus=stepRun(plus);minus=stepRun(minus);
      maxMirror=Math.max(maxMirror,distance(plus.state.position,[minus.state.position[0],-minus.state.position[1]]),
        distance(plus.state.velocity,[minus.state.velocity[0],-minus.state.velocity[1]]));
    }
    expect(maxMirror).toBeLessThanOrEqual(1e-10);
    close(minus.scenario.elements.angularMomentum,-1,1e-12);
    const expected=[[90,[0,1]],[-90,[0,-1]],[0,[1,0]],[180,[-1,0]],[-180,[-1,0]]] as const;
    for(const [deg,vector] of expected){
      const p=prepareScenario({...synthetic(1),angleRad:toSI(deg,'angle','deg')});
      expect(distance(p.initialVelocity,vector)).toBeLessThan(1e-12);
    }
    expect(prepareScenario(synthetic(1,0)).elements.category).toBe('radial');
    expect(prepareScenario(synthetic(1,Math.PI)).angleRad).toBe(-Math.PI);
    metric('S07',{maxMirror,retrogradeH:minus.scenario.elements.angularMomentum});
  });

  it('S08 radial guard, near radial degeneracy and segment-crossing rejection',()=>{
    expect(segmentMinimumDistance([0.02,0],[-0.02,0])).toBe(0);
    expect(()=>acceleration([GUARD_NORMALIZED,0])).toThrow();
    expect(()=>acceleration([0,0])).toThrow();
    const rows=[];
    for(const input of [preset('radial'),synthetic(0.1,1e-9)]){
      let run=createRun(input),previous=run,monotonic=true;
      expect(run.scenario.elements.category).toBe('radial');
      expect(conicSegments(run.scenario.elements)).toEqual([]);
      expect(snapshot(run,'r',0).diagnostics.periodSeconds).toBeNull();
      while(run.reason===null){
        previous=run;run=stepRun(run);
        if(r(run)>r(previous)+1e-14&&input.relativeSpeedMps===0)monotonic=false;
      }
      expect(run.reason).toBe('close-approach');
      expect(monotonic).toBe(true);
      expect(run.state.position).toEqual(previous.state.position);
      expect(run.state.stepIndex).toBe(previous.state.stepIndex);
      expect(r(run)).toBeGreaterThan(GUARD_NORMALIZED);
      expect(run.approachBracketNormalized).toEqual([previous.state.dimensionlessTime,(previous.state.stepIndex+1)*run.delta]);
      rows.push({steps:run.state.stepIndex,lastRadius:r(run),bracket:run.approachBracketNormalized});
    }
    // Test-only crafted drift: both ends outside, entire segment crosses guard.
    const base=createRun(preset('radial'));
    const crafted:OrbitalRun={...base,delta:0.01,state:{...base.state,position:[0.02,0],velocity:[-2,0]}};
    const stop=stepRun(crafted);
    expect(stop.reason).toBe('close-approach');expect(stop.state.position).toEqual([0.02,0]);
    expect(stop.state.stepIndex).toBe(0);expect(stop.approachBracketNormalized).toEqual([0,0.01]);
    metric('S08',{rows,craftedSegmentRejected:true});
  },30000);

  it('S09 strict input domain, preservation, candidate nonfinite/overspeed/drift handling',()=>{
    for(const value of ['', ' ', NaN, Infinity, '-Infinity','0x12','1e','1 2',null,undefined,true])expect(()=>parseFinite(value)).toThrow();
    expect(()=>toSI(Number.MAX_VALUE,'distance','AU')).toThrow();
    expect(()=>toSI(1,'mass','km')).toThrow();
    expect(()=>toSI(1,'distance','constructor')).toThrow();
    expect(()=>readDraft({massA:'',massB:1e14,separation:1e8,separationUnit:'m',speed:0,speedUnit:'m/s',angle:0,angleUnit:'deg'})).toThrow();
    const accepted=[
      synthetic(0,0,{massAKg:1e12,massBKg:1e12,separationM:1e6}),
      synthetic(3,Math.PI,{massAKg:1e31,massBKg:1e31,separationM:1e13}),
      synthetic(1,-Math.PI,{massAKg:1e12,massBKg:1e31,separationM:1e13}),
    ];
    for(const i of accepted)expect(prepareScenario(i).validated).toBe(true);
    const i=synthetic(1), invalid:ScenarioSI[]=[
      {...i,massAKg:0},{...i,massBKg:-1},{...i,massAKg:1e11},{...i,massAKg:Infinity},
      {...i,massBKg:1e32},{...i,separationM:0},{...i,separationM:1e14},{...i,separationM:NaN},
      {...i,relativeSpeedMps:-1},{...i,relativeSpeedMps:synthetic(3).relativeSpeedMps*1.0001},
      {...i,angleRad:Math.PI+0.001},{...i,angleRad:NaN},
      {...i,massAKg:1e31,massBKg:1e31,separationM:1e6},
    ];
    const prior=createRun(i), before=JSON.stringify(prior);
    for(const value of invalid)expect(()=>createRun(value)).toThrow();
    expect(JSON.stringify(prior)).toBe(before);
    const p=prior.scenario;
    expect(inspectCandidate(p,[NaN,0],[0,1])).toEqual({ok:false,reason:'nonfinite'});
    expect(inspectCandidate(p,[1,0],[0,Infinity])).toEqual({ok:false,reason:'nonfinite'});
    expect(inspectCandidate(p,[1,0],[0,1e4])).toEqual({ok:false,reason:'speed-limit'});
    expect(inspectCandidate(p,[1,0],[0,1.1])).toEqual({ok:false,reason:'numerical-error'});
    const warned=inspectCandidate(p,[1,0],[0.05,1]);expect(warned.ok&&warned.metrics.warning).toBe(true);
    expect(inspectCandidate(p,[0.01,0],[0,1])).toEqual({ok:false,reason:'close-approach'});
    for(const opts of [{maxSteps:MAX_STEPS+1},{maxTimeNormalized:MAX_TIME_NORMALIZED+1},{stepScale:2},{stepScale:0}])expect(()=>createRun(i,opts)).toThrow();
    metric('S09',{accepted:accepted.length,rejectedScenarios:invalid.length,priorPreserved:true});
  });

  it('S10 outer guard, time and fixed-step caps, reset recovery',()=>{
    let run=createRun(preset('unbound'));
    while(run.reason===null)run=stepRun(run);
    expect(run.reason).toBe('range-limit');expect(r(run)).toBeGreaterThanOrEqual(50);
    expect(run.scenario.elements.category).toBe('hyperbolic');
    const input=synthetic(1),base=createRun(input);
    const capped=fixedSteps(createRun(input,{maxSteps:3}),100);
    expect(capped.reason).toBe('step-limit');expect(capped.state.stepIndex).toBe(3);
    const maxTime=2.5*base.delta,time=fixedSteps(createRun(input,{maxTimeNormalized:maxTime}),100);
    expect(time.reason).toBe('time-limit');expect(time.state.stepIndex).toBe(2);
    expect(time.state.dimensionlessTime).toBeLessThanOrEqual(maxTime);
    expect(stepRun(time)).toBe(time);
    const reset=resetRun(time);expect(reset.state.stepIndex).toBe(0);expect(reset.state.dimensionlessTime).toBe(0);expect(reset.reason).toBeNull();
    expect(reset.delta).toBe(time.delta);expect(reset.options).toEqual(time.options);
    metric('S10',{rangeRadius:r(run),rangeSteps:run.state.stepIndex,stepCap:capped.state.stepIndex,timeCap:maxTime,acceptedTime:time.state.dimensionlessTime});
  });

  it('S11 scale invariance and deterministic boundary/seeded refinement sweep',()=>{
    const scales=[{massAKg:1e12,massBKg:1e12,separationM:1e6},
      {massAKg:1e31,massBKg:1e12,separationM:1e13},{massAKg:1e12,massBKg:1e31,separationM:1e13},
      {massAKg:1e25,massBKg:1e25,separationM:1e9},standard];
    const ref=fixedSteps(createRun(synthetic(0.8)),1000);
    let scaleError=0;
    for(const scale of scales){
      const other=fixedSteps(createRun(synthetic(0.8,Math.PI/2,scale)),1000);
      scaleError=Math.max(scaleError,distance(ref.state.position,other.state.position),distance(ref.state.velocity,other.state.velocity));
      close(other.scenario.timeScaleS*other.scenario.velocityScaleMps/scale.separationM,1,1e-12);
      const out=snapshot(other,'scale',1000);
      close(out.diagnostics.separationM/scale.separationM,r(other),1e-12);
      close(out.diagnostics.relativeSpeedMps/other.scenario.velocityScaleMps,Math.hypot(...other.state.velocity),1e-12);
    }
    expect(scaleError).toBeLessThanOrEqual(1e-10);
    const ratios=[0,0.4,0.8,1,Math.SQRT2,2,3];
    const angles=[0,Math.PI/6,Math.PI/2,-Math.PI/2,Math.PI,-Math.PI/3];
    const sweep:ScenarioSI[]=[];
    // Pairwise deterministic grid, varying scale per row. Includes radial and retrograde.
    for(let i=0;i<ratios.length;i++)for(let j=0;j<angles.length;j++)
      sweep.push(synthetic(ratios[i]!,angles[j]!,scales[(i+j)%scales.length]!));
    // Preset-boundary cases: q close to guard, initial energy/class thresholds, nearly radial.
    for(const v of [Math.sqrt(2*0.0099/(1+0.0099)),Math.sqrt(2*0.0101/(1+0.0101)),Math.sqrt(2*(1-1.01e-6)),
      Math.sqrt(2*(1+1.01e-6)),Math.sqrt(2*(1-0.99e-6)),Math.sqrt(2*(1+0.99e-6)),Math.sqrt(1-0.00101),Math.sqrt(1-0.00099)]){
      sweep.push(synthetic(v));
    }
    sweep.push(synthetic(0.1,1e-9),synthetic(0.1,-1e-9));
    let seed=0x5a17cafe;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    while(sweep.length<104){
      const ratio=0.4+2.6*random(),theta=-Math.PI+2*Math.PI*random(),scale=scales[Math.floor(random()*scales.length)]!;
      sweep.push(synthetic(ratio,theta,scale));
    }
    let maxPos=0,maxVel=0,maxE=0,maxH=0,compared=0,guardTerms=0,otherTerms=0,totalSteps=0,guardTimeGapMax=0,guardRadiusGapMax=0;
    const fails:string[]=[];
    const caseRows=[];
    let resourceHorizonCases=0;
    for(const [caseIndex,input] of sweep.entries()){
      let coarse=createRun(input),fine=createRun(input,{stepScale:0.5});
      // The comparison horizon must be terminal-free in both runs. The refined
      // path takes two accepted steps per coarse step and has the same 5M cap.
      // Stop one coarse step before either resource cap, not at a different time.
      const target=Math.floor(10/coarse.delta);
      const budget=Math.min(target,coarse.options.maxSteps-1,Math.floor((fine.options.maxSteps-1)/2),
        Math.floor(coarse.options.maxTimeNormalized/coarse.delta),Math.floor(fine.options.maxTimeNormalized/(2*fine.delta)));
      let caseMaxPos=0,caseMaxVel=0,caseMaxE=0,caseMaxH=0;
      for(let n=0;n<budget;n++){
        coarse=stepRun(coarse);fine=stepRun(fine);fine=stepRun(fine);
        if(coarse.reason!==null||fine.reason!==null)break;
        if(!Number.isFinite(r(coarse))||!Number.isFinite(r(fine)))throw new Error('Nonfinite case '+caseIndex);
        caseMaxPos=Math.max(caseMaxPos,distance(coarse.state.position,fine.state.position));
        caseMaxVel=Math.max(caseMaxVel,distance(coarse.state.velocity,fine.state.velocity));
        const iv=invariantOracle(coarse.state.position,coarse.state.velocity);
        caseMaxE=Math.max(caseMaxE,Math.abs(iv.energy-coarse.scenario.elements.energy));
        caseMaxH=Math.max(caseMaxH,Math.abs(iv.h-coarse.scenario.elements.angularMomentum));
        compared++;
      }
      // If one discretization meets an event first, finish the other to the same horizon.
      if(coarse.reason!==null||fine.reason!==null){
        if(coarse.reason===null)coarse=fixedSteps(coarse,budget-coarse.state.stepIndex);
        if(fine.reason===null)fine=fixedSteps(fine,2*budget-fine.state.stepIndex);
        if(coarse.reason==='close-approach'&&fine.reason==='close-approach'){
          guardTerms++;
          const cb=coarse.approachBracketNormalized,fb=fine.approachBracketNormalized;
          if(!cb||!fb||r(coarse)<=GUARD_NORMALIZED||r(fine)<=GUARD_NORMALIZED||
            cb[1]<=cb[0]||fb[1]<=fb[0]||r(coarse)>0.012||r(fine)>0.012)fails.push('unstable guard '+caseIndex);
          else{
            const gap=Math.abs(cb[0]-fb[0]),radiusGap=Math.abs(r(coarse)-r(fine));
            guardTimeGapMax=Math.max(guardTimeGapMax,gap);guardRadiusGapMax=Math.max(guardRadiusGapMax,radiusGap);
            if(gap>0.01||radiusGap>0.002)fails.push('guard refinement '+caseIndex);
          }
        }else{
          otherTerms++;
          // The sweep's 10 tau horizon lies inside the global resource caps. Numerical
          // drift/nonfiniteness is a failure, even if production fail-closes.
          if(coarse.reason!==fine.reason||!['range-limit','speed-limit'].includes(coarse.reason??''))fails.push('terminal mismatch '+caseIndex+' '+coarse.reason+'/'+fine.reason);
        }
      }
      if(budget<target&&coarse.reason===null&&fine.reason===null)resourceHorizonCases++;
      caseRows.push({caseIndex,massAKg:input.massAKg,massBKg:input.massBKg,separationM:input.separationM,
        speedRatio:input.relativeSpeedMps/coarse.scenario.velocityScaleMps,angleRad:input.angleRad,
        delta:coarse.delta,targetTime:budget*coarse.delta,coarseSteps:coarse.state.stepIndex,
        refinedSteps:fine.state.stepIndex,coarseReason:coarse.reason,refinedReason:fine.reason,
        coarseBracket:coarse.approachBracketNormalized,refinedBracket:fine.approachBracketNormalized,
        maxPos:caseMaxPos,maxVel:caseMaxVel,maxE:caseMaxE,maxH:caseMaxH});
      if(caseMaxPos>1e-2||caseMaxVel>1e-2||caseMaxE>1e-3||caseMaxH>1e-7)fails.push('accuracy '+caseIndex+' '+[caseMaxPos,caseMaxVel,caseMaxE,caseMaxH].join(','));
      maxPos=Math.max(maxPos,caseMaxPos);maxVel=Math.max(maxVel,caseMaxVel);maxE=Math.max(maxE,caseMaxE);maxH=Math.max(maxH,caseMaxH);
      totalSteps+=coarse.state.stepIndex+fine.state.stepIndex;
    }
    metric('S11',{scaleError,cases:sweep.length,seed:'0x5a17cafe',compared,totalSteps,guardTerms,otherTerms,guardTimeGapMax,guardRadiusGapMax,maxPos,maxVel,maxE,maxH,resourceHorizonCases,failures:fails,caseRows});
    expect(fails).toEqual([]);
  },300000);

  it('S12 100-period bounded residuals, same-step reproducibility and immutability',()=>{
    const rows=[];
    for(const [ratio,T] of [[1,2*Math.PI],[0.8,2*Math.PI*(1/1.36)**1.5]] as const){
      const input=synthetic(ratio);
      let run=createRun(input);
      const n=Math.floor(100*T/run.delta),initial=invariantOracle(run.state.position,run.state.velocity);
      let maxE=0,maxH=0,early=0,late=0;
      for(let k=0;k<n;k++){
        run=stepRun(run);
        if(run.reason!==null)throw new Error('early terminal: '+run.reason);
        const iv=invariantOracle(run.state.position,run.state.velocity),er=Math.abs(iv.energy-initial.energy);
        maxE=Math.max(maxE,er);maxH=Math.max(maxH,Math.abs(iv.h-initial.h));
        if(k<n/10)early=Math.max(early,er);
        if(k>=n*0.9)late=Math.max(late,er);
      }
      expect(maxE).toBeLessThanOrEqual(1e-4);expect(maxH).toBeLessThanOrEqual(1e-9);
      expect(late).toBeLessThanOrEqual(Math.max(1e-10,early*1.1));
      const repeat=fixedSteps(createRun(input),n);
      expect(distance(run.state.position,repeat.state.position)).toBeLessThanOrEqual(1e-12);
      expect(distance(run.state.velocity,repeat.state.velocity)).toBeLessThanOrEqual(1e-12);
      expect(run.state.dimensionlessTime).toBe(n*run.delta);
      rows.push({ratio,n,delta:run.delta,maxE,maxH,early,late,repeatPositionError:distance(run.state.position,repeat.state.position),repeatVelocityError:distance(run.state.velocity,repeat.state.velocity)});
    }
    metric('S12',{rows});
  },30000);
});
