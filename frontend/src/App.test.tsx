import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

function mockFetchResponse(body: unknown, ok = true): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok,
      json: () => Promise.resolve(body),
    }),
  );
}

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows a loading state and then a connected state when the backend responds ok', async () => {
    mockFetchResponse({ status: 'ok' });

    render(<App />);

    expect(screen.getByText(/Cargando/)).toBeInTheDocument();
    expect(await screen.findByText(/Conectado/)).toBeInTheDocument();
  });

  it('shows an error state when the backend is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

    render(<App />);

    expect(await screen.findByText(/Error/)).toBeInTheDocument();
  });
});
