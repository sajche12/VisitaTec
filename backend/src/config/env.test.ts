import { parseEnv } from '../config/env.js';
import { describe, expect, it } from 'vitest';

const JWT_SECRET = 'test-secret-with-at-least-32-characters!';

describe('parseEnv', () => {
  it('accepts a valid environment', () => {
    const env = parseEnv({
      PORT: '3000',
      CORS_ORIGIN: 'http://localhost:5173',
      DATABASE_URL: 'postgres://visitatec:pass@localhost:5432/visitatec',
      JWT_SECRET,
    });

    expect(env).toEqual({
      PORT: 3000,
      CORS_ORIGIN: 'http://localhost:5173',
      DATABASE_URL: 'postgres://visitatec:pass@localhost:5432/visitatec',
      JWT_SECRET,
    });
  });

  it('throws when a required variable is missing', () => {
    expect(() => parseEnv({ PORT: '3000' })).toThrow(/CORS_ORIGIN/);
  });

  it('throws when DATABASE_URL is missing', () => {
    expect(() =>
      parseEnv({ PORT: '3000', CORS_ORIGIN: 'http://localhost:5173', JWT_SECRET }),
    ).toThrow(/DATABASE_URL/);
  });

  it('throws when JWT_SECRET is missing', () => {
    expect(() =>
      parseEnv({
        PORT: '3000',
        CORS_ORIGIN: 'http://localhost:5173',
        DATABASE_URL: 'postgres://visitatec:pass@localhost:5432/visitatec',
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it('throws when JWT_SECRET is shorter than 32 characters', () => {
    expect(() =>
      parseEnv({
        PORT: '3000',
        CORS_ORIGIN: 'http://localhost:5173',
        DATABASE_URL: 'postgres://visitatec:pass@localhost:5432/visitatec',
        JWT_SECRET: 'too-short',
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it('throws when CORS_ORIGIN is not a valid URL', () => {
    expect(() => parseEnv({ PORT: '3000', CORS_ORIGIN: 'not-a-url', JWT_SECRET })).toThrow(
      /CORS_ORIGIN/,
    );
  });
});
