import { parseEnv } from '../config/env.js';
import { describe, expect, it } from 'vitest';

describe('parseEnv', () => {
  it('accepts a valid environment', () => {
    const env = parseEnv({
      PORT: '3000',
      CORS_ORIGIN: 'http://localhost:5173',
      DATABASE_URL: 'postgres://visitatec:pass@localhost:5432/visitatec',
    });

    expect(env).toEqual({
      PORT: 3000,
      CORS_ORIGIN: 'http://localhost:5173',
      DATABASE_URL: 'postgres://visitatec:pass@localhost:5432/visitatec',
    });
  });

  it('throws when a required variable is missing', () => {
    expect(() => parseEnv({ PORT: '3000' })).toThrow(/CORS_ORIGIN/);
  });

  it('throws when DATABASE_URL is missing', () => {
    expect(() => parseEnv({ PORT: '3000', CORS_ORIGIN: 'http://localhost:5173' })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('throws when CORS_ORIGIN is not a valid URL', () => {
    expect(() => parseEnv({ PORT: '3000', CORS_ORIGIN: 'not-a-url' })).toThrow(/CORS_ORIGIN/);
  });
});
