// SPDX-License-Identifier: Apache-2.0
import type { ScenarioSI, SolverSnapshot, Vec2 } from '../model/contracts';
import { createRun, snapshot, stepRun } from '../model/solver';
import type { OrbitalRun } from '../model/solver';

export const RATES = [0.25, 0.5, 1, 2, 5, 10, 25, 50] as const;
export type Rate = typeof RATES[number];
export type TrailPoint = { step: number; a: Vec2; b: Vec2 };
export type Command = { runId: string; commandId: number } & (
  { type: 'init'; scenario: ScenarioSI; rate: Rate } |
  { type: 'start' | 'pause' | 'step' } | { type: 'rate'; rate: Rate });
export interface Update {
  snapshot: SolverSnapshot;
  ack: number | null;
  trail: TrailPoint[];
  warning: boolean;
  actualRate: number;
  throttled: boolean;
  bracket: readonly [number, number] | null;
}
export const TRAIL_LIMIT = 2048;
export function appendTrail(prev: TrailPoint[], next: TrailPoint[]) {
  const last = prev.at(-1)?.step ?? -1;
  return [...prev, ...next.filter(p => p.step > last)].slice(-TRAIL_LIMIT);
}

/** Budget wall time only; all physical state is produced by Mission 02. */
export class Scheduler {
  private run: OrbitalRun | null = null;
  private runId = '';
  private seq = 0;
  private running = false;
  private rate: Rate = 1;
  private last = 0;
  private fraction = 0;
  private lastPublishedStep = -1;
  private points: TrailPoint[] = [];
  private actualRate = 0;
  private throttled = false;
  constructor(private readonly emit: (value: Update) => void, private readonly now = () => performance.now()) {}
  private capture(force = false) {
    if (!this.run) return;
    const n = this.run.state.stepIndex;
    const interval = Math.max(1, Math.ceil(0.01 / this.run.delta));
    if (n === this.lastPublishedStep || (!force && n % interval !== 0)) return;
    const s = snapshot(this.run, this.runId, this.seq);
    this.points.push({ step: n, a: s.positionAM, b: s.positionBM });
    this.lastPublishedStep = n;
  }
  private publish(ack: number | null) {
    if (!this.run) return;
    const s = snapshot(this.run, this.runId, ++this.seq);
    if (s.status === 'terminal') { this.running = false; this.capture(true); }
    this.emit({
      snapshot: this.running ? {...s, status: 'running'} : s,
      ack, trail: this.points, warning: this.run.metrics.warning,
      actualRate: this.actualRate, throttled: this.throttled,
      bracket: this.run.approachBracketNormalized,
    });
    this.points = [];
  }
  command(c: Command) {
    if (c.type === 'init') {
      this.run = createRun(c.scenario);
      this.runId = c.runId; this.seq = 0; this.running = false; this.rate = c.rate;
      this.fraction = 0; this.actualRate = 0; this.throttled = false;
      this.points = []; this.lastPublishedStep = -1; this.capture(true);
    } else {
      if (!this.run || c.runId !== this.runId) return;
      if (c.type === 'pause') {
        const wasRunning = this.running;
        this.running = false; this.fraction = 0; this.actualRate = 0; this.throttled = false;
        if (wasRunning && this.run.state.status !== 'terminal') this.run = {...this.run, state: {...this.run.state, status:'paused'}};
        this.capture(true);
      }
      if (c.type === 'rate') { this.rate = c.rate; this.fraction = 0; this.last = this.now(); this.actualRate = 0; this.throttled = false; }
      if (c.type === 'start' && !this.run.reason) { this.running = true; this.last = this.now(); this.fraction = 0; }
      if (c.type === 'step' && !this.running && !this.run.reason) { this.run = stepRun(this.run); this.capture(true); }
    }
    this.publish(c.commandId);
  }
  pump() {
    if (!this.running || !this.run) return;
    const now = this.now(), elapsed = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    const budget = elapsed * this.rate / (2 * this.run.delta) + this.fraction;
    const target = Math.floor(budget);
    this.fraction = budget - target;
    const before = this.run.state.stepIndex;
    for (let i = 0; i < Math.min(target, 512) && this.now() - now < 8 && !this.run.reason; i++) {
      this.run = stepRun(this.run); this.capture();
    }
    const done = this.run.state.stepIndex - before;
    this.actualRate = elapsed > 0 ? done * this.run.delta * this.run.scenario.timeScaleS / elapsed : 0;
    this.throttled = !this.run.reason && done < target;
    this.publish(null);
  }
}
