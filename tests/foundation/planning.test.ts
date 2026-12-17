import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('planning provenance', () => {
  it('preserves all six source documents and the Indonesian guide byte-for-byte', () => {
    const manifest = JSON.parse(readFileSync('docs/planning-sha256.json', 'utf8')) as Record<string, string>;
    expect(Object.keys(manifest)).toHaveLength(7);
    for (const [file, expected] of Object.entries(manifest)) {
      expect(createHash('sha256').update(readFileSync(file)).digest('hex'), file).toBe(expected);
    }
  });
});
