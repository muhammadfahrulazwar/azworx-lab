import { describe, expect, it } from 'vitest';
import { ORBITAL_MODEL } from '../../src/modules/orbital/model/contracts';

describe('approved orbital foundation metadata (not scientific validation)', () => {
  it('declares the approved 2D inertial barycentric frame and algorithm', () => {
    expect(ORBITAL_MODEL.frame).toBe('barycentric-inertial-2d');
    expect(ORBITAL_MODEL.integrator).toBe('velocity-verlet-fixed-step');
    expect(ORBITAL_MODEL.status).toBe('engine-candidate');
  });
  it('pins constants exactly as specified, not recomputed or fetched', () => {
    expect(ORBITAL_MODEL.constantSet).toBe('CODATA-2022/IAU-2012');
    expect(ORBITAL_MODEL.constantsSI).toEqual({ G: 6.67430e-11, c: 299792458, AU: 149597870700 });
  });
  it('has exactly the six approved preset identifiers, not computed presets', () => {
    expect(ORBITAL_MODEL.presetIds).toEqual(['circular', 'elliptical', 'near-parabolic', 'unbound', 'equal-mass', 'radial']);
  });
});
