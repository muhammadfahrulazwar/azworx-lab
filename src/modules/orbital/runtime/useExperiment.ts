// SPDX-License-Identifier: Apache-2.0
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScenarioSI } from '../model/contracts';
import { preset, prepareScenario } from '../model/scenario';
import { createRun, snapshot } from '../model/solver';
import { appendTrail, Scheduler } from './scheduler';
import type { Command, Rate, TrailPoint, Update } from './scheduler';

interface Port { send: (c:Command)=>void; close:()=>void }
const initial = preset('circular');
const initialSnapshot = snapshot(createRun(initial), 'initial', 0);
export function useExperiment() {
  const [applied, setApplied] = useState(initial);
  const [update,setUpdate] = useState<Update>({snapshot:initialSnapshot,ack:null,trail:[],warning:false,actualRate:0,throttled:false,bracket:null});
  const [trail,setTrail] = useState<TrailPoint[]>([]);
  const [busy,setBusy] = useState(true);
  const [rate,setRate] = useState<Rate>(1);
  const [fallback,setFallback] = useState(false);
  const port = useRef<Port|null>(null), identity = useRef('initial'), sequence = useRef(-1), commandId = useRef(0);
  const pending = useRef<number|null>(null), timeout = useRef<ReturnType<typeof setTimeout>|null>(null);
  const last = useRef(update), rateRef = useRef<Rate>(1), appliedRef = useRef(initial);
  const pauseAfterAck = useRef(false);
  function clearTimer() { if (timeout.current !== null) clearTimeout(timeout.current); timeout.current = null; }
  const fail = useCallback(() => {
    clearTimer(); port.current?.close(); port.current = null; pending.current = null; pauseAfterAck.current = false;
    const failed:Update = {...last.current,actualRate:0,throttled:false,snapshot:{...last.current.snapshot,status:'terminal',stopReason:'worker-error'}};
    last.current = failed; setUpdate(failed); setBusy(false);
  }, []);
  const send = useCallback((payload: Omit<Extract<Command,{type:'init'}>, 'runId'|'commandId'> | Omit<Extract<Command,{type:'rate'}>, 'runId'|'commandId'> | {type:'start'|'pause'|'step'}) => {
    if (!port.current) return;
    const id = ++commandId.current;
    pending.current = id; setBusy(true); clearTimer();
    timeout.current = setTimeout(fail, 3000);
    try {port.current.send({...payload,runId:identity.current,commandId:id} as Command);} catch {fail();}
  }, [fail]);
  const receive = useCallback((value: Update) => {
    if (value.snapshot.runId !== identity.current || value.snapshot.sequence <= sequence.current) return;
    sequence.current = value.snapshot.sequence;
    last.current = value; setUpdate(value); setTrail(old => appendTrail(old,value.trail));
    if (value.ack === pending.current && value.ack !== null) {
      pending.current = null; clearTimer(); setBusy(false);
      if (pauseAfterAck.current) {
        pauseAfterAck.current = false;
        if (value.snapshot.status === 'running') send({type:'pause'});
      }
    }
  },[send]);
  const connect = useCallback(() => {
    if (port.current) return;
    try {
      const worker = new Worker(new URL('./worker.ts', import.meta.url),{type:'module'});
      worker.onmessage = (e:MessageEvent<Update>) => receive(e.data);
      worker.onerror = fail; worker.onmessageerror = fail;
      port.current = {send:c=>worker.postMessage(c),close:()=>worker.terminate()}; setFallback(false);
    } catch {
      const engine = new Scheduler(receive), timer = setInterval(()=>engine.pump(),35);
      port.current = {send:c=>engine.command(c),close:()=>clearInterval(timer)}; setFallback(true);
    }
  },[receive,fail]);
  const initialize = useCallback((scenario:ScenarioSI) => {
    connect(); const prepared = prepareScenario(scenario);
    // Update presentation atomically with new identity; never display old-run data as new.
    identity.current = 'run-' + (++commandId.current); sequence.current = -1;
    appliedRef.current = scenario; setApplied(scenario); setTrail([]);
    const ready:Update = {snapshot:snapshot(createRun(prepared),identity.current,0),ack:null,trail:[],warning:false,actualRate:0,throttled:false,bracket:null};
    last.current=ready; setUpdate(ready); pauseAfterAck.current=false;
    send({type:'init',scenario,rate:rateRef.current});
  },[connect,send]);
  useEffect(()=>{
    initialize(appliedRef.current);
    const hide = () => {
      if (!document.hidden) return;
      if (pending.current!==null) pauseAfterAck.current = true;
      else if (last.current.snapshot.status==='running') send({type:'pause'});
    };
    document.addEventListener('visibilitychange',hide);
    return ()=>{document.removeEventListener('visibilitychange',hide); clearTimer();port.current?.close();port.current=null;};
  },[initialize,send]);
  return { applied, update, trail, busy, rate, fallback, initialize,
    restart:()=>initialize(appliedRef.current),
    toggle:()=>send({type:last.current.snapshot.status==='running'?'pause':'start'}),
    step:()=>send({type:'step'}),
    changeRate:(next:Rate)=>{rateRef.current=next;setRate(next);send({type:'rate',rate:next});},
  };
}
