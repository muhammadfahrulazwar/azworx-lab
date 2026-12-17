// SPDX-License-Identifier: Apache-2.0
import { ORBITAL_MODEL } from './contracts';

export type Quantity = 'mass' | 'distance' | 'speed' | 'angle' | 'time';
const factors: Readonly<Record<Quantity, Readonly<Record<string, number>>>> = {
  mass: { kg: 1 },
  distance: { m: 1, km: 1000, AU: ORBITAL_MODEL.constantsSI.AU },
  speed: { 'm/s': 1, 'km/s': 1000 },
  angle: { rad: 1, deg: Math.PI / 180 },
  time: { s: 1, h: 3600, d: 86400 },
};

export class InputError extends Error {
  constructor(readonly field: string, message: string) {
    super(message);
    this.name = 'InputError';
  }
}

/** Strict decimal/scientific parser; no coercion of blanks, booleans or hexadecimal. */
export function parseFinite(value: unknown, field = 'value'): number {
  let number: number;
  if (typeof value === 'number') number = value;
  else if (typeof value === 'string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim())) {
    number = Number(value.trim());
  } else throw new InputError(field, 'Masukkan angka desimal atau notasi ilmiah yang valid.');
  if (!Number.isFinite(number)) throw new InputError(field, 'Nilai harus berhingga.');
  return number === 0 ? 0 : number;
}

function factor(quantity: Quantity, unit: string): number {
  if (!Object.hasOwn(factors, quantity) || !Object.hasOwn(factors[quantity], unit)) {
    throw new InputError('unit', 'Satuan tidak didukung untuk besaran ini.');
  }
  const result = factors[quantity][unit];
  if (result === undefined) throw new InputError('unit', 'Satuan tidak didukung.');
  return result;
}

export function toSI(value: unknown, quantity: Quantity, unit: string): number {
  return parseFinite(parseFinite(value, quantity) * factor(quantity, unit), quantity);
}

export function fromSI(value: unknown, quantity: Quantity, unit: string): number {
  return parseFinite(parseFinite(value, quantity) / factor(quantity, unit), quantity);
}
