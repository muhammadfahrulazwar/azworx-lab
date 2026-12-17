// SPDX-License-Identifier: Apache-2.0
import { Scheduler } from './scheduler';
import type { Command } from './scheduler';
const scheduler = new Scheduler(value => self.postMessage(value));
self.onmessage = (event: MessageEvent<Command>) => scheduler.command(event.data);
setInterval(() => scheduler.pump(), 35);
