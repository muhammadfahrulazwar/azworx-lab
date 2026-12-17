// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { preset, prepareScenario } from '../../src/modules/orbital/model/scenario';
import { createRun, snapshot, stepRun } from '../../src/modules/orbital/model/solver';
import { appendTrail, Scheduler, TRAIL_LIMIT } from '../../src/modules/orbital/runtime/scheduler';
import type { Command, Rate, Update } from '../../src/modules/orbital/runtime/scheduler';
import { experimentExport } from '../../src/modules/orbital/runtime/export';
function harness(rate:Rate=1){
  let wall=0;const messages:Update[]=[];const scheduler=new Scheduler(v=>messages.push(v),()=>wall);
  scheduler.command({type:'init',runId:'a',commandId:1,scenario:preset('circular'),rate});
  const cmd=(type:'start'|'pause'|'step',id:number,runId='a')=>scheduler.command({type,runId,commandId:id});
  const pump=(ms:number)=>{wall+=ms;scheduler.pump();};
  const latest=()=>messages.at(-1)!;
  return {scheduler,cmd,pump,latest,messages};
}
describe('Mission 03 runtime',()=>{
  it('applies exactly one core step, acknowledges pause and ignores obsolete identities',()=>{
    const h=harness();
    h.cmd('step',2);
    const oracle=snapshot(stepRun(createRun(preset('circular'))),'a',2);
    expect(h.latest().snapshot).toEqual(oracle);
    h.cmd('start',3);h.pump(35);h.cmd('pause',4);
    const paused=h.latest().snapshot;
    h.pump(5000);expect(h.latest().snapshot).toEqual(paused);
    h.cmd('step',5,'obsolete');expect(h.latest().snapshot).toEqual(paused);
    h.cmd('step',6);expect(h.latest().snapshot.stepIndex).toBe(paused.stepIndex+1);
  });
  it('bounds work and never enlarges the physical step at high time rates',()=>{
    const h=harness(50);h.cmd('start',2);h.pump(10000);
    const u=h.latest();expect(u.snapshot.stepIndex).toBe(512);expect(u.throttled).toBe(true);
    let core=createRun(preset('circular'));for(let i=0;i<512;i++)core=stepRun(core);
    expect(u.snapshot.positionBM).toEqual(snapshot(core,'a',u.snapshot.sequence).positionBM);
    h.pump(0);expect(h.latest().snapshot.stepIndex).toBe(512);
  });
  it('resets all run identity, time, trace and sequence and keeps bounded samples',()=>{
    const h=harness();
    h.cmd('step',2);
    const c:Command={type:'init',runId:'b',commandId:3,scenario:preset('equal-mass'),rate:1};h.scheduler.command(c);
    expect(h.latest().snapshot.runId).toBe('b');expect(h.latest().snapshot.stepIndex).toBe(0);expect(h.latest().trail).toHaveLength(1);
    const points=Array.from({length:TRAIL_LIMIT+10},(_,step)=>({step,a:[0,0] as const,b:[1,0] as const}));
    expect(appendTrail([],points)).toHaveLength(TRAIL_LIMIT);
    expect(appendTrail(points.slice(0,100),points.slice(99)).at(-1)?.step).toBe(TRAIL_LIMIT+9);
  });
  it('exports canonical applied SI, fixed integrator and precise committed snapshot',()=>{
    const h=harness();h.cmd('step',2);
    const scenario=preset('circular'),p=prepareScenario(scenario);
    const data=experimentExport(scenario,p,h.latest());
    expect(JSON.parse(JSON.stringify(data)).scenario).toEqual(scenario);
    expect(data.stepSeconds).toBe(p.dimensionlessStep*p.timeScaleS);
    expect(data.lastSnapshot.stepIndex).toBe(1);expect(data.constantsSI.G).toBe(6.67430e-11);
  });
});
